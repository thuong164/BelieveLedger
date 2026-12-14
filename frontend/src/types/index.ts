export type TrustTierLevel = '1A' | '1B' | '2' | '3';

export interface RuleExecutionResult {
  ruleId: string;
  ruleName: string;
  description: string;
  status: 'passed' | 'warning' | 'failed';
  details: string;
  timestamp: string;
}

export interface MetricSourceBreakdown {
  sourceName: string;
  tier: TrustTierLevel;
  score?: number;
  amount: number;
  percentage: number;
  documentRef: string;
  verifiedBy: string;
}

export interface MetricAuditTrailData {
  metricKey: string;
  metricName: string;
  formattedValue: string;
  tier: TrustTierLevel;
  trustScore: number;
  sourcesBreakdown: MetricSourceBreakdown[];
  ingestionTimestamp: string;
  sessionId: string;
  sha256Hash: string;
  merkleRootHash: string;
  treeSize?: number;
  merkleAlgorithm?: string;
  digitalSignatureStatus: 'valid' | 'invalid' | 'unverified';
  rulesExecuted: RuleExecutionResult[];
  formula: {
    expression: string;
    components: Array<{ name: string; weight: number; score: number }>;
    penaltiesApplied: Array<{ reason: string; penalty: number }>;
    finalScore: number;
  };
}

export interface PerMetricTrustDetail {
  tier: TrustTierLevel;
  tier_label: string;
  score: number;
  sha256_hash: string;
  sources?: Array<{
    source: string;
    source_name?: string;
    weight: number;
    pct?: number;
    amount?: number;
    tier?: TrustTierLevel;
    score?: number;
    ref?: string;
    verified_by?: string;
  }>;
}

export interface PerMetricTrustResponse {
  metrics: Record<string, PerMetricTrustDetail>;
  overall_trust_tier?: string;
  overall_trust_score?: number;
  audit_trail: {
    rules_executed: string[];
    timestamp: string;
  };
}

export interface StressScenarioDetail {
  key: string;
  name: string;
  dropPct: number;
  stressedRevenue: number;
  monthlyRepaymentCapacity: number;
  dscr: number;
  cashBufferMonths: number;
  status: 'safe' | 'watch' | 'caution';
  notes: string;
  liquidityRunwayDays: number;
  creditAssessment: string;
}

export interface StressTestResponseV3 {
  scenarios: Record<string, StressScenarioDetail>;
  baselineRevenue: number;
  baselineNetCashFlow: number;
  monthlyDebtService: number;
}

export interface TicketSizeRangeData {
  q1: number;
  median: number;
  q3: number;
  iqr: number;
  lower_bound: number;
  upper_bound: number;
  outlier_count: number;
  outlier_rate: number;
  sample_size: number;
  status: 'NORMAL' | 'ANOMALY' | 'INSUFFICIENT_DATA';
}

export interface OrderSettlementGapData {
  avg_gap_days: number;
  max_gap_days: number;
  pos_settlement_cycle: string;
  ecom_settlement_cycle: string;
  status: 'NORMAL' | 'DELAYED' | 'NO_DATA';
}

export interface BankTransferSplitData {
  digital_transfer_pct: number;
  cash_pct: number;
  bank_reconciled_pct: number;
  status: 'HEALTHY' | 'UNRECONCILED_GAP' | 'HIGH_CASH_RISK';
}

export interface RetailAuditData {
  tsr: TicketSizeRangeData;
  settlement_gap: OrderSettlementGapData;
  transfer_split: BankTransferSplitData;
  retail_risk_score: number;
  industry_profile: string;
  benford_exempt: boolean;
  flags: string[];
}

export interface BatchReconciliationBatchItem {
  type: string;
  batch_date?: string;
  batch_cycle?: string;
  batch_amount: number;
  transaction_count: number;
  settled_amount?: number;
  bank_transaction_id?: number;
  settlement_gap_days?: number;
  estimated_fee_pct?: number;
  status: string;
}

export interface BatchReconciliationData {
  daily_batches_count: number;
  matched_batches_count: number;
  batch_reconciled_volume: number;
  batch_reconciled_pct: number;
  tolerance_fee_pct: number;
  window_days: number;
  batches: BatchReconciliationBatchItem[];
}

export interface TriangulationMatrixData {
  bank_inflow: number;
  pos_sales: number;
  tax_invoices: number;
  cash_capture_ratio: number;
  industry_benchmark: number;
  benford_mad: number;
  benford_status: 'NORMAL' | 'SUSPICIOUS' | 'ANOMALOUS' | 'RETAIL_EXEMPT' | 'INSUFFICIENT_DATA' | string;
  timing_lag_buffer_days: number;
  tamper_status: 'CLEAN' | 'TAMPERED' | 'UNVERIFIED' | 'INFLATED' | string;
  reconciliation_match_pct: number;
  reconciled_volume_pct?: number;
  multi_month_variance_pct: number;
  retail_audit?: RetailAuditData;
  batch_reconciliation?: BatchReconciliationData;
  flags: Array<{
    code: string;
    title: string;
    message: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }>;
  details?: Record<string, unknown>;
}

export type XAIAnomalyType =
  | 'REVENUE_INFLATION'
  | 'INVALID_SIGNATURE_TAMPERED'
  | 'BENFORD_ANOMALY'
  | 'CASH_CAPTURE_ANOMALY'
  | 'MULTI_MONTH_VARIANCE_SPIKE';

export interface XAIFeatureWeight {
  feature: string;
  label: string;
  contribution: number; // e.g. +0.42 or -0.08
  direction: 'risk_increasing' | 'risk_reducing';
  baselineValue: string;
  observedValue: string;
}

export interface XAIAnomalyDetail {
  transactionId: number;
  amount: number;
  transactionDate: string;
  description: string;
  source: string;
  category: string;
  anomalyType: XAIAnomalyType;
  anomalyScore: number; // 0.0 - 1.0
  severity: 'medium' | 'high' | 'critical';
  rootCauseDiagnosis: string;
  evidenceSummary: string;
  recommendedAction: string;
  featureWeights: XAIFeatureWeight[];
  regulatoryReference?: string;
  metadata?: Record<string, unknown>;
}
