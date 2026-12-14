"""Domain Test Suite: Tax Compliance Reports S1a-HKD, S2a-HKD (TT 152/2025/TT-BTC) & 1B VND Threshold (NĐ 141/2026/NĐ-CP)."""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.accounting.constants import INDUSTRY_TAX_RATES
from app.modules.accounting.service import (
    generate_s1a_report,
    generate_s2a_report,
)
from app.modules.analytics.service import current_quarter_period
from app.models import ConsentShare, ConsentStatus, DataSource, Transaction, TransactionCategory, User


@pytest.mark.asyncio
async def test_s1a_export_and_1b_vnd_threshold(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Kiểm tra báo cáo S1a-HKD và ngưỡng doanh thu 1 tỷ VNĐ."""
    now = datetime.now(timezone.utc)
    # Thêm doanh thu tổng 1.2 tỷ VNĐ trải đều 12 tháng (> ngưỡng 1 tỷ NĐ 141/2026/NĐ-CP)
    for i in range(12):
        db_session.add(
            Transaction(
                owner_id=hkd_user.id,
                transaction_date=now - timedelta(days=i * 28),
                amount=100_000_000,
                description=f"Doanh thu tháng {i+1}",
                source=DataSource.INVOICE,
                category=TransactionCategory.REVENUE,
                auto_classified=True,
                trust_score=0.9,
            )
        )
    await db_session.commit()

    report = await generate_s1a_report(db_session, hkd_user, "2026-Q1")
    assert report["form"] == "S1a-HKD"
    assert report["annual_revenue"] == 1_200_000_000
    expected_q1_count = len([
        i for i in range(12)
        if datetime(2026, 1, 1, tzinfo=timezone.utc) <= (now - timedelta(days=i * 28)) <= datetime(2026, 3, 31, 23, 59, 59, tzinfo=timezone.utc)
    ])
    assert len(report["transactions"]) == expected_q1_count
    assert all("2026-01-01" <= item["date"] <= "2026-03-31" for item in report["transactions"])

    # Gọi qua HTTP endpoint GET /api/v1/s1a/export
    res = await client.get("/api/v1/s1a/export?period=2026-Q1", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["annual_revenue"] == 1_200_000_000
    assert data["exceeds_threshold"] is True
    assert data["form"] == "S1a-HKD"


@pytest.mark.asyncio
async def test_s2a_report_and_industry_group_calculations(
    db_session: AsyncSession,
    hkd_user: User,
    tax_user: User,
    client: AsyncClient,
    hkd_token: str,
    tax_token: str,
):
    """Kiểm tra báo cáo S2a-HKD với 4 nhóm ngành và tính thuế theo tỷ lệ chuẩn TT 152/2025/TT-BTC."""
    now = datetime.now(timezone.utc)

    # 1. Kiểm tra bảng tỷ lệ thuế 4 nhóm ngành
    assert "phan_phoi_cung_cap_hang_hoa" in INDUSTRY_TAX_RATES
    assert "dich_vu_xay_dung" in INDUSTRY_TAX_RATES
    assert "san_xuat_van_tai_xay_dung" in INDUSTRY_TAX_RATES
    assert "hoat_dong_kinh_doanh_khac" in INDUSTRY_TAX_RATES

    # 2. Thiết lập nhóm ngành dịch vụ xây dựng (GTGT 5%, TNCN 2%)
    hkd_user.industry_group = "dich_vu_xay_dung"
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=10),
        amount=100_000_000,
        description="Doanh thu dịch vụ ăn uống & nhà hàng",
        source=DataSource.INVOICE,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.9,
        is_anomaly=False,
    )
    db_session.add(tx)
    await db_session.commit()

    # HKD xuất S2a
    res_s2a = await client.get("/api/v1/s2a/export", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_s2a.status_code == 200
    data_s2a = res_s2a.json()
    assert data_s2a["form"] == "S2a-HKD"
    assert data_s2a["industry_group"] == "dich_vu_xay_dung"
    assert data_s2a["estimated_tax"]["tax_gtgt"] == 5_000_000.0  # 5% của 100M
    assert data_s2a["estimated_tax"]["tax_tncn"] == 2_000_000.0  # 2% của 100M

    # 3. Cơ quan Thuế truy cập S2a khi chưa có consent -> 403
    res_tax_no_consent = await client.get(f"/api/v1/tax/s2a/{hkd_user.id}", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_no_consent.status_code == 403

    # 4. HKD cấp consent cho Thuế có quyền s2a: True
    await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": tax_user.email,
            "shared_fields": {"s1a": True, "s2a": True},
            "expires_days": 60,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )

    # Cơ quan Thuế truy cập sau khi có consent -> 200
    res_tax_consent = await client.get(f"/api/v1/tax/s2a/{hkd_user.id}", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_consent.status_code == 200
    assert res_tax_consent.json()["form"] == "S2a-HKD"


@pytest.mark.asyncio
async def test_s2a_missing_industry_group_returns_400(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """HKD chưa khai báo nhóm ngành thuế -> Trả về 400 Bad Request."""
    hkd_user.industry_group = None
    await db_session.commit()

    res = await client.get("/api/v1/s2a/export", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res.status_code == 400
    assert "industry_group" in res.json()["detail"]


@pytest.mark.asyncio
async def test_s2a_consent_scope_rejection(
    db_session: AsyncSession,
    hkd_user: User,
    tax_user: User,
    client: AsyncClient,
    hkd_token: str,
    tax_token: str,
):
    """Consent chỉ cấp cho s1a=True nhưng s2a=False thì Thuế bị chặn 403 khi gọi S2a."""
    now = datetime.now(timezone.utc)
    hkd_user.industry_group = "phan_phoi_cung_cap_hang_hoa"
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=5),
        amount=80_000_000,
        description="Doanh thu bán lẻ",
        source=DataSource.INVOICE,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.9,
    )
    db_session.add(tx)
    await db_session.commit()

    await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": tax_user.email,
            "shared_fields": {"s1a": True, "s2a": False},
            "expires_days": 60,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )

    res = await client.get(f"/api/v1/tax/s2a/{hkd_user.id}", headers={"Authorization": f"Bearer {tax_token}"})
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_tax_officer_workflows_and_deduplication(
    db_session: AsyncSession,
    hkd_user: User,
    tax_user: User,
    client: AsyncClient,
    hkd_token: str,
    tax_token: str,
):
    """Kiểm tra quy trình làm việc của cán bộ thuế và lọc trùng lặp consent đang hoạt động."""
    now = datetime.now(timezone.utc)
    # Thêm 2 consent active trùng lặp để kiểm tra deduplication
    for offset in (2, 1):
        db_session.add(ConsentShare(
            owner_id=hkd_user.id,
            recipient_id=tax_user.id,
            shared_fields={"s1a": True},
            status=ConsentStatus.ACTIVE,
            created_at=now - timedelta(minutes=offset),
            expires_at=now + timedelta(days=30),
        ))
    await db_session.commit()

    # 1. Danh sách báo cáo thuế: Không được trùng lặp dòng HKD
    res_reports = await client.get("/api/v1/tax/reports", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_reports.status_code == 200
    rows = res_reports.json()
    assert [row["owner_id"] for row in rows] == [hkd_user.id]

    # 2. Xem chi tiết tuân thủ thuế
    res_comp = await client.get(f"/api/v1/tax/compliance/{hkd_user.id}", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_comp.status_code == 200
    assert "tax_readiness_score" in res_comp.json()

    # 3. Xem tổng quan dashboard thuế
    res_dash = await client.get("/api/v1/tax/dashboard", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_dash.status_code == 200
    assert "total_transactions" in res_dash.json()


@pytest.mark.asyncio
async def test_export_s2a_with_industry_group_param(
    client: AsyncClient,
    hkd_user: User,
    hkd_token: str,
    db_session: AsyncSession,
):
    """Kiểm tra xuất S2a với tham số industry_group trực tiếp (hỗ trợ cả key tiếng Anh và tiếng Việt)."""
    now = datetime.now(timezone.utc)
    # Thêm 1 giao dịch doanh thu
    tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now,
        amount=200_000_000,
        description="Doanh thu bán lẻ phụ tùng",
        source=DataSource.POS,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.95,
        is_anomaly=False,
    )
    db_session.add(tx)
    await db_session.commit()

    # 1. Gọi với key tiếng Anh: 'distribution' (GTGT 1.0%, TNCN 0.5%)
    res_eng = await client.get(
        "/api/v1/s2a/export?industry_group=distribution",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_eng.status_code == 200
    data_eng = res_eng.json()
    assert data_eng["form"] == "S2a-HKD"
    assert data_eng["estimated_tax"]["tax_gtgt"] == 2_000_000.0  # 1.0% của 200M
    assert data_eng["estimated_tax"]["tax_tncn"] == 1_000_000.0  # 0.5% của 200M

    # 2. Gọi với key F&B: 'services_fb' hoặc 'manufacturing_transport_fb' (GTGT 3.0%, TNCN 1.5% theo TT 40/2021)
    res_fb = await client.get(
        "/api/v1/s2a/export?industry_group=services_fb",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_fb.status_code == 200
    data_fb = res_fb.json()
    assert data_fb["estimated_tax"]["tax_gtgt"] == 6_000_000.0   # 3.0% của 200M
    assert data_fb["estimated_tax"]["tax_tncn"] == 3_000_000.0   # 1.5% của 200M

    # 3. Gọi với key Dịch vụ lưu trú / spa: 'services_lodging' (GTGT 5.0%, TNCN 2.0%)
    res_lodging = await client.get(
        "/api/v1/s2a/export?industry_group=services_lodging",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_lodging.status_code == 200
    data_lodging = res_lodging.json()
    assert data_lodging["estimated_tax"]["tax_gtgt"] == 10_000_000.0  # 5.0% của 200M
    assert data_lodging["estimated_tax"]["tax_tncn"] == 4_000_000.0   # 2.0% của 200M

    # 4. Gọi với nhóm ngành không hợp lệ -> 400 Bad Request
    res_invalid = await client.get(
        "/api/v1/s2a/export?industry_group=unknown_industry",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_invalid.status_code == 400


@pytest.mark.asyncio
async def test_personal_transfer_zero_tax_impact(
    db_session: AsyncSession,
    hkd_user: User,
    client: AsyncClient,
    hkd_token: str,
):
    """Kiểm tra nguyên tắc bảo vệ thuế: Tiền chuyển khoản cá nhân (personal_transfer)
    tuyệt đối KHÔNG bị tính vào doanh thu chịu thuế trong Mẫu S1a và S2a.
    """
    now = datetime.now(timezone.utc)
    # Nạp 1 giao dịch doanh thu bán hàng thực tế: 50.000.000 VNĐ
    tx_rev = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=2),
        amount=50_000_000,
        description="Khách hàng thanh toán đơn hàng #101",
        source=DataSource.POS,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.95,
        is_anomaly=False,
    )
    # Nạp 1 giao dịch người nhà chuyển khoản cá nhân: 500.000.000 VNĐ
    tx_personal = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now - timedelta(days=1),
        amount=500_000_000,
        description="Người thân chuyển tiền sinh hoạt cá nhân",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.TRANSFER,  # Phân loại TRANSFER / personal_transfer
        auto_classified=True,
        trust_score=0.90,
        is_anomaly=False,
    )
    db_session.add_all([tx_rev, tx_personal])
    await db_session.commit()

    # 1. Kiểm tra S1a-HKD: Doanh thu ghi nhận chỉ đúng 50 triệu, không bao gồm 500 triệu
    current_q = current_quarter_period(now)
    s1a = await generate_s1a_report(db_session, hkd_user, current_q)
    assert s1a["annual_revenue"] == 50_000_000
    # Chỉ có 1 giao dịch doanh thu trong danh mục
    revenue_tx_ids = [item["description"] for item in s1a["transactions"]]
    assert "Khách hàng thanh toán đơn hàng #101" in revenue_tx_ids
    assert "Người thân chuyển tiền sinh hoạt cá nhân" not in revenue_tx_ids

    # 2. Kiểm tra S2a-HKD: Thuế tính trên 50 triệu (nhóm F&B 4.5% = 2.250.000đ) đúng kỳ phát sinh
    s2a = await generate_s2a_report(db_session, hkd_user, current_q, industry_group="services_fb")
    assert s2a["period_revenue"] == 50_000_000
    assert s2a["total_revenue"] == 50_000_000
    assert s2a["annual_revenue"] == 50_000_000
    assert s2a["estimated_tax"]["tax_gtgt"] == 1_500_000.0   # 3.0% của 50M
    assert s2a["estimated_tax"]["tax_tncn"] == 750_000.0     # 1.5% của 50M
    assert s2a["estimated_tax"]["total_tax"] == 2_250_000.0
    assert len(s2a["transactions"]) == 1

    # 3. Endpoint HTTP S2a với kỳ hiện tại
    res = await client.get(f"/api/v1/s2a/export?period={current_q}&industry_group=services_fb", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["period_revenue"] == 50_000_000
    assert data["annual_revenue"] == 50_000_000
    assert data["estimated_tax"]["total_tax"] == 2_250_000.0

    # 4. Kiểm tra kỳ khác không có giao dịch: period_revenue = 0 nhưng annual_revenue vẫn bảo toàn
    # Chọn một kỳ khác kỳ hiện tại (ví dụ nếu current_q là Q3 thì chọn Q1)
    other_q = "2026-Q1" if "Q1" not in current_q else "2026-Q2"
    s2a_other = await generate_s2a_report(db_session, hkd_user, other_q, industry_group="services_fb")
    assert s2a_other["period_revenue"] == 0
    assert s2a_other["estimated_tax"]["total_tax"] == 0
    assert s2a_other["annual_revenue"] == 50_000_000
    assert len(s2a_other["transactions"]) == 0


@pytest.mark.asyncio
async def test_invalid_period_error_handling(
    db_session: AsyncSession,
    hkd_user: User,
    tax_user: User,
    client: AsyncClient,
    hkd_token: str,
    tax_token: str,
):
    """Kiểm tra xử lý lỗi HTTP 400 khi period không hợp lệ ở các endpoints S1a, S2a, Tax."""
    hkd_user.industry_group = "dich_vu_xay_dung"
    await db_session.commit()

    # 1. /s1a/export với period không hợp lệ -> HTTP 400
    res_s1a = await client.get("/api/v1/s1a/export?period=invalid-period", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_s1a.status_code == 400
    assert "không hợp lệ" in res_s1a.json()["detail"]

    # 2. /s2a/export với period không hợp lệ -> HTTP 400
    res_s2a = await client.get("/api/v1/s2a/export?period=invalid-period", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_s2a.status_code == 400
    assert "không hợp lệ" in res_s2a.json()["detail"]

    # Tạo consent cho tax_user để test tax endpoints
    consent = ConsentShare(
        owner_id=hkd_user.id,
        recipient_id=tax_user.id,
        status=ConsentStatus.ACTIVE,
        shared_fields={"s1a": True, "s2a": True},
        expires_at=datetime.now(timezone.utc) + timedelta(days=30),
    )
    db_session.add(consent)
    await db_session.commit()

    # 3. /tax/reports với period không hợp lệ -> HTTP 400
    res_tax_reports = await client.get("/api/v1/tax/reports?period=invalid-period", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_reports.status_code == 400
    assert "không hợp lệ" in res_tax_reports.json()["detail"]

    # 4. /tax/s2a/{owner_id} với period không hợp lệ -> HTTP 400
    res_tax_s2a = await client.get(f"/api/v1/tax/s2a/{hkd_user.id}?period=invalid-period", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_s2a.status_code == 400
    assert "không hợp lệ" in res_tax_s2a.json()["detail"]

    # 5. /tax/compliance/{owner_id} với period không hợp lệ -> HTTP 400
    res_tax_comp_invalid = await client.get(
        f"/api/v1/tax/compliance/{hkd_user.id}?period=invalid-period",
        headers={"Authorization": f"Bearer {tax_token}"},
    )
    assert res_tax_comp_invalid.status_code == 400
    assert "không hợp lệ" in res_tax_comp_invalid.json()["detail"]

    # 6. /tax/compliance/{owner_id} với period hợp lệ -> HTTP 200
    res_tax_comp_valid = await client.get(
        f"/api/v1/tax/compliance/{hkd_user.id}?period=2026-Q3",
        headers={"Authorization": f"Bearer {tax_token}"},
    )
    assert res_tax_comp_valid.status_code == 200
    data_valid = res_tax_comp_valid.json()
    assert "reconciliation" in data_valid
    assert "total_revenue" in data_valid["reconciliation"]




