from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from jose import jwt
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.tax.service import _apply_k_anonymity, tax_compliance_report
from app.core.security import create_access_token, hash_password
from app.core.config import settings
from app.models import (
    ConsentShare,
    ConsentStatus,
    DataSource,
    Document,
    DocumentStatus,
    Transaction,
    TransactionCategory,
    User,
    UserRole,
)

from tests.helpers import ensure_bank_org


# ══════════════════════════════════════════════════════════════════════════════
# 1. PRIVILEGE ESCALATION & REGISTRATION TAMPERING SUITE (OWASP A01)
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.asyncio
async def test_registration_privilege_escalation_adversarial(client: AsyncClient):
    """Thử nghiệm tấn công leo thang đặc quyền (Privilege Escalation) qua POST /auth/register."""
    forbidden_roles = [
        "admin", "ADMIN", "Admin",
        "bank", "BANK", "Bank",
        "tax", "TAX", "Tax",
        "root", "superuser", "system",
        "hkd_admin", "admin'--", "bank' OR '1'='1",
    ]

    for role_payload in forbidden_roles:
        clean_role = role_payload.replace(" ", "_").replace("'", "").replace(";", "").replace("-", "")
        res = await client.post(
            "/api/v1/auth/register",
            json={
                "email": f"attacker_{clean_role}@believeledger.vn",
                "password": "StrongPassword123!",
                "full_name": f"Attacker {role_payload}",
                "role": role_payload,
                "business_name": "Attacker Business",
            },
        )
        assert res.status_code == 403, (
            f"Lỗi bảo mật: Cho phép đăng ký với role '{role_payload}' (status {res.status_code})"
        )
        assert "chỉ áp dụng cho tài khoản Hộ kinh doanh" in res.json()["detail"]


@pytest.mark.asyncio
async def test_hkd_token_cannot_access_privileged_portals(client: AsyncClient, hkd_token: str):
    """Xác thực token của Hộ kinh doanh không thể truy cập các endpoint đặc quyền của Bank, Tax, Admin."""
    privileged_endpoints = [
        # Admin endpoints
        ("GET", "/api/v1/admin/audit-logs"),
        ("GET", "/api/v1/admin/stats"),
        # Bank endpoints
        ("GET", "/api/v1/bank/profiles"),
        ("GET", "/api/v1/bank/data-requests"),
        ("GET", "/api/v1/bank/passport/1"),
        ("GET", "/api/v1/bank/export/1"),
        # Tax endpoints
        ("GET", "/api/v1/tax/reports"),
        ("GET", "/api/v1/tax/compliance/1"),
        ("GET", "/api/v1/tax/dashboard"),
        ("GET", "/api/v1/tax/anonymous-report"),
    ]

    for method, path in privileged_endpoints:
        if method == "GET":
            res = await client.get(path, headers={"Authorization": f"Bearer {hkd_token}"})
        elif method == "POST":
            res = await client.post(path, json={}, headers={"Authorization": f"Bearer {hkd_token}"})
        
        assert res.status_code == 403, (
            f"Lỗ hổng RBAC: HKD có thể truy cập {method} {path} với status {res.status_code}"
        )


@pytest.mark.asyncio
async def test_forged_and_tampered_jwt_tokens(client: AsyncClient):
    """Thử nghiệm tấn công giả mạo token JWT (Invalid signature, none algorithm, expired)."""
    # 1. Token ký bằng key giả (Tampered key)
    fake_token = jwt.encode({"sub": "1", "role": "admin", "exp": datetime.now(timezone.utc) + timedelta(hours=1)}, "fake-secret-key-12345", algorithm="HS256")
    res_fake = await client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {fake_token}"})
    assert res_fake.status_code == 401

    # 2. Token không có header Authorization
    res_no_auth = await client.get("/api/v1/admin/stats")
    assert res_no_auth.status_code == 401

    # 3. Token định dạng rác (Malformed token)
    res_malformed = await client.get("/api/v1/admin/stats", headers={"Authorization": "Bearer not-a-jwt-token"})
    assert res_malformed.status_code == 401

    # 4. Token hết hạn (Expired token)
    expired_token = jwt.encode(
        {"sub": "1", "role": "admin", "exp": datetime.now(timezone.utc) - timedelta(hours=2)},
        settings.jwt_secret_key,
        algorithm=settings.algorithm,
    )
    res_expired = await client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {expired_token}"})
    assert res_expired.status_code == 401


