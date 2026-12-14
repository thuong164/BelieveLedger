import copy
from typing import Optional
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache_get, cache_set, make_user_cache_key, sync_version_from_db
from app.models import CreditPassport, Transaction, User
from app.modules.analytics.constants import REASON_CODES_CATALOG, _build_reason_details
from app.modules.analytics.service import (
    compute_financial_health,
    compute_tax_readiness_score,
    compute_trust_score,
    get_cash_flow_summary,
)
from app.modules.credit.constants import (
    DEFAULT_LIVING_ALLOWANCE,
    MINIMUM_LIVING_ALLOWANCE_BY_REGION,
)
from app.modules.transactions.service import explain_transaction_anomaly


def parse_economic_region(region_str: Optional[str]) -> int:
    """Chuẩn hóa cấu hình vùng kinh tế của hộ kinh doanh (1..4)."""
    if not region_str:
        return 1
    s = str(region_str).strip().lower()
    if "4" in s or "iv" in s:
        return 4
    if "3" in s or "iii" in s:
        return 3
    if "2" in s or "ii" in s:
        return 2
    return 1


def compute_fcfds_repayment_capacity(
    revenue: float,
    expense: float,
    months_count: int = 1,
    cv_revenue: float = 0.0,
    region: int = 1,
    living_allowance: Optional[float] = None,
) -> dict:
    """Tính Dòng tiền tự do phục vụ nghĩa vụ nợ (FCFDS) và Khả năng trả nợ (RC)
    theo chuẩn thẩm định thận trọng của Ngân hàng thương mại Việt Nam.

    Quy tắc nghiệp vụ:
    - Dòng tiền ròng trung bình tháng NCF_tháng = (Revenue - Expense) / max(months_count, 1)
    - Nếu NCF_tháng <= 0: KÍCH HOẠT CHỐT AN TOÀN MẠCH NGẮT (Circuit Breaker Hard-Lock)
      -> FCFDS = 0.0, RC = 0.0, Hạn mức vay = 0.0, circuit_breaker_triggered = True
    - Nếu NCF_tháng > 0:
      -> FCFDS = max(0.0, NCF_tháng - Living Allowance)
      -> Haircut dự phòng mùa vụ = max(0.15, min(0.40, cv_revenue))
      -> Khả năng trả nợ RC = FCFDS * (1.0 - Haircut)
      -> Hạn mức tín dụng an toàn Safe Limit = RC * 12 * 0.70 (hệ số thận trọng 70%)
    """
    m_count = max(months_count, 1)
    ncf_monthly = (revenue - expense) / m_count
    allowance = (
        living_allowance
        if living_allowance is not None
        else MINIMUM_LIVING_ALLOWANCE_BY_REGION.get(region, DEFAULT_LIVING_ALLOWANCE)
    )

    seasonal_haircut = max(0.15, min(0.40, cv_revenue))

    if ncf_monthly <= 0:
        return {
            "net_cash_flow_monthly": round(ncf_monthly, 2),
            "family_living_allowance": allowance,
            "economic_region": region,
            "fcfds": 0.0,
            "seasonal_haircut": round(seasonal_haircut, 3),
            "repayment_capacity": 0.0,
            "safe_credit_limit": 0.0,
            "circuit_breaker_triggered": True,
            "circuit_breaker_reason": "Dòng tiền ròng âm hoặc bằng 0 (NCF <= 0). Kích hoạt chốt an toàn mạch ngắt, dừng cấp tín dụng để bảo vệ chủ hộ.",
        }

    fcfds = max(0.0, ncf_monthly - allowance)
    if fcfds <= 0:
        return {
            "net_cash_flow_monthly": round(ncf_monthly, 2),
            "family_living_allowance": allowance,
            "economic_region": region,
            "fcfds": 0.0,
            "seasonal_haircut": round(seasonal_haircut, 3),
            "repayment_capacity": 0.0,
            "safe_credit_limit": 0.0,
            "circuit_breaker_triggered": True,
            "circuit_breaker_reason": "Dòng tiền ròng không đủ bù đắp chi phí sinh hoạt gia đình tối thiểu. Tạm dừng cấp hạn mức.",
        }

    repayment_capacity = round(fcfds * (1.0 - seasonal_haircut), 2)
    safe_limit = round(repayment_capacity * 12.0 * 0.70, 2)

    return {
        "net_cash_flow_monthly": round(ncf_monthly, 2),
        "family_living_allowance": allowance,
        "economic_region": region,
        "fcfds": round(fcfds, 2),
        "seasonal_haircut": round(seasonal_haircut, 3),
        "repayment_capacity": repayment_capacity,
        "safe_credit_limit": safe_limit,
        "circuit_breaker_triggered": False,
        "circuit_breaker_reason": None,
    }


