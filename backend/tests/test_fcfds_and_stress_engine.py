"""Domain Test Suite: FCFDS Repayment Capacity, 4 Economic Regions, Circuit Breaker & Stress Engine."""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.analytics.service import compute_stress_test
from app.modules.credit.constants import (
    DEFAULT_LIVING_ALLOWANCE,
    MINIMUM_LIVING_ALLOWANCE_BY_REGION,
)
from app.modules.credit.service import (
    compute_fcfds_repayment_capacity,
    enrich_indicators_with_fcfds,
    parse_economic_region,
)
from app.models import DataSource, Transaction, TransactionCategory, User


def test_circuit_breaker_hard_lock_on_negative_cash_flow():
    """Quy tắc an toàn mạch ngắt: NCF <= 0 bắt buộc phải khóa RC = 0 và Hạn mức = 0."""
    res_negative = compute_fcfds_repayment_capacity(
        revenue=50_000_000.0,
        expense=60_000_000.0,
        months_count=1,
        cv_revenue=0.10,
        region=1,
    )
    assert res_negative["circuit_breaker_triggered"] is True
    assert res_negative["fcfds"] == 0.0
    assert res_negative["repayment_capacity"] == 0.0
    assert res_negative["safe_credit_limit"] == 0.0
    assert "NCF <= 0" in res_negative["circuit_breaker_reason"]

    # Doanh thu hòa vốn (NCF == 0) cũng phải kích hoạt chốt an toàn
    res_zero = compute_fcfds_repayment_capacity(
        revenue=50_000_000.0,
        expense=50_000_000.0,
        months_count=1,
    )
    assert res_zero["circuit_breaker_triggered"] is True
    assert res_zero["fcfds"] == 0.0
    assert res_zero["repayment_capacity"] == 0.0
    assert res_zero["safe_credit_limit"] == 0.0


def test_circuit_breaker_when_ncf_below_family_allowance():
    """NCF dương nhưng nhỏ hơn chi phí sinh hoạt gia đình tối thiểu (5.5M Vùng 1) -> Khóa tín dụng."""
    res = compute_fcfds_repayment_capacity(
        revenue=24_000_000.0,
        expense=20_000_000.0,  # Lãi 4 triệu < 5.5 triệu
        months_count=1,
        region=1,
    )
    assert res["circuit_breaker_triggered"] is True
    assert res["fcfds"] == 0.0
    assert res["repayment_capacity"] == 0.0
    assert res["safe_credit_limit"] == 0.0
    assert "sinh hoạt gia đình" in res["circuit_breaker_reason"]


def test_fcfds_regional_economic_allowance():
    """Hệ thống khấu trừ theo 4 vùng kinh tế."""
    revenue = 30_000_000.0
    expense = 15_000_000.0

    # Vùng 1: 5.5M -> FCFDS = 9.5M
    res_v1 = compute_fcfds_repayment_capacity(revenue, expense, region=1, cv_revenue=0.0)
    assert res_v1["family_living_allowance"] == 5_500_000.0
    assert res_v1["fcfds"] == 9_500_000.0
    assert res_v1["circuit_breaker_triggered"] is False

    # Vùng 2: 4.8M -> FCFDS = 10.2M
    res_v2 = compute_fcfds_repayment_capacity(revenue, expense, region=2, cv_revenue=0.0)
    assert res_v2["family_living_allowance"] == 4_800_000.0
    assert res_v2["fcfds"] == 10_200_000.0

    # Vùng 3: 4.2M -> FCFDS = 10.8M
    res_v3 = compute_fcfds_repayment_capacity(revenue, expense, region=3, cv_revenue=0.0)
    assert res_v3["family_living_allowance"] == 4_200_000.0
    assert res_v3["fcfds"] == 10_800_000.0

    # Vùng 4: 3.8M -> FCFDS = 11.2M
    res_v4 = compute_fcfds_repayment_capacity(revenue, expense, region=4, cv_revenue=0.0)
    assert res_v4["family_living_allowance"] == 3_800_000.0
    assert res_v4["fcfds"] == 11_200_000.0


def test_seasonal_haircut_bounds():
    """Hệ số dự phòng mùa vụ (Seasonal Haircut) phải nằm trong dải [15%, 40%]."""
    revenue = 40_000_000.0
    expense = 20_000_000.0

    # CV rất thấp (0.02) -> áp dụng sàn 15%
    res_low = compute_fcfds_repayment_capacity(revenue, expense, cv_revenue=0.02)
    assert res_low["seasonal_haircut"] == 0.15

    # CV trung bình (0.28) -> Haircut = 0.28
    res_mid = compute_fcfds_repayment_capacity(revenue, expense, cv_revenue=0.28)
    assert res_mid["seasonal_haircut"] == 0.28

    # CV cực lớn (0.75) -> áp dụng trần 40%
    res_high = compute_fcfds_repayment_capacity(revenue, expense, cv_revenue=0.75)
    assert res_high["seasonal_haircut"] == 0.40


def test_enrich_indicators_with_fcfds_reason_codes():
    """Kiểm tra tích hợp PR-06 và AR-07 vào pillar liquidity."""
    base_indicators = {
        "liquidity": {
            "score": 75.0,
            "reason_codes": ["R2", "PR-01"],
            "reason_details": [],
        }
    }

    # FCFDS dương -> Thêm PR-06
    fcfds_pos = {"fcfds": 15_000_000.0, "circuit_breaker_triggered": False}
    ind_pos = enrich_indicators_with_fcfds(base_indicators, fcfds_pos)
    assert "PR-06" in ind_pos["liquidity"]["reason_codes"]
    assert "AR-07" not in ind_pos["liquidity"]["reason_codes"]

    # Mạch ngắt kích hoạt -> Thêm AR-07
    fcfds_locked = {"fcfds": 0.0, "circuit_breaker_triggered": True}
    ind_locked = enrich_indicators_with_fcfds(base_indicators, fcfds_locked)
    assert "AR-07" in ind_locked["liquidity"]["reason_codes"]


@pytest.mark.asyncio
async def test_passport_stress_test_scenarios(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Mô phỏng stress test 3 kịch bản sốc doanh thu (-10%, -20%, -30%)."""
    now = datetime.now(timezone.utc)
    db_session.add(Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=30),
        amount=100_000_000,
        description="Doanh thu bán sỉ",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.8,
    ))
    db_session.add(Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=20),
        amount=60_000_000,
        description="Chi phí nhập hàng",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.EXPENSE,
        auto_classified=True,
        trust_score=0.8,
    ))
    await db_session.commit()

    res = await client.get("/api/v1/passport/stress-test", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res.status_code == 200
    data = res.json()
    scenarios = data["scenarios"]

    assert "-10" in scenarios
    assert "-20" in scenarios
    assert "-30" in scenarios

    # Tính đơn điệu: -10% > -20% > -30%
    assert scenarios["-10"]["monthly_repayment_capacity"] > scenarios["-20"]["monthly_repayment_capacity"]
    assert scenarios["-20"]["monthly_repayment_capacity"] > scenarios["-30"]["monthly_repayment_capacity"]
