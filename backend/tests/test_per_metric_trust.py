from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DataSource, Transaction, TransactionCategory, User
from app.modules.analytics.service import compute_per_metric_trust


@pytest.mark.asyncio
async def test_per_metric_trust_computation(db_session: AsyncSession, hkd_user: User):
    now = datetime.now(timezone.utc)

    # 80M Bank Revenue (Tier 1A), 20M XML Tax Invoice (Tier 1B)
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=15),
            amount=80_000_000.0,
            description="Doanh thu chuyển khoản ngân hàng",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.REVENUE,
            trust_score=0.95,
        )
    )
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=10),
            amount=20_000_000.0,
            description="Hóa đơn GTGT điện tử",
            source=DataSource.INVOICE,
            category=TransactionCategory.REVENUE,
            trust_score=0.95,
        )
    )
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=5),
            amount=40_000_000.0,
            description="Chi phí nhập hàng",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.EXPENSE,
            trust_score=0.95,
        )
    )
    await db_session.commit()

    trust_res = await compute_per_metric_trust(db_session, hkd_user.id)

    assert trust_res["user_id"] == hkd_user.id
    assert trust_res["bank_grade_eligible"] is True
    assert "metrics" in trust_res

    metrics = trust_res["metrics"]
    for m_key in ("total_revenue", "net_cash_flow", "repayment_capacity", "financial_health_score"):
        assert m_key in metrics
        m = metrics[m_key]
        assert "tier" in m
        assert "tier_label" in m
        assert "score" in m
        assert "sha256_hash" in m
        assert len(m["sha256_hash"]) == 64
        assert m["score"] > 0

    assert metrics["total_revenue"]["tier"] in ("1A", "1B")
    assert metrics["net_cash_flow"]["tier"] == "1A"


@pytest.mark.asyncio
async def test_per_metric_trust_and_audit_trail_api(client: AsyncClient, hkd_token: str):
    # 1. Test /api/v1/analytics/per-metric-trust
    res = await client.get(
        "/api/v1/analytics/per-metric-trust",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "metrics" in data
    assert "total_revenue" in data["metrics"]
    assert "sha256_hash" in data["metrics"]["total_revenue"]
    assert len(data["metrics"]["total_revenue"]["sha256_hash"]) == 64

    # 2. Test /api/v1/analytics/audit-trail/total_revenue
    audit_res = await client.get(
        "/api/v1/analytics/audit-trail/total_revenue",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert audit_res.status_code == 200
    audit_data = audit_res.json()
    assert audit_data["metric_id"] == "total_revenue"
    assert "tier" in audit_data
    assert "sha256_hash" in audit_data
    assert "rules_executed" in audit_data
