from datetime import datetime, timedelta, timezone
import hashlib
import json
import math
from typing import Optional

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache_get, cache_set, make_user_cache_key
from app.models import CashAlert, DataSource, Document, Transaction, TransactionCategory, User
from app.modules.analytics.constants import (
    TOTAL_RECOGNIZED_SOURCE_CHANNELS,
    VN_TZ,
    _build_reason_details,
)
from app.modules.analytics.merkle import (
    build_merkle_tree,
    generate_merkle_proof,
    hash_leaf,
    verify_merkle_proof,
)
from app.modules.transactions.service import (
    batch_reconcile_pos_and_ecom,
    check_benford_law,
    compute_retail_audit_metrics,
)


def current_quarter_period(dt: datetime | None = None) -> str:
    now = (dt or datetime.now(timezone.utc)).astimezone(VN_TZ)
    quarter = (now.month - 1) // 3 + 1
    return f"{now.year}-Q{quarter}"


async def get_cash_flow_summary(
    db: AsyncSession,
    user_id: int,
    days: int | None = 90,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
) -> dict:
    cache_args = {"days": days}
    if start_date is not None:
        cache_args["start_date"] = start_date.isoformat()
    if end_date is not None:
        cache_args["end_date"] = end_date.isoformat()
    cache_key = make_user_cache_key(user_id, "cash_flow_summary", **cache_args)
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    query = select(Transaction).where(Transaction.owner_id == user_id)
    if start_date is not None:
        query = query.where(Transaction.transaction_date >= start_date)
    if end_date is not None:
        query = query.where(Transaction.transaction_date <= end_date)
    if start_date is None and end_date is None and days is not None and days > 0:
        since = datetime.now(timezone.utc) - timedelta(days=days)
        query = query.where(Transaction.transaction_date >= since)
    result = await db.execute(query)
    txs = result.scalars().all()

    revenue = sum(t.amount for t in txs if t.category == TransactionCategory.REVENUE and t.amount > 0)
    NON_OPERATING_OUTFLOW = {TransactionCategory.TRANSFER, TransactionCategory.LOAN}
    expense = sum(
        abs(t.amount) for t in txs
        if t.category == TransactionCategory.EXPENSE
        or (t.amount < 0 and t.category not in NON_OPERATING_OUTFLOW)
    )
    net = revenue - expense

    monthly: dict[str, dict] = {}
    for t in txs:
        # Group theo tháng VN (ICT), không dùng UTC - tránh lệch ngày quanh ranh giới tháng
        key = t.transaction_date.astimezone(VN_TZ).strftime("%Y-%m")
        if key not in monthly:
            monthly[key] = {"revenue": 0.0, "expense": 0.0}
        if t.category == TransactionCategory.REVENUE and t.amount > 0:
            monthly[key]["revenue"] += t.amount
        elif t.category == TransactionCategory.EXPENSE or (t.amount < 0 and t.category not in NON_OPERATING_OUTFLOW):
            monthly[key]["expense"] += abs(t.amount)

    summary_data = {
        "period_days": days if days and days > 0 else None,
        "total_revenue": revenue,
        "total_expense": expense,
        "net_cash_flow": net,
        "transaction_count": len(txs),
        "monthly_breakdown": monthly,
    }
    cache_set(cache_key, summary_data, ttl_seconds=300)
    return summary_data


async def forecast_cash_flow(db: AsyncSession, user_id: int, horizon: int = 30) -> dict:
    cache_key = make_user_cache_key(user_id, "forecast_cash_flow", horizon=horizon)
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    since = datetime.now(timezone.utc) - timedelta(days=180)
    tx_result = await db.execute(
        select(Transaction)
        .where(Transaction.owner_id == user_id, Transaction.transaction_date >= since)
        .order_by(Transaction.transaction_date.asc())
    )
    txs = tx_result.scalars().all()

    if len(txs) < 7:
        return {
            "horizon_days": horizon,
            "method": "insufficient_data",
            "forecast": [],
            "message": "Cần ít nhất 7 giao dịch trong 180 ngày gần nhất để dự báo",
        }

    # 1. Opening balance thực tế từ toàn bộ lịch sử
    balance_result = await db.execute(
        select(func.coalesce(func.sum(Transaction.amount), 0.0)).where(Transaction.owner_id == user_id)
    )
    current_balance = float(balance_result.scalar() or 0.0)

    # 2. Zero-imputed continuous daily grid
    min_date = min(t.transaction_date for t in txs).date()
    max_date = max(t.transaction_date for t in txs).date()

    daily_inflow: dict = {}
    daily_outflow: dict = {}

    cur_d = min_date
    while cur_d <= max_date:
        daily_inflow[cur_d] = 0.0
        daily_outflow[cur_d] = 0.0
        cur_d += timedelta(days=1)

    for t in txs:
        t_d = t.transaction_date.date()
        if t_d in daily_inflow:
            if t.amount > 0:
                daily_inflow[t_d] += t.amount
            else:
                daily_outflow[t_d] += abs(t.amount)

    date_list = sorted(daily_inflow.keys())
    inflows = [daily_inflow[d] for d in date_list]
    outflows = [daily_outflow[d] for d in date_list]
    net_flows = [inflows[k] - outflows[k] for k in range(len(date_list))]

    mean_inflow = sum(inflows) / max(len(inflows), 1)
    mean_outflow = sum(outflows) / max(len(outflows), 1)
    mean_net = sum(net_flows) / max(len(net_flows), 1)

    # Baseline từ ngày có giao dịch thực (tránh zero-imputation làm phẳng mean)
    active_inflows = [v for v in inflows if v > 0]
    active_outflows = [v for v in outflows if v > 0]
    active_net = [net_flows[k] for k in range(len(net_flows)) if inflows[k] > 0 or outflows[k] > 0]

    baseline_inflow = sum(active_inflows) / len(active_inflows) if active_inflows else mean_inflow
    baseline_outflow = sum(active_outflows) / len(active_outflows) if active_outflows else mean_outflow

    # Xu hướng gần: 14 ngày cuối (ưu tiên ngày có dòng tiền)
    recent_window = date_list[-14:] if len(date_list) >= 14 else date_list
    recent_in = [daily_inflow[d] for d in recent_window if daily_inflow[d] > 0]
    recent_out = [daily_outflow[d] for d in recent_window if daily_outflow[d] > 0]
    recent_in_mean = sum(recent_in) / len(recent_in) if recent_in else baseline_inflow
    recent_out_mean = sum(recent_out) / len(recent_out) if recent_out else baseline_outflow

    var_net = sum((x - mean_net) ** 2 for x in (active_net or net_flows)) / max(len(active_net or net_flows) - 1, 1)
    std_net = max(var_net ** 0.5, abs(mean_net) * 0.15, 100_000.0)

    # 3. Day-of-week Seasonality (Inflow vs Outflow)
    dow_in: dict[int, list[float]] = {i: [] for i in range(7)}
    dow_out: dict[int, list[float]] = {i: [] for i in range(7)}
    for d in date_list:
        dow = d.weekday()
        dow_in[dow].append(daily_inflow[d])
        dow_out[dow].append(daily_outflow[d])

    dow_in_mult: dict[int, float] = {}
    dow_out_mult: dict[int, float] = {}
    default_seasonality = {0: 0.92, 1: 0.95, 2: 0.98, 3: 1.02, 4: 1.10, 5: 1.18, 6: 1.05}

    for dow in range(7):
        in_vals = [daily_inflow[d] for d in date_list if d.weekday() == dow and daily_inflow[d] > 0]
        if len(in_vals) >= 2 and baseline_inflow > 1000:
            dow_in_mult[dow] = max(0.6, min(1.6, (sum(in_vals) / len(in_vals)) / baseline_inflow))
        else:
            dow_in_mult[dow] = default_seasonality.get(dow, 1.0)

        out_vals = [daily_outflow[d] for d in date_list if d.weekday() == dow and daily_outflow[d] > 0]
        if len(out_vals) >= 2 and baseline_outflow > 1000:
            dow_out_mult[dow] = max(0.6, min(1.6, (sum(out_vals) / len(out_vals)) / baseline_outflow))
        else:
            dow_out_mult[dow] = 1.0

    # Chuẩn hóa trọng số mùa vụ DOW sao cho trung bình 7 ngày bằng 1.0
    avg_in_mult = sum(dow_in_mult.values()) / 7.0
    if avg_in_mult > 0:
        dow_in_mult = {k: v / avg_in_mult for k, v in dow_in_mult.items()}
    avg_out_mult = sum(dow_out_mult.values()) / 7.0
    if avg_out_mult > 0:
        dow_out_mult = {k: v / avg_out_mult for k, v in dow_out_mult.items()}

    # Tần suất phát sinh dòng tiền thực tế (Xác suất ngày hoạt động)
    p_active_in = len(active_inflows) / max(len(date_list), 1)
    p_active_out = len(active_outflows) / max(len(date_list), 1)

    # 4. Short-term momentum từ inflow gần nhất vs baseline
    momentum = max(0.85, min(1.25, (recent_in_mean / baseline_inflow))) if baseline_inflow > 1000 else 1.0
    outflow_trend = max(0.85, min(1.25, (recent_out_mean / baseline_outflow))) if baseline_outflow > 1000 else 1.0

    # 5. Multi-step projection
    forecast = []
    running_balance = current_balance
    now = datetime.now(timezone.utc)

    for i in range(1, horizon + 1):
        day = now + timedelta(days=i)
        dow = day.weekday()
        decay_momentum = 1.0 + (momentum - 1.0) * (0.92 ** i)
        decay_outflow = 1.0 + (outflow_trend - 1.0) * (0.90 ** i)

        pred_in = recent_in_mean * p_active_in * dow_in_mult.get(dow, 1.0) * decay_momentum
        pred_out = recent_out_mean * p_active_out * dow_out_mult.get(dow, 1.0) * decay_outflow
        predicted = pred_in - pred_out
        running_balance += predicted

        # Fan Chart: mở rộng theo ngày + biến động thực tế gần nhất
        recent_std = 0.0
        if len(recent_window) >= 2:
            recent_nets = [daily_inflow[d] - daily_outflow[d] for d in recent_window]
            r_mean = sum(recent_nets) / len(recent_nets)
            recent_std = (sum((x - r_mean) ** 2 for x in recent_nets) / max(len(recent_nets) - 1, 1)) ** 0.5

        base_uncertainty = max(std_net, recent_std, abs(predicted) * 0.12, 50_000.0)
        fan_expansion = (1.0 + 0.05 * i) ** 0.5
        margin = 1.96 * base_uncertainty * fan_expansion

        forecast.append(
            {
                "date": day.date().isoformat(),
                "predicted_inflow": round(pred_in, 2),
                "predicted_outflow": round(pred_out, 2),
                "predicted_flow": round(predicted, 2),
                "predicted_balance": round(running_balance, 2),
                "lower_bound": round(predicted - margin, 2),
                "upper_bound": round(predicted + margin, 2),
            }
        )

    result = {
        "horizon_days": horizon,
        "method": "active_day_seasonal_decomposition",
        "opening_balance": round(current_balance, 2),
        "baseline_inflow": round(baseline_inflow, 2),
        "baseline_outflow": round(baseline_outflow, 2),
        "recent_inflow": round(recent_in_mean, 2),
        "recent_outflow": round(recent_out_mean, 2),
        "forecast": forecast,
    }
    cache_set(cache_key, result, ttl_seconds=300)
    return result


