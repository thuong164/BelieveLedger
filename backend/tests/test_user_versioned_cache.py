import time
import pytest
from app.core.cache import (
    get_user_data_version,
    bump_user_data_version,
    bump_user_data_version_db,
    sync_version_from_db,
    sync_user_version_from_db_query,
    make_user_cache_key,
    cache_get,
    cache_set,
    clear_cache,
)


@pytest.fixture(autouse=True)
def reset_cache_state():
    clear_cache()
    yield
    clear_cache()


def test_user_data_version_increments():
    assert get_user_data_version(10) == 1
    v2 = bump_user_data_version(10)
    assert v2 == 2
    assert get_user_data_version(10) == 2


def test_cache_hit_and_miss():
    key = make_user_cache_key(1, "cash_flow", days=90)
    assert cache_get(key) is None

    cache_set(key, {"total_revenue": 500_000_000}, ttl_seconds=10)
    cached = cache_get(key)
    assert cached == {"total_revenue": 500_000_000}


def test_version_bump_invalidates_cache_immediately():
    # User 1 has version 1
    key_v1 = make_user_cache_key(1, "cash_flow", days=90)
    cache_set(key_v1, {"total_revenue": 100_000_000})
    assert cache_get(key_v1) == {"total_revenue": 100_000_000}

    # User performs mutation -> bump version to 2
    bump_user_data_version(1)

    # Next call generates key with v2
    key_v2 = make_user_cache_key(1, "cash_flow", days=90)
    assert key_v2 != key_v1
    assert "v2" in key_v2
    # Cache miss for v2
    assert cache_get(key_v2) is None


def test_multi_tenant_isolation():
    key_user1 = make_user_cache_key(1, "metrics")
    key_user2 = make_user_cache_key(2, "metrics")

    cache_set(key_user1, {"user": 1})
    cache_set(key_user2, {"user": 2})

    assert cache_get(key_user1) == {"user": 1}
    assert cache_get(key_user2) == {"user": 2}

    # Bumping user 1 does not affect user 2
    bump_user_data_version(1)
    new_key_user1 = make_user_cache_key(1, "metrics")
    assert cache_get(new_key_user1) is None
    assert cache_get(key_user2) == {"user": 2}


def test_cache_ttl_expiry():
    key = make_user_cache_key(1, "short_lived")
    cache_set(key, "data", ttl_seconds=0.01)
    time.sleep(0.02)
    assert cache_get(key) is None


def test_sync_version_from_db_evicts_stale_cache():
    # User 5 starts with default version 1
    key_v1 = make_user_cache_key(5, "summary")
    cache_set(key_v1, {"rev": 100})
    assert cache_get(key_v1) == {"rev": 100}

    # Another worker updated DB to version 2; this worker synchronizes version
    sync_version_from_db(5, 2)
    assert get_user_data_version(5) == 2

    # Old key v1 must be evicted
    assert cache_get(key_v1) is None

    # Calling sync with identical version does nothing
    sync_version_from_db(5, 2)
    assert get_user_data_version(5) == 2


@pytest.mark.asyncio
async def test_bump_user_data_version_db_with_session(db_session, hkd_user):
    # Setup initial cache
    initial_ver = get_user_data_version(hkd_user.id)
    key = make_user_cache_key(hkd_user.id, "dashboard")
    cache_set(key, {"data": True})
    assert cache_get(key) == {"data": True}

    # Call bump_user_data_version_db
    new_ver = await bump_user_data_version_db(db_session, hkd_user.id)
    assert new_ver > initial_ver
    assert get_user_data_version(hkd_user.id) == new_ver

    # Cache should be cleared
    assert cache_get(key) is None


@pytest.mark.asyncio
async def test_sync_user_version_from_db_query_cross_replica_bank_read(db_session, hkd_user):
    """Mô phỏng Replica B (Bank Officer) đọc dữ liệu sau khi Replica A (HKD) đã bump version trên DB."""
    # Pod B đang giữ cache v1 của HKD
    pod_b_key_v1 = make_user_cache_key(hkd_user.id, "financial_health:all")
    cache_set(pod_b_key_v1, {"score": 50})
    assert cache_get(pod_b_key_v1) == {"score": 50}

    # Replica A thực hiện mutation, tăng DB data_version lên 2
    from sqlalchemy import text
    await db_session.execute(
        text("UPDATE users SET data_version = 2 WHERE id = :uid"),
        {"uid": hkd_user.id},
    )
    await db_session.commit()

    # Replica B (Bank Officer query profile) gọi sync_user_version_from_db_query
    synced_ver = await sync_user_version_from_db_query(db_session, hkd_user.id)
    assert synced_ver == 2
    assert get_user_data_version(hkd_user.id) == 2

    # Cache cũ v1 trên Pod B phải bị dọn sạch (evicted)
    assert cache_get(pod_b_key_v1) is None

    # Key mới của Pod B được tạo với v2
    pod_b_key_v2 = make_user_cache_key(hkd_user.id, "financial_health:all")
    assert pod_b_key_v2 != pod_b_key_v1
    assert ":v2:" in pod_b_key_v2
