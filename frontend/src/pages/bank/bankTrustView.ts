import type { TrustMetricViewModel } from '../../components/trust/types';
import { userTrustStatus, verifiedCoverage } from '../../components/trust/trustCalculations';
import type { MetricSourceBreakdown, TrustTierLevel } from '../../types';
import { fmtVND } from '../../utils/format';
import { PASSPORT_INDICATOR_LABELS } from '../../constants/labels';

type ExportData = {
  financial_health?: Record<string, unknown> | null;
  trust?: Record<string, unknown> | null;
  cash_flow?: Record<string, unknown> | null;
};

const TIER_MAP: Record<number, TrustTierLevel> = { 1: '1A', 2: '1B', 3: '3' };

function tierBreakdownToSources(trust: Record<string, unknown> | null | undefined): MetricSourceBreakdown[] {
  const rows = (trust?.tier_breakdown as Array<{ tier: number; label: string; pct: number; amount: number }>) || [];
  return rows
    .filter(row => row.pct > 0 || row.amount > 0)
    .map(row => ({
      sourceName: row.label,
      tier: TIER_MAP[row.tier] || '3',
      amount: Number(row.amount || 0),
      percentage: Math.round(Number(row.pct || 0)),
      documentRef: '',
      verifiedBy: row.tier <= 2 ? 'Nguồn đối soát độc lập' : 'Người dùng cung cấp',
    }));
}

function primarySource(sources: MetricSourceBreakdown[]) {
  return [...sources].sort((a, b) => b.percentage - a.percentage)[0]?.sourceName || 'Chưa xác định';
}

export function trustCardsFromBankExport(data: ExportData): TrustMetricViewModel[] {
  const cf = data.cash_flow as Record<string, number> | null | undefined;
  const trust = data.trust as Record<string, unknown> | null | undefined;
  const revenue = Number(cf?.total_revenue || 0);
  const expense = Number(cf?.total_expense || 0);
  const net = Number(cf?.net_cash_flow ?? revenue - expense);
  const hasData = Number(cf?.transaction_count || 0) > 0;
  const trustScore = typeof trust?.score === 'number' ? trust.score : undefined;
  const sources = tierBreakdownToSources(trust);
  const coverage = verifiedCoverage(sources);

  return [
    {
      metric: 'revenue',
      label: 'Doanh thu',
      value: fmtVND(revenue),
      status: userTrustStatus(trustScore, coverage, revenue > 0),
      trustScore,
      verifiedCoverage: coverage,
      primarySource: primarySource(sources),
      sources,
      summaryRows: [{ label: 'Tổng doanh thu', value: fmtVND(revenue) }],
      audit: null,
    },
    {
      metric: 'expense',
      label: 'Chi phí',
      value: fmtVND(expense),
      status: userTrustStatus(trustScore, coverage, expense > 0),
      trustScore,
      verifiedCoverage: coverage,
      primarySource: primarySource(sources),
      sources,
      summaryRows: [
        { label: 'Tổng chi phí', value: fmtVND(expense) },
        { label: 'Giao dịch bất thường', value: String(trust?.anomaly_count ?? 0) },
      ],
      audit: null,
    },
    {
      metric: 'cashflow',
      label: 'Dòng tiền',
      value: fmtVND(net),
      status: userTrustStatus(trustScore, coverage, hasData),
      trustScore,
      verifiedCoverage: coverage,
      primarySource: primarySource(sources),
      sources,
      summaryRows: [
        { label: 'Dòng tiền vào', value: fmtVND(revenue) },
        { label: 'Dòng tiền ra', value: fmtVND(expense) },
        { label: 'Dòng tiền ròng', value: fmtVND(net) },
      ],
      audit: null,
    },
  ];
}

export function healthIndicatorRows(health: Record<string, unknown> | null | undefined) {
  const indicators = (health?.indicators as Record<string, { score?: number }>) || {};
  return Object.entries(indicators).map(([key, value]) => ({
    key,
    label: PASSPORT_INDICATOR_LABELS[key] || key.replaceAll('_', ' '),
    score: typeof value?.score === 'number' ? Math.round(value.score) : null,
  }));
}
