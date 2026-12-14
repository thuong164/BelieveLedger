from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache_get, cache_set, make_user_cache_key
from app.core.database import get_db
from app.core.security import require_roles
from app.models import User, UserRole
from app.modules.analytics.merkle import hash_node
from app.modules.analytics.schemas import (
    AuditTrailMetricResponse,
    MerkleProofResponse,
    MerkleVerifyRequest,
    MerkleVerifyResponse,
    PerMetricTrustResponse,
    StressTestResponse,
    TriangulationMatrixResponse,
)
from app.modules.analytics.service import (
    check_cash_alerts,
    compute_financial_health,
    compute_per_metric_trust,
    compute_stress_test,
    compute_trust_score,
    forecast_cash_flow,
    get_cash_flow_summary,
    get_metric_merkle_proof,
    triangulation_matrix,
)
from app.modules.consent.service import _resolve_analytics_target_user_id

router = APIRouter(tags=["analytics"])


@router.get("/analytics/cash-flow")
async def cash_flow(
    days: int = 90,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    period = None if days == 0 else days
    return await get_cash_flow_summary(db, user.id, period)


@router.get("/analytics/revenue")
async def revenue(
    days: int = 0,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    period = None if days == 0 else days
    summary = await get_cash_flow_summary(db, user.id, period)
    return {"total_revenue": summary["total_revenue"], "monthly": summary["monthly_breakdown"]}


@router.get("/analytics/expenses")
async def expenses(
    days: int = 0,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    period = None if days == 0 else days
    summary = await get_cash_flow_summary(db, user.id, period)
    return {"total_expense": summary["total_expense"], "monthly": summary["monthly_breakdown"]}


@router.get("/analytics/forecast")
async def forecast(
    horizon: int = 30,
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    return await forecast_cash_flow(db, user.id, horizon)


@router.get("/analytics/health")
async def financial_health(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    return await compute_financial_health(db, user.id, days=None)


@router.get("/analytics/trust")
async def trust_score(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    return await compute_trust_score(db, user.id)


@router.get("/analytics/alerts")
async def cash_alerts(
    user: User = Depends(require_roles(UserRole.HKD)),
    db: AsyncSession = Depends(get_db),
):
    cache_key = make_user_cache_key(user.id, "cash_alerts", threshold=5_000_000)
    cached = cache_get(cache_key)
    if cached is not None:
        return cached

    alerts = await check_cash_alerts(db, user.id)
    result = [
        {
            "id": a.id,
            "alert_date": a.alert_date.isoformat(),
            "predicted_balance": a.predicted_balance,
            "threshold": a.threshold,
            "message": a.message,
            "is_read": a.is_read,
        }
        for a in alerts
    ]
    cache_set(cache_key, result, ttl_seconds=300)
    return result


@router.get("/analytics/per-metric-trust", response_model=PerMetricTrustResponse)
async def get_per_metric_trust(
    request: Request,
    user_id: Optional[int] = None,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    target_id = await _resolve_analytics_target_user_id(db, user, request, user_id)
    return await compute_per_metric_trust(db, target_id)


@router.get("/analytics/triangulation-matrix", response_model=TriangulationMatrixResponse)
async def get_triangulation_matrix(
    request: Request,
    user_id: Optional[int] = None,
    window_days: int = 5,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    target_id = await _resolve_analytics_target_user_id(db, user, request, user_id)
    return await triangulation_matrix(db, target_id, window_days=window_days)


@router.get("/analytics/audit-trail/{metric_id}", response_model=AuditTrailMetricResponse)
async def get_metric_audit_trail(
    metric_id: str,
    request: Request,
    user_id: Optional[int] = None,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    target_id = await _resolve_analytics_target_user_id(db, user, request, user_id)
    trust_data = await compute_per_metric_trust(db, target_id)
    metric_info = trust_data["metrics"].get(metric_id)
    if not metric_info:
        ALIAS_MAP = {
            "health_score": "financial_health_score",
            "fhs": "financial_health_score",
            "safe_limit": "safe_credit_limit",
            "safe_credit_limit": "repayment_capacity",
            "trust": "trust_score",
            "tax": "tax_readiness",
        }
        mapped_key = ALIAS_MAP.get(metric_id)
        if mapped_key:
            metric_info = trust_data["metrics"].get(mapped_key)
    if not metric_info:
        metric_info = {
            "metric_label": f"Chỉ báo: {metric_id}",
            "value": trust_data.get("overall_trust_score", 50.0),
            "formatted_value": f"{trust_data.get('overall_trust_score', 50.0):.1f} điểm",
            "tier": trust_data.get("overall_trust_tier", "Tier 3"),
            "tier_label": f"{trust_data.get('overall_trust_tier', 'Tier 3')} (Cơ bản)",
            "score": trust_data.get("overall_trust_score", 50.0),
            "sha256_hash": "",
            "merkle_root_hash": "",
            "tree_size": 0,
            "sources": [],
            "audit_trail": trust_data.get("audit_trail", {}).get("all_rules", []),
        }
    now_dt = datetime.now(timezone.utc)
    now_iso = now_dt.isoformat()
    session_id = f"SES-{target_id}-{now_dt.strftime('%Y-%m-%d')}"
    formula = {
        "expression": "TrustScore = Σ(Weight_i × Score_i) - Penalties",
        "components": [
            {
                "name": s.get("source_name", s.get("source", "Nguồn dữ liệu")),
                "weight": s.get("weight", 0.0),
                "score": s.get("score", metric_info.get("score", 50.0)),
            }
            for s in metric_info.get("sources", [])
        ],
        "penalties_applied": [],
        "final_score": metric_info.get("score", 50.0),
    }
    return {
        "metric_id": metric_id,
        "user_id": target_id,
        "metric_label": metric_info.get("metric_label"),
        "value": metric_info.get("value"),
        "formatted_value": metric_info.get("formatted_value"),
        "tier": metric_info.get("tier", "Tier 3"),
        "tier_label": metric_info.get("tier_label", "Tier 3 (Bronze)"),
        "score": metric_info.get("score"),
        "sha256_hash": metric_info.get("sha256_hash", ""),
        "merkle_root_hash": metric_info.get("merkle_root_hash", metric_info.get("sha256_hash", "")),
        "tree_size": metric_info.get("tree_size", 0),
        "merkle_algorithm": "RFC6962-SHA256",
        "session_id": session_id,
        "timestamp": now_iso,
        "sources": metric_info.get("sources", []),
        "rules_executed": metric_info.get("audit_trail", []),
        "formula": formula,
    }


@router.get("/analytics/trust/merkle-proof", response_model=MerkleProofResponse)
async def get_merkle_inclusion_proof(
    request: Request,
    metric_id: str = "total_revenue",
    transaction_id: Optional[int] = None,
    leaf_index: Optional[int] = 0,
    user_id: Optional[int] = None,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    target_id = await _resolve_analytics_target_user_id(db, user, request, user_id)
    return await get_metric_merkle_proof(
        db, target_id, metric_id=metric_id, transaction_id=transaction_id, leaf_index=leaf_index
    )


@router.post("/analytics/trust/verify-merkle-proof", response_model=MerkleVerifyResponse)
async def verify_external_merkle_proof(
    payload: MerkleVerifyRequest,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN)),
):
    proof_dicts = [{"position": p.position, "hash": p.hash} for p in payload.proof]
    try:
        current = payload.leaf_hash
        for step in proof_dicts:
            sibling = step.get("hash", "")
            pos = step.get("position", "")
            if pos == "left":
                current = hash_node(sibling, current)
            elif pos == "right":
                current = hash_node(current, sibling)
            else:
                return {
                    "valid": False,
                    "computed_root": current,
                    "expected_root": payload.merkle_root_hash,
                    "proof_length": len(payload.proof),
                    "message": f"Vị trí sibling không hợp lệ: {pos}",
                }
        is_valid = current.lower() == payload.merkle_root_hash.lower()
        return {
            "valid": is_valid,
            "computed_root": current,
            "expected_root": payload.merkle_root_hash,
            "proof_length": len(payload.proof),
            "message": (
                "Bằng chứng Merkle Proof hợp lệ (RFC 6962)"
                if is_valid
                else "Mã băm nút lá hoặc đường dẫn Merkle Proof không khớp với Root Hash!"
            ),
        }
    except Exception as exc:
        return {
            "valid": False,
            "computed_root": "",
            "expected_root": payload.merkle_root_hash,
            "proof_length": len(payload.proof),
            "message": f"Lỗi định dạng dữ liệu mã băm: {str(exc)}",
        }


@router.get("/analytics/stress-test", response_model=StressTestResponse)
async def analytics_stress_test(
    request: Request,
    user_id: Optional[int] = None,
    user: User = Depends(require_roles(UserRole.HKD, UserRole.BANK, UserRole.TAX, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    target_id = await _resolve_analytics_target_user_id(db, user, request, user_id)
    return await compute_stress_test(db, target_id)
