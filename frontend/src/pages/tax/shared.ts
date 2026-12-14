export interface TaxReport {
  owner_id: number;
  business_name: string;
  tax_code?: string;
  region?: string;
  industry?: string;
  tax_readiness_score: number;
  s1a: {
    period?: string;
    total_revenue?: number;
    total_expense?: number;
    net_income?: number;
    annual_revenue?: number;
    exceeds_threshold?: boolean;
    monthly_breakdown?: Record<string, { revenue: number; expense: number }>;
  };
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('');
}

export function computeTaxSummary(
  reports: TaxReport[],
  dashboard: Record<string, unknown>,
) {
  const avgReadiness = reports.length
    ? reports.reduce((s, r) => s + r.tax_readiness_score, 0) / reports.length
    : 0;
  const totalRevenue = reports.reduce((s, r) => s + (r.s1a?.total_revenue || 0), 0);
  const totalExpense = reports.reduce((s, r) => s + (r.s1a?.total_expense || 0), 0);

  return {
    hkdCount: reports.length,
    avgReadiness,
    totalRevenue,
    totalExpense,
    totalTransactions: (dashboard.total_transactions as number) || 0,
    anomalies: (dashboard.anomaly_count as number) || 0,
    byRegion: (dashboard.by_region as Record<string, number>) || {},
    byIndustry: (dashboard.by_industry as Record<string, number>) || {},
  };
}