async def compute_trust_score(db: AsyncSession, user_id: int) -> dict:
    cache_key = make_user_cache_key(user_id, "trust_score")
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    result = await db.execute(select(Transaction).where(Transaction.owner_id == user_id))
    txs = result.scalars().all()
    if not txs:
        return {
            "score": 0.0,
            "verified_sources": [],
            "anomaly_count": 0,
            "transaction_count": 0,
            "tier_breakdown": [],
            "bank_grade_eligible": False,
            "has_data": False,
        }

    sources = sorted(list({t.source.value for t in txs}))
    anomalies = sum(1 for t in txs if t.is_anomaly)

    # Phân tầng Data Trust Tiers:
    # Tier 1: Open API Ngân hàng (open_api, bank_api)
    # Tier 2: Hóa đơn điện tử TT78 / POS / TMĐT (invoice, pos, ecommerce)
    # Tier 3: File sao kê CSV/XLSX / Nhập tay (bank_statement, manual)
    t1_txs = [t for t in txs if t.source.value in ("open_api", "bank_api")]
    t2_txs = [t for t in txs if t.source.value in ("invoice", "pos", "ecommerce")]
    t3_txs = [t for t in txs if t.source.value in ("bank_statement", "manual", "csv")]

    t1_amount = sum(abs(t.amount) for t in t1_txs)
    t2_amount = sum(abs(t.amount) for t in t2_txs)
    t3_amount = sum(abs(t.amount) for t in t3_txs)
    total_amount = t1_amount + t2_amount + t3_amount

    if total_amount > 0:
        t1_pct = round(t1_amount / total_amount * 100, 1)
        t2_pct = round(t2_amount / total_amount * 100, 1)
        t3_pct = round(t3_amount / total_amount * 100, 1)
    else:
        # Fallback theo tỷ lệ số lượng giao dịch nếu amount = 0
        t1_pct = round(len(t1_txs) / len(txs) * 100, 1)
        t2_pct = round(len(t2_txs) / len(txs) * 100, 1)
        t3_pct = round(len(t3_txs) / len(txs) * 100, 1)

    tier_breakdown = [
        {
            "tier": 1,
            "label": "Tier 1 - Open API Ngân hàng",
            "amount": round(t1_amount, 2),
            "pct": t1_pct,
            "sources": sorted(list({t.source.value for t in t1_txs})),
        },
        {
            "tier": 2,
            "label": "Tier 2 - Hóa đơn điện tử XML / POS",
            "amount": round(t2_amount, 2),
            "pct": t2_pct,
            "sources": sorted(list({t.source.value for t in t2_txs})),
        },
        {
            "tier": 3,
            "label": "Tier 3 - File CSV/XLSX tự tải lên",
            "amount": round(t3_amount, 2),
            "pct": t3_pct,
            "sources": sorted(list({t.source.value for t in t3_txs})),
        },
    ]

    has_tier1_or_2 = len(t1_txs) > 0 or len(t2_txs) > 0
    tier1_2_pct = t1_pct + t2_pct
    bank_grade_eligible = bool(has_tier1_or_2 and tier1_2_pct >= 50.0 and anomalies == 0)

    weighted_score = (t1_pct * 1.0 + t2_pct * 0.85 + t3_pct * 0.60)
    if len(sources) >= 2:
        weighted_score = min(weighted_score + 10.0, 100.0)
    final_score = max(0.0, min(100.0, weighted_score - anomalies * 5.0))

    trust_res = {
        "score": round(final_score, 1),
        "verified_sources": sources,
        "anomaly_count": anomalies,
        "transaction_count": len(txs),
        "tier_breakdown": tier_breakdown,
        "tier1_ratio": round(t1_pct / 100.0, 4),
        "tier2_ratio": round(t2_pct / 100.0, 4),
        "bank_grade_eligible": bank_grade_eligible,
        "has_data": True,
    }
    cache_set(cache_key, trust_res, ttl_seconds=300)
    return trust_res


