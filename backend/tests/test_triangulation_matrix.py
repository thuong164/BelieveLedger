"""Domain Test Suite: 3-Way Triangulation Matrix (Bank, POS, Invoice), Cash Capture & Revenue Inflation."""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DataSource, Transaction, TransactionCategory, User
from app.modules.analytics.service import compute_per_metric_trust, triangulation_matrix


@pytest.mark.asyncio
async def test_triangulation_3way_matching(db_session: AsyncSession, hkd_user: User):
    """Đối soát tam giác 3 nguồn: POS, Sao kê Ngân hàng (độ trễ T+3) và Hóa đơn điện tử."""
    now = datetime.now(timezone.utc)

    # 1. Giao dịch POS
    for i in range(5):
        db_session.add(
            Transaction(
                owner_id=hkd_user.id,
                transaction_date=now - timedelta(days=20 - i * 3),
                amount=10_000_000.0,
                description=f"POS Bán lẻ #{i+1}",
                source=DataSource.POS,
                category=TransactionCategory.REVENUE,
                trust_score=0.75,
            )
        )

    # 2. Tiền về ngân hàng sau 3 ngày
    for i in range(5):
        db_session.add(
            Transaction(
                owner_id=hkd_user.id,
                transaction_date=now - timedelta(days=20 - i * 3 - 3),
                amount=10_000_000.0,
                description=f"Quyết toán POS Bank #{i+1}",
                source=DataSource.BANK_STATEMENT,
                category=TransactionCategory.REVENUE,
                trust_score=0.95,
            )
        )

    # 3. Hóa đơn XML
    for i in range(3):
        db_session.add(
            Transaction(
                owner_id=hkd_user.id,
                transaction_date=now - timedelta(days=15 - i * 4),
                amount=15_000_000.0,
                description=f"Hóa đơn điện tử GTGT #{i+1}",
                source=DataSource.INVOICE,
                category=TransactionCategory.REVENUE,
                trust_score=0.95,
            )
        )

    await db_session.commit()

    matrix = await triangulation_matrix(db_session, hkd_user.id, window_days=5)

    assert matrix["bank_inflow"] == 50_000_000.0
    assert matrix["pos_sales"] == 50_000_000.0
    assert matrix["tax_invoices"] == 45_000_000.0
    assert matrix["cash_capture_ratio"] == 1.0
    assert matrix["timing_lag_buffer_days"] == 5
    assert matrix["tamper_status"] == "CLEAN"


@pytest.mark.asyncio
async def test_triangulation_cash_capture_leakage(db_session: AsyncSession, hkd_user: User):
    """Doanh thu POS cao nhưng nạp tiền vào ngân hàng rất ít -> Cắm cờ rò rỉ dòng tiền mặt (CASH_CAPTURE_LEAKAGE)."""
    now = datetime.now(timezone.utc)
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=10),
            amount=100_000_000.0,
            description="Doanh thu tiền mặt POS",
            source=DataSource.POS,
            category=TransactionCategory.REVENUE,
            trust_score=0.70,
        )
    )
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=5),
            amount=5_000_000.0,
            description="Nộp tiền mặt vào tài khoản",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.REVENUE,
            trust_score=0.95,
        )
    )
    await db_session.commit()

    matrix = await triangulation_matrix(db_session, hkd_user.id)
    assert matrix["cash_capture_ratio"] == 0.05
    assert "CASH_CAPTURE_LEAKAGE" in matrix["flags"]


@pytest.mark.asyncio
async def test_triangulation_csv_revenue_inflation(db_session: AsyncSession, hkd_user: User):
    """Nạp file CSV tự lập nâng khống doanh thu -> Cắm cờ REVENUE_INFLATION_ANOMALY và hạ điểm tín nhiệm."""
    now = datetime.now(timezone.utc)

    # Mỏ neo thực tế từ ngân hàng
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=20),
            amount=100_000_000.0,
            description="Doanh thu thực tế qua ngân hàng",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.REVENUE,
            trust_score=0.95,
        )
    )

    # Doanh thu tự khai báo trong CSV cao bất thường (200M so với 100M mỏ neo ngân hàng)
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=10),
            amount=200_000_000.0,
            description="Doanh thu sổ tay CSV tự khai báo (thổi phồng)",
            source=DataSource.MANUAL,
            category=TransactionCategory.REVENUE,
            trust_score=0.50,
        )
    )
    await db_session.commit()

    matrix = await triangulation_matrix(db_session, hkd_user.id)
    assert matrix["tamper_status"] == "INFLATED"
    assert "REVENUE_INFLATION_ANOMALY" in matrix["flags"]

    trust_res = await compute_per_metric_trust(db_session, hkd_user.id)
    assert trust_res["bank_grade_eligible"] is False
    assert trust_res["overall_trust_tier"] == "Tier 3"


