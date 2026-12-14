from typing import Optional
from pydantic import BaseModel


class TransactionOut(BaseModel):
    id: int
    transaction_date: str
    amount: float
    description: str
    source: str
    category: str
    auto_classified: bool
    trust_score: float
    is_anomaly: bool
    anomaly_explanation: Optional[dict] = None
    original_data: Optional[dict] = None
    normalization_changes: Optional[list] = None

    model_config = {"from_attributes": True}


class TransactionUpdate(BaseModel):
    category: str


class RuleCreate(BaseModel):
    pattern: str
    category: str


class TicketSizeRangeMetrics(BaseModel):
    q1: float
    median: float
    q3: float
    iqr: float
    lower_bound: float
    upper_bound: float
    outlier_count: int
    outlier_rate: float
    sample_size: int
    status: str = "NORMAL"  # 'NORMAL' | 'ANOMALY' | 'INSUFFICIENT_DATA'


class OrderSettlementGapMetrics(BaseModel):
    avg_gap_days: float
    max_gap_days: int
    pos_settlement_cycle: str = "T+1"  # 'T+0' | 'T+1' | 'T+2' | 'UNKNOWN'
    ecom_settlement_cycle: str = "T+3"  # 'T+3' | 'T+5' | 'UNKNOWN'
    status: str = "NORMAL"  # 'NORMAL' | 'DELAYED' | 'NO_DATA'


class BankTransferSplitMetrics(BaseModel):
    digital_transfer_pct: float
    cash_pct: float
    bank_reconciled_pct: float
    status: str = "HEALTHY"  # 'HEALTHY' | 'UNRECONCILED_GAP' | 'HIGH_CASH_RISK'


class RetailAuditMetrics(BaseModel):
    tsr: TicketSizeRangeMetrics
    settlement_gap: OrderSettlementGapMetrics
    transfer_split: BankTransferSplitMetrics
    retail_risk_score: float = 100.0
    industry_profile: str = "F&B - Thực Phẩm & Đồ Uống"
    benford_exempt: bool = True
    flags: list[str] = []


class BatchReconciliationMetrics(BaseModel):
    daily_batches_count: int = 0
    matched_batches_count: int = 0
    batch_reconciled_volume: float = 0.0
    batch_reconciled_pct: float = 0.0
    tolerance_fee_pct: float = 1.5
    window_days: int = 3
    batches: list[dict] = []
