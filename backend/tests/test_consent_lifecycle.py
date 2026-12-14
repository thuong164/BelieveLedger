"""Domain Test Suite: Consent Lifecycle, Expiration, Scoped Masking & Instant Revocation (Nghị định 13/2023/NĐ-CP)."""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    AuditLog,
    ConsentShare,
    ConsentStatus,
    DataSource,
    Transaction,
    TransactionCategory,
    User,
)
from app.core.audit import archive_old_audit_logs
from app.modules.consent.service import backfill_and_expire_consents


@pytest.mark.asyncio
async def test_consent_max_180_days_validation(client: AsyncClient, hkd_token: str, bank_user: User):
    """Xác thực ràng buộc thời hạn ủy quyền tối đa 180 ngày."""
    # 1. Thử tạo consent với 200 ngày (> 180 ngày) -> Bị từ chối
    res_over = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True},
            "expires_days": 200,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_over.status_code in (400, 422)

    # 2. Thử tạo consent với 0 ngày -> Bị từ chối
    res_zero = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True},
            "expires_days": 0,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_zero.status_code in (400, 422)

    # 3. Tạo consent với đúng 180 ngày -> Thành công
    res_valid = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True},
            "expires_days": 180,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res_valid.status_code == 200
    data = res_valid.json()
    assert data["status"] == "ACTIVE"
    assert "expires_at" in data


@pytest.mark.asyncio
async def test_consent_lifecycle_expiration_and_masking(
    db_session: AsyncSession,
    hkd_user: User,
    bank_user: User,
    tax_user: User,
    client: AsyncClient,
    hkd_token: str,
    bank_token: str,
    tax_token: str,
):
    """Vòng đời ủy quyền: Kiểm tra truy cập khi chưa cấp, sau khi cấp, che mặt nạ và khi hết hạn."""
    now = datetime.now(timezone.utc)
    anomaly_tx = Transaction(
        owner_id=hkd_user.id,
        transaction_date=now,
        amount=700_000_000,
        description="Giao dịch bất thường kiểm tra consent",
        source=DataSource.BANK_STATEMENT,
        category=TransactionCategory.REVENUE,
        auto_classified=True,
        trust_score=0.5,
        is_anomaly=True,
    )
    db_session.add(anomaly_tx)
    await db_session.commit()

    # 1. Cơ quan Thuế truy vấn bất thường khi CHƯA có consent -> Danh sách rỗng (bảo vệ bí mật HKD)
    res_tax_before = await client.get("/api/v1/transactions/anomalies", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_before.status_code == 200
    assert len(res_tax_before.json()) == 0

    # 2. HKD cấp consent cho Thuế
    share_tax_res = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": tax_user.email,
            "shared_fields": {"s1a": True, "tax_readiness": True},
            "expires_days": 30,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share_tax_res.status_code == 200
    assert share_tax_res.json()["status"] == "ACTIVE"

    # 3. Sau khi có consent -> Thuế truy cập được
    res_tax_after = await client.get("/api/v1/transactions/anomalies", headers={"Authorization": f"Bearer {tax_token}"})
    assert res_tax_after.status_code == 200
    assert len(res_tax_after.json()) == 1

    # 4. HKD cấp consent cho Ngân hàng với phạm vi che dấu (masking) health_score và trust_score
    share_bank_res = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True, "health_score": False, "trust_score": False, "cash_flow": True},
            "expires_days": 60,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share_bank_res.status_code == 200
    consent_id = share_bank_res.json()["id"]

    await client.post("/api/v1/passport/generate", headers={"Authorization": f"Bearer {hkd_token}"})

    # Ngân hàng xem profile: các trường bị mask phải trả về null
    bank_prof_res = await client.get("/api/v1/bank/profiles", headers={"Authorization": f"Bearer {bank_token}"})
    assert bank_prof_res.status_code == 200
    profiles = bank_prof_res.json()
    assert len(profiles) >= 1
    p = profiles[0]["passport"]
    assert p["financial_health_score"] is None
    assert p["trust_score"] is None

    # 5. Kiểm tra hết hạn (Expiration test): Đặt ngày hết hạn về quá khứ
    consent_obj = await db_session.get(ConsentShare, consent_id)
    assert consent_obj is not None
    consent_obj.expires_at = now - timedelta(days=1)
    await db_session.commit()

    # Ngân hàng xem lại -> Bị chặn 403
    bank_view_res = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert bank_view_res.status_code == 403