def enrich_indicators_with_fcfds(indicators: dict | None, fcfds_res: dict) -> dict:
    """Tích hợp reason codes PR-06 (FCFDS vững chắc) hoặc AR-07 (Mạch ngắt khóa hạn mức) vào trụ cột thanh khoản (Liquidity)."""
    if not indicators or "liquidity" not in indicators:
        return indicators or {}

    updated_ind = copy.deepcopy(indicators)
    liq = dict(updated_ind["liquidity"])
    r_codes = list(liq.get("reason_codes", []))

    if fcfds_res.get("circuit_breaker_triggered"):
        if "AR-07" not in r_codes:
            r_codes.append("AR-07")
    elif fcfds_res.get("fcfds", 0.0) > 0:
        if "PR-06" not in r_codes:
            r_codes.append("PR-06")

    liq["reason_codes"] = r_codes
    liq["reason_details"] = _build_reason_details(r_codes)
    updated_ind["liquidity"] = liq
    return updated_ind


async def enrich_passport_from_db(
    db: AsyncSession,
    passport: CreditPassport,
    *,
    owner_obj: User | None = None,
) -> dict:
    """Luôn tính lại chỉ số từ giao dịch thật trong DB - bao gồm 5 discrete indicators và chuẩn FCFDS."""
    if owner_obj is None:
        owner_res = await db.execute(select(User).where(User.id == passport.owner_id))
        owner_obj = owner_res.scalars().first()
    if owner_obj:
        sync_version_from_db(owner_obj.id, owner_obj.data_version)

    health = await compute_financial_health(db, passport.owner_id, days=None)
    trust = await compute_trust_score(db, passport.owner_id)
    cash_flow = await get_cash_flow_summary(db, passport.owner_id, days=None)
    region_idx = parse_economic_region(owner_obj.region if owner_obj else None)

    monthly = cash_flow.get("monthly_breakdown", {})
    months_count = max(len(monthly), 1)

    cv_rev = 0.0
    if months_count >= 2:
        rev_vals = [m["revenue"] for m in monthly.values()]
        mean_r = sum(rev_vals) / months_count
        if mean_r > 0:
            var_r = sum((v - mean_r) ** 2 for v in rev_vals) / months_count
            cv_rev = (var_r ** 0.5) / mean_r

    fcfds_res = compute_fcfds_repayment_capacity(
        revenue=cash_flow["total_revenue"],
        expense=cash_flow["total_expense"],
        months_count=months_count,
        cv_revenue=cv_rev,
        region=region_idx,
    )

    repayment = fcfds_res["repayment_capacity"]
    safe_limit = fcfds_res["safe_credit_limit"]

    risk = {
        "high_expense_ratio": health["expense_ratio_pct"] > 85,
        "negative_cash_flow": cash_flow["net_cash_flow"] < 0,
        "low_trust": trust["score"] < 50,
        "anomalies": trust["anomaly_count"] > 0,
        "circuit_breaker_locked": fcfds_res["circuit_breaker_triggered"],
    }

    tax_readiness = compute_tax_readiness_score(
        trust["score"], health["score"], trust["verified_sources"], trust["has_data"]
    )

    enriched_indicators = enrich_indicators_with_fcfds(health.get("indicators"), fcfds_res)

    return {
        "id": passport.id,
        "passport_code": passport.passport_code,
        "financial_health_score": health["score"],
        "trust_score": trust["score"],
        "repayment_capacity": round(repayment, 2),
        "safe_credit_limit": round(safe_limit, 2),
        "risk_indicators": risk,
        "cash_flow_summary": cash_flow,
        "tax_readiness_score": tax_readiness,
        "indicators": enriched_indicators,
        "fcfds": fcfds_res["fcfds"],
        "net_cash_flow_monthly": fcfds_res["net_cash_flow_monthly"],
        "family_living_allowance": fcfds_res["family_living_allowance"],
        "economic_region": fcfds_res["economic_region"],
        "seasonal_haircut": fcfds_res["seasonal_haircut"],
        "circuit_breaker_triggered": fcfds_res["circuit_breaker_triggered"],
        "circuit_breaker_reason": fcfds_res["circuit_breaker_reason"],
        "created_at": passport.created_at.isoformat(),
        "generated_at": passport.created_at.isoformat(),
        "has_data": trust["has_data"],
    }


