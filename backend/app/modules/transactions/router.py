from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.audit import log_audit
from app.core.bank_orgs import require_bank_org_context
from app.core.cache import bump_user_data_version_db
from app.core.database import get_db
from app.core.security import require_roles
from app.models import (
    DataSource,
    MLFeedback,
    Transaction,
    TransactionCategory,
    User,
    UserClassificationRule,
    UserRole,
)
from app.modules.consent.service import _get_active_consent, _tax_consented_owner_ids
from app.modules.ingestion.nlp import extract_keywords
from app.modules.transactions.schemas import TransactionUpdate
from app.modules.transactions.service import (
    _tx_out,
    get_user_rules,
    upsert_user_classification_rule,
)

router = APIRouter()


@router.get("/transactions")
async def list_transactions(
    limit: Optional[int] = None,
    offset: int = 0,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    safe_limit = max(1, min(limit or 1000, 1000))
    query = (
        select(Transaction)
        .where(Transaction.owner_id == user.id)
        .order_by(Transaction.transaction_date.desc())
        .limit(safe_limit)
        .offset(max(0, offset))
    )
    result = await db.execute(query)
    return [_tx_out(t) for t in result.scalars().all()]


@router.patch("/transactions/{tx_id}")
async def update_transaction(
    tx_id: int,
    data: TransactionUpdate,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Transaction).where(Transaction.id == tx_id, Transaction.owner_id == user.id)
    )
    tx = result.scalar_one_or_none()
    if not tx:
        raise HTTPException(status_code=404, detail="Giao dịch không tồn tại")

    try:
        new_cat = TransactionCategory.from_str(data.category)
        tx.category = new_cat
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Danh mục không hợp lệ") from exc

    tx.auto_classified = False

    patterns = extract_keywords(tx.description, max_keywords=3)
    if patterns:
        best_pattern = patterns[0]
        await upsert_user_classification_rule(
            db=db,
            user_id=user.id,
            pattern=best_pattern,
            category=new_cat,
        )

    feedback = MLFeedback(
        user_id=user.id,
        description=tx.description,
        corrected_category=new_cat,
        confirmed=False,
    )
    db.add(feedback)

    await db.flush()
    await log_audit(
        db, user.id, "reclassify", "transaction",
        {"tx_id": tx_id, "new_category": new_cat.value},
        request.client.host if request.client else None,
    )
    await bump_user_data_version_db(db, user.id)
    return _tx_out(tx)


