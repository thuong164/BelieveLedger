"""Domain Test Suite: Authentication, Passwords, RBAC and Session Isolation."""

from datetime import datetime, timedelta, timezone
import pytest
from httpx import AsyncClient
from jose import jwt
from app.core.security import create_access_token
from app.core.config import settings


@pytest.mark.asyncio
async def test_auth_registration_rbac_lock(client: AsyncClient):
    """Xác thực đăng ký hợp lệ cho vai trò HKD và chặn đứng đăng ký các vai trò đặc quyền."""
    # 1. Đăng ký tài khoản HKD hợp lệ
    res_hkd = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "new_hkd@believeledger.vn",
            "password": "strongpassword123",
            "full_name": "Nguyễn Văn A",
            "role": "hkd",
            "business_name": "Tiệm Tạp Hóa An Phát",
        },
    )
    assert res_hkd.status_code == 200
    data = res_hkd.json()
    assert "access_token" in data
    assert data["user"]["role"] == "hkd"

    # 2. Cố tình đăng ký với role admin -> Bị chặn 403
    res_admin = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "attacker_admin@believeledger.vn",
            "password": "strongpassword123",
            "full_name": "Attacker Admin",
            "role": "admin",
        },
    )
    assert res_admin.status_code == 403

    # 3. Cố tình đăng ký với role bank -> Bị chặn 403
    res_bank = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "fake_bank@believeledger.vn",
            "password": "strongpassword123",
            "full_name": "Fake Bank Officer",
            "role": "bank",
        },
    )
    assert res_bank.status_code == 403

    # 4. Cố tình đăng ký với role tax -> Bị chặn 403
    res_tax = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "fake_tax@believeledger.vn",
            "password": "strongpassword123",
            "full_name": "Fake Tax Officer",
            "role": "tax",
        },
    )
    assert res_tax.status_code == 403

    # 5. Đăng nhập với tài khoản HKD vừa tạo
    res_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "new_hkd@believeledger.vn", "password": "strongpassword123"},
    )
    assert res_login.status_code == 200
    token = res_login.json()["access_token"]

    # 6. Xác thực endpoint /auth/me
    res_me = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res_me.status_code == 200
    assert res_me.json()["email"] == "new_hkd@believeledger.vn"
    assert res_me.json()["role"] == "hkd"


@pytest.mark.asyncio
async def test_auth_token_tampering_and_expiration(client: AsyncClient):
    """Kiểm tra token giả mạo, sai chữ ký, hết hạn hoặc không có token."""
    # 1. Ký bằng key giả
    fake_token = jwt.encode(
        {"sub": "1", "role": "admin", "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
        "fake-secret-key-12345",
        algorithm="HS256",
    )
    res_fake = await client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {fake_token}"})
    assert res_fake.status_code == 401

    # 2. Không có Authorization header
    res_no_auth = await client.get("/api/v1/admin/stats")
    assert res_no_auth.status_code == 401

    # 3. Token định dạng rác
    res_malformed = await client.get("/api/v1/admin/stats", headers={"Authorization": "Bearer not-a-jwt-token"})
    assert res_malformed.status_code == 401

    # 4. Token hết hạn
    expired_token = jwt.encode(
        {"sub": "1", "role": "admin", "exp": datetime.now(timezone.utc) - timedelta(hours=2)},
        settings.jwt_secret_key,
        algorithm=settings.algorithm,
    )
    res_expired = await client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {expired_token}"})
    assert res_expired.status_code == 401


@pytest.mark.asyncio
async def test_admin_and_system_endpoints(client: AsyncClient, admin_token: str):
    """Kiểm tra các endpoint hệ thống và đặc quyền quản trị viên Admin."""
    # 1. Health check công khai
    res_health = await client.get("/api/v1/health")
    assert res_health.status_code == 200
    assert res_health.json()["status"] == "ok"

    # 2. Root API endpoint
    res_root = await client.get("/")
    assert res_root.status_code == 200
    assert "features" in res_root.json()

    # 3. Admin audit logs
    res_logs = await client.get("/api/v1/admin/audit-logs", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_logs.status_code == 200
    assert isinstance(res_logs.json(), list)

    # 4. Admin stats
    res_stats = await client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_stats.status_code == 200
    assert "users" in res_stats.json()
    assert "transactions" in res_stats.json()