async def compute_financial_health(db: AsyncSession, user_id: int, days: int | None = None) -> dict:
    cache_key = make_user_cache_key(user_id, "financial_health", days=days)
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    summary = await get_cash_flow_summary(db, user_id, days=days)
    if summary["transaction_count"] == 0:
        return {
            "score": 0.0,
            "profit_margin_pct": 0.0,
            "expense_ratio_pct": 0.0,
            "net_cash_flow": 0.0,
            "indicators": {
                "revenue_stability": {
                    "score": 0.0,
                    "reason_codes": [],
                    "reason_details": [],
                    "provenance": {"tier": "Tier 3", "sources": [], "coverage_pct": 0.0},
                },
                "liquidity": {
                    "score": 0.0,
                    "reason_codes": [],
                    "reason_details": [],
                    "provenance": {"tier": "Tier 3", "sources": [], "coverage_pct": 0.0},
                },
                "business_efficiency": {
                    "score": 0.0,
                    "reason_codes": [],
                    "reason_details": [],
                    "provenance": {"tier": "Tier 3", "sources": [], "coverage_pct": 0.0},
                },
                "financial_discipline": {
                    "score": 0.0,
                    "reason_codes": [],
                    "reason_details": [],
                    "provenance": {"tier": "Tier 3", "sources": [], "coverage_pct": 0.0},
                },
                "data_quality": {
                    "score": 0.0,
                    "reason_codes": [],
                    "reason_details": [],
                    "provenance": {"tier": "Tier 3", "sources": [], "coverage_pct": 0.0},
                },
            },
            "has_data": False,
        }

    revenue = summary["total_revenue"]
    expense = summary["total_expense"]
    net = summary["net_cash_flow"]

    profit_margin = (net / revenue * 100) if revenue > 0 else 0.0
    expense_ratio = (expense / revenue * 100) if revenue > 0 else 100.0

    trust = await compute_trust_score(db, user_id)
    tx_result = await db.execute(select(Transaction).where(Transaction.owner_id == user_id))
    all_txs = tx_result.scalars().all()
    anomalies = sum(1 for t in all_txs if t.is_anomaly)

    # 1. Revenue Stability (Trọng số 25%)
    monthly = summary["monthly_breakdown"]
    months_count = len(monthly)
    rev_sources = sorted(list({t.source.value for t in all_txs if t.category == TransactionCategory.REVENUE and t.amount > 0}))
    has_t1_t2 = any(s in ("open_api", "bank_api", "invoice", "pos", "ecommerce") for s in rev_sources)

    cv = 0.0
    if months_count >= 2:
        rev_values = [m["revenue"] for m in monthly.values()]
        mean_rev = sum(rev_values) / months_count
        if mean_rev > 0:
            var_rev = sum((v - mean_rev) ** 2 for v in rev_values) / months_count
            std_rev = var_rev ** 0.5
            cv = std_rev / mean_rev
            s_rev = max(25.0, min(100.0, 100.0 / (1.0 + 1.2 * cv)))
        else:
            s_rev = 0.0
    elif months_count == 1:
        s_rev = 75.0 if revenue > 0 else 0.0
    else:
        s_rev = 0.0

    rev_reason_codes = []
    if s_rev >= 60.0:
        rev_reason_codes.extend(["R1", "PR-02"])
    elif months_count >= 2 and (cv > 0.40 or s_rev < 50.0):
        rev_reason_codes.append("AR-02")

    rev_coverage = round(
        len([m for m in monthly.values() if m["revenue"] > 0]) / max(months_count, 1) * 100, 1
    ) if months_count > 0 else 0.0

    revenue_stability = {
        "score": round(s_rev, 1),
        "weight": 25.0,
        "reason_codes": rev_reason_codes,
        "reason_details": _build_reason_details(rev_reason_codes),
        "provenance": {
            "tier": "Tier 1 & 2" if has_t1_t2 else "Tier 3",
            "sources": rev_sources,
            "coverage_pct": rev_coverage,
        },
    }

    # 2. Liquidity (Trọng số 25%)
    nfr = (net / revenue) if revenue > 0 else 0.0
    if revenue > 0:
        s_liq = min(100.0, max(0.0, 50.0 + 250.0 * nfr))
    else:
        s_liq = 0.0 if net < 0 else 50.0

    liq_reason_codes = []
    if net > 0 or s_liq >= 60.0:
        liq_reason_codes.extend(["R2", "PR-01"])
    if net < 0:
        liq_reason_codes.append("AR-01")

    pos_months = len([m for m in monthly.values() if (m["revenue"] - m["expense"]) > 0])
    if months_count >= 2 and pos_months < (months_count / 2):
        if "AR-01" not in liq_reason_codes:
            liq_reason_codes.append("AR-01")

    liq_coverage = round(pos_months / max(months_count, 1) * 100, 1) if months_count > 0 else 0.0

    liquidity = {
        "score": round(s_liq, 1),
        "weight": 25.0,
        "reason_codes": liq_reason_codes,
        "reason_details": _build_reason_details(liq_reason_codes),
        "provenance": {
            "tier": "Tier 1 & 2" if has_t1_t2 else "Tier 3",
            "sources": sorted(list({t.source.value for t in all_txs})),
            "coverage_pct": liq_coverage,
        },
    }

    # 3. Business Efficiency (Trọng số 20%)
    if revenue > 0:
        s_eff = max(0.0, min(100.0, (100.0 - expense_ratio * 0.8) + max(profit_margin * 0.2, 0.0)))
        if expense_ratio < 70.0:
            s_eff = max(s_eff, 80.0)
        elif expense_ratio < 85.0:
            s_eff = max(s_eff, 65.0)
    else:
        s_eff = 0.0

    eff_reason_codes = []
    if expense_ratio <= 85.0 and revenue > 0:
        eff_reason_codes.extend(["R3", "PR-03"])
    elif expense_ratio > 85.0:
        eff_reason_codes.append("AR-03")

    business_efficiency = {
        "score": round(s_eff, 1),
        "weight": 20.0,
        "reason_codes": eff_reason_codes,
        "reason_details": _build_reason_details(eff_reason_codes),
        "provenance": {
            "tier": "Tier 1 & 2" if has_t1_t2 else "Tier 3",
            "sources": sorted(list({t.source.value for t in all_txs})),
            "coverage_pct": round(min(max(profit_margin, 0.0), 100.0), 1),
        },
    }

    # 4. Financial Discipline (Trọng số 15%)
    s_dis = 100.0
    s_dis -= anomalies * 15.0
    if net < 0:
        s_dis -= 20.0
    if expense_ratio > 85.0:
        s_dis -= 10.0
    if summary["transaction_count"] < 10:
        s_dis -= 10.0
    s_dis = max(0.0, min(100.0, s_dis))

    dis_reason_codes = []
    if s_dis >= 60.0 and anomalies == 0:
        dis_reason_codes.extend(["R4", "PR-05"])
    if anomalies > 0:
        dis_reason_codes.append("AR-06")

    financial_discipline = {
        "score": round(s_dis, 1),
        "weight": 15.0,
        "reason_codes": dis_reason_codes,
        "reason_details": _build_reason_details(dis_reason_codes),
        "provenance": {
            "tier": "Tier 1 & 2" if has_t1_t2 else "Tier 3",
            "sources": sorted(list({t.source.value for t in all_txs})),
            "coverage_pct": 100.0 if anomalies == 0 else max(0.0, 100.0 - anomalies * 20.0),
        },
    }

    # 5. Data Quality (Trọng số 15%)
    s_qua = float(trust["score"])
    qua_reason_codes = []
    if s_qua >= 60.0:
        qua_reason_codes.append("R5")
    if trust.get("bank_grade_eligible", False) and (trust.get("tier1_ratio", 0.0) + trust.get("tier2_ratio", 0.0)) >= 0.70:
        qua_reason_codes.append("PR-04")
    if not trust["bank_grade_eligible"] and len(trust.get("verified_sources", [])) <= 1:
        qua_reason_codes.append("AR-05")

    data_quality = {
        "score": round(s_qua, 1),
        "weight": 15.0,
        "reason_codes": qua_reason_codes,
        "reason_details": _build_reason_details(qua_reason_codes),
        "provenance": {
            "tier": "Tier 1 & 2" if trust["bank_grade_eligible"] else "Tier 3",
            "sources": trust["verified_sources"],
            "coverage_pct": round(s_qua, 1),
        },
    }

    total_score = (
        0.25 * s_rev +
        0.25 * s_liq +
        0.20 * s_eff +
        0.15 * s_dis +
        0.15 * s_qua
    )
    total_score = max(0.0, min(100.0, total_score))

    health_res = {
        "score": round(total_score, 1),
        "profit_margin_pct": round(profit_margin, 2),
        "expense_ratio_pct": round(expense_ratio, 2),
        "net_cash_flow": net,
        "indicators": {
            "revenue_stability": revenue_stability,
            "liquidity": liquidity,
            "business_efficiency": business_efficiency,
            "financial_discipline": financial_discipline,
            "data_quality": data_quality,
        },
        "has_data": True,
    }
    cache_set(cache_key, health_res, ttl_seconds=300)
    return health_res


async def compute_stress_test(db: AsyncSession, user_id: int) -> dict:
    cache_key = make_user_cache_key(user_id, "stress_test")
    cached = cache_get(cache_key)
    if cached is not None:
        return cached
    summary = await get_cash_flow_summary(db, user_id, days=None)
    rev = summary["total_revenue"]
    exp = summary["total_expense"]
    net = summary["net_cash_flow"]
    months_count = max(len(summary["monthly_breakdown"]), 1)

    m_rev = rev / months_count
    m_exp = exp / months_count
    cash_reserve = max(net, m_rev * 0.5, 5_000_000.0) if rev > 0 else 0.0

    scenarios = {}
    shock_configs = [
        ("-10", 0.10),
        ("-20", 0.20),
        ("-25", 0.25),
        ("-30", 0.30),
        ("-40", 0.40),
    ]

    base_debt_service = max(rev * 0.30 / 12.0, 1.0) if rev > 0 else 1.0

    for key, delta in shock_configs:
        stressed_rev = rev * (1.0 - delta)
        monthly_repayment_capacity = max(stressed_rev * 0.30 / 12.0, 0.0)

        stressed_m_rev = m_rev * (1.0 - delta)
        stressed_m_net = stressed_m_rev - m_exp

        stressed_op_cf = max(stressed_m_net, 0.0) if rev > 0 else 0.0
        dscr = round(stressed_op_cf / base_debt_service, 2) if base_debt_service > 0 else 0.0

        if m_exp > 0:
            if stressed_m_net >= 0:
                buffer_months = (cash_reserve + stressed_m_net * 3.0) / m_exp
            else:
                buffer_months = cash_reserve / max(abs(stressed_m_net), 1.0)
            buffer_months = max(0.0, min(12.0, buffer_months))
        else:
            buffer_months = 6.0 if rev > 0 else 0.0

        buffer_months = round(buffer_months, 1)

        if dscr >= 1.5 and buffer_months >= 3.0:
            status = "safe"
        elif dscr >= 1.0 and buffer_months >= 1.0:
            status = "watch"
        else:
            status = "caution"

        drop_pct_int = int(round(delta * 100))
        if dscr >= 1.5:
            notes = f"Kịch bản sụt giảm {drop_pct_int}%: Dòng tiền vận hành thặng dư vững chắc (DSCR = {dscr:.2f}x ≥ 1.5x), đảm bảo khả năng trả nợ tốt."
        elif dscr >= 1.0:
            notes = f"Kịch bản sụt giảm {drop_pct_int}%: Dòng tiền hòa vốn vừa đủ bù đắp nghĩa vụ nợ (DSCR = {dscr:.2f}x), cần theo dõi định kỳ và kiểm soát chi phí."
        else:
            notes = f"Kịch bản sụt giảm {drop_pct_int}%: Cảnh báo thâm hụt dòng tiền (DSCR = {dscr:.2f}x < 1.0x), không đủ bù đắp nghĩa vụ nợ từ dòng tiền vận hành."

        scenarios[key] = {
            "monthly_repayment_capacity": round(monthly_repayment_capacity, 2),
            "cash_buffer_months": buffer_months,
            "dscr": dscr,
            "revenue_drop_pct": round(delta * 100, 1),
            "stressed_monthly_revenue": round(stressed_m_rev, 2),
            "stressed_monthly_net": round(stressed_m_net, 2),
            "status": status,
            "notes": notes,
        }

    stress_res = {
        "scenarios": scenarios,
        "baseline_revenue": round(rev, 2),
        "baseline_net_cash_flow": round(net, 2),
        "monthly_debt_service": round(base_debt_service, 2),
    }
    cache_set(cache_key, stress_res, ttl_seconds=300)
    return stress_res


def compute_tax_readiness_score(
    trust_score: float,
    financial_health_score: float,
    verified_sources: list[str],
    has_data: bool = False,
) -> float:
    if not has_data:
        return 0.0
    multi_source_bonus = 20.0 if len(verified_sources) >= 2 else 0.0
    raw_score = (trust_score * 0.4) + (financial_health_score * 0.4) + multi_source_bonus
    return round(min(100.0, max(0.0, raw_score)), 1)


def compute_data_completeness_pct(verified_sources: list[str]) -> float:
    distinct_sources = set(verified_sources)
    return round(min(100.0, (len(distinct_sources) / TOTAL_RECOGNIZED_SOURCE_CHANNELS) * 100.0), 1)


async def check_cash_alerts(db: AsyncSession, user_id: int, threshold: float = 5_000_000) -> list[CashAlert]:
    await db.execute(delete(CashAlert).where(CashAlert.owner_id == user_id))
    forecast = await forecast_cash_flow(db, user_id, horizon=30)
    alerts: list[CashAlert] = []
    seen_dates: set[str] = set()

    for point in forecast.get("forecast", []):
        balance = point["predicted_balance"]
        alert_date = datetime.fromisoformat(point["date"]).replace(tzinfo=timezone.utc)
        date_key = alert_date.date().isoformat()
        if balance < threshold and date_key not in seen_dates:
            alert = CashAlert(
                owner_id=user_id,
                alert_date=alert_date,
                predicted_balance=balance,
                threshold=threshold,
                message=f"Dự báo số dư thấp ({balance:,.0f} VND) vào {point['date']}",
            )
            db.add(alert)
            alerts.append(alert)
            seen_dates.add(date_key)

    await db.flush()
    return alerts


