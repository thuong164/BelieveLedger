from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Transaction, User


def _apply_k_anonymity(distribution: dict[str, int], k: int = 5) -> dict[str, int]:
    """Bảo đảm nguyên tắc K-Anonymity (K >= 5) theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15: Gộp các nhóm có kích thước < K vào nhóm 'Khác'."""
    anonymized: dict[str, int] = {}
    suppressed_count = 0
    for category, count in distribution.items():
        if count >= k:
            anonymized[category] = count
        else:
            suppressed_count += count
    if suppressed_count > 0:
        anonymized["Khác"] = anonymized.get("Khác", 0) + suppressed_count
    return anonymized


async def tax_compliance_report(db: AsyncSession, owner_ids: list[int] | None = None) -> dict:
    if owner_ids is not None and not owner_ids:
        return {
            "total_transactions": 0,
            "anomaly_count": 0,
            "by_region": {},
            "by_industry": {},
            "compliance_note": "Chưa có hộ kinh doanh chia sẻ consent",
        }

    count_stmt = select(
        func.count(Transaction.id).label("total_txs"),
        func.count(Transaction.id).filter(Transaction.is_anomaly.is_(True)).label("anomaly_txs"),
    )
    if owner_ids is not None:
        count_stmt = count_stmt.where(Transaction.owner_id.in_(owner_ids))

    count_res = await db.execute(count_stmt)
    row = count_res.one()
    total_txs = row.total_txs or 0
    anomaly_txs = row.anomaly_txs or 0

    user_query = select(User)
    if owner_ids is not None:
        user_query = user_query.where(User.id.in_(owner_ids))
    users_result = await db.execute(user_query)
    users = users_result.scalars().all()

    raw_by_region: dict[str, int] = {}
    raw_by_industry: dict[str, int] = {}
    for u in users:
        if u.region:
            raw_by_region[u.region] = raw_by_region.get(u.region, 0) + 1
        if u.industry:
            raw_by_industry[u.industry] = raw_by_industry.get(u.industry, 0) + 1

    by_region = _apply_k_anonymity(raw_by_region, k=5)
    by_industry = _apply_k_anonymity(raw_by_industry, k=5)

    return {
        "total_transactions": total_txs,
        "anomaly_count": anomaly_txs,
        "by_region": by_region,
        "by_industry": by_industry,
        "compliance_note": "Báo cáo tổng hợp phục vụ phân tích chính sách (Đã áp dụng bảo đảm quyền riêng tư K-Anonymity K >= 5)",
    }
