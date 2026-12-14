"""Regression Suite - ĐÓNG BĂNG.

Mỗi test ở đây tương ứng 1 dòng trong Ma trận VII của spec V3.0.
Khi code mới làm test này fail → đó là REGRESSION THẬT, phải giải thích
tại sao thay đổi là cần thiết và cập nhật spec trước khi sửa test.

KHÔNG được phép:
- Sửa assertion cho khớp với code mới mà không có DR/spec update.
- Xóa test vì "tính năng đã thay đổi" mà chưa có approval.
"""

from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.accounting.service import generate_s1a_report
from app.modules.tax.service import _apply_k_anonymity
from app.models import DataSource, Transaction, TransactionCategory, User, UserRole


# ── RBAC register gate ────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_regression_rbac_bank_register_blocked(client: AsyncClient):
    """POST /register với role=bank phải bị chặn (403 hoặc 422)."""
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "rogue@bank.vn",
            "password": "Password123!",
            "full_name": "Rogue Banker",
            "role": "bank",
        },
    )
    assert res.status_code in (403, 422), (
        f"RBAC register gate broken: bank register returned {res.status_code}"
    )


# ── S1a gate 1 tỷ ─────────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_regression_s1a_gate_1ty_eligible(db_session: AsyncSession, hkd_user: User):
    """Doanh thu < 1 tỷ → S1a eligible (exceeds_threshold=False)."""
    now = datetime.now(timezone.utc)
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=30),
        amount=800_000_000,
        description="Doanh thu năm",
        source=DataSource.INVOICE,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.9,
        is_anomaly=False,
    )
    db_session.add(tx)
    await db_session.commit()

    report = await generate_s1a_report(db_session, hkd_user, "2026-Q2")
    assert report.get("exceeds_threshold") is False, (
        "S1a gate regression: 800M should NOT exceed 1 tỷ threshold"
    )


@pytest.mark.asyncio
async def test_regression_s1a_gate_1ty_exceeds(db_session: AsyncSession, hkd_user: User):
    """Doanh thu >= 1 tỷ → exceeds_threshold=True."""
    now = datetime.now(timezone.utc)
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=30),
        amount=1_200_000_000,
        description="Doanh thu năm lớn",
        source=DataSource.INVOICE,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.9,
        is_anomaly=False,
    )
    db_session.add(tx)
    await db_session.commit()

    report = await generate_s1a_report(db_session, hkd_user, "2026-Q2")
    assert report.get("exceeds_threshold") is True, (
        "S1a gate regression: 1.2B MUST exceed 1 tỷ threshold"
    )


# ── K-Anonymity suppression ───────────────────────────────────────────────────
def test_regression_k_anonymity_group_suppression():
    """Nhóm có count < k=5 phải bị gộp vào 'Khác'."""
    dist = {"A": 10, "B": 3, "C": 2, "D": 7}
    result = _apply_k_anonymity(dist, k=5)
    assert "B" not in result and "C" not in result, (
        "K-anonymity regression: small groups must be suppressed"
    )
    assert result.get("Khác", 0) == 5, (
        "K-anonymity regression: suppressed counts must sum correctly"
    )
    assert result["A"] == 10 and result["D"] == 7


# ── Consent scope s2a denial ──────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_regression_consent_scope_s2a_denied(
    db_session: AsyncSession,
    hkd_user: User,
    tax_user: User,
    client: AsyncClient,
    hkd_token: str,
    tax_token: str,
):
    """Consent shared_fields={'s2a': False} phải từ chối truy cập S2a."""
    now = datetime.now(timezone.utc)
    hkd_user.industry_group = "phan_phoi_cung_cap_hang_hoa"
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=5),
        amount=80_000_000,
        description="Doanh thu bán hàng",
        source=DataSource.INVOICE,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.9,
        is_anomaly=False,
    )
    db_session.add(tx)
    await db_session.commit()

    # Tạo consent CHỈ cho s1a, KHÔNG cho s2a
    share_res = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": tax_user.email,
            "shared_fields": {"s1a": True, "s2a": False},
            "expires_days": 60,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share_res.status_code == 200

    res = await client.get(
        f"/api/v1/tax/s2a/{hkd_user.id}",
        headers={"Authorization": f"Bearer {tax_token}"},
    )
    assert res.status_code == 403, (
        f"Consent scope regression: s2a=False must deny access (got {res.status_code})"
    )


# ── Stress-test endpoint tồn tại ──────────────────────────────────────────────
@pytest.mark.asyncio
async def test_regression_stress_test_endpoint_exists(
    client: AsyncClient, hkd_token: str
):
    """GET /passport/stress-test phải trả 200 với 3 scenarios."""
    res = await client.get(
        "/api/v1/passport/stress-test",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res.status_code == 200, (
        f"Stress-test endpoint regression: expected 200, got {res.status_code}"
    )
    data = res.json()
    assert "scenarios" in data or isinstance(data, list), (
        "Stress-test response shape changed"
    )
