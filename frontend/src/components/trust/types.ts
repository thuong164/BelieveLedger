import type { MetricAuditTrailData, MetricSourceBreakdown } from '../../types';

export type TrustMetricKey = 'revenue' | 'expense' | 'cashflow';
export type UserTrustStatus = 'Đã xác minh' | 'Một phần' | 'Chưa đánh giá';

export interface TrustSummaryRow {
  label: string;
  value: string;
  amount?: number;
}

export interface TrustMetricViewModel {
  metric: TrustMetricKey;
  label: string;
  value: string;
  amount?: number;
  status: UserTrustStatus;
  trustScore?: number;
  verifiedCoverage?: number;
  primarySource: string;
  sources: MetricSourceBreakdown[];
  summaryRows?: TrustSummaryRow[];
  period?: string;
  audit: MetricAuditTrailData | null;
  dataLimitation?: string;
}
