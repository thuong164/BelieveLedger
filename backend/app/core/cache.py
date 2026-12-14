"""
BelieveLedger - In-Memory TTL Cache cho các phép tính toán tổng hợp (Analytics & Aggregates).

Module lưu đệm kết quả tính toán dòng tiền và sức khỏe tài chính theo phiên bản dữ liệu
người dùng (data_version) nhằm giảm tải số lượng truy vấn lặp lại tới cơ sở dữ liệu Supabase.
"""

import logging
import time
from typing import Any

logger = logging.getLogger(__name__)

# ponytail: data_version của user được lưu trong DB (users.data_version) làm nguồn
# sự thật cho multi-replica; _user_versions chỉ là mirror local, đồng bộ qua
# get_current_user (mỗi request) và bump_user_data_version_db (mỗi mutation).

# Lưu trữ phiên bản dữ liệu của từng user: user_id -> data_version
_user_versions: dict[int, int] = {}

# Lưu trữ cache: cache_key -> (data, expire_at_monotonic)
_cache_store: dict[str, tuple[Any, float]] = {}

DEFAULT_TTL_SECONDS = 300
MAX_ENTRIES = 5000


def get_user_data_version(user_id: int) -> int:
    """Trả về phiên bản dữ liệu hiện tại của user (mặc định là 1)."""
    return _user_versions.get(user_id, 1)


def sync_version_from_db(user_id: int, db_version: int) -> None:
    """Cập nhật mirror local từ giá trị DB (gọi ở get_current_user mỗi request và khi đọc profile bên thứ ba)."""
    if _user_versions.get(user_id) != db_version:
        _user_versions[user_id] = db_version
        _evict_user_keys(user_id)


async def sync_user_version_from_db_query(db, user_id: int) -> int:
    """Truy vấn data_version của user từ DB và đồng bộ mirror local (dùng cho Bank/Tax/Admin)."""
    from sqlalchemy import text

    res = await db.execute(
        text("SELECT data_version FROM users WHERE id = :uid"),
        {"uid": user_id},
    )
    ver = res.scalar_one_or_none()
    if ver is not None:
        sync_version_from_db(user_id, ver)
        return ver
    return get_user_data_version(user_id)


async def bump_user_data_version_db(db, user_id: int) -> int:
    """Bump data_version trong DB (nguồn sự thật đa replica) + mirror local."""
    from sqlalchemy import text

    result = await db.execute(
        text("UPDATE users SET data_version = data_version + 1 WHERE id = :uid RETURNING data_version"),
        {"uid": user_id},
    )
    new_ver = result.scalar_one()
    _user_versions[user_id] = new_ver
    _evict_user_keys(user_id)
    _prune_expired()
    return new_ver


def _evict_user_keys(user_id: int) -> None:
    prefix = f"user:{user_id}:"
    stale_keys = [k for k in list(_cache_store.keys()) if k.startswith(prefix)]
    for k in stale_keys:
        _cache_store.pop(k, None)


def bump_user_data_version(user_id: int) -> int:
    """
    Tăng phiên bản dữ liệu của user khi phát sinh thay đổi dữ liệu (mutation).
    Đồng thời xóa các key thuộc phiên bản cũ của user để giải phóng bộ nhớ.
    Chỉ có hiệu lực trên pod hiện tại - mutation qua API phải dùng
    bump_user_data_version_db để các replica khác nhận biết.
    """
    next_ver = _user_versions.get(user_id, 1) + 1
    _user_versions[user_id] = next_ver

    _evict_user_keys(user_id)

    _prune_expired()
    return next_ver


def make_user_cache_key(user_id: int, scope: str, **kwargs: Any) -> str:
    """Tạo khóa cache gắn với user_id, data_version hiện tại và các tham số lọc."""
    ver = get_user_data_version(user_id)
    sorted_args = ",".join(f"{k}={v}" for k, v in sorted(kwargs.items()))
    return f"user:{user_id}:v{ver}:{scope}:{sorted_args}"


def cache_get(key: str) -> Any | None:
    """Lấy dữ liệu từ cache nếu còn trong thời hạn TTL."""
    entry = _cache_store.get(key)
    if entry is None:
        return None
    data, expire_at = entry
    if time.monotonic() > expire_at:
        _cache_store.pop(key, None)
        return None
    return data


def cache_set(key: str, value: Any, ttl_seconds: int = DEFAULT_TTL_SECONDS) -> None:
    """Lưu dữ liệu vào cache với thời hạn TTL và giới hạn dung lượng MAX_ENTRIES."""
    if len(_cache_store) >= MAX_ENTRIES:
        _prune_expired()
        # Nếu sau khi dọn dẹp vẫn chạm ngưỡng, xóa bớt 10% entry cũ nhất (FIFO)
        if len(_cache_store) >= MAX_ENTRIES:
            keys_to_evict = list(_cache_store.keys())[: MAX_ENTRIES // 10]
            for k in keys_to_evict:
                _cache_store.pop(k, None)

    expire_at = time.monotonic() + ttl_seconds
    _cache_store[key] = (value, expire_at)


def _prune_expired() -> None:
    """Dọn dẹp các entry đã quá hạn thời gian TTL."""
    now = time.monotonic()
    expired_keys = [k for k, (_, exp) in list(_cache_store.items()) if now > exp]
    for k in expired_keys:
        _cache_store.pop(k, None)


def clear_cache() -> None:
    """Xóa toàn bộ cache và reset phiên bản dữ liệu (phục vụ test suite)."""
    _cache_store.clear()
    _user_versions.clear()


def _register_orm_events() -> None:
    """
    Đăng ký SQLAlchemy ORM hooks trên Transaction.
    Mỗi khi có Transaction được insert, update hoặc delete,
    hệ thống tự động tăng data_version của owner_id tương ứng.
    """
    try:
        from sqlalchemy import event
        from app.models.transactions import Transaction

        @event.listens_for(Transaction, "after_insert")
        @event.listens_for(Transaction, "after_update")
        @event.listens_for(Transaction, "after_delete")
        def _on_tx_change(mapper: Any, connection: Any, target: Any) -> None:
            owner_id = getattr(target, "owner_id", None)
            if owner_id is not None:
                try:
                    from sqlalchemy import text
                    connection.execute(
                        text("UPDATE users SET data_version = data_version + 1 WHERE id = :uid"),
                        {"uid": owner_id},
                    )
                except Exception:
                    pass
                bump_user_data_version(owner_id)
    except Exception as exc:
        logger.warning("Không thể đăng ký ORM cache hook cho Transaction: %s", exc)


_register_orm_events()
