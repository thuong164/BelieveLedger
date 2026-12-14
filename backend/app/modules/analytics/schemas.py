from typing import Optional
from pydantic import BaseModel

from app.modules.transactions.schemas import BatchReconciliationMetrics, RetailAuditMetrics


class StressScenario(BaseModel):
    monthly_repayment_capacity: float
    cash_buffer_months: float
    status: str  # 'safe' | 'watch' | 'caution'
    notes: str
    dscr: Optional[float] = None
    revenue_drop_pct: Optional[float] = None
    stressed_monthly_revenue: Optional[float] = None
    stressed_monthly_net: Optional[float] = None


class StressTestResponse(BaseModel):
    scenarios: dict[str, StressScenario]
    baseline_revenue: Optional[float] = None
    baseline_net_cash_flow: Optional[float] = None
    monthly_debt_service: Optional[float] = None


class PerMetricSource(BaseModel):
    source: str
    weight: float
    amount: Optional[float] = None
    pct: Optional[float] = None


class PerMetricRuleExecution(BaseModel):
    rule_name: str
    status: str  # 'PASSED' | 'WARNING' | 'FAILED'
    details: str
    timestamp: Optional[str] = None


class PerMetricTrustDetail(BaseModel):
    metric_label: Optional[str] = None
    value: Optional[float] = None
    tier: str  # '1A' | '1B' | '2' | '3'
    tier_label: str  # 'Tier 1A (Golden)' | 'Tier 1B (High)' | 'Tier 2 (Silver)' | 'Tier 3 (Bronze)'
    score: float
    sha256_hash: str
    merkle_root_hash: Optional[str] = None
    tree_size: Optional[int] = None
    sources: Optional[list[dict]] = None
    tier_composition: Optional[dict] = None
    audit_trail: Optional[list[dict]] = None


class PerMetricTrustResponse(BaseModel):
    user_id: Optional[int] = None
    overall_trust_tier: Optional[str] = None
    overall_trust_score: Optional[float] = None
    bank_grade_eligible: Optional[bool] = None
    metrics: dict[str, PerMetricTrustDetail]
    audit_trail: Optional[dict] = None


class TriangulationMatrixResponse(BaseModel):
    bank_inflow: float
    pos_sales: float
    tax_invoices: float
    cash_capture_ratio: float
    industry_benchmark: float = 0.650
    benford_mad: float = 0.0
    benford_status: str = "NORMAL"  # 'NORMAL' | 'ANOMALY' | 'INSUFFICIENT_DATA' | 'RETAIL_EXEMPT'
    timing_lag_buffer_days: int = 5
    tamper_status: str = "CLEAN"  # 'CLEAN' | 'TAMPERED' | 'INFLATED'
    flags: list[str] = []
    reconciled_volume_pct: Optional[float] = 0.0
    details: Optional[dict] = None
    retail_audit: Optional[RetailAuditMetrics] = None
    batch_reconciliation: Optional[BatchReconciliationMetrics] = None


class AuditTrailMetricResponse(BaseModel):
    metric_id: str
    user_id: int
    metric_label: Optional[str] = None
    value: Optional[float] = None
    formatted_value: Optional[str] = None
    tier: str
    tier_label: str
    score: Optional[float] = None
    sha256_hash: str
    merkle_root_hash: Optional[str] = None
    tree_size: Optional[int] = None
    merkle_algorithm: Optional[str] = "RFC6962-SHA256"
    session_id: Optional[str] = None
    timestamp: str
    sources: list[dict]
    rules_executed: list[dict]
    formula: Optional[dict] = None


class MerkleSibling(BaseModel):
    position: str  # 'left' | 'right'
    hash: str


class MerkleProofResponse(BaseModel):
    metric_id: str
    user_id: int
    merkle_root_hash: str
    leaf_index: int
    leaf_hash: str
    transaction_id: Optional[int] = None
    proof: list[MerkleSibling]
    tree_size: int
    proof_length: int
    algorithm: str = "RFC6962-SHA256"
    verified: bool = True


class MerkleVerifyRequest(BaseModel):
    leaf_hash: str
    proof: list[MerkleSibling]
    merkle_root_hash: str


class MerkleVerifyResponse(BaseModel):
    valid: bool
    computed_root: str
    expected_root: str
    proof_length: int
    message: str


class TrustTierBreakdown(BaseModel):
    tier: int
    label: str
    amount: float
    pct: float
    sources: list[str]


class TrustDataOut(BaseModel):
    has_data: bool = False
    score: float = 0.0
    transaction_count: int = 0
    anomaly_count: int = 0
    verified_sources: list[str] = []
    tier_breakdown: list[TrustTierBreakdown] = []
    bank_grade_eligible: bool = False
