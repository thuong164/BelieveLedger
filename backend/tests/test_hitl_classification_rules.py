"""Domain Test Suite: Human-in-the-loop Active Learning, Keyword Extraction & Classification Rules."""

from datetime import datetime, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DataSource, Transaction, TransactionCategory, User
from app.modules.ingestion.nlp import extract_keywords
from app.modules.transactions.service import (
    classify_transaction,
    classify_transaction_hierarchical,
    get_user_rules,
    upsert_user_classification_rule,
)


def test_keyword_extraction_heuristics():
    """Kiểm tra bóc tách từ khóa đặc thù ngành hàng từ cú pháp sao kê ngân hàng."""
    p1 = extract_keywords("MBVCB.123456789.FT2412345678.Chuyen khoan tien rau cu dalat", max_keywords=3)
    assert any("rau cu" in k or "cu dalat" in k for k in p1)

    p2 = extract_keywords("CT DEN: 98765 ND: Thanh toan tien dien thang 5/2026", max_keywords=3)
    assert any("dien" in k for k in p2)


@pytest.mark.asyncio
async def test_hitl_classification_and_anomaly_resolution(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Kiểm tra can thiệp thủ công HITL, giải trình XAI và gỡ cảnh báo bất thường."""
    # Quy tắc từ khóa cơ bản
    assert classify_transaction("Thanh toán tiền điện tháng 5", -5_000_000) == "expense"
    assert classify_transaction("Khách thanh toán đơn hàng #1234", 15_000_000) == "revenue"

    now = datetime.now(timezone.utc)
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now,
        amount=25_000_000,
        description="Giao dịch đặc thù chưa rõ",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.OTHER,
        auto_classified=True,
        trust_score=0.7,
        is_anomaly=False,
    )
    anomaly_tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now,
        amount=600_000_000,
        description="Chuyển tiền đột biến bất thường",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.5,
        is_anomaly=True,
    )
    db_session.add_all([tx, anomaly_tx])
    await db_session.commit()
    await db_session.refresh(tx)

    # 1. Người dùng ghi đè thủ công PATCH /transactions/{id}
    res_patch = await client.patch(
        f"/api/v1/transactions/{tx.id}",
        json={"category": "revenue"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_patch.status_code == 200
    assert res_patch.json()["category"] == "revenue"
    assert res_patch.json()["auto_classified"] is False

    # 2. Xem giải trình XAI
    res_xai = await client.get(f"/api/v1/transactions/{anomaly_tx.id}/xai", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_xai.status_code == 200
    assert res_xai.json()["transactionId"] == anomaly_tx.id

    # 3. Giải quyết bất thường POST /resolve-anomaly
    res_resolve = await client.post(
        f"/api/v1/transactions/{anomaly_tx.id}/resolve-anomaly",
        json={"action": "reclassify_equity", "note": "Góp vốn cá nhân không tính thuế"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_resolve.status_code == 200
    await db_session.refresh(anomaly_tx)
    assert anomaly_tx.is_anomaly is False


@pytest.mark.asyncio
async def test_hitl_closed_loop_and_priority_hierarchy(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Vòng lặp đóng HITL: Sửa giao dịch -> Tạo quy tắc Tier 0 cá nhân hóa -> Ưu tiên áp dụng."""
    now = datetime.now(timezone.utc)
    user_id = int(hkd_user.id)

    tx = Transaction(
        owner_id=user_id,
        transaction_date=now,
        amount=10_000_000,
        description="Thanh toan tien vat tu dac thu rieng biet",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.EXPENSE,
        auto_classified=True,
    )
    db_session.add(tx)
    await db_session.commit()
    await db_session.refresh(tx)

    # HKD sửa thành revenue
    await client.patch(
        f"/api/v1/transactions/{tx.id}",
        json={"category": "revenue"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )

    # Kiểm tra rule được tự động tạo qua API
    api_rules_res = await client.get("/api/v1/classification-rules", headers={"Authorization": f"Bearer {hkd_token}"})
    assert api_rules_res.status_code == 200
    api_rules = api_rules_res.json()
    assert len(api_rules) >= 1

    # Kiểm tra phân loại phân cấp nhận diện quy tắc cá nhân
    rules = await get_user_rules(db_session, user_id)
    new_desc = "Khach chuyen khoan tien vat tu dac thu rieng biet dot 2"
    cat, tier, conf, auto_cls, needs_rev, probas = classify_transaction_hierarchical(
        new_desc, 5_000_000, user_rules=rules
    )
    assert cat == "revenue"
    assert tier == "tier0_user_rule"


@pytest.mark.asyncio
async def test_classification_rules_api_crud(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Kiểm tra CRUD quy tắc phân loại cá nhân."""
    rule = await upsert_user_classification_rule(
        db=db_session,
        user_id=hkd_user.id,
        pattern="mat bang showroom quan 1",
        category=TransactionCategory.EXPENSE,
    )
    await db_session.commit()

    # GET
    res = await client.get("/api/v1/classification-rules", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res.status_code == 200
    assert any(r["pattern"] == "mat bang showroom quan 1" for r in res.json())

    # DELETE
    del_res = await client.delete(f"/api/v1/classification-rules/{rule.id}", headers={"Authorization": f"Bearer {hkd_token}"})
    assert del_res.status_code == 200


def test_transaction_category_from_str_unit():
    """Kiểm tra toàn diện tính chịu lỗi, alias mapping và không phân biệt hoa thường của TransactionCategory.from_str."""
    # Revenue aliases
    assert TransactionCategory.from_str("revenue") == TransactionCategory.REVENUE
    assert TransactionCategory.from_str("REVENUE") == TransactionCategory.REVENUE
    assert TransactionCategory.from_str("Doanh thu") == TransactionCategory.REVENUE
    assert TransactionCategory.from_str("bán hàng") == TransactionCategory.REVENUE
    assert TransactionCategory.from_str("ban hang") == TransactionCategory.REVENUE

    # Transfer / Personal aliases
    assert TransactionCategory.from_str("transfer") == TransactionCategory.TRANSFER
    assert TransactionCategory.from_str("TRANSFER") == TransactionCategory.TRANSFER
    assert TransactionCategory.from_str("personal_transfer") == TransactionCategory.TRANSFER
    assert TransactionCategory.from_str("personal") == TransactionCategory.TRANSFER
    assert TransactionCategory.from_str("tiền cá nhân") == TransactionCategory.TRANSFER
    assert TransactionCategory.from_str("chuyển khoản") == TransactionCategory.TRANSFER

    # Expense aliases
    assert TransactionCategory.from_str("expense") == TransactionCategory.EXPENSE
    assert TransactionCategory.from_str("EXPENSE") == TransactionCategory.EXPENSE
    assert TransactionCategory.from_str("chi phí") == TransactionCategory.EXPENSE

    # Tax & Loan
    assert TransactionCategory.from_str("tax") == TransactionCategory.TAX
    assert TransactionCategory.from_str("thuế") == TransactionCategory.TAX
    assert TransactionCategory.from_str("loan") == TransactionCategory.LOAN
    assert TransactionCategory.from_str("vay") == TransactionCategory.LOAN

    # Fallbacks & Empty
    assert TransactionCategory.from_str("other") == TransactionCategory.OTHER
    assert TransactionCategory.from_str("unclassified") == TransactionCategory.OTHER
    assert TransactionCategory.from_str("") == TransactionCategory.OTHER
    assert TransactionCategory.from_str(None) == TransactionCategory.OTHER

    # Invalid category raises ValueError
    with pytest.raises(ValueError):
        TransactionCategory.from_str("completely_unknown_xyz_category")


@pytest.mark.asyncio
async def test_hitl_patch_transaction_aliases_and_validation(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Kiểm tra API PATCH /transactions/{id} hỗ trợ personal_transfer, transfer, REVENUE và từ chối danh mục rác."""
    now = datetime.now(timezone.utc)
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now,
        amount=15_000_000,
        description="Khach tra tien ca phe",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.OTHER,
        auto_classified=True,
        trust_score=0.7,
        is_anomaly=False,
    )
    db_session.add(tx)
    await db_session.commit()
    await db_session.refresh(tx)

    # 1. Gửi 'personal_transfer' -> Kỳ vọng 200 OK và map sang 'transfer'
    res1 = await client.patch(
        f"/api/v1/transactions/{tx.id}",
        json={"category": "personal_transfer"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res1.status_code == 200
    assert res1.json()["category"] == "transfer"
    assert res1.json()["auto_classified"] is False

    # 2. Gửi 'REVENUE' (uppercase) -> Kỳ vọng 200 OK và map sang 'revenue'
    res2 = await client.patch(
        f"/api/v1/transactions/{tx.id}",
        json={"category": "REVENUE"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res2.status_code == 200
    assert res2.json()["category"] == "revenue"

    # 3. Gửi 'transfer' chuẩn -> Kỳ vọng 200 OK
    res3 = await client.patch(
        f"/api/v1/transactions/{tx.id}",
        json={"category": "transfer"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res3.status_code == 200
    assert res3.json()["category"] == "transfer"

    # 4. Gửi danh mục hoàn toàn vô nghĩa -> Kỳ vọng 400 Bad Request
    res_err = await client.patch(
        f"/api/v1/transactions/{tx.id}",
        json={"category": "danh_muc_khong_ton_tai_123"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_err.status_code == 400
    assert "Danh mục không hợp lệ" in res_err.json()["detail"]

