import type { MetricSourceBreakdown } from '../../types';
import type { UserTrustStatus } from './types';

export function verifiedCoverage(sources: MetricSourceBreakdown[]): number | undefined {
  if (!sources.length) return undefined;
  return Math.min(100, Math.round(sources
    .filter(source => source.tier === '1A' || source.tier === '1B')
    .reduce((total, source) => total + source.percentage, 0)));
}

export function userTrustStatus(
  score: number | undefined,
  coverage: number | undefined,
  hasData: boolean,
): UserTrustStatus {
  if (!hasData || score == null) return 'Chưa đánh giá';
  if (score >= 85 && (coverage == null || coverage >= 70)) return 'Đã xác minh';
  return 'Một phần';
}