# ══════════════════════════════════════════════════════════════════════════════
# 2. CONSENT LIFECYCLE, EXPIRATION & REVOCATION ADVERSARIAL BYPASS SUITE
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.asyncio
async def test_cross_bank_and_unauthorized_consent_isolation(
    db_session: AsyncSession,
    hkd_user: User,
    bank_user: User,
    client: AsyncClient,
    hkd_token: str,
    bank_token: str,
):
    """Thử nghiệm tấn công truy cập chéo giữa các Ngân hàng khi chưa có hoặc đã hết hạn Consent."""
    # Tạo Bank thứ 2 (Attacker Bank)
    bank_attacker = User(
        email="attacker_bank@techcombank.vn",
        hashed_password=hash_password("pw123"),
        full_name="Attacker Bank Officer",
        role=UserRole.BANK,
        business_name="Techcombank",
    )
    db_session.add(bank_attacker)
    await db_session.flush()
    await ensure_bank_org(
        db_session,
        bank_attacker,
        code="TCB",
        name="Techcombank",
        contact_email="attacker_bank@techcombank.vn",
    )
    await db_session.commit()
    await db_session.refresh(bank_attacker)

    attacker_bank_token = create_access_token({"sub": str(bank_attacker.id), "role": bank_attacker.role.value})

    # Tạo Passport cho HKD
    await client.post("/api/v1/passport/generate", headers={"Authorization": f"Bearer {hkd_token}"})

    # 1. Attacker Bank cố tình xem passport và export của HKD khi chưa được cấp Consent
    res_unauth_pass = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {attacker_bank_token}"})
    assert res_unauth_pass.status_code == 403
    assert "Không có consent đang hiệu lực" in res_unauth_pass.json()["detail"]

    res_unauth_exp = await client.get(f"/api/v1/bank/export/{hkd_user.id}", headers={"Authorization": f"Bearer {attacker_bank_token}"})
    assert res_unauth_exp.status_code == 403

    res_attacker_profiles = await client.get("/api/v1/bank/profiles", headers={"Authorization": f"Bearer {attacker_bank_token}"})
    assert res_attacker_profiles.status_code == 200
    assert len(res_attacker_profiles.json()) == 0

    # 2. HKD cấp consent cho Bank 1 (Legitimate Bank)
    share_res = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True, "health_score": True, "trust_score": True, "cash_flow": True},
            "expires_days": 30,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share_res.status_code == 200
    consent_id = share_res.json()["id"]

    # Bank 1 hợp lệ xem được
    res_legit = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert res_legit.status_code == 200

    # Attacker Bank 2 VẪN BỊ CHẶN 403 (Cross-tenant isolation)
    res_attacker_blocked = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {attacker_bank_token}"})
    assert res_attacker_blocked.status_code == 403

    # 3. HKD Thu hồi Consent (REVOCATION TEST)
    revoke_res = await client.post(f"/api/v1/consent/{consent_id}/revoke", headers={"Authorization": f"Bearer {hkd_token}"})
    assert revoke_res.status_code == 200
    assert revoke_res.json()["status"] == "REVOKED"

    # Ngay lập tức Bank 1 bị chặn 403
    res_legit_after_revoke = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert res_legit_after_revoke.status_code == 403

    res_bank_profiles_after_revoke = await client.get("/api/v1/bank/profiles", headers={"Authorization": f"Bearer {bank_token}"})
    assert len(res_bank_profiles_after_revoke.json()) == 0


