from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import sync_version_from_db
from app.core.database import get_db
from app.core.security import require_roles
from app.models import Transaction, User, UserRole
from app.modules.accounting.service import (
    _parse_period_dates,
    generate_s1a_report,
    generate_s2a_report,
)
from app.modules.analytics.service import (
    compute_data_completeness_pct,
    compute_financial_health,
    compute_tax_readiness_score,
    compute_trust_score,
    current_quarter_period,
    get_cash_flow_summary,
)
from app.modules.consent.service import (
    _active_tax_consents,
    _get_active_consent,
    _tax_consented_owner_ids,
)
from app.modules.credit.service import compute_standardized_risk_alerts
from app.modules.tax.service import tax_compliance_report
from app.modules.transactions.service import _tx_out

router = APIRouter(tags=["tax"])


@router.get("/tax/reports")
async def tax_reports(
    period: str | None = None,
    user: User = Depends(require_roles(UserRole.TAX)),
    db: AsyncSession = Depends(get_db),
):
    report_period = period or current_quarter_period()
    consents = await _active_tax_consents(db, user.id)
    owner_ids = {c.owner_id for c in consents}
    owners_map: dict[int, User] = {}
    if owner_ids:
        u_res = await db.execute(select(User).where(User.id.in_(owner_ids)))
        for u in u_res.scalars().all():
            owners_map[u.id] = u
            sync_version_from_db(u.id, u.data_version)

    reports = []
    try:
        for c in consents:
            owner = owners_map.get(c.owner_id)
            if not owner:
                continue
            s1a = await generate_s1a_report(db, owner, report_period)
            trust = await compute_trust_score(db, owner.id)
            health = await compute_financial_health(db, owner.id, days=None)
            tax_readiness = compute_tax_readiness_score(
                trust["score"], health["score"], trust["verified_sources"], trust["has_data"]
            )
            reports.append({
                "owner_id": owner.id,
                "business_name": owner.business_name or owner.full_name,
                "tax_code": owner.tax_code,
                "s1a": s1a,
                "tax_readiness_score": tax_readiness,
                "region": owner.region,
                "industry": owner.industry,
            })
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return reports


@router.get("/tax/s2a/{owner_id}")
async def tax_view_s2a(
    owner_id: int,
    period: str | None = None,
    user: User = Depends(require_roles(UserRole.TAX)),
    db: AsyncSession = Depends(get_db),
):
    consent = await _get_active_consent(db, owner_id=owner_id, recipient_id=user.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Chưa được cấp quyền truy cập Mẫu S2a-HKD từ hộ kinh doanh")
    if consent.shared_fields.get("s2a") is False:
        raise HTTPException(status_code=403, detail="Consent không bao gồm quyền truy cập Mẫu S2a-HKD")

    owner_result = await db.execute(select(User).where(User.id == owner_id))
    owner = owner_result.scalar_one_or_none()
    if not owner:
        raise HTTPException(status_code=404, detail="Không tìm thấy hộ kinh doanh")

    report_period = period or current_quarter_period()
    try:
        return await generate_s2a_report(db, owner, report_period)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/tax/compliance/{owner_id}")
async def tax_compliance(
    owner_id: int,
    period: str | None = None,
    user: User = Depends(require_roles(UserRole.TAX)),
    db: AsyncSession = Depends(get_db),
):
    consent = await _get_active_consent(db, owner_id=owner_id, recipient_id=user.id)
    if not consent:
        raise HTTPException(status_code=403, detail="Không có consent đang hiệu lực để xem hồ sơ")

    owner_result = await db.execute(select(User).where(User.id == owner_id))
    owner = owner_result.scalar_one_or_none()
    if not owner:
        raise HTTPException(status_code=404, detail="Không tìm thấy hộ kinh doanh")

    start_date: datetime | None = None
    end_date: datetime | None = None
    if period:
        start_date, end_date = _parse_period_dates(period)
        if start_date is None or end_date is None:
            raise HTTPException(
                status_code=400,
                detail=f"Kỳ báo cáo '{period}' không hợp lệ. Định dạng hỗ trợ: '2026-Q1', '2026-Q2', '2026'."
            )

    trust = await compute_trust_score(db, owner_id)
    health = await compute_financial_health(db, owner_id, days=None)
    risk_alerts = await compute_standardized_risk_alerts(db, owner_id)
    anomalies = await db.execute(
        select(Transaction).where(Transaction.owner_id == owner_id, Transaction.is_anomaly == True)  # noqa: E712
    )
    return {
        "owner": {
            "business_name": owner.business_name or owner.full_name,
            "tax_code": owner.tax_code,
            "region": owner.region,
            "industry": owner.industry,
        },
        "tax_readiness_score": compute_tax_readiness_score(
            trust["score"], health["score"], trust["verified_sources"], trust["has_data"]
        ),
        "data_completeness": compute_data_completeness_pct(trust["verified_sources"]),
        "anomaly_count": trust["anomaly_count"],
        "anomalies": [_tx_out(t) for t in anomalies.scalars().all()],
        "risk_alerts": risk_alerts,
        "reconciliation": await get_cash_flow_summary(
            db, owner_id, days=None, start_date=start_date, end_date=end_date
        ),
    }


@router.get("/tax/dashboard")
async def tax_dashboard(
    user: User = Depends(require_roles(UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    if user.role == UserRole.TAX:
        owner_ids = await _tax_consented_owner_ids(db, user.id)
    else:
        owner_ids = None
    return await tax_compliance_report(db, owner_ids=owner_ids)


@router.get("/tax/anonymous-report")
async def tax_anonymous_report(
    user: User = Depends(require_roles(UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    if user.role == UserRole.TAX:
        owner_ids = await _tax_consented_owner_ids(db, user.id)
    else:
        owner_ids = None
    report = await tax_compliance_report(db, owner_ids=owner_ids)
    return {
        "aggregate_transactions": report["total_transactions"],
        "aggregate_anomalies": report["anomaly_count"],
        "by_region": report["by_region"],
        "by_industry": report["by_industry"],
        "note": "Dữ liệu ẩn danh phục vụ phân tích chính sách",
    }