@pytest.mark.asyncio
async def test_triangulation_api_endpoint(client: AsyncClient, hkd_token: str):
    """Kiểm tra endpoint GET /api/v1/analytics/triangulation-matrix."""
    res = await client.get(
        "/api/v1/analytics/triangulation-matrix",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "bank_inflow" in data
    assert "pos_sales" in data
    assert "tax_invoices" in data
    assert "cash_capture_ratio" in data
    assert "tamper_status" in data


@pytest.mark.asyncio
async def test_triangulation_ecommerce_platform_fee_deduction(db_session: AsyncSession, hkd_user: User):
    """Đối soát sàn TMĐT Shopee tự động bù trừ 10% phí sàn khi so khớp với ngân hàng."""
    now = datetime.now(timezone.utc)

    # Đơn hàng Shopee: 10.000.000 đ
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=5),
            amount=10_000_000.0,
            description="Shopee Mall Doanh thu Đơn hàng #SP889",
            source=DataSource.ECOMMERCE,
            category=TransactionCategory.REVENUE,
            trust_score=0.80,
        )
    )

    # Tiền thực tế Shopee chuyển vào ngân hàng sau khi trừ 10% phí: 9.000.000 đ
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=3),
            amount=9_000_000.0,
            description="ShopeePay Settlement Payout",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.REVENUE,
            trust_score=0.95,
        )
    )
    await db_session.commit()

    matrix = await triangulation_matrix(db_session, hkd_user.id, window_days=5)

    # Nhờ cơ chế bù trừ phí sàn 10%, giao dịch khớp thành công qua gom lô chu kỳ TMĐT
    assert matrix["details"]["batch_reconciled_amount"] == 10_000_000.0
    assert matrix["reconciled_volume_pct"] == 100.0
    assert matrix["tamper_status"] == "CLEAN"


@pytest.mark.asyncio
async def test_triangulation_prevents_double_counting_fraud(db_session: AsyncSession, hkd_user: User):
    """Chống gian lận: đơn TMĐT 10M (ngân hàng 9M) và POS giả 10M (không có ngân hàng) phải đạt 50% đối soát."""
    now = datetime.now(timezone.utc)

    # 1. Đơn Shopee thật 10M
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=4),
            amount=10_000_000.0,
            description="Shopee Order #REAL123",
            source=DataSource.ECOMMERCE,
            category=TransactionCategory.REVENUE,
            trust_score=0.80,
        )
    )
    # 2. Đơn POS giả mạo 10M (không có tiền ngân hàng tương ứng)
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=4),
            amount=10_000_000.0,
            description="POS Fake Bill #FAKE456",
            source=DataSource.POS,
            category=TransactionCategory.REVENUE,
            trust_score=0.50,
        )
    )
    # 3. Tiền ngân hàng thật về từ Shopee sau trừ 10% phí sàn: 9M
    db_session.add(
        Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=2),
            amount=9_000_000.0,
            description="ShopeePay Payout #REAL123",
            source=DataSource.BANK_STATEMENT,
            category=TransactionCategory.REVENUE,
            trust_score=0.95,
        )
    )
    await db_session.commit()

    matrix = await triangulation_matrix(db_session, hkd_user.id, window_days=5)

    # Tổng mục tiêu đối soát = 10M (Shopee) + 10M (POS) = 20M
    # Khớp thật: 10M (Shopee qua batch). POS không có tiền ngân hàng nên không khớp.
    # Tỷ lệ đối soát phải là 50%, không bị double-counting thành 100%
    assert matrix["details"]["single_reconciled_amount"] == 0.0
    assert matrix["details"]["batch_reconciled_amount"] == 10_000_000.0
    assert matrix["reconciled_volume_pct"] == 50.0