async def triangulation_matrix(db: AsyncSession, user_id: int, window_days: int = 5) -> dict:
    result = await db.execute(
        select(Transaction)
        .where(Transaction.owner_id == user_id)
        .order_by(Transaction.transaction_date)
    )
    txs = list(result.scalars().all())

    doc_res = await db.execute(select(Document).where(Document.owner_id == user_id))
    docs = list(doc_res.scalars().all())

    bank_txs = [t for t in txs if t.source in (DataSource.BANK_STATEMENT,)]
    pos_txs = [t for t in txs if t.source in (DataSource.POS,)]
    ecom_txs = [t for t in txs if t.source in (DataSource.ECOMMERCE,)]
    all_pos_ecom = [t for t in txs if t.source in (DataSource.POS, DataSource.ECOMMERCE)]
    tax_txs = [t for t in txs if t.source in (DataSource.INVOICE,)]
    manual_txs = [t for t in txs if t.source in (DataSource.MANUAL,)]

    NON_REVENUE_CATEGORIES = {TransactionCategory.LOAN, TransactionCategory.TRANSFER, TransactionCategory.EXPENSE}
    bank_inflow = sum(
        t.amount
        for t in bank_txs
        if t.amount > 0 and t.category not in NON_REVENUE_CATEGORIES
    )
    pos_sales = sum(t.amount for t in all_pos_ecom if t.amount > 0)
    tax_invoices = sum(t.amount for t in tax_txs if t.amount > 0)
    manual_sales = sum(
        t.amount
        for t in manual_txs
        if t.amount > 0 and t.category not in NON_REVENUE_CATEGORIES
    )

    cash_capture_ratio = round(bank_inflow / max(pos_sales, 1.0), 3) if pos_sales > 0 else 1.0
    industry_benchmark = 0.650

    flags: list[str] = []
    tamper_status = "CLEAN"

    for doc in docs:
        if doc.meta and isinstance(doc.meta, dict):
            doc_flags = doc.meta.get("flags", [])
            if "INVALID_SIGNATURE_TAMPERED" in doc_flags:
                if "INVALID_SIGNATURE_TAMPERED" not in flags:
                    flags.append("INVALID_SIGNATURE_TAMPERED")
                tamper_status = "TAMPERED"
            if "INVOICE_CANCELLED" in doc_flags:
                if "INVOICE_CANCELLED" not in flags:
                    flags.append("INVOICE_CANCELLED")
            xml_v = doc.meta.get("xml_verification")
            if isinstance(xml_v, dict):
                if xml_v.get("flags"):
                    for f in xml_v["flags"]:
                        if f not in flags:
                            flags.append(f)
                    if not xml_v.get("is_signature_valid", True):
                        tamper_status = "TAMPERED"

    bank_index: dict[tuple[int, int], list[Transaction]] = {}
    for b_tx in bank_txs:
        if b_tx.amount <= 0:
            continue
        b_date = b_tx.transaction_date
        if b_date.tzinfo is None:
            b_date = b_date.replace(tzinfo=timezone.utc)
        day_idx = b_date.toordinal()
        bucket = day_idx // max(window_days, 1)
        amt_bin = int(math.log(max(b_tx.amount, 1.0), 1.15))
        bank_index.setdefault((bucket, amt_bin), []).append(b_tx)

    reconciled_amount = 0.0
    used_bank_tx_ids: set[int] = set()
    used_pos_tx_ids: set[int] = set()

    target_txs = pos_txs + tax_txs
    for tx in target_txs:
        if tx.amount <= 0:
            continue
        t_date = tx.transaction_date
        if t_date.tzinfo is None:
            t_date = t_date.replace(tzinfo=timezone.utc)
        day_idx = t_date.toordinal()
        bucket = day_idx // max(window_days, 1)
        amt_bin = int(math.log(max(tx.amount, 1.0), 1.15))

        matched = False
        for b_offset in (-1, 0, 1):
            for a_offset in (-1, 0, 1):
                candidates = bank_index.get((bucket + b_offset, amt_bin + a_offset), [])
                for cand in candidates:
                    if cand.id in used_bank_tx_ids:
                        continue
                    cand_date = cand.transaction_date
                    if cand_date.tzinfo is None:
                        cand_date = cand_date.replace(tzinfo=timezone.utc)
                    if abs((t_date - cand_date).days) <= window_days:
                        amt_diff = abs(tx.amount - cand.amount) / max(tx.amount, cand.amount, 1.0)
                        if amt_diff <= 0.05:
                            reconciled_amount += tx.amount
                            used_bank_tx_ids.add(cand.id)
                            if tx.source == DataSource.POS:
                                used_pos_tx_ids.add(tx.id)
                            matched = True
                            break
                if matched:
                    break

    remaining_pos_txs = [p for p in pos_txs if p.id not in used_pos_tx_ids]
    batch_res = batch_reconcile_pos_and_ecom(
        bank_txs, remaining_pos_txs, ecom_txs,
        window_days=min(window_days, 3),
        used_bank_ids=used_bank_tx_ids,
    )

    retail_audit = compute_retail_audit_metrics(txs, bank_txs=bank_txs)
    for f in retail_audit.get("flags", []):
        if f not in flags:
            flags.append(f)

    all_reconcile_targets = pos_txs + ecom_txs + tax_txs
    target_total = sum(t.amount for t in all_reconcile_targets if t.amount > 0)
    total_reconciled_volume = reconciled_amount + batch_res["batch_reconciled_volume"]
    reconciled_volume_pct = (
        round(min(total_reconciled_volume / max(target_total, 1.0) * 100, 100.0), 1)
        if target_total > 0
        else 100.0
    )

    rev_amounts = [t.amount for t in txs if t.amount > 0 and t.category == TransactionCategory.REVENUE]
    if not rev_amounts:
        rev_amounts = [t.amount for t in txs if t.amount > 0]

    benford_res = check_benford_law(rev_amounts)
    benford_mad = benford_res["mad"]
    benford_status = "ANOMALY" if benford_res["is_anomaly"] else (
        "INSUFFICIENT_DATA" if benford_res["conformity"] == "insufficient_data" else "NORMAL"
    )

    if benford_res["is_anomaly"]:
        if retail_audit["tsr"]["status"] == "NORMAL":
            benford_status = "RETAIL_EXEMPT"
        else:
            if "COLLUSION_SYNTHETIC_FRAUD" not in flags:
                flags.append("COLLUSION_SYNTHETIC_FRAUD")
            if "BENFORD_NON_CONFORMITY_ANOMALY" not in flags:
                flags.append("BENFORD_NON_CONFORMITY_ANOMALY")

    if manual_sales > 0:
        base_anchor = bank_inflow + (pos_sales * 0.5)
        if base_anchor > 0:
            excess = (manual_sales - base_anchor) / base_anchor
            if excess > 0.25:
                if "REVENUE_INFLATION_ANOMALY" not in flags:
                    flags.append("REVENUE_INFLATION_ANOMALY")
                tamper_status = "INFLATED"
        elif bank_inflow == 0 and pos_sales == 0 and manual_sales >= 50_000_000:
            if "REVENUE_INFLATION_ANOMALY" not in flags:
                flags.append("REVENUE_INFLATION_ANOMALY")
            tamper_status = "INFLATED"

    if pos_sales > 0 and cash_capture_ratio < 0.10:
        if "CASH_CAPTURE_LEAKAGE" not in flags:
            flags.append("CASH_CAPTURE_LEAKAGE")

    return {
        "bank_inflow": round(bank_inflow, 2),
        "pos_sales": round(pos_sales, 2),
        "tax_invoices": round(tax_invoices, 2),
        "cash_capture_ratio": cash_capture_ratio,
        "industry_benchmark": industry_benchmark,
        "benford_mad": benford_mad,
        "benford_status": benford_status,
        "timing_lag_buffer_days": window_days,
        "tamper_status": tamper_status,
        "flags": flags,
        "reconciled_volume_pct": reconciled_volume_pct,
        "reconciliation_match_pct": reconciled_volume_pct,
        "retail_audit": retail_audit,
        "batch_reconciliation": batch_res,
        "details": {
            "bank_tx_count": len(bank_txs),
            "pos_tx_count": len(pos_txs),
            "tax_tx_count": len(tax_txs),
            "manual_tx_count": len(manual_txs),
            "manual_sales": round(manual_sales, 2),
            "benford_distribution": benford_res.get("observed_distribution", {}),
            "single_reconciled_amount": round(reconciled_amount, 2),
            "batch_reconciled_amount": round(batch_res["batch_reconciled_volume"], 2),
        },
    }