async def generate_passport(db: AsyncSession, user: User) -> CreditPassport:
    health = await compute_financial_health(db, user.id, days=None)
    trust = await compute_trust_score(db, user.id)
    cash_flow = await get_cash_flow_summary(db, user.id, days=None)

    region_idx = parse_economic_region(user.region)
    monthly = cash_flow.get("monthly_breakdown", {})
    months_count = max(len(monthly), 1)

    cv_rev = 0.0
    if months_count >= 2:
        rev_vals = [m["revenue"] for m in monthly.values()]
        mean_r = sum(rev_vals) / months_count
        if mean_r > 0:
            var_r = sum((v - mean_r) ** 2 for v in rev_vals) / months_count
            cv_rev = (var_r ** 0.5) / mean_r

    fcfds_res = compute_fcfds_repayment_capacity(
        revenue=cash_flow["total_revenue"],
        expense=cash_flow["total_expense"],
        months_count=months_count,
        cv_revenue=cv_rev,
        region=region_idx,
    )

    repayment = fcfds_res["repayment_capacity"]
    safe_limit = fcfds_res["safe_credit_limit"]

    risk = {
        "high_expense_ratio": health["expense_ratio_pct"] > 85,
        "negative_cash_flow": cash_flow["net_cash_flow"] < 0,
        "low_trust": trust["score"] < 50,
        "anomalies": trust["anomaly_count"] > 0,
        "circuit_breaker_locked": fcfds_res["circuit_breaker_triggered"],
    }

    tax_readiness = compute_tax_readiness_score(
        trust["score"], health["score"], trust["verified_sources"], trust["has_data"]
    )

    enriched_indicators = enrich_indicators_with_fcfds(health.get("indicators"), fcfds_res)
    health["indicators"] = enriched_indicators

    passport_data = {
        "health": health,
        "trust": trust,
        "fcfds_details": fcfds_res,
    }

    passport = CreditPassport(
        owner_id=user.id,
        passport_code=f"SP-{uuid4().hex[:8].upper()}",
        financial_health_score=health["score"],
        trust_score=trust["score"],
        repayment_capacity=round(repayment, 2),
        safe_credit_limit=round(safe_limit, 2),
        risk_indicators=risk,
        cash_flow_summary=cash_flow,
        tax_readiness_score=tax_readiness,
        data=passport_data,
    )
    passport.fcfds = fcfds_res["fcfds"]
    passport.net_cash_flow_monthly = fcfds_res["net_cash_flow_monthly"]
    passport.family_living_allowance = fcfds_res["family_living_allowance"]
    passport.economic_region = fcfds_res["economic_region"]
    passport.seasonal_haircut = fcfds_res["seasonal_haircut"]
    passport.circuit_breaker_triggered = fcfds_res["circuit_breaker_triggered"]
    passport.circuit_breaker_reason = fcfds_res["circuit_breaker_reason"]

    db.add(passport)
    await db.flush()
    return passport


def _severity_from_reason_code(code: str) -> str:
    meta = REASON_CODES_CATALOG.get(code, {})
    sev = meta.get("severity", 5)
    if sev >= 12:
        return "critical"
    if sev >= 8:
        return "high"
    if sev >= 5:
        return "medium"
    return "low"