@pytest.mark.asyncio
async def test_tax_consent_expiration_and_anomaly_leakage_prevention(
    db_session: AsyncSession,
    hkd_user: User,
    tax_user: User,
    client: AsyncClient,
    hkd_token: str,
    tax_token: str,
):
    """Kiểm tra ngăn chặn rò rỉ giao dịch bất thường (anomalies) tới cơ quan thuế khi consent hết hạn hoặc bị thu hồi."""
    # Thêm 2 giao dịch bất thường cho HKD
    tx1 = Transaction(
        owner_id=hkd_user.id,
        transaction_date=datetime.now(timezone.utc),
        amount=1_200_000_000,
        description="Giao dịch lớn đột biến",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.4,
        is_anomaly=True,
    )
    db_session.add(tx1)
    await db_session.commit()

    # 1. Cơ quan thuế chưa có consent -> 0 anomalies
    res_tax_0 = await client.get("/api/v1/transactions/anomalies", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_0.status_code == 200
    assert len(res_tax_0.json()) == 0

    # 2. Cấp consent cho thuế với thời hạn 1 ngày
    share_tax = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": tax_user.email,
            "shared_fields": {"s1a": True, "tax_readiness": True},
            "expires_days": 1,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share_tax.status_code == 200
    consent_id = share_tax.json()["id"]

    # Có consent -> Thuế xem được 1 anomaly
    res_tax_active = await client.get("/api/v1/transactions/anomalies", headers={"Authorization": f"Bearer {tax_token}"})
    assert len(res_tax_active.json()) == 1

    # Thuế xem được báo cáo compliance
    res_comp = await client.get(f"/api/v1/tax/compliance/{hkd_user.id}", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_comp.status_code == 200

    # 3. Làm consent hết hạn (Simulate Expiration)
    consent_obj = await db_session.get(ConsentShare, consent_id)
    assert consent_obj is not None
    consent_obj.expires_at = datetime.now(timezone.utc) - timedelta(seconds=10)
    await db_session.commit()

    # Thuế gọi lại -> Bị loại bỏ hoàn toàn khỏi anomalies & 403 Forbidden trên compliance
    res_tax_exp_anom = await client.get("/api/v1/transactions/anomalies", headers={"Authorization": f"Bearer {tax_token}"})
    assert len(res_tax_exp_anom.json()) == 0

    res_tax_exp_comp = await client.get(f"/api/v1/tax/compliance/{hkd_user.id}", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_exp_comp.status_code == 403


# ══════════════════════════════════════════════════════════════════════════════
# 3. FIELD-LEVEL MASKING & SENSITIVE DATA LEAKAGE TEST SUITE
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.asyncio
async def test_field_level_masking_comprehensive_matrix(
    db_session: AsyncSession,
    hkd_user: User,
    bank_user: User,
    client: AsyncClient,
    hkd_token: str,
    bank_token: str,
):
    """Stress-test toàn diện cơ chế Che giấu dữ liệu (Field-Level Masking) theo từng phạm vi ủy quyền."""
    # Thêm giao dịch để tạo dữ liệu tài chính phong phú
    now = datetime.now(timezone.utc)
    for i in range(15):
        db_session.add(Transaction(
            owner_id=hkd_user.id,
            transaction_date=now - timedelta(days=i * 5),
            amount=50_000_000,
            description=f"Doanh thu bán lẻ ngày {i}",
            source=DataSource.INVOICE,
            category=TransactionCategory.REVENUE,
            auto_classified=True,
            trust_score=0.95,
            is_anomaly=False,
        ))
    await db_session.commit()

    # Tạo Passport
    await client.post("/api/v1/passport/generate", headers={"Authorization": f"Bearer {hkd_token}"})

    # ── Kịch bản A: HKD chặn hoàn toàn Passport (passport: False) ──────────────
    c_res_a = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": False},
            "expires_days": 10,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    cid_a = c_res_a.json()["id"]

    res_pass_a = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert res_pass_a.status_code == 200
    p_data_a = res_pass_a.json()
    assert p_data_a.get("masked") is True
    assert "financial_health_score" not in p_data_a or p_data_a["financial_health_score"] is None
    assert "indicators" not in p_data_a
    assert "cash_flow_summary" not in p_data_a

    # Thu hồi để test kịch bản B
    await client.post(f"/api/v1/consent/{cid_a}/revoke", headers={"Authorization": f"Bearer {hkd_token}"})

    # ── Kịch bản B: Masking Sức khỏe tài chính (health_score: False, trust_score: True) ──
    c_res_b = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True, "health_score": False, "trust_score": True, "cash_flow": True},
            "expires_days": 10,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    cid_b = c_res_b.json()["id"]

    res_pass_b = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert res_pass_b.status_code == 200
    p_data_b = res_pass_b.json()
    assert p_data_b["financial_health_score"] is None
    # 4 chỉ báo thuộc financial health phải bị mask thành None
    if "indicators" in p_data_b and p_data_b["indicators"]:
        ind = p_data_b["indicators"]
        assert ind["revenue_stability"] is None
        assert ind["liquidity"] is None
        assert ind["business_efficiency"] is None
        assert ind["financial_discipline"] is None
        # Chỉ báo data_quality (thuộc trust) vẫn giữ nguyên
        assert ind["data_quality"] is not None

    # Test Core Banking Export với kịch bản B
    res_exp_b = await client.get(f"/api/v1/bank/export/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert res_exp_b.status_code == 200
    exp_data_b = res_exp_b.json()
    assert exp_data_b["financial_health"] is None
    assert exp_data_b["trust"] is not None
    assert exp_data_b["cash_flow"] is not None

    await client.post(f"/api/v1/consent/{cid_b}/revoke", headers={"Authorization": f"Bearer {hkd_token}"})

    # ── Kịch bản C: Masking Dòng tiền & Sức chứa nợ (cash_flow: False) ────────
    c_res_c = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True, "health_score": True, "trust_score": True, "cash_flow": False},
            "expires_days": 10,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    cid_c = c_res_c.json()["id"]

    res_pass_c = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert res_pass_c.status_code == 200
    p_data_c = res_pass_c.json()
    assert p_data_c["cash_flow_summary"] is None
    assert p_data_c["repayment_capacity"] is None
    assert p_data_c["safe_credit_limit"] is None
    assert p_data_c["financial_health_score"] is not None

    # Core Banking Export trong kịch bản C
    res_exp_c = await client.get(f"/api/v1/bank/export/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert res_exp_c.status_code == 200
    exp_data_c = res_exp_c.json()
    assert exp_data_c["cash_flow"] is None


# ══════════════════════════════════════════════════════════════════════════════
# 4. K-ANONYMITY (K >= 5) PRIVACY & RE-IDENTIFICATION STRESS SUITE
# ══════════════════════════════════════════════════════════════════════════════

def test_k_anonymity_edge_cases_and_mathematical_invariants():
    """Kiểm thử toán học thuật toán K-Anonymity đối với các tập dữ liệu bất lợi (Adversarial distributions)."""
    # 1. Tập hỗn hợp phức tạp với nhiều nhóm nhỏ và nhóm lớn
    dist1 = {
        "Hà Nội": 20,
        "TP.HCM": 35,
        "Hải Phòng": 5,      # Biên K=5 chính xác -> Giữ nguyên
        "Đà Nẵng": 4,        # K=4 (<5) -> Gom vào Khác
        "Cần Thơ": 3,        # K=3 (<5) -> Gom vào Khác
        "Bình Dương": 2,     # K=2 (<5) -> Gom vào Khác
        "Quảng Ninh": 1,     # K=1 (<5) -> Gom vào Khác
    }
    anon1 = _apply_k_anonymity(dist1, k=5)
    assert anon1["Hà Nội"] == 20
    assert anon1["TP.HCM"] == 35
    assert anon1["Hải Phòng"] == 5
    assert "Đà Nẵng" not in anon1
    assert "Cần Thơ" not in anon1
    assert "Bình Dương" not in anon1
    assert "Quảng Ninh" not in anon1
    assert anon1["Khác"] == 4 + 3 + 2 + 1  # 10
    # Bất biến tổng thể: Không thất thoát số lượng quan sát
    assert sum(dist1.values()) == sum(anon1.values())

    # 2. Toàn bộ các nhóm đều có kích thước < 5 (All cohorts < K)
    dist2 = {"Tỉnh A": 1, "Tỉnh B": 2, "Tỉnh C": 3, "Tỉnh D": 4}
    anon2 = _apply_k_anonymity(dist2, k=5)
    assert list(anon2.keys()) == ["Khác"]
    assert anon2["Khác"] == 10
    assert sum(dist2.values()) == sum(anon2.values())

    # 3. Tập dữ liệu rỗng
    dist3 = {}
    anon3 = _apply_k_anonymity(dist3, k=5)
    assert anon3 == {}

    # 4. Đã tồn tại sẵn nhóm "Khác" trong dữ liệu gốc
    dist4 = {"Khác": 10, "Hà Nội": 15, "Bắc Giang": 2}
    anon4 = _apply_k_anonymity(dist4, k=5)
    assert anon4["Hà Nội"] == 15
    assert "Bắc Giang" not in anon4
    assert anon4["Khác"] == 12  # 10 + 2


@pytest.mark.asyncio
async def test_tax_anonymous_report_zero_pii_leakage(
    db_session: AsyncSession,
    admin_user: User,
    client: AsyncClient,
    admin_token: str,
):
    """Xác thực endpoint /tax/anonymous-report không làm rò rỉ bất kỳ PII hay định danh nào của HKD."""
    # Tạo 1 HKD cô lập ở Cà Mau (Count = 1) và 5 HKD ở TP.HCM (Count = 5)
    for i in range(5):
        db_session.add(User(
            email=f"hcm_k_user_{i}@believeledger.vn",
            hashed_password=hash_password("pw"),
            full_name=f"HKD HCM {i}",
            role=UserRole.HKD,
            region="TP. Hồ Chí Minh",
            industry="F&B",
            tax_code=f"030000000{i}",
        ))
    db_session.add(User(
        email="camau_isolated_user@believeledger.vn",
        hashed_password=hash_password("pw"),
        full_name="HKD Ca Mau Doc Nhat",
        role=UserRole.HKD,
        region="Cà Mau",
        industry="Nuôi trồng thủy sản",
        tax_code="6900000001",
    ))
    await db_session.commit()

    res = await client.get("/api/v1/tax/anonymous-report", headers={"Authorization": f"Bearer {admin_token}"})
    assert res.status_code == 200
    report = res.json()

    # Đảm bảo các thuộc tính trả về chỉ là Aggregate stats
    allowed_keys = {"aggregate_transactions", "aggregate_anomalies", "by_region", "by_industry", "note"}
    assert set(report.keys()) == allowed_keys

    # "Cà Mau" phải bị triệt tiêu hoàn toàn khỏi by_region
    assert "Cà Mau" not in report["by_region"]
    # "Nuôi trồng thủy sản" phải bị triệt tiêu khỏi by_industry
    assert "Nuôi trồng thủy sản" not in report["by_industry"]
    # Giá trị "Khác" phải >= 1
    assert report["by_region"].get("Khác", 0) >= 1
    assert report["by_industry"].get("Khác", 0) >= 1

    # Kiểm tra sâu chuỗi JSON để đảm bảo 0% chuỗi PII nhạy cảm rò rỉ
    raw_response_text = res.text
    assert "Ca Mau Doc Nhat" not in raw_response_text
    assert "6900000001" not in raw_response_text
    assert "camau_isolated_user" not in raw_response_text


# ══════════════════════════════════════════════════════════════════════════════
# 5. IDOR & CROSS-TENANT TAMPERING SUITE
# ══════════════════════════════════════════════════════════════════════════════

@pytest.mark.asyncio
async def test_idor_cross_tenant_isolation(
    db_session: AsyncSession,
    client: AsyncClient,
    hkd_user: User,
    hkd_token: str,
    bank_token: str,
):
    """Kiểm tra phòng thủ tấn công IDOR (Insecure Direct Object Reference) giữa 2 HKD."""
    # Tạo HKD thứ 2
    hkd2 = User(
        email="victim_hkd2@believeledger.vn",
        hashed_password=hash_password("pw123"),
        full_name="Nạn nhân HKD 2",
        role=UserRole.HKD,
        business_name="Cửa hàng Nạn Nhân",
    )
    db_session.add(hkd2)
    await db_session.commit()
    await db_session.refresh(hkd2)

    # Giao dịch thuộc về HKD 2
    tx_victim = Transaction(
        owner_id=hkd2.id,
        transaction_date=datetime.now(timezone.utc),
        amount=10_000_000,
        description="Giao dịch của nạn nhân",
        source=DataSource.POS,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
    )
    db_session.add(tx_victim)
    await db_session.commit()
    await db_session.refresh(tx_victim)

    # HKD 1 (Kẻ tấn công) cố gắng sửa đổi phân loại giao dịch của HKD 2
    res_idor_patch = await client.patch(
        f"/api/v1/transactions/{tx_victim.id}",
        json={"category": "Chi phí"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_idor_patch.status_code == 404
    assert "Giao dịch không tồn tại" in res_idor_patch.json()["detail"]

    # HKD 1 cố gắng resolve anomaly của HKD 2 (Chống IDOR/BOLA tại resolve-anomaly)
    res_idor_resolve = await client.post(
        f"/api/v1/transactions/{tx_victim.id}/resolve-anomaly",
        json={"action": "confirm_classification", "note": "Hacker attempt"},
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_idor_resolve.status_code == 403

    # HKD 1 cố gắng đọc giải trình XAI của HKD 2
    res_idor_xai = await client.get(
        f"/api/v1/transactions/{tx_victim.id}/xai",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_idor_xai.status_code == 403

    # Bank cố gắng truy cập analytics của HKD 2 khi chưa có consent
    res_bank_trust_unconsented = await client.get(
        f"/api/v1/analytics/per-metric-trust?user_id={hkd2.id}",
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert res_bank_trust_unconsented.status_code == 403

    res_bank_stress_unconsented = await client.get(
        f"/api/v1/analytics/stress-test?user_id={hkd2.id}",
        headers={"Authorization": f"Bearer {bank_token}"},
    )
    assert res_bank_stress_unconsented.status_code == 403

    # Test Token decode with invalid sub string (chống crash 500)
    from app.core.security import create_access_token
    from jose import jwt
    from app.core.config import settings
    from datetime import timedelta
    malformed_token = jwt.encode({"sub": "malformed_user_id"}, settings.jwt_secret_key, algorithm=settings.algorithm)
    res_bad_token = await client.get(
        "/api/v1/transactions",
        headers={"Authorization": f"Bearer {malformed_token}"},
    )
    assert res_bad_token.status_code == 401