async def compute_per_metric_trust(db: AsyncSession, user_id: int) -> dict:
    cache_key = make_user_cache_key(user_id, "per_metric_trust")
    cached = cache_get(cache_key)
    if cached is not None:
        return cached
    tri_matrix = await triangulation_matrix(db, user_id)
    now_iso = datetime.now(timezone.utc).isoformat()

    result = await db.execute(
        select(Transaction)
        .where(Transaction.owner_id == user_id)
        .order_by(Transaction.transaction_date, Transaction.id)
    )
    txs = list(result.scalars().all())

    doc_res = await db.execute(
        select(Document)
        .where(Document.owner_id == user_id)
        .order_by(Document.created_at, Document.id)
    )
    docs = list(doc_res.scalars().all())

    NON_REVENUE_CATEGORIES = {TransactionCategory.LOAN, TransactionCategory.TRANSFER, TransactionCategory.EXPENSE}
    bank_rev = sum(
        t.amount
        for t in txs
        if t.source == DataSource.BANK_STATEMENT
        and t.amount > 0
        and t.category not in NON_REVENUE_CATEGORIES
    )
    tax_rev = sum(t.amount for t in txs if t.source == DataSource.INVOICE and t.amount > 0)
    pos_rev = sum(t.amount for t in txs if t.source in (DataSource.POS, DataSource.ECOMMERCE) and t.amount > 0)
    manual_rev = sum(
        t.amount
        for t in txs
        if t.source == DataSource.MANUAL
        and t.amount > 0
        and t.category not in NON_REVENUE_CATEGORIES
    )

    tot_rev = bank_rev + tax_rev + pos_rev + manual_rev
    safe_tot = max(tot_rev, 1.0)

    tier_comp = {
        "tier_1a": {"amount": round(bank_rev, 2), "pct": round(bank_rev / safe_tot * 100, 1), "source": "Open Banking API / Sao kê Bank"},
        "tier_1b": {"amount": round(tax_rev, 2), "pct": round(tax_rev / safe_tot * 100, 1), "source": "XML Hóa đơn điện tử TCT"},
        "tier_2": {"amount": round(pos_rev, 2), "pct": round(pos_rev / safe_tot * 100, 1), "source": "POS KiotViet / iPOS Reconciled"},
        "tier_3": {"amount": round(manual_rev, 2), "pct": round(manual_rev / safe_tot * 100, 1), "source": "Sổ CSV Tự kê khai / Khác"},
    }

    rev_raw = [
        {"id": t.id, "amount": t.amount, "date": str(t.transaction_date), "source": t.source.value}
        for t in txs
        if t.amount > 0
    ]
    rev_hash = hashlib.sha256(json.dumps(rev_raw, sort_keys=True).encode("utf-8")).hexdigest()
    rev_leaves = [hash_leaf(r) for r in rev_raw]
    rev_merkle_root, _ = build_merkle_tree(rev_leaves)

    has_tamper = "INVALID_SIGNATURE_TAMPERED" in tri_matrix["flags"]
    has_inflation = "REVENUE_INFLATION_ANOMALY" in tri_matrix["flags"]
    has_collusion = "COLLUSION_SYNTHETIC_FRAUD" in tri_matrix["flags"]

    if has_tamper or has_inflation or has_collusion:
        rev_tier = "3"
        rev_tier_label = "Tier 3 (Bronze)"
        rev_score = 42.0
    elif (bank_rev / safe_tot) >= 0.65:
        rev_tier = "1A"
        rev_tier_label = "Tier 1A (Golden)"
        rev_score = 95.0
    elif ((bank_rev + tax_rev) / safe_tot) >= 0.55:
        rev_tier = "1B"
        rev_tier_label = "Tier 1B (High)"
        rev_score = 88.5
    elif ((bank_rev + tax_rev + pos_rev) / safe_tot) >= 0.50:
        rev_tier = "2"
        rev_tier_label = "Tier 2 (Silver)"
        rev_score = 76.0
    else:
        rev_tier = "3"
        rev_tier_label = "Tier 3 (Bronze)"
        rev_score = 55.0

    anchor_pct = round((bank_rev + tax_rev) / safe_tot * 100, 1)
    bank_pct = round(bank_rev / safe_tot * 100, 1)
    tax_pct = round(tax_rev / safe_tot * 100, 1)
    cash_cap_pct = round(tri_matrix["cash_capture_ratio"] * 100, 1)
    benchmark_pct = round(tri_matrix["industry_benchmark"] * 100, 1)

    rules_executed = [
        {
            "rule_id": "RULE-ANC-01",
            "rule_code": "ANCHOR_RULE_VERIFIED",
            "rule_name": "Kiểm Định Mỏ Neo Dữ Liệu Bên Thứ Ba",
            "description": "Kiểm tra xem dòng tiền có nguồn gốc từ Ngân hàng (Tier 1A) hoặc Hóa đơn điện tử eTax (Tier 1B) hay không.",
            "status": "PASSED" if (bank_rev > 0 or tax_rev > 0) and not has_tamper else "FAILED",
            "details": f"Tỷ trọng nguồn mỏ neo đạt {anchor_pct}% tổng doanh thu (Ngân hàng: {bank_pct}%, Thuế eTax: {tax_pct}%)." if (bank_rev > 0 or tax_rev > 0) and not has_tamper else "Thiếu nguồn mỏ neo xác thực từ Ngân hàng hoặc Cơ quan Thuế.",
            "timestamp": now_iso,
        },
        {
            "rule_id": "RULE-XML-02",
            "rule_code": "XML_SIGNATURE_VALID",
            "rule_name": "Kiểm Tra Tính Toàn Vẹn Chữ Ký Số HĐĐT",
            "description": "Xác thực tính pháp lý và chữ ký số mật mã của Hóa đơn điện tử XML theo chuẩn Thông tư 78/2021/TT-BTC.",
            "status": "FAILED" if has_tamper else "PASSED",
            "details": "Phát hiện chữ ký số bị sửa đổi hoặc không khớp chứng thư số" if has_tamper else "Chữ ký số XML toàn vẹn và hợp lệ theo chuẩn Cục Thuế.",
            "timestamp": now_iso,
        },
        {
            "rule_id": "RULE-TRI-03",
            "rule_code": "ACCRUAL_WINDOW_MATCH",
            "rule_name": "Đối Soát Độ Trễ Giao Dịch Đa Nguồn (Triangulation)",
            "description": "Khớp giao dịch 3 bên giữa Doanh thu POS, Dòng tiền Ngân hàng và Hóa đơn trong cửa sổ 3-7 ngày.",
            "status": "PASSED" if tri_matrix["reconciled_volume_pct"] >= 50.0 else "WARNING",
            "details": f"Độ khớp đối soát thời gian 3-7 ngày đạt {tri_matrix['reconciled_volume_pct']}% (Ngưỡng an toàn ≥ 50%).",
            "timestamp": now_iso,
        },
        {
            "rule_id": "RULE-BEN-04",
            "rule_code": "BENFORD_NORMAL",
            "rule_name": "Kiểm Định Phân Phối Tự Nhiên (Luật Benford)",
            "description": "Phân tích tần suất xuất hiện chữ số đầu tiên của các giao dịch để phát hiện số liệu nhân tạo hoặc bị làm giả.",
            "status": "FAILED" if has_collusion else "PASSED",
            "details": f"Phát hiện dấu hiệu dữ liệu nhân tạo bất thường (MAD = {tri_matrix['benford_mad']})" if has_collusion else f"Phân phối chữ số đầu tự nhiên khớp chuẩn Benford (MAD = {tri_matrix['benford_mad']}).",
            "timestamp": now_iso,
        },
        {
            "rule_id": "RULE-CSH-05",
            "rule_code": "CASH_CAPTURE_OK",
            "rule_name": "Tỷ Lệ Thu Giữ Dòng Tiền & Minh Bạch Tiền Mặt",
            "description": "So sánh dòng tiền vào ngân hàng với doanh số POS nhằm phát hiện hành vi giấu tiền mặt ngoài sổ sách.",
            "status": "WARNING" if "CASH_CAPTURE_LEAKAGE" in tri_matrix["flags"] else "PASSED",
            "details": f"Dòng tiền ngân hàng đạt {cash_cap_pct}% so với POS (Chuẩn tối thiểu ngành: {benchmark_pct}%).",
            "timestamp": now_iso,
        },
        {
            "rule_id": "RULE-INF-06",
            "rule_code": "REVENUE_INFLATION_CHECK",
            "rule_name": "Kiểm Tra Chống Thổi Phồng Doanh Thu",
            "description": "Đối chiếu doanh số tự khai (CSV/Sổ tay) với dòng tiền thực tế để ngăn chặn kê khống doanh thu vay vốn.",
            "status": "FAILED" if has_inflation else "PASSED",
            "details": "Cảnh báo thổi phồng doanh thu CSV vượt ngưỡng mỏ neo ngân hàng" if has_inflation else "Không phát hiện dấu hiệu thổi phồng doanh thu tự khai.",
            "timestamp": now_iso,
        },
    ]

    exp_txs = [t for t in txs if t.amount < 0 or t.category == TransactionCategory.EXPENSE]
    tot_exp = sum(abs(t.amount) for t in exp_txs)
    net_cf_val = (bank_rev if bank_rev > 0 else tot_rev) - tot_exp

    rules_executed.append({
        "rule_id": "RULE-NCF-07",
        "rule_code": "NET_CASH_FLOW_POSITIVE",
        "rule_name": "Kiểm Soát Dòng Tiền Thuần Vận Hành",
        "description": "Đảm bảo dòng tiền thuần dương để bù đắp chi phí sinh hoạt và thực hiện nghĩa vụ nợ.",
        "status": "PASSED" if net_cf_val > 0 else "FAILED",
        "details": f"Dòng tiền thuần đạt {round(net_cf_val):,} đ." if net_cf_val > 0 else f"Cảnh báo: Dòng tiền thuần âm ({round(net_cf_val):,} đ). Kích hoạt chốt an toàn mạch ngắt.",
        "timestamp": now_iso,
    })

    net_tier = "1A" if bank_rev > 0 and not (has_tamper or has_inflation) else ("2" if pos_rev > 0 else "3")
    net_tier_label = f"Tier {net_tier} ({'Golden' if net_tier == '1A' else ('Silver' if net_tier == '2' else 'Bronze')})"
    net_score = 96.0 if net_tier == "1A" and net_cf_val > 0 else (78.0 if net_tier == "2" and net_cf_val > 0 else (45.0 if net_cf_val > 0 else 20.0))
    net_raw = [{"id": t.id, "amount": t.amount, "date": str(t.transaction_date), "source": t.source.value} for t in txs]
    net_hash = hashlib.sha256(json.dumps([{"id": t.id, "amount": t.amount} for t in txs], sort_keys=True).encode("utf-8")).hexdigest()
    net_leaves = [hash_leaf(r) for r in net_raw]
    net_merkle_root, _ = build_merkle_tree(net_leaves)

    is_circuit_breaker = (net_cf_val <= 0) or has_tamper or has_inflation
    if is_circuit_breaker:
        repay_val = 0.0
        repay_tier = "3"
        repay_tier_label = "Tier 3 (Bronze)"
        repay_score = 25.0
        safe_limit_val = 0.0
    else:
        repay_val = max(tot_rev * 0.30 / 12.0, 0.0)
        repay_tier = rev_tier
        repay_tier_label = rev_tier_label
        repay_score = round(rev_score * 0.98, 1)
        safe_limit_val = round(repay_val * 12.0 * 0.70, 2)
    repay_hash = hashlib.sha256(f"repay_{user_id}_{repay_val}_{rev_hash}".encode("utf-8")).hexdigest()

    fhs_data = await compute_financial_health(db, user_id, days=None)
    fhs_val = fhs_data.get("score", fhs_data.get("financial_health_score", 0.0))
    fhs_tier = "3" if (has_tamper or has_inflation or is_circuit_breaker) else ("1B" if rev_tier in ("1A", "1B") else rev_tier)
    fhs_tier_label = f"Tier {fhs_tier} ({'High' if fhs_tier == '1B' else ('Golden' if fhs_tier == '1A' else ('Silver' if fhs_tier == '2' else 'Bronze'))})"
    fhs_score = round(fhs_val, 1)
    fhs_hash = hashlib.sha256(f"fhs_{user_id}_{fhs_val}_{rev_hash}".encode("utf-8")).hexdigest()

    overall_tier = "Tier 3" if (has_tamper or has_inflation or has_collusion or is_circuit_breaker) else f"Tier {rev_tier}"
    overall_score = round((rev_score * 0.35 + net_score * 0.25 + repay_score * 0.20 + fhs_score * 0.20), 1)
    bank_grade_eligible = bool(
        overall_tier in ("Tier 1A", "Tier 1B", "Tier 2", "1A", "1B", "2")
        and not has_inflation
        and not has_tamper
        and not has_collusion
        and not is_circuit_breaker
    )

    trust_score_obj = await compute_trust_score(db, user_id)
    trust_score_val = float(trust_score_obj.get("score", overall_score))
    tax_readiness_val = compute_tax_readiness_score(
        trust_score_val,
        fhs_val,
        trust_score_obj.get("verified_sources", []),
        trust_score_obj.get("has_data", False),
    )

    bank_sample = next((t for t in txs if t.source == DataSource.BANK_STATEMENT and t.amount > 0 and t.category not in NON_REVENUE_CATEGORIES), None)
    bank_ref = f"TX-BANK-{bank_sample.id}" if bank_sample else "CHUA_LIEN_KET_NGAN_HANG"

    tax_doc_sample = next((d for d in docs if d.source_type == DataSource.INVOICE or (d.meta and "xml_verification" in d.meta)), None)
    tax_tx_sample = next((t for t in txs if t.source == DataSource.INVOICE and t.amount > 0), None)
    tax_ref = f"DOC-XML-{tax_doc_sample.id}" if tax_doc_sample else (f"TX-INV-{tax_tx_sample.id}" if tax_tx_sample else "CHUA_LIEN_KET_ETAX")

    pos_sample = next((t for t in txs if t.source in (DataSource.POS, DataSource.ECOMMERCE) and t.amount > 0), None)
    pos_ref = f"TX-POS-{pos_sample.id}" if pos_sample else "CHUA_LIEN_KET_POS"

    manual_sample = next((t for t in txs if t.source == DataSource.MANUAL and t.amount > 0 and t.category not in NON_REVENUE_CATEGORIES), None)
    manual_ref = f"TX-CSV-{manual_sample.id}" if manual_sample else "CHUA_CO_SO_CSV"

    bank_score = 95.0 if not has_tamper else 40.0
    tax_score = 90.0 if not has_tamper and tax_rev > 0 else (20.0 if has_tamper else 50.0)
    pos_score = round(70.0 + (tri_matrix["reconciled_volume_pct"] / 100.0) * 15.0, 1) if pos_rev > 0 else 50.0
    manual_score = 45.0 if not has_inflation else 25.0

    repay_sources = []
    if bank_rev > 0 and not is_circuit_breaker:
        b_pct = round(bank_rev / safe_tot * 100, 1)
        repay_sources.append({
            "source": "BANK_STMT_RECONCILED",
            "source_name": "Sao kê ngân hàng (đã đối soát)",
            "tier": "1A",
            "score": round(repay_score, 1),
            "amount": round(repay_val * (bank_rev / safe_tot), 2),
            "weight": round(bank_rev / safe_tot, 4),
            "pct": b_pct,
            "ref": bank_ref,
            "verified_by": "Đối soát Merkle + Triangulation Engine",
        })
    if pos_rev > 0 and not is_circuit_breaker:
        p_pct = round(pos_rev / safe_tot * 100, 1)
        repay_sources.append({
            "source": "POS_BANK_RECONCILED",
            "source_name": "Dòng Tiền POS Đã Khớp Ngân Hàng",
            "tier": "2",
            "score": round(repay_score, 1),
            "amount": round(repay_val * (pos_rev / safe_tot), 2),
            "weight": round(pos_rev / safe_tot, 4),
            "pct": p_pct,
            "ref": pos_ref,
            "verified_by": "Triangulation Engine",
        })
    if tax_rev > 0 and not is_circuit_breaker:
        t_pct = round(tax_rev / safe_tot * 100, 1)
        repay_sources.append({
            "source": "XML_INVOICE",
            "source_name": "Doanh Thu Hóa Đơn Điện Tử",
            "tier": "1B",
            "score": round(repay_score, 1),
            "amount": round(repay_val * (tax_rev / safe_tot), 2),
            "weight": round(tax_rev / safe_tot, 4),
            "pct": t_pct,
            "ref": tax_ref,
            "verified_by": "Cơ quan Thuế eTax",
        })
    if manual_rev > 0 and not is_circuit_breaker:
        m_pct = round(manual_rev / safe_tot * 100, 1)
        repay_sources.append({
            "source": "MANUAL_CSV",
            "source_name": "Doanh Thu Sổ Tự Khai Báo",
            "tier": "3",
            "score": round(repay_score * 0.5, 1),
            "amount": round(repay_val * (manual_rev / safe_tot), 2),
            "weight": round(manual_rev / safe_tot, 4),
            "pct": m_pct,
            "ref": manual_ref,
            "verified_by": "Chưa kiểm chứng (Tier 3)",
        })
    if not repay_sources:
        repay_sources = [
            {
                "source": "CIRCUIT_BREAKER_LOCKED" if is_circuit_breaker else "NO_DATA",
                "source_name": "Khóa An Toàn Mạch Ngắt (Dòng tiền âm)" if is_circuit_breaker else "Chưa có dữ liệu",
                "tier": "3",
                "score": 0.0,
                "amount": 0.0,
                "weight": 0.0,
                "pct": 0.0,
                "ref": "CIRCUIT-BREAKER" if is_circuit_breaker else "NONE",
                "verified_by": "Risk Engine",
            }
        ]

    fhs_indicators = fhs_data.get("indicators", {})
    s_rev_val = float(fhs_indicators.get("revenue_stability", {}).get("score", rev_score))
    s_liq_val = float(fhs_indicators.get("liquidity", {}).get("score", 0.0 if is_circuit_breaker else net_score))
    s_eff_val = float(fhs_indicators.get("business_efficiency", {}).get("score", 50.0))
    s_dis_val = float(fhs_indicators.get("financial_discipline", {}).get("score", 50.0))
    s_qua_val = float(fhs_indicators.get("data_quality", {}).get("score", trust_score_val))

    fhs_sources = [
        {"source": "FHS_REV", "source_name": "Quy Mô & Ổn Định Doanh Thu (25%)", "tier": "1A" if bank_rev > 0 else "2", "score": s_rev_val, "amount": round(s_rev_val * 0.25, 1), "weight": 0.25, "pct": 25.0, "ref": bank_ref, "verified_by": "Đối soát doanh thu mỏ neo"},
        {"source": "FHS_LIQ", "source_name": "Chất Lượng Dòng Tiền Thuần (25%)", "tier": "1A" if net_cf_val > 0 else "3", "score": s_liq_val, "amount": round(s_liq_val * 0.25, 1), "weight": 0.25, "pct": 25.0, "ref": bank_ref, "verified_by": "Dòng tiền thuần vận hành"},
        {"source": "FHS_EFF", "source_name": "Hiệu Quả Vận Hành & Lợi Nhuận (20%)", "tier": "2", "score": s_eff_val, "amount": round(s_eff_val * 0.20, 1), "weight": 0.20, "pct": 20.0, "ref": pos_ref, "verified_by": "Biên lợi nhuận & Chi phí"},
        {"source": "FHS_DIS", "source_name": "Kỷ Luật Tài Chính & Cảnh Báo (15%)", "tier": "1A" if not has_tamper else "3", "score": s_dis_val, "amount": round(s_dis_val * 0.15, 1), "weight": 0.15, "pct": 15.0, "ref": "RULE-ANC-01", "verified_by": "Kiểm tra bất thường & Mạch ngắt"},
        {"source": "FHS_QUA", "source_name": "Độ Tin Cậy Nguồn Dữ Liệu (15%)", "tier": "1B" if tax_rev > 0 else "2", "score": s_qua_val, "amount": round(s_qua_val * 0.15, 1), "weight": 0.15, "pct": 15.0, "ref": tax_ref, "verified_by": "Mã hóa Merkle & Hash SHA-256"},
    ]

    trust_sources = [
        {"source": "BANK_STMT_RECONCILED", "source_name": "Sao kê ngân hàng (đã đối soát)", "tier": "1A", "score": bank_score, "amount": round(bank_rev, 2), "weight": round(bank_rev / safe_tot, 4), "pct": round(bank_rev / safe_tot * 100, 1), "ref": bank_ref, "verified_by": "Đối soát Merkle + Triangulation Engine"},
        {"source": "XML_INVOICE", "source_name": "XML Hóa Đơn Điện Tử (Tổng cục Thuế)", "tier": "1B", "score": tax_score, "amount": round(tax_rev, 2), "weight": round(tax_rev / safe_tot, 4), "pct": round(tax_rev / safe_tot * 100, 1), "ref": tax_ref, "verified_by": "Cơ quan Thuế eTax (TT 78/2021)"},
        {"source": "POS", "source_name": "POS Bán Lẻ (KiotViet / iPOS / Sapo)", "tier": "2", "score": pos_score, "amount": round(pos_rev, 2), "weight": round(pos_rev / safe_tot, 4), "pct": round(pos_rev / safe_tot * 100, 1), "ref": pos_ref, "verified_by": "Triangulation Engine (Đối soát 3-7 ngày)"},
        {"source": "MANUAL_CSV", "source_name": "Sổ CSV / Kê Khai Tự Nạp", "tier": "3", "score": manual_score, "amount": round(manual_rev, 2), "weight": round(manual_rev / safe_tot, 4), "pct": round(manual_rev / safe_tot * 100, 1), "ref": manual_ref, "verified_by": "Chưa kiểm chứng (Tier 3)"},
    ]

    tax_sources = [
        {"source": "XML_INVOICE", "source_name": "Hóa Đơn Điện Tử Hợp Lệ CQT", "tier": "1B", "score": tax_score, "amount": round(tax_rev, 2), "weight": round(tax_rev / safe_tot, 4), "pct": round(tax_rev / safe_tot * 100, 1), "ref": tax_ref, "verified_by": "Cơ quan Thuế eTax (TT 78/2021)"},
        {"source": "S1A_LEDGER", "source_name": "Sổ Doanh Thu S1a Chuẩn TT 152", "tier": "1A" if bank_rev > 0 else "2", "score": rev_score, "amount": round(tot_rev, 2), "weight": 1.0, "pct": 100.0, "ref": f"LEDGER-S1A-{user_id}", "verified_by": "Sổ kế toán đối soát điện tử"},
    ]

    tax_rules_executed = [
        {
            "rule_id": "RULE-ETAX-01",
            "rule_code": "XML_INVOICE_ETAX_VALID",
            "rule_name": "Hóa Đơn Điện Tử Khớp Cơ Quan Thuế",
            "description": "Hóa đơn điện tử có mã của cơ quan thuế theo chuẩn Nghị định 123/2020 và Thông tư 78/2021/TT-BTC.",
            "status": "PASSED" if tax_rev > 0 and not has_tamper else ("FAILED" if has_tamper else "WARNING"),
            "details": f"Doanh số hóa đơn điện tử eTax đạt {round(tax_rev):,} đ ({round(tax_rev / safe_tot * 100, 1)}% tổng doanh thu)." if tax_rev > 0 and not has_tamper else "Chưa ghi nhận đủ hóa đơn điện tử có mã cơ quan thuế.",
            "timestamp": now_iso,
        },
        {
            "rule_id": "RULE-S1A-02",
            "rule_code": "S1A_REVENUE_BOOK_STANDARD",
            "rule_name": "Sổ Doanh Thu S1a Chuẩn Thông Tư 152/2025",
            "description": "Sổ chi tiết doanh thu bán hàng hóa dịch vụ theo mẫu S1a-HKD Phụ lục I Thông tư 152/2025/TT-BTC.",
            "status": "PASSED" if tot_rev > 0 else "WARNING",
            "details": f"Dữ liệu doanh thu đã lập sổ S1a đối soát tự động từ {len(txs)} giao dịch." if tot_rev > 0 else "Chưa đủ dữ liệu giao dịch để kết xuất sổ S1a.",
            "timestamp": now_iso,
        },
        {
            "rule_id": "RULE-TAX-03",
            "rule_code": "TAX_READINESS_THRESHOLD",
            "rule_name": "Ngưỡng Sẵn Sàng Quyết Toán Thuế",
            "description": "Đạt ngưỡng sẵn sàng kê khai và quyết toán thuế điện tử qua Cổng Dịch vụ công eTax.",
            "status": "PASSED" if tax_readiness_val >= 60.0 else "WARNING",
            "details": f"Điểm sẵn sàng thuế đạt {tax_readiness_val:.1f}/100 điểm." if tax_readiness_val >= 60.0 else f"Điểm sẵn sàng thuế {tax_readiness_val:.1f}/100 - cần bổ sung hóa đơn đầu ra.",
            "timestamp": now_iso,
        },
    ]

    # 1. Cây Merkle FCFDS cho Repayment Capacity & Safe Credit Limit
    fcfds_audit_raw = [
        {"param": "total_revenue", "value": round(tot_rev, 2)},
        {"param": "total_expense", "value": round(tot_exp, 2)},
        {"param": "net_cash_flow_monthly", "value": round(net_cf_val, 2)},
        {"param": "circuit_breaker_triggered", "value": is_circuit_breaker},
        {"param": "monthly_repayment_capacity", "value": round(repay_val, 2)},
        {"param": "safe_credit_limit", "value": round(safe_limit_val, 2)},
    ]
    repay_leaves = [hash_leaf(r) for r in fcfds_audit_raw]
    repay_merkle_root, _ = build_merkle_tree(repay_leaves)
    repay_hash = hashlib.sha256(json.dumps(fcfds_audit_raw, sort_keys=True).encode("utf-8")).hexdigest()
    safe_limit_hash = repay_hash

    # 2. Cây Merkle 5 Trụ cột Sức khỏe Tài chính FHS
    fhs_raw = [
        {"pillar": "revenue_stability", "score": s_rev_val},
        {"pillar": "liquidity", "score": s_liq_val},
        {"pillar": "business_efficiency", "score": s_eff_val},
        {"pillar": "financial_discipline", "score": s_dis_val},
        {"pillar": "data_quality", "score": s_qua_val},
    ]
    fhs_leaves = [hash_leaf(r) for r in fhs_raw]
    fhs_merkle_root, _ = build_merkle_tree(fhs_leaves)
    fhs_hash = hashlib.sha256(json.dumps(fhs_raw, sort_keys=True).encode("utf-8")).hexdigest()

    # 3. Cây Merkle Độc lập cho Độ tin cậy Dữ liệu (Trust Score) - Từ 7 quy tắc đối soát tam giác thực tế
    trust_rule_raw = [
        {
            "rule_id": r["rule_id"],
            "rule_code": r["rule_code"],
            "status": r["status"],
            "timestamp": r["timestamp"],
        }
        for r in rules_executed
    ]
    trust_leaves = [hash_leaf(r) for r in trust_rule_raw]
    trust_merkle_root, _ = build_merkle_tree(trust_leaves)
    trust_hash = hashlib.sha256(json.dumps(trust_rule_raw, sort_keys=True).encode("utf-8")).hexdigest()

    # 4. Cây Merkle Độc lập cho Sẵn sàng Quyết toán Thuế (Tax Readiness) - Từ chứng từ thuế & quy tắc thuế thật
    tax_audit_raw = []
    for d in docs:
        if d.source_type == DataSource.INVOICE or (d.meta and "xml_verification" in d.meta):
            doc_fhash = (d.meta.get("file_hash") or d.meta.get("sha256")) if d.meta else None
            tax_audit_raw.append({
                "type": "document",
                "doc_id": d.id,
                "file_hash": doc_fhash or hashlib.sha256(str(d.id).encode("utf-8")).hexdigest(),
                "status": "VALID" if not has_tamper else "INVALID",
            })
    for r in tax_rules_executed:
        tax_audit_raw.append({
            "type": "rule",
            "rule_id": r["rule_id"],
            "status": r["status"],
        })
    if not tax_audit_raw:
        tax_audit_raw = [{"status": "NO_TAX_DATA", "user_id": user_id}]
    tax_leaves = [hash_leaf(r) for r in tax_audit_raw]
    tax_merkle_root, _ = build_merkle_tree(tax_leaves)
    tax_hash = hashlib.sha256(json.dumps(tax_audit_raw, sort_keys=True).encode("utf-8")).hexdigest()

    trust_dict = {
        "user_id": user_id,
        "overall_trust_tier": overall_tier,
        "overall_trust_score": overall_score,
        "bank_grade_eligible": bank_grade_eligible,
        "metrics": {
            "total_revenue": {
                "metric_label": "Tổng Doanh Thu Hợp Lệ (Rolling)",
                "value": round(tot_rev, 2),
                "formatted_value": f"{round(tot_rev):,} đ".replace(",", "."),
                "tier": rev_tier,
                "tier_label": rev_tier_label,
                "score": rev_score,
                "sha256_hash": rev_hash,
                "merkle_root_hash": rev_merkle_root,
                "tree_size": len(rev_leaves),
                "sources": [
                    {"source": "BANK_STMT_RECONCILED", "source_name": "Sao kê ngân hàng (đã đối soát)", "tier": "1A", "score": bank_score, "amount": round(bank_rev, 2), "weight": round(bank_rev / safe_tot, 4), "pct": round(bank_rev / safe_tot * 100, 1), "ref": bank_ref, "verified_by": "Đối soát Merkle + Triangulation Engine"},
                    {"source": "XML_INVOICE", "source_name": "XML Hóa Đơn Điện Tử (Tổng cục Thuế)", "tier": "1B", "score": tax_score, "amount": round(tax_rev, 2), "weight": round(tax_rev / safe_tot, 4), "pct": round(tax_rev / safe_tot * 100, 1), "ref": tax_ref, "verified_by": "Cơ quan Thuế eTax (TT 78/2021)"},
                    {"source": "POS", "source_name": "POS Bán Lẻ (KiotViet / iPOS / Sapo)", "tier": "2", "score": pos_score, "amount": round(pos_rev, 2), "weight": round(pos_rev / safe_tot, 4), "pct": round(pos_rev / safe_tot * 100, 1), "ref": pos_ref, "verified_by": "Triangulation Engine (Đối soát 3-7 ngày)"},
                    {"source": "MANUAL_CSV", "source_name": "Sổ CSV / Kê Khai Tự Nạp", "tier": "3", "score": manual_score, "amount": round(manual_rev, 2), "weight": round(manual_rev / safe_tot, 4), "pct": round(manual_rev / safe_tot * 100, 1), "ref": manual_ref, "verified_by": "Chưa kiểm chứng (Tier 3)"},
                ],
                "tier_composition": tier_comp,
                "audit_trail": rules_executed,
            },
            "net_cash_flow": {
                "metric_label": "Dòng Tiền Thuần Vận Hành",
                "value": round(net_cf_val, 2),
                "formatted_value": f"{round(net_cf_val):,} đ".replace(",", "."),
                "tier": net_tier,
                "tier_label": net_tier_label,
                "score": net_score,
                "sha256_hash": net_hash,
                "merkle_root_hash": net_merkle_root,
                "tree_size": len(net_leaves),
                "sources": [
                    {"source": "BANK_STMT_RECONCILED", "source_name": "Sao kê ngân hàng (đã đối soát)", "tier": "1A", "score": net_score, "amount": round(bank_rev if bank_rev > 0 else tot_rev, 2), "weight": 1.0 if bank_rev > 0 else 0.0, "pct": 100.0 if bank_rev > 0 else 0.0, "ref": bank_ref, "verified_by": "Đối soát Merkle + Triangulation Engine"},
                ],
                "audit_trail": rules_executed,
            },
            "repayment_capacity": {
                "metric_label": "Khả Năng Trả Nợ An Toàn Hàng Tháng",
                "value": round(repay_val, 2),
                "formatted_value": "0 đ / tháng (Khóa do rủi ro)" if is_circuit_breaker else f"{round(repay_val):,} đ / tháng".replace(",", "."),
                "tier": repay_tier,
                "tier_label": repay_tier_label,
                "score": repay_score,
                "sha256_hash": repay_hash,
                "merkle_root_hash": repay_merkle_root,
                "tree_size": len(repay_leaves),
                "sources": repay_sources,
                "audit_trail": rules_executed,
            },
            "safe_credit_limit": {
                "metric_label": "Hạn Mức Khuyến Nghị",
                "value": round(safe_limit_val, 2),
                "formatted_value": "0 đ (Khóa do rủi ro)" if is_circuit_breaker else f"{round(safe_limit_val):,} đ".replace(",", "."),
                "tier": repay_tier,
                "tier_label": repay_tier_label,
                "score": repay_score,
                "sha256_hash": safe_limit_hash,
                "merkle_root_hash": repay_merkle_root,
                "tree_size": len(repay_leaves),
                "sources": repay_sources,
                "audit_trail": rules_executed,
            },
            "financial_health_score": {
                "metric_label": "Chỉ Số Sức Khỏe Tài Chính FHS",
                "value": fhs_val,
                "formatted_value": f"{fhs_val:.1f} / 100 điểm",
                "tier": fhs_tier,
                "tier_label": fhs_tier_label,
                "score": fhs_score,
                "sha256_hash": fhs_hash,
                "merkle_root_hash": fhs_merkle_root,
                "tree_size": len(fhs_leaves),
                "sources": fhs_sources,
                "audit_trail": rules_executed,
            },
            "trust_score": {
                "metric_label": "Độ Tin Cậy Dữ Liệu",
                "value": trust_score_val,
                "formatted_value": f"{trust_score_val:.0f} / 100 điểm",
                "tier": rev_tier,
                "tier_label": rev_tier_label,
                "score": trust_score_val,
                "sha256_hash": trust_hash,
                "merkle_root_hash": trust_merkle_root,
                "tree_size": len(trust_leaves),
                "sources": trust_sources,
                "audit_trail": rules_executed,
            },
            "tax_readiness": {
                "metric_label": "Sẵn Sàng Quyết Toán Thuế",
                "value": tax_readiness_val,
                "formatted_value": f"{tax_readiness_val:.0f} / 100 điểm",
                "tier": "1B" if tax_rev > 0 and not has_tamper else "3",
                "tier_label": "Tier 1B (High)" if tax_rev > 0 and not has_tamper else "Tier 3 (Bronze)",
                "score": tax_readiness_val,
                "sha256_hash": tax_hash,
                "merkle_root_hash": tax_merkle_root,
                "tree_size": len(tax_leaves),
                "sources": tax_sources,
                "audit_trail": tax_rules_executed,
            },
            "transaction_count": {
                "metric_label": "Tổng Số Giao Dịch Đã Đối Soát",
                "value": float(len(txs)),
                "formatted_value": f"{len(txs):,} giao dịch".replace(",", "."),
                "tier": rev_tier,
                "tier_label": rev_tier_label,
                "score": rev_score,
                "sha256_hash": rev_hash,
                "merkle_root_hash": net_merkle_root,
                "tree_size": len(txs),
                "sources": [
                    {"source": "BANK_STMT_RECONCILED", "source_name": "Sao kê ngân hàng (đã đối soát)", "tier": "1A", "score": bank_score, "amount": float(len([t for t in txs if t.source == DataSource.BANK_STATEMENT])), "weight": round(len([t for t in txs if t.source == DataSource.BANK_STATEMENT]) / max(len(txs), 1), 4), "pct": round(len([t for t in txs if t.source == DataSource.BANK_STATEMENT]) / max(len(txs), 1) * 100, 1), "ref": bank_ref, "verified_by": "Đối soát Merkle + Triangulation Engine"},
                    {"source": "XML_INVOICE", "source_name": "XML Hóa Đơn Điện Tử (Tổng cục Thuế)", "tier": "1B", "score": tax_score, "amount": float(len([t for t in txs if t.source == DataSource.INVOICE])), "weight": round(len([t for t in txs if t.source == DataSource.INVOICE]) / max(len(txs), 1), 4), "pct": round(len([t for t in txs if t.source == DataSource.INVOICE]) / max(len(txs), 1) * 100, 1), "ref": tax_ref, "verified_by": "Cơ quan Thuế eTax (TT 78/2021)"},
                    {"source": "POS", "source_name": "POS Bán Lẻ (KiotViet / iPOS / Sapo)", "tier": "2", "score": pos_score, "amount": float(len([t for t in txs if t.source in (DataSource.POS, DataSource.ECOMMERCE)])), "weight": round(len([t for t in txs if t.source in (DataSource.POS, DataSource.ECOMMERCE)]) / max(len(txs), 1), 4), "pct": round(len([t for t in txs if t.source in (DataSource.POS, DataSource.ECOMMERCE)]) / max(len(txs), 1) * 100, 1), "ref": pos_ref, "verified_by": "Triangulation Engine (Đối soát 3-7 ngày)"},
                    {"source": "MANUAL_CSV", "source_name": "Sổ CSV / Kê Khai Tự Nạp", "tier": "3", "score": manual_score, "amount": float(len([t for t in txs if t.source == DataSource.MANUAL])), "weight": round(len([t for t in txs if t.source == DataSource.MANUAL]) / max(len(txs), 1), 4), "pct": round(len([t for t in txs if t.source == DataSource.MANUAL]) / max(len(txs), 1) * 100, 1), "ref": manual_ref, "verified_by": "Chưa kiểm chứng (Tier 3)"},
                ],
                "audit_trail": rules_executed,
            },
        },
        "audit_trail": {
            "rules_executed": [r["rule_name"] for r in rules_executed if r["status"] == "PASSED"],
            "all_rules": rules_executed,
            "timestamp": now_iso,
        },
    }
    cache_set(cache_key, trust_dict, ttl_seconds=300)
    return trust_dict


