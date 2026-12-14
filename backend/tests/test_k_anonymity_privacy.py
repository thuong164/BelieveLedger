"""Domain Test Suite: K-Anonymity Privacy Guarantee (k >= 5) & Micro-Group Suppression."""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.tax.service import _apply_k_anonymity
from app.core.security import hash_password
from app.models import User, UserRole


def test_k_anonymity_mathematical_edge_cases():
    """Kiểm tra tính đúng đắn toán học của thuật toán gom nhóm k-anonymity."""
    # 1. Tập dữ liệu có các nhóm nhỏ < 5 và nhóm lớn >= 5
    dist = {
        "Hà Nội": 20,
        "TP. Hồ Chí Minh": 35,
        "Hải Phòng": 5,      # K=5 chính xác -> Giữ nguyên
        "Đà Nẵng": 4,        # K=4 (< 5) -> Gom vào Khác
        "Cần Thơ": 3,        # K=3 (< 5) -> Gom vào Khác
        "Bình Dương": 2,     # K=2 (< 5) -> Gom vào Khác
        "Quảng Ninh": 1,     # K=1 (< 5) -> Gom vào Khác
    }
    anon = _apply_k_anonymity(dist, k=5)
    assert anon["Hà Nội"] == 20
    assert anon["TP. Hồ Chí Minh"] == 35
    assert anon["Hải Phòng"] == 5
    assert "Đà Nẵng" not in anon
    assert "Cần Thơ" not in anon
    assert "Bình Dương" not in anon
    assert "Quảng Ninh" not in anon
    assert anon["Khác"] == 10  # 4 + 3 + 2 + 1
    assert sum(dist.values()) == sum(anon.values())

    # 2. Toàn bộ các nhóm đều có quy mô < 5
    dist_small = {"Tỉnh A": 1, "Tỉnh B": 2, "Tỉnh C": 3}
    anon_small = _apply_k_anonymity(dist_small, k=5)
    assert anon_small == {"Khác": 6}

    # 3. Tập dữ liệu rỗng
    assert _apply_k_anonymity({}, k=5) == {}


@pytest.mark.asyncio
async def test_k_anonymity_api_and_rbac_isolation(
    db_session: AsyncSession,
    admin_user: User,
    client: AsyncClient,
    hkd_token: str,
    admin_token: str,
):
    """Kiểm tra báo cáo ẩn danh trên Cổng Thuế: Chỉ cấp quyền cho Tax/Admin, chặn đứng HKD (403)."""
    # 1. HKD role gọi /tax/anonymous-report -> 403 Forbidden
    res_hkd = await client.get("/api/v1/tax/anonymous-report", headers={"Authorization": f"Bearer {hkd_token}"})
    assert res_hkd.status_code == 403

    # 2. Tạo dữ liệu người dùng tại các địa phương
    for i in range(6):
        db_session.add(User(
            email=f"hcm_k_user_{i}@believeledger.vn",
            hashed_password=hash_password("pw"),
            full_name=f"HKD HCM {i}",
            role=UserRole.HKD,
            region="TP. Hồ Chí Minh",
            industry="F&B",
        ))
    for i in range(2):
        db_session.add(User(
            email=f"danang_k_user_{i}@believeledger.vn",
            hashed_password=hash_password("pw"),
            full_name=f"HKD Da Nang {i}",
            role=UserRole.HKD,
            region="Đà Nẵng",
            industry="Thủ công mỹ nghệ",
        ))
    await db_session.commit()

    # 3. Admin gọi endpoint -> 200, Đà Nẵng bị ẩn danh gom vào Khác
    res_admin = await client.get("/api/v1/tax/anonymous-report", headers={"Authorization": f"Bearer {admin_token}"})
    assert res_admin.status_code == 200
    data = res_admin.json()
    assert "by_region" in data
    assert data["by_region"].get("TP. Hồ Chí Minh", 0) >= 6
    assert "Đà Nẵng" not in data["by_region"]
    assert data["by_region"].get("Khác", 0) >= 2