@pytest.mark.asyncio
async def test_instant_revocation_and_audit(
    db_session: AsyncSession,
    client: AsyncClient,
    hkd_user: User,
    bank_user: User,
    hkd_token: str,
    bank_token: str,
):
    """Kiểm tra quyền thu hồi tức thì (Instant Revocation) và ghi nhận Audit Log."""
    # 1. Tạo consent hợp lệ
    share_res = await client.post(
        "/api/v1/consent/share",
        json={
            "recipient_email": bank_user.email,
            "shared_fields": {"passport": True, "cash_flow": True},
            "expires_days": 30,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert share_res.status_code == 200
    consent_id = share_res.json()["id"]

    await client.post("/api/v1/passport/generate", headers={"Authorization": f"Bearer {hkd_token}"})

    # 2. Ngân hàng đọc được passport
    bank_res1 = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert bank_res1.status_code == 200

    # 3. HKD thực hiện Thu hồi tức thì
    revoke_res = await client.post(f"/api/v1/consent/{consent_id}/revoke", headers={"Authorization": f"Bearer {hkd_token}"})
    assert revoke_res.status_code == 200
    assert revoke_res.json()["status"] == "REVOKED"

    # 4. Ngân hàng bị ngắt quyền ngay lập tức (403)
    bank_res2 = await client.get(f"/api/v1/bank/passport/{hkd_user.id}", headers={"Authorization": f"Bearer {bank_token}"})
    assert bank_res2.status_code == 403

    # 5. Kiểm tra AuditLog đã ghi sự kiện
    audit_res = await db_session.execute(
        select(AuditLog).where(AuditLog.action == "consent_revoke", AuditLog.user_id == hkd_user.id)
    )
    logs = audit_res.scalars().all()
    assert len(logs) >= 1
    assert logs[0].details["consent_id"] == consent_id


@pytest.mark.asyncio
async def test_consent_backfill_and_expiry_maintenance(
    db_session: AsyncSession,
    hkd_user: User,
    bank_user: User,
):
    """Bảo trì tự động: điền hạn 180 ngày cho consent thiếu và expire các consent quá hạn."""
    now = datetime.now(timezone.utc)
    c_null = ConsentShare(
        owner_id=hkd_user.id,
        recipient_id=bank_user.id,
        shared_fields={"passport": True},
        status=ConsentStatus.ACTIVE,
        expires_at=None,
        created_at=now - timedelta(days=20),
    )
    c_overdue = ConsentShare(
        owner_id=hkd_user.id,
        recipient_id=bank_user.id,
        shared_fields={"passport": True},
        status=ConsentStatus.ACTIVE,
        expires_at=now - timedelta(days=5),
        created_at=now - timedelta(days=95),
    )
    db_session.add_all([c_null, c_overdue])
    await db_session.commit()

    stats = await backfill_and_expire_consents(db_session)
    assert stats["backfilled"] >= 1
    assert stats["expired"] >= 1
    await db_session.commit()

    await db_session.refresh(c_null)
    await db_session.refresh(c_overdue)
    assert c_null.expires_at is not None
    assert c_overdue.status == ConsentStatus.EXPIRED


@pytest.mark.asyncio
async def test_audit_log_retention_policy(
    db_session: AsyncSession,
    hkd_user: User,
):
    """Kiểm tra chính sách lưu trữ và dọn dẹp audit log cũ."""
    now = datetime.now(timezone.utc)
    old_log = AuditLog(
        user_id=hkd_user.id,
        action="TEST_OLD_ACTION",
        resource="test",
        created_at=now - timedelta(days=120),
    )
    new_log = AuditLog(
        user_id=hkd_user.id,
        action="TEST_NEW_ACTION",
        resource="test",
        created_at=now - timedelta(days=10),
    )
    db_session.add_all([old_log, new_log])
    await db_session.commit()

    res = await archive_old_audit_logs(db_session, retention_days=90)
    assert res["archived"] >= 1
    await db_session.commit()

    check_new = await db_session.execute(select(AuditLog).where(AuditLog.action == "TEST_NEW_ACTION"))
    assert check_new.scalar_one_or_none() is not None
    check_old = await db_session.execute(select(AuditLog).where(AuditLog.action == "TEST_OLD_ACTION"))
    assert check_old.scalar_one_or_none() is None
