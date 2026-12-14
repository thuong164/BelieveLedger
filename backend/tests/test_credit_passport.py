"""Domain Test Suite: Credit Passport Generation, 5 Financial Health Pillars & Trust Tiers."""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.analytics.service import (
    check_cash_alerts,
    compute_financial_health,
    compute_trust_score,
)
from app.modules.credit.service import (
    enrich_passport_from_db,
    generate_passport,
)
from app.models import DataSource, Transaction, TransactionCategory, User


@pytest.mark.asyncio
async def test_5_indicators_and_reason_codes_calculation(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Tính toán 5 chỉ số tài chính, mã lý do chuẩn hóa và xuất Credit Passport."""
    now = datetime.now(timezone.utc)
    month_dates = []
    cur_year, cur_month = now.year, now.month
    for i in range(6, 0, -1):
        m = cur_month - i
        y = cur_year
        while m <= 0:
            m += 12
            y -= 1
        month_dates.append((
            datetime(y, m, 10, 12, 0, tzinfo=timezone.utc),
            datetime(y, m, 20, 12, 0, tzinfo=timezone.utc),
        ))

    txs = [
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[0][0], amount=50_000_000, description="Doanh thu M1", source=DataSource.BANK_STATEMENT, category=TransactionCategory.REVENUE, auto_classified=True, trust_score=0.8),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[1][0], amount=52_000_000, description="Doanh thu M2", source=DataSource.INVOICE, category=TransactionCategory.REVENUE, auto_classified=True, trust_score=0.9),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[2][0], amount=55_000_000, description="Doanh thu M3", source=DataSource.POS, category=TransactionCategory.REVENUE, auto_classified=True, trust_score=0.9),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[3][0], amount=54_000_000, description="Doanh thu M4", source=DataSource.ECOMMERCE, category=TransactionCategory.REVENUE, auto_classified=True, trust_score=0.85),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[4][0], amount=58_000_000, description="Doanh thu M5", source=DataSource.INVOICE, category=TransactionCategory.REVENUE, auto_classified=True, trust_score=0.9),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[5][0], amount=60_000_000, description="Doanh thu M6", source=DataSource.BANK_STATEMENT, category=TransactionCategory.REVENUE, auto_classified=True, trust_score=0.8),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[0][1], amount=30_000_000, description="Chi phí M1", source=DataSource.BANK_STATEMENT, category=TransactionCategory.EXPENSE, auto_classified=True, trust_score=0.8),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[1][1], amount=32_000_000, description="Chi phí M2", source=DataSource.INVOICE, category=TransactionCategory.EXPENSE, auto_classified=True, trust_score=0.9),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[2][1], amount=31_000_000, description="Chi phí M3", source=DataSource.POS, category=TransactionCategory.EXPENSE, auto_classified=True, trust_score=0.9),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[3][1], amount=33_000_000, description="Chi phí M4", source=DataSource.ECOMMERCE, category=TransactionCategory.EXPENSE, auto_classified=True, trust_score=0.85),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[4][1], amount=34_000_000, description="Chi phí M5", source=DataSource.INVOICE, category=TransactionCategory.EXPENSE, auto_classified=True, trust_score=0.9),
        Transaction(owner_id=hkd_user.id, transaction_date=month_dates[5][1], amount=35_000_000, description="Chi phí M6", source=DataSource.BANK_STATEMENT, category=TransactionCategory.EXPENSE, auto_classified=True, trust_score=0.8),
    ]
    for t in txs:
        db_session.add(t)
    await db_session.commit()

    health = await compute_financial_health(db_session, hkd_user.id)
    assert health["has_data"] is True
    assert health["score"] > 0
    indicators = health["indicators"]

    for pillar in ("revenue_stability", "liquidity", "business_efficiency", "financial_discipline", "data_quality"):
        assert pillar in indicators
        assert 0 <= indicators[pillar]["score"] <= 100
        assert isinstance(indicators[pillar]["reason_codes"], list)
        assert "provenance" in indicators[pillar]

    # Kiểm tra POST /passport/generate và GET /passport/latest
    res_gen = await client.post("/api/v1/passport/generate", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_gen.status_code == 200
    p_data = res_gen.json()
    assert p_data["passport_code"].startswith("SP-")
    assert "indicators" in p_data

    res_latest = await client.get("/api/v1/passport/latest", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_latest.status_code == 200
    assert res_latest.json()["passport_code"] == p_data["passport_code"]


@pytest.mark.asyncio
async def test_data_trust_tiers_and_bank_grade_eligibility(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Xác thực phân tầng dữ liệu Tier 1-3 và điều kiện đủ chuẩn thẩm định ngân hàng."""
    now = datetime.now(timezone.utc)
    db_session.add(Transaction(
        owner_id=hkd_user.id,
        transaction_date=now,
        amount=60_000_000,
        description="Hóa đơn điện tử GTGT",
        source=DataSource.INVOICE,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.9,
    ))
    db_session.add(Transaction(
        owner_id=hkd_user.id,
        transaction_date=now,
        amount=40_000_000,
        description="Sao kê tài khoản ngân hàng CSV",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.8,
    ))
    await db_session.commit()

    trust = await compute_trust_score(db_session, hkd_user.id)
    assert trust["has_data"] is True
    assert "tier_breakdown" in trust
    assert len(trust["tier_breakdown"]) == 3
    assert trust["bank_grade_eligible"] is True  # 60M / 100M = 60% >= 50% Tier 2

    # HTTP endpoint GET /api/v1/analytics/trust
    res = await client.get("/api/v1/analytics/trust", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res.status_code == 200
    assert res.json()["bank_grade_eligible"] is True


@pytest.mark.asyncio
async def test_enrich_passport_and_cash_alerts(
    db_session: AsyncSession,
    hkd_user: User,
):
    """Kiểm tra làm giàu dữ liệu Passport từ cơ sở dữ liệu và cảnh báo dòng tiền."""
    now = datetime.now(timezone.utc)
    for i in range(6):
        db_session.add(
            Transaction(
                owner_id=hkd_user.id,
                transaction_date=now - timedelta(days=i * 5),
                amount=20_000_000 if i % 2 == 0 else -8_000_000,
                description=f"Giao dịch đối soát {i}",
                source=DataSource.BANK_STATEMENT,
                category=TransactionCategory.REVENUE if i % 2 == 0 else TransactionCategory.EXPENSE,
                auto_classified=True,
                trust_score=0.85,
            )
        )
    await db_session.commit()

    passport = await generate_passport(db_session, hkd_user)
    enriched = await enrich_passport_from_db(db_session, passport)
    assert enriched["passport_code"] == passport.passport_code
    assert "indicators" in enriched

    alerts = await check_cash_alerts(db_session, hkd_user.id, threshold=999_999_999)
    assert isinstance(alerts, list)


@pytest.mark.asyncio
async def test_analytics_and_forecast_endpoints(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Kiểm tra các endpoint phân tích tài chính dòng tiền, doanh thu, dự báo và ước tính trả nợ."""
    now = datetime.now(timezone.utc)
    for i in range(10):
        db_session.add(Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=10 - i),
            amount=5_000_000,
            description=f"Doanh thu ngày {i+1}",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.REVENUE,
            auto_classified=True,
            trust_score=0.8,
        ))
        db_session.add(Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=10 - i),
            amount=2_000_000,
            description=f"Chi phí ngày {i+1}",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.EXPENSE,
            auto_classified=True,
            trust_score=0.8,
        ))
    await db_session.commit()

    # Cash flow summary
    res_cf = await client.get("/api/v1/analytics/cash-flow?days=30", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_cf.status_code == 200
    assert res_cf.json()["total_revenue"] == 50_000_000
    assert res_cf.json()["total_expense"] == 20_000_000

    # Forecast
    res_fc = await client.get("/api/v1/analytics/forecast?horizon=14", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_fc.status_code == 200
    assert len(res_fc.json()["forecast"]) == 14

    # Repayment estimate
    res_rep = await client.get("/api/v1/passport/repayment-estimate", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_rep.status_code == 200
    assert res_rep.json()["monthly_repayment_capacity"] > 0