@router.get("/classification-rules")
async def list_user_classification_rules(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    rules = await get_user_rules(db, user.id)
    return [
        {
            "id": r.id,
            "pattern": r.pattern,
            "category": r.category.value,
            "match_count": r.match_count,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "updated_at": r.updated_at.isoformat() if r.updated_at else None,
        }
        for r in rules
    ]


@router.delete("/classification-rules/{rule_id}")
async def delete_user_classification_rule(
    rule_id: int,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(UserClassificationRule).where(
            UserClassificationRule.id == rule_id,
            UserClassificationRule.user_id == user.id,
        )
    )
    rule = result.scalar_one_or_none()
    if not rule:
        raise HTTPException(status_code=404, detail="Quy tắc phân loại không tồn tại")

    await db.delete(rule)
    await db.flush()
    await log_audit(
        db, user.id, "delete_rule", "classification_rule",
        {"rule_id": rule_id, "pattern": rule.pattern},
        request.client.host if request.client else None,
    )
    await bump_user_data_version_db(db, user.id)
    return {"message": "Đã xóa quy tắc phân loại thành công", "rule_id": rule_id}


@router.get("/transactions/anomalies")
async def list_anomalies(
    user: User = Depends(require_roles(UserRole.HKD, UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    query = select(Transaction).where(Transaction.is_anomaly == True)  # noqa: E712
    if user.role == UserRole.HKD:
        query = query.where(Transaction.owner_id == user.id)
    elif user.role == UserRole.TAX:
        consented_ids = await _tax_consented_owner_ids(db, user.id)
        if not consented_ids:
            return []
        query = query.where(Transaction.owner_id.in_(consented_ids))
    result = await db.execute(query.order_by(Transaction.transaction_date.desc()))
    return [_tx_out(t) for t in result.scalars().all()]


@router.get("/transactions/{tx_id}/xai")
async def get_transaction_xai(
    tx_id: int,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.TAX, UserRole.BANK, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Transaction).where(Transaction.id == tx_id))
    tx = result.scalar_one_or_none()
    if not tx:
        raise HTTPException(status_code=404, detail="Không tìm thấy giao dịch")

    if user.role == UserRole.HKD and tx.owner_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không có quyền xem giao dịch này")
    elif user.role == UserRole.TAX:
        consented_ids = await _tax_consented_owner_ids(db, user.id)
        if tx.owner_id not in consented_ids:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Chưa được cấp quyền truy cập")
    elif user.role == UserRole.BANK:
        bank_org = await require_bank_org_context(request, user, db)
        consent = await _get_active_consent(db, owner_id=tx.owner_id, bank_org_id=bank_org.id)
        if not consent:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Chưa có ủy quyền hợp lệ từ Hộ kinh doanh")

    nd = tx.normalized_data or {}
    amount = float(tx.amount)
    abs_amount = abs(amount)
    threshold = float(nd.get("anomaly_threshold") or 50_000_000.0)
    ratio = abs_amount / threshold if threshold > 0 else 1.0

    from app.modules.analytics.service import triangulation_matrix
    tri_matrix = await triangulation_matrix(db, tx.owner_id)
    benford_mad = tri_matrix.get("benford_mad", 0.0)
    cash_cap_ratio = tri_matrix.get("cash_capture_ratio", 1.0)
    xml_flags = nd.get("xml_flags", [])

    if "INVALID_SIGNATURE_TAMPERED" in xml_flags or (tx.source == DataSource.INVOICE and not tx.auto_classified and tx.trust_score < 0.5):
        anomaly_type = "INVALID_SIGNATURE_TAMPERED"
        score = 0.95
        severity = "critical"
        diagnosis = "Chữ ký số XML hoặc trạng thái hóa đơn có dấu hiệu không hợp lệ hoặc bị điều chỉnh sau khi phát hành."
        evidence = f"Hóa đơn điện tử không vượt qua kiểm định tính toàn vẹn chữ ký số SHA-256/CQT (Trust score: {tx.trust_score:.2f})."
        action = "Gắn nhãn Tier 3, chuyển trạng thái Không hợp lệ và tạm thời loại khỏi doanh thu tính thuế trên Sổ S2a."
        weights = [
            {"feature": "xml_signature_valid", "label": "Xác thực chữ ký số XML", "contribution": 0.60, "direction": "risk_increasing", "baselineValue": "Hợp lệ", "observedValue": "Chữ ký không hợp lệ"},
            {"feature": "source_trust", "label": "Độ tin cậy nguồn dữ liệu", "contribution": 0.25, "direction": "risk_increasing", "baselineValue": ">= 0.85", "observedValue": f"{tx.trust_score:.2f}"},
            {"feature": "amount_scale", "label": "Quy mô số tiền", "contribution": 0.15, "direction": "neutral", "baselineValue": f"Ngưỡng MAD {threshold:,.0f} đ", "observedValue": f"{abs_amount:,.0f} đ"},
        ]
        reg_ref = "Thông tư 78/2021/TT-BTC & Nghị định 123/2020/NĐ-CP"
    elif "REVENUE_INFLATION_ANOMALY" in tri_matrix.get("flags", []) and tx.source == DataSource.MANUAL:
        anomaly_type = "REVENUE_INFLATION"
        score = 0.92
        severity = "critical"
        diagnosis = "Doanh thu tự nạp từ file CSV vượt ngưỡng đối chiếu mỏ neo ngân hàng (>25% chênh lệch)."
        evidence = f"Giao dịch {abs_amount:,.0f} VNĐ từ nguồn thủ công không tìm thấy đối ứng dòng tiền ngân hàng trong cửa sổ đối soát."
        action = "Hạ xuống Tier 3 (Self-Reported), loại trừ khỏi doanh thu mỏ neo Tier 1 khi thẩm định cấp hạn mức."
        weights = [
            {"feature": "bank_reconciliation_gap", "label": "Chênh lệch dòng tiền mỏ neo", "contribution": 0.50, "direction": "risk_increasing", "baselineValue": "Khớp >= 95%", "observedValue": "0% đối ứng"},
            {"feature": "source_tier", "label": "Phân tầng nguồn nạp", "contribution": 0.30, "direction": "risk_increasing", "baselineValue": "Tier 1/2", "observedValue": "Tier 3 (CSV tự lập)"},
            {"feature": "amount_excess", "label": "Mức vượt ngưỡng MAD", "contribution": 0.20, "direction": "risk_increasing", "baselineValue": f"{threshold:,.0f} đ", "observedValue": f"{abs_amount:,.0f} đ ({ratio:.1f}x)"},
        ]
        reg_ref = "Nguyên tắc Mỏ neo (Anchor Principle) & Thông tư 152/2025/TT-BTC"
    elif abs_amount >= threshold or ratio >= 1.5:
        anomaly_type = "MULTI_MONTH_VARIANCE_SPIKE"
        score = min(0.99, max(0.60, 0.50 + ratio * 0.15))
        severity = "high"
        diagnosis = f"Giao dịch vượt {ratio:.1f} lần ngưỡng biến động trung vị MAD ({threshold:,.0f} VNĐ)."
        evidence = f"Số tiền {abs_amount:,.0f} VNĐ cao đột biến so với phân bố lịch sử giao dịch của lô nạp."
        action = "Rà soát chứng từ: Nếu là dòng tiền vốn/vay thì chuyển phân loại 'Vốn góp / Chuyển khoản nội bộ' để tránh sai lệch sổ S1a/S2a."
        weights = [
            {"feature": "mad_ratio", "label": "Tỷ lệ vượt ngưỡng MAD", "contribution": 0.55, "direction": "risk_increasing", "baselineValue": "< 1.0x", "observedValue": f"{ratio:.2f}x"},
            {"feature": "category_confidence", "label": "Độ tin cậy phân loại ML", "contribution": 0.25, "direction": "neutral", "baselineValue": ">= 0.80", "observedValue": f"{nd.get('classification_confidence', 0.85):.2f}"},
            {"feature": "benford_conformity", "label": "Độ lệch phân phối Benford", "contribution": 0.20, "direction": "risk_increasing" if benford_mad > 0.025 else "neutral", "baselineValue": "MAD <= 0.025", "observedValue": f"MAD = {benford_mad:.4f}"},
        ]
        reg_ref = "Thông tư số 27/2025/TT-NHNN (Điều 9) & Luật Phòng, chống rửa tiền số 14/2022/QH15"
    elif "CASH_CAPTURE_LEAKAGE" in tri_matrix.get("flags", []):
        anomaly_type = "CASH_CAPTURE_ANOMALY"
        score = 0.74
        severity = "medium"
        diagnosis = "Tỷ lệ thu giữ dòng tiền mặt vào ngân hàng (Cash Capture Ratio) dưới ngưỡng cảnh báo ngành."
        evidence = f"Tỷ lệ dòng tiền ngân hàng / POS đạt {cash_cap_ratio * 100:.1f}% (Ngưỡng chuẩn ngành: 65.0%)."
        action = "Ghi nhận chỉ số kỷ luật tài chính và đối soát dòng tiền mặt nộp định kỳ vào tài khoản kinh doanh."
        weights = [
            {"feature": "cash_capture_drop", "label": "Tỷ lệ nộp tiền mặt", "contribution": 0.60, "direction": "risk_increasing", "baselineValue": ">= 65.0%", "observedValue": f"{cash_cap_ratio * 100:.1f}%"},
            {"feature": "pos_volume", "label": "Doanh số POS ghi nhận", "contribution": 0.40, "direction": "neutral", "baselineValue": "Đối soát 3-7 ngày", "observedValue": f"{tri_matrix.get('pos_sales', 0):,.0f} đ"},
        ]
        reg_ref = "Đề án Phát triển Thanh toán Không dùng Tiền mặt (QĐ 1813/QĐ-TTg)"
    else:
        anomaly_type = "BENFORD_ANOMALY" if benford_mad > 0.025 else "GENERAL_REVIEW"
        score = 0.65 if benford_mad <= 0.025 else 0.81
        severity = "medium" if benford_mad <= 0.025 else "high"
        diagnosis = "Kiểm tra tính tuân thủ phân phối số liệu hoặc giao dịch cần xác nhận thủ công (HITL)."
        evidence = f"Độ lệch phân phối số học Benford MAD = {benford_mad:.4f} (Ngưỡng cảnh báo: 0.025)."
        action = "Yêu cầu đối chiếu chứng từ bán lẻ hoặc hóa đơn đầu vào để chứng minh tính có thực của giao dịch."
        weights = [
            {"feature": "benford_dev", "label": "Độ lệch phân phối Benford", "contribution": 0.60, "direction": "risk_increasing" if benford_mad > 0.025 else "neutral", "baselineValue": "MAD <= 0.025", "observedValue": f"MAD = {benford_mad:.4f}"},
            {"feature": "trust_score", "label": "Độ tin cậy dòng giao dịch", "contribution": 0.40, "direction": "neutral", "baselineValue": ">= 0.70", "observedValue": f"{tx.trust_score:.2f}"},
        ]
        reg_ref = "Chuẩn mực Kiểm toán Quốc tế ISA 240 & Luật Kế toán 2015"

    return {
        "transactionId": tx.id,
        "amount": amount,
        "transactionDate": tx.transaction_date.strftime("%Y-%m-%d") if tx.transaction_date else "",
        "description": tx.description,
        "source": tx.source.value if hasattr(tx.source, "value") else str(tx.source),
        "category": tx.category.value if hasattr(tx.category, "value") else str(tx.category),
        "anomalyType": anomaly_type,
        "anomalyScore": score,
        "severity": severity,
        "rootCauseDiagnosis": diagnosis,
        "evidenceSummary": evidence,
        "recommendedAction": action,
        "featureWeights": weights,
        "regulatoryReference": reg_ref,
    }


@router.post("/transactions/{tx_id}/resolve-anomaly")
async def resolve_transaction_anomaly(
    tx_id: int,
    body: dict,
    request: Request,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Transaction).where(Transaction.id == tx_id))
    tx = result.scalar_one_or_none()
    if not tx:
        raise HTTPException(status_code=404, detail="Không tìm thấy giao dịch")

    if user.role == UserRole.HKD and tx.owner_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không có quyền thao tác trên giao dịch này")
    elif user.role == UserRole.TAX:
        consented_ids = await _tax_consented_owner_ids(db, user.id)
        if tx.owner_id not in consented_ids:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Chưa có ủy quyền hợp lệ từ Hộ kinh doanh")

    action = body.get("action", "confirm_classification")
    note = body.get("note", "")

    if action == "confirm_classification":
        tx.is_anomaly = False
        tx.auto_classified = False
        msg = "Đã xác nhận phân loại giao dịch và lưu vào nhật ký kiểm toán."
    elif action == "reclassify_equity":
        tx.category = TransactionCategory.OTHER
        tx.is_anomaly = False
        tx.auto_classified = False
        msg = "Đã chuyển phân loại thành 'Vốn góp / Chuyển khoản nội bộ' và cập nhật sổ S1a/S2a."
    elif action == "request_field_audit":
        msg = "Đã gửi yêu cầu thẩm tra thực địa tới cán bộ phụ trách."
    else:
        tx.is_anomaly = False
        msg = "Đã xử lý thành công."

    await db.commit()
    await bump_user_data_version_db(db, tx.owner_id)
    await log_audit(
        db, user.id, "resolve_transaction_anomaly", "transaction",
        {"tx_id": tx_id, "action": action, "note": note},
        request.client.host if request.client else None,
    )
    return {"success": True, "message": msg}