async def compute_standardized_risk_alerts(
    db: AsyncSession,
    user_id: int,
    *,
    user_obj: User | None = None,
) -> list[dict]:
    """Single source of truth - alert type/severity/reason thống nhất cho Bank & Tax."""
    if user_obj:
        sync_version_from_db(user_obj.id, user_obj.data_version)

    cache_key = make_user_cache_key(user_id, "standardized_risk_alerts")
    cached = cache_get(cache_key)
    if cached is not None:
        return copy.deepcopy(cached)

    health = await compute_financial_health(db, user_id, days=None)
    trust = await compute_trust_score(db, user_id)
    cash_flow = await get_cash_flow_summary(db, user_id, days=90)
    alerts: list[dict] = []

    if health["expense_ratio_pct"] > 85:
        alerts.append({
            "alert_type": "high_expense_ratio",
            "severity": _severity_from_reason_code("AR-03"),
            "reason_code": "AR-03",
            "title": REASON_CODES_CATALOG["AR-03"]["title"],
            "detail": REASON_CODES_CATALOG["AR-03"].get("advice"),
            "metric_value": health["expense_ratio_pct"],
            "threshold": 85,
            "source": "financial_health",
        })

    if cash_flow["net_cash_flow"] < 0:
        alerts.append({
            "alert_type": "negative_cash_flow",
            "severity": _severity_from_reason_code("AR-01"),
            "reason_code": "AR-01",
            "title": REASON_CODES_CATALOG["AR-01"]["title"],
            "detail": REASON_CODES_CATALOG["AR-01"].get("advice"),
            "metric_value": cash_flow["net_cash_flow"],
            "threshold": 0,
            "source": "cash_flow_summary",
        })

    if user_obj is None:
        user_res = await db.execute(select(User).where(User.id == user_id))
        user_obj = user_res.scalars().first()
        if user_obj:
            sync_version_from_db(user_obj.id, user_obj.data_version)
    region_idx = parse_economic_region(user_obj.region if user_obj else None)
    monthly_map = cash_flow.get("monthly_breakdown", {})
    m_count = max(len(monthly_map), 1)
    fcfds_eval = compute_fcfds_repayment_capacity(
        revenue=cash_flow["total_revenue"],
        expense=cash_flow["total_expense"],
        months_count=m_count,
        cv_revenue=0.0,
        region=region_idx,
    )
    if fcfds_eval["circuit_breaker_triggered"]:
        alerts.append({
            "alert_type": "circuit_breaker_locked",
            "severity": _severity_from_reason_code("AR-07"),
            "reason_code": "AR-07",
            "title": REASON_CODES_CATALOG["AR-07"]["title"],
            "detail": REASON_CODES_CATALOG["AR-07"].get("advice"),
            "metric_value": fcfds_eval["net_cash_flow_monthly"],
            "threshold": fcfds_eval["family_living_allowance"],
            "source": "fcfds_repayment_capacity",
        })

    if trust["score"] < 50:
        alerts.append({
            "alert_type": "low_trust",
            "severity": "high",
            "reason_code": "AR-05",
            "title": REASON_CODES_CATALOG["AR-05"]["title"],
            "detail": REASON_CODES_CATALOG["AR-05"].get("advice"),
            "metric_value": trust["score"],
            "threshold": 50,
            "source": "trust_score",
        })

    if trust["anomaly_count"] > 0:
        alerts.append({
            "alert_type": "anomaly_detected",
            "severity": _severity_from_reason_code("AR-06"),
            "reason_code": "AR-06",
            "title": REASON_CODES_CATALOG["AR-06"]["title"],
            "detail": REASON_CODES_CATALOG["AR-06"].get("advice"),
            "metric_value": trust["anomaly_count"],
            "threshold": 0,
            "source": "trust_score",
        })

    anomaly_result = await db.execute(
        select(Transaction).where(
            Transaction.owner_id == user_id,
            Transaction.is_anomaly == True,  # noqa: E712
        ).order_by(Transaction.transaction_date.desc()).limit(20)
    )
    for tx in anomaly_result.scalars().all():
        explanation = explain_transaction_anomaly(tx)
        alerts.append({
            "alert_type": "transaction_anomaly",
            "severity": explanation["severity"],
            "reason_code": "AR-06",
            "title": "Giao dịch bất thường",
            "detail": explanation["reasons"][0]["detail"] if explanation["reasons"] else REASON_CODES_CATALOG["AR-06"]["title"],
            "transaction_id": tx.id,
            "explanation": explanation,
            "source": "transaction_mad",
        })

    severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    alerts.sort(key=lambda a: severity_order.get(a["severity"], 9))
    cache_key = make_user_cache_key(user_id, "standardized_risk_alerts")
    cache_set(cache_key, alerts, ttl_seconds=300)
    return alerts
