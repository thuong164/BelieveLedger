from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Transaction, TransactionCategory, User
from app.modules.accounting.constants import INDUSTRY_GROUP_ALIASES, INDUSTRY_TAX_RATES

VN_TZ = timezone(timedelta(hours=7))


def _parse_period_dates(period: str | None) -> tuple[datetime | None, datetime | None]:
    """Phân giải chuỗi kỳ kế toán (e.g. 2026-Q1, 2026) thành khoảng thời gian [start_date, end_date]."""
    if not period or not isinstance(period, str):
        return None, None
    p = period.strip().upper()
    try:
        if "-Q" in p:
            parts = p.split("-Q")
            if len(parts) == 2 and parts[0].isdigit() and parts[1].isdigit():
                year = int(parts[0])
                q = int(parts[1])
                if q == 1:
                    return datetime(year, 1, 1, tzinfo=VN_TZ), datetime(year, 3, 31, 23, 59, 59, tzinfo=VN_TZ)
                elif q == 2:
                    return datetime(year, 4, 1, tzinfo=VN_TZ), datetime(year, 6, 30, 23, 59, 59, tzinfo=VN_TZ)
                elif q == 3:
                    return datetime(year, 7, 1, tzinfo=VN_TZ), datetime(year, 9, 30, 23, 59, 59, tzinfo=VN_TZ)
                elif q == 4:
                    return datetime(year, 10, 1, tzinfo=VN_TZ), datetime(year, 12, 31, 23, 59, 59, tzinfo=VN_TZ)
        if len(p) == 4 and p.isdigit():
            year = int(p)
            return datetime(year, 1, 1, tzinfo=VN_TZ), datetime(year, 12, 31, 23, 59, 59, tzinfo=VN_TZ)
    except Exception:
        return None, None
    return None, None