async def get_metric_merkle_proof(
    db: AsyncSession,
    user_id: int,
    metric_id: str = "total_revenue",
    transaction_id: Optional[int] = None,
    leaf_index: Optional[int] = 0,
) -> dict:
    result = await db.execute(
        select(Transaction)
        .where(Transaction.owner_id == user_id)
        .order_by(Transaction.transaction_date, Transaction.id)
    )
    txs = list(result.scalars().all())

    if metric_id == "total_revenue":
        constituent_txs = [t for t in txs if t.amount > 0]
    else:
        constituent_txs = txs

    if not constituent_txs:
        empty_root, _ = build_merkle_tree([])
        return {
            "metric_id": metric_id,
            "user_id": user_id,
            "merkle_root_hash": empty_root,
            "leaf_index": 0,
            "leaf_hash": empty_root,
            "transaction_id": None,
            "proof": [],
            "tree_size": 0,
            "proof_length": 0,
            "algorithm": "RFC6962-SHA256",
            "verified": True,
        }

    raw_items = [
        {"id": t.id, "amount": t.amount, "date": str(t.transaction_date), "source": t.source.value}
        for t in constituent_txs
    ]
    leaves = [hash_leaf(item) for item in raw_items]
    root_hash, levels = build_merkle_tree(leaves)

    target_idx = 0
    matched_tx_id = None
    if transaction_id is not None:
        for idx, t in enumerate(constituent_txs):
            if t.id == transaction_id:
                target_idx = idx
                matched_tx_id = t.id
                break
    elif leaf_index is not None and 0 <= leaf_index < len(leaves):
        target_idx = leaf_index
        matched_tx_id = constituent_txs[target_idx].id
    else:
        target_idx = 0
        matched_tx_id = constituent_txs[0].id

    proof = generate_merkle_proof(target_idx, levels)
    target_leaf_hash = leaves[target_idx]
    is_valid = verify_merkle_proof(target_leaf_hash, proof, root_hash)

    return {
        "metric_id": metric_id,
        "user_id": user_id,
        "merkle_root_hash": root_hash,
        "leaf_index": target_idx,
        "leaf_hash": target_leaf_hash,
        "transaction_id": matched_tx_id,
        "proof": proof,
        "tree_size": len(leaves),
        "proof_length": len(proof),
        "algorithm": "RFC6962-SHA256",
        "verified": is_valid,
    }