async def generate_s1a_report(db: AsyncSession, user: User, period: str) -> dict:
    """Tạo sổ kế toán S1a-HKD theo Thông tư 152/2025/TT-BTC & giám sát ngưỡng 1 tỷ NĐ 141/2026/NĐ-CP."""
    start_date, end_date = _parse_period_dates(period)
    if start_date is None or end_date is None:
        raise ValueError(
            f"Kỳ báo cáo '{period}' không hợp lệ. "
            "Định dạng hỗ trợ: '2026-Q1', '2026-Q2', '2026'."
        )
    from app.modules.analytics.service import get_cash_flow_summary
    summary = await get_cash_flow_summary(db, user.id, days=365)

    # Lũy kế 12 tháng gần nhất (Rolling 12-month Annual Revenue)
    one_year_ago = datetime.now(timezone.utc) - timedelta(days=365)
    annual_tx_result = await db.execute(
        select(Transaction).where(
            Transaction.owner_id == user.id,
            Transaction.category == TransactionCategory.REVENUE,
            Transaction.amount > 0,
            Transaction.transaction_date >= one_year_ago,
        )
    )
    annual_txs = annual_tx_result.scalars().all()
    annual_revenue = sum(t.amount for t in annual_txs)
    if annual_revenue == 0 and summary["total_revenue"] > 0:
        annual_revenue = summary["total_revenue"]

    # Ngưỡng 1.000.000.000 VND theo Nghị định 141/2026/NĐ-CP
    exceeds_threshold = bool(annual_revenue >= 1_000_000_000)

    # Danh sách giao dịch doanh thu chi tiết trong kỳ
    tx_query = (
        select(Transaction)
        .where(
            Transaction.owner_id == user.id,
            Transaction.transaction_date >= start_date,
            Transaction.transaction_date <= end_date,
        )
        .order_by(Transaction.transaction_date.asc())
    )
    all_tx_result = await db.execute(tx_query)
    all_txs = all_tx_result.scalars().all()

    tx_items = [
        {
            "date": t.transaction_date.strftime("%Y-%m-%d"),
            "doc_no": f"HD-{t.id:04d}",
            "description": t.description,
            "revenue": t.amount if t.category == TransactionCategory.REVENUE and t.amount > 0 else 0.0,
            "taxable_group": "Hàng hóa / Dịch vụ" if t.category == TransactionCategory.REVENUE else "Khác",
        }
        for t in all_txs if t.category == TransactionCategory.REVENUE and t.amount > 0
    ]

    return {
        "form": "S1a-HKD",
        "business_name": user.business_name or user.full_name,
        "tax_code": user.tax_code,
        "period": period,
        "total_revenue": summary["total_revenue"],
        "total_expense": summary["total_expense"],
        "net_income": summary["net_cash_flow"],
        "annual_revenue": round(annual_revenue, 2),
        "exceeds_threshold": exceeds_threshold,
        "monthly_breakdown": summary["monthly_breakdown"],
        "transactions": tx_items,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


async def generate_s2a_report(
    db: AsyncSession,
    user: User,
    period: str,
    industry_group: str | None = None,
) -> dict:
    """Tạo Mẫu S2a-HKD: Sổ chi tiết doanh thu bán hàng hóa, dịch vụ theo Thông tư 152/2025/TT-BTC.
    DR-01: industry_group do HKD tự khai hoặc chọn lúc xuất báo cáo (human-gated).
    Nếu chưa khai → trả lỗi yêu cầu chọn nhóm ngành.
    """
    effective_group = industry_group or user.industry_group
    if not effective_group:
        raise ValueError(
            "Hộ kinh doanh chưa khai báo nhóm ngành (industry_group). "
            "Vui lòng chọn nhóm ngành trước khi xuất Mẫu S2a-HKD."
        )

    norm_group = effective_group.lower().strip()
    matched_key = INDUSTRY_GROUP_ALIASES.get(norm_group, norm_group)
    if matched_key not in INDUSTRY_TAX_RATES:
        raise ValueError(
            f"Nhóm ngành '{effective_group}' không hợp lệ. "
            f"Các giá trị hợp lệ: {', '.join(list(INDUSTRY_TAX_RATES.keys()) + list(INDUSTRY_GROUP_ALIASES.keys()))}"
        )

    rates = INDUSTRY_TAX_RATES[matched_key]
    start_date, end_date = _parse_period_dates(period)
    if start_date is None or end_date is None:
        raise ValueError(
            f"Kỳ báo cáo '{period}' không hợp lệ. "
            "Định dạng hỗ trợ: '2026-Q1', '2026-Q2', '2026'."
        )
    from app.modules.analytics.service import get_cash_flow_summary
    summary = await get_cash_flow_summary(db, user.id, days=365)
    annual_rev = summary["total_revenue"]

    # Gate doanh thu 1 tỷ/năm (TT 152/2025 & NĐ 141/2026): dưới ngưỡng thuộc diện S1a
    exceeds_threshold = annual_rev >= 1_000_000_000
    threshold_warning = None
    if not exceeds_threshold:
        threshold_warning = (
            "Doanh thu năm < 1 tỷ đồng - hộ kinh doanh có thể thuộc diện miễn thuế/S1a. "
            "Mẫu S2a này chỉ mang tính tham khảo; vui lòng xác nhận với cơ quan thuế."
        )

    tx_query = select(Transaction).where(
        Transaction.owner_id == user.id,
        Transaction.amount != 0,
    )
    if start_date:
        tx_query = tx_query.where(Transaction.transaction_date >= start_date)
    if end_date:
        tx_query = tx_query.where(Transaction.transaction_date <= end_date)
    tx_query = tx_query.order_by(Transaction.transaction_date.asc())

    tx_result = await db.execute(tx_query)
    period_all_txs = tx_result.scalars().all()

    rev_txs = [t for t in period_all_txs if t.category == TransactionCategory.REVENUE and t.amount > 0]
    exp_txs = [t for t in period_all_txs if t.category == TransactionCategory.EXPENSE]

    period_rev = sum(t.amount for t in rev_txs)
    period_exp = sum(abs(t.amount) for t in exp_txs)

    est_gtgt = period_rev * (rates["gtgt"] / 100.0)
    est_tncn = period_rev * (rates["tncn"] / 100.0)

    annual_est_gtgt = annual_rev * (rates["gtgt"] / 100.0)
    annual_est_tncn = annual_rev * (rates["tncn"] / 100.0)

    tx_items = [
        {
            "date": t.transaction_date.strftime("%Y-%m-%d"),
            "doc_no": f"HD-{t.id:04d}",
            "description": t.description,
            "revenue": t.amount,
            "industry_group_label": rates["label"],
            "gtgt_rate_pct": rates["gtgt"],
            "tncn_rate_pct": rates["tncn"],
            "tax_gtgt": round(t.amount * (rates["gtgt"] / 100.0), 2),
            "tax_tncn": round(t.amount * (rates["tncn"] / 100.0), 2),
        }
        for t in rev_txs
    ]

    return {
        "form": "S2a-HKD",
        "business_name": user.business_name or user.full_name,
        "tax_code": user.tax_code,
        "period": period,
        "industry_group": matched_key,
        "industry_group_label": rates["label"],
        "tax_rates": rates,
        "period_revenue": period_rev,
        "period_expense": period_exp,
        "annual_revenue": annual_rev,
        "total_revenue": period_rev,
        "total_expense": period_exp,
        "exceeds_threshold": exceeds_threshold,
        "threshold_warning": threshold_warning,
        "estimated_tax": {
            "tax_gtgt": round(est_gtgt, 2),
            "tax_tncn": round(est_tncn, 2),
            "total_tax": round(est_gtgt + est_tncn, 2),
        },
        "annual_estimated_tax": {
            "tax_gtgt": round(annual_est_gtgt, 2),
            "tax_tncn": round(annual_est_tncn, 2),
            "total_tax": round(annual_est_gtgt + annual_est_tncn, 2),
        },
        "monthly_breakdown": summary["monthly_breakdown"],
        "transactions": tx_items,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
