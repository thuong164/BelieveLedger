import { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  HeartPulse,
  LineChart,
  LockKeyhole,
  Wallet,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StressTestView from '../../components/fintech/StressTestView';
import type { StressScenarioDetail } from '../../types';
import { fmtDate, fmtVND } from '../../utils/format';
import { useTheme } from '../../hooks/useTheme';
import { SlotFinancePanelSkeleton } from '../../components/fintech/BankSkeletons';
import BankScoreMeter from './BankScoreMeter';
import {
  BankPill,
  BankSection,
  BankStatCard,
  BankStatGrid,
  BankStatusBadge,
  BankSurface,
} from './BankUi';
import { PASSPORT_INDICATOR_LABELS } from '../../constants/labels';
import {
  HEALTH_INDICATORS,
  PASSPORT_INDICATOR_KEYS,
  healthGrade,
  indicatorStatus,
} from '../../constants/finance';

const VIETNAMESE_DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function getDayName(isoDate: string): string {
  try {
    return VIETNAMESE_DAYS[new Date(isoDate).getDay()];
  } catch {
    return '';
  }
}

export type FinanceTab = 'health' | 'forecast' | 'passport';

export type BankFinanceExport = {
  financial_health?: Record<string, unknown> | null;
  trust?: Record<string, unknown> | null;
  cash_flow?: Record<string, unknown> | null;
  forecast?: { forecast?: Array<Record<string, unknown>>; method?: string; message?: string } | null;
  stress_test?: {
    scenarios?: Record<string, StressScenarioDetail>;
    baseline_revenue?: number;
    baseline_net_cash_flow?: number;
    monthly_debt_service?: number;
  } | null;
};

type TabDef = { id: FinanceTab; label: string; icon: typeof HeartPulse; allowed: boolean };

function ScoreRing({ score }: { score: number }) {
  const tone = score >= 75 ? 'text-emerald-600 dark:text-emerald-400' : score >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400';
  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="43" pathLength="100" fill="none" stroke="currentColor" strokeWidth="9" className="text-slate-200 dark:text-slate-700" />
        <circle
          cx="50"
          cy="50"
          r="43"
          pathLength="100"
          fill="none"
          stroke="currentColor"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={100 - Math.min(100, score)}
          className={tone}
        />
      </svg>
      <strong className="absolute text-2xl tabular-nums text-slate-900 dark:text-white">{Math.round(score)}</strong>
    </div>
  );
}

function LockedPanel({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-6 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
      <LockKeyhole size={16} />
      {message}
    </div>
  );
}

function MetricTile({ label, value, tone }: { label: string; value: string; tone?: 'emerald' | 'red' | 'blue' | 'portal' }) {
  const valueTone =
    tone === 'emerald'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'red'
        ? 'text-red-600 dark:text-red-400'
        : tone === 'blue' || tone === 'portal'
          ? 'text-portal-text'
          : 'text-slate-950 dark:text-white';
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
      <p className="m-0 text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-1 mb-0 text-xl font-mono font-bold tabular-nums ${valueTone}`}>{value}</p>
    </div>
  );
}

export function BankFinanceTabs({
  tabs,
  active,
  onChange,
}: {
  tabs: TabDef[];
  active: FinanceTab;
  onChange: (tab: FinanceTab) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map(tab => {
        const Icon = tab.icon;
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            disabled={!tab.allowed}
            onClick={() => tab.allowed && onChange(tab.id)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
              !tab.allowed
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                : selected
                  ? 'border-portal-primary bg-portal-primary text-portal-primary-text shadow-xs'
                  : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-portal-border-strong hover:text-portal-text dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-portal-border-strong'
            }`}
          >
            {!tab.allowed ? <LockKeyhole size={14} /> : <Icon size={14} />}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function buildFinanceTabs(allowed: { health: boolean; forecast: boolean; passport: boolean }): TabDef[] {
  return [
    { id: 'health', label: 'Sức khỏe tài chính', icon: HeartPulse, allowed: allowed.health },
    { id: 'forecast', label: 'Dự báo dòng tiền', icon: LineChart, allowed: allowed.forecast },
    { id: 'passport', label: 'Hộ chiếu tín dụng', icon: Wallet, allowed: allowed.passport },
  ];
}

export function defaultFinanceTab(tabs: TabDef[]): FinanceTab {
  return tabs.find(t => t.allowed)?.id ?? 'health';
}

export function BankHealthPanel({
  health,
  tier2Ready = true,
}: {
  health?: Record<string, unknown> | null;
  tier2Ready?: boolean;
}) {
  const score = Number(health?.score || 0);
  const hasData = health?.has_data !== false && score > 0;
  const indicatorRows = useMemo(
    () => HEALTH_INDICATORS.map(item => ({ ...item, score: Number((health?.indicators as Record<string, { score?: number }>)?.[item.key]?.score || 0) })),
    [health?.indicators]
  );
  const ranked = useMemo(() => [...indicatorRows].sort((a, b) => b.score - a.score), [indicatorRows]);
  const strengths = ranked.slice(0, 2);
  const weakness = ranked.at(-1);

  if (!tier2Ready) {
    return <SlotFinancePanelSkeleton />;
  }

  if (!hasData) {
    return <LockedPanel message="Chưa có đủ dữ liệu sức khỏe tài chính trong phạm vi được chia sẻ." />;
  }

  const grade = healthGrade(score);

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <BankSurface>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <ScoreRing score={score} />
              <div>
                <p className="m-0 text-xs text-slate-500">Điểm tổng FHS</p>
                <h3 className="m-0 mt-1 text-xl font-bold text-slate-900 dark:text-white">{grade}</h3>
                <div className="mt-3">
                  <BankStatusBadge tone={score >= 75 ? 'emerald' : score >= 60 ? 'amber' : 'red'}>{Math.round(score)}/100 điểm</BankStatusBadge>
                </div>
              </div>
            </div>
            <div className="min-w-0 border-t border-slate-200 pt-4 sm:max-w-52 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 dark:border-slate-700">
              <p className="m-0 text-xs font-semibold text-slate-500">Đánh giá nhanh</p>
              <p className="m-0 mt-2 text-sm leading-5 text-slate-600 dark:text-slate-400">
                {score >= 75 ? 'Hồ sơ vận hành ổn định, phù hợp thẩm định sơ bộ.' : 'Cần xem xét thêm các chỉ số yếu trước khi quyết định.'}
              </p>
            </div>
          </div>
        </BankSurface>

        <BankSurface>
          <div className="space-y-3">
            <div>
              <h3 className="m-0 text-base font-bold font-display text-slate-950 dark:text-white">Điểm mạnh & cần cải thiện</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {strengths.map(item => (
                <div key={item.key} className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Điểm mạnh</span>
                  <p className="m-0 mt-1 text-sm font-semibold text-slate-900 dark:text-white">{item.name}</p>
                  <strong className="mt-2 block text-lg tabular-nums text-emerald-700 dark:text-emerald-400">{Math.round(item.score)}/100</strong>
                </div>
              ))}
            </div>
            {weakness && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900 dark:bg-amber-950/40">
                <div>
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400">Cần cải thiện</span>
                  <p className="m-0 mt-1 text-sm font-semibold text-slate-900 dark:text-white">{weakness.name}</p>
                </div>
                <strong className="text-lg tabular-nums text-amber-700 dark:text-amber-400">{Math.round(weakness.score)}/100</strong>
              </div>
            )}
          </div>
        </BankSurface>
      </div>

      <BankSurface large>
        <BankSection title="5 chỉ số sức khỏe" description="Các yếu tố tạo nên điểm FHS - dữ liệu từ hộ kinh doanh đã chia sẻ">
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {indicatorRows.map(item => (
              <div key={item.key} className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1.2fr_1fr_auto] sm:items-center sm:gap-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="m-0 text-sm font-semibold text-slate-900 dark:text-white">{item.name}</h4>
                    <span className="text-xs text-slate-500">{item.weight}%</span>
                  </div>
                  <p className="m-0 mt-1 text-xs text-slate-500">{item.description}</p>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className={`h-full rounded-full ${item.score >= 75 ? 'bg-emerald-600' : item.score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${Math.min(100, item.score)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <strong className="text-sm tabular-nums text-slate-900 dark:text-white">{Math.round(item.score)}/100</strong>
                  <BankStatusBadge tone={item.score >= 75 ? 'emerald' : item.score >= 60 ? 'amber' : 'red'}>{indicatorStatus(item.score)}</BankStatusBadge>
                </div>
              </div>
            ))}
          </div>
        </BankSection>
      </BankSurface>

      <BankStatGrid cols={3}>
        <BankStatCard label="Biên lợi nhuận" value={`${Number(health?.profit_margin_pct || 0).toFixed(1)}%`} hint="Từ dữ liệu được chia sẻ" />
        <BankStatCard label="Tỷ lệ chi phí" value={`${Number(health?.expense_ratio_pct || 0).toFixed(1)}%`} hint="Chi phí / doanh thu" />
        <BankStatCard
          label="Dòng tiền ròng"
          value={fmtVND(Number(health?.net_cash_flow || 0))}
          hint="Kỳ quan sát"
          valueClassName={Number(health?.net_cash_flow || 0) >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}
        />
      </BankStatGrid>
    </div>
  );
}

export function BankForecastPanel({
  forecast,
  cashFlow,
  tier2Ready = true,
}: {
  forecast?: BankFinanceExport['forecast'];
  cashFlow?: Record<string, unknown> | null;
  tier2Ready?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [viewMode, setViewMode] = useState<'daily' | 'cumulative'>('daily');
  const [showCI, setShowCI] = useState(false);

  const chartData = useMemo(() => {
    return (forecast?.forecast || []).map(f => {
      const duBao = Number(f.predicted_flow || 0);
      const duoi = Number(f.lower_bound || 0);
      const tren = Number(f.upper_bound || 0);
      const tichLuy = Number(f.predicted_balance || 0);
      return {
        date: String(f.date || '').slice(5),
        fullDate: String(f.date || ''),
        duBao,
        duoi,
        tren,
        tichLuy,
      };
    });
  }, [forecast?.forecast]);

  const totalPredicted = useMemo(() => chartData.reduce((acc, curr) => acc + curr.duBao, 0), [chartData]);
  const lowestTrough = useMemo(() => (chartData.length ? Math.min(...chartData.map(c => c.duoi)) : 0), [chartData]);

  if (!tier2Ready) {
    return <SlotFinancePanelSkeleton />;
  }

  if (!chartData.length) {
    return <LockedPanel message="Chưa đủ dữ liệu dự báo trong phạm vi dòng tiền được chia sẻ (cần tối thiểu 14 ngày giao dịch)." />;
  }

  return (
    <div className="space-y-5">
      <BankStatGrid cols={2}>
        <BankStatCard
          label="Tổng dòng tiền thuần dự kiến (30 ngày)"
          value={fmtVND(Math.round(totalPredicted))}
          hint={totalPredicted >= 0 ? 'Dự báo thặng dư thanh khoản dương' : 'Cần theo dõi hạn mức dự phòng'}
          valueClassName={totalPredicted >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}
        />
        <BankStatCard
          label="Mức đáy dòng tiền (cận dưới 95%)"
          value={fmtVND(Math.round(lowestTrough))}
          hint="Kịch bản thận trọng theo dải tin cậy"
          valueClassName={lowestTrough >= 0 ? 'text-portal-text' : 'text-amber-600 dark:text-amber-400'}
        />
      </BankStatGrid>

      {cashFlow && Number(cashFlow.transaction_count || 0) > 0 && (
        <BankStatGrid cols={3}>
          <BankStatCard label="Doanh thu (kỳ)" value={fmtVND(Number(cashFlow.total_revenue || 0))} valueClassName="text-emerald-700 dark:text-emerald-400" />
          <BankStatCard label="Chi phí (kỳ)" value={fmtVND(Number(cashFlow.total_expense || 0))} />
          <BankStatCard
            label="Dòng tiền ròng"
            value={fmtVND(Number(cashFlow.net_cash_flow || 0))}
            valueClassName={Number(cashFlow.net_cash_flow || 0) >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}
          />
        </BankStatGrid>
      )}

      <BankSurface large>
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center dark:border-slate-800">
            <div>
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-white">Dự báo theo ngày</h3>
              <p className="m-0 mt-0.5 text-xs text-slate-500">30 ngày · {forecast?.method || 'moving_average'}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
                {(['daily', 'cumulative'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                      viewMode === mode
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                        : 'bg-transparent text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode === 'daily' ? 'Dòng tiền ngày' : 'Số dư tích lũy'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowCI(prev => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  showCI
                    ? 'border-portal-badge-border bg-portal-badge-bg text-portal-badge-text'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {showCI ? <Eye size={13} /> : <EyeOff size={13} />}
                Dải tin cậy 95%
              </button>
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 15, right: 15, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#f1f5f9'} vertical={false} />
                <ReferenceLine y={0} stroke={isDark ? '#475569' : '#cbd5e1'} strokeWidth={1} />
                <XAxis dataKey="date" interval={4} tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  width={52}
                  tickFormatter={v => {
                    if (v === 0) return '0';
                    if (Math.abs(v) >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`;
                    return `${(v / 1_000_000).toFixed(0)}M`;
                  }}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: unknown, name: unknown) => [
                    fmtVND(typeof v === 'number' ? v : Number(v) || 0),
                    name === 'duBao' ? 'Dòng tiền ngày' : name === 'tichLuy' ? 'Số dư tích lũy' : String(name),
                  ]}
                  labelFormatter={label => {
                    const item = chartData.find(c => c.date === label);
                    return item ? `${getDayName(item.fullDate)}, ${fmtDate(item.fullDate)}` : String(label ?? '');
                  }}
                  contentStyle={{
                    background: isDark ? '#0c111c' : '#ffffff',
                    border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                    borderRadius: '14px',
                    fontSize: '12px',
                  }}
                />
                {showCI && viewMode === 'daily' && (
                  <Area type="monotone" dataKey="tren" stroke="none" fill={isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(2, 132, 199, 0.15)'} />
                )}
                {showCI && viewMode === 'daily' && (
                  <Area type="monotone" dataKey="duoi" stroke="none" fill={isDark ? '#0c111c' : '#ffffff'} />
                )}
                <Line
                  type="monotone"
                  dataKey={viewMode === 'daily' ? 'duBao' : 'tichLuy'}
                  stroke="var(--color-portal-chart-1)"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, stroke: isDark ? '#38bdf8' : '#0284c7' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </BankSurface>
    </div>
  );
}

export function BankPassportPanel({
  passport,
  trust,
  stressTest,
  showTrust,
  tier2Ready = true,
}: {
  passport?: Record<string, unknown> | null;
  trust?: Record<string, unknown> | null;
  stressTest?: BankFinanceExport['stress_test'];
  showTrust?: boolean;
  tier2Ready?: boolean;
}) {
  if (!tier2Ready) {
    return <SlotFinancePanelSkeleton />;
  }

  if (!passport || passport.masked) {
    return <LockedPanel message="Hộ kinh doanh chưa cấp quyền xem Hộ chiếu tín dụng." />;
  }

  const healthScore = Number(passport.financial_health_score || 0);
  const trustScore = Number(passport.trust_score || 0);
  const taxScore = Number(passport.tax_readiness_score || 0);
  const safeLimit = Number(passport.safe_credit_limit || 0);
  const repaymentCapacity = Number(passport.monthly_repayment_capacity_vnd || passport.repayment_capacity || 0);
  const indicators = (passport.indicators as Record<string, { score?: number }>) || {};
  const tierBreakdown = (trust?.tier_breakdown as Array<{ tier: number; label: string; pct: number }>) || [];

  return (
    <div className="space-y-5">
      <BankSurface>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <BankPill tone="bank">Đã xác minh</BankPill>
              <BankStatusBadge tone={healthScore >= 65 ? 'emerald' : 'amber'}>
                {healthScore >= 80 ? 'Sức khỏe tốt' : healthScore >= 65 ? 'Sức khỏe ổn định' : 'Cần cải thiện'}
              </BankStatusBadge>
            </div>
            <h3 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">Hồ sơ #{String(passport.passport_code || '-')}</h3>
            <p className="m-0 mt-1 text-sm text-slate-500">
              Cập nhật {fmtDate(String(passport.created_at || passport.generated_at || new Date().toISOString()))}
            </p>
          </div>
        </div>
      </BankSurface>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricTile label="Sức khỏe tài chính" value={`${Math.round(healthScore)}/100`} tone="emerald" />
        <MetricTile label="Độ tin cậy dữ liệu" value={`${Math.round(trustScore)}/100`} tone="portal" />
        <MetricTile label="Sẵn sàng thuế" value={`${Math.round(taxScore)}/100`} />
        <MetricTile label="Hạn mức tham khảo" value={safeLimit > 0 ? fmtVND(safeLimit) : '-'} />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <BankSurface>
          <BankSection title="5 chỉ số chính">
            <div className="space-y-3">
              {PASSPORT_INDICATOR_KEYS.map(key => {
                const score = Math.round(Number(indicators[key]?.score || 0));
                return (
                  <div key={key} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 text-sm text-slate-600 dark:text-slate-400">{PASSPORT_INDICATOR_LABELS[key] || key}</span>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200 sm:w-28 dark:bg-slate-700">
                      <div className="h-full rounded-full bg-portal-chart-1" style={{ width: `${score}%` }} />
                    </div>
                    <strong className="w-8 text-right text-sm tabular-nums">{score}</strong>
                  </div>
                );
              })}
            </div>
          </BankSection>
        </BankSurface>

        {showTrust && (
          <BankSurface>
            <BankSection title="Nguồn dữ liệu" description="Tóm tắt mức độ kiểm chứng">
              <div className="space-y-3">
                {tierBreakdown.slice(0, 4).map((tier, index) => (
                  <div key={index} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {index === 0 ? 'Nguồn đã xác minh' : index === 1 ? 'Nguồn xác minh một phần' : 'Nguồn người dùng cung cấp'}
                    </span>
                    <strong className="text-sm">{Math.round(Number(tier.pct || 0))}%</strong>
                  </div>
                ))}
                {!tierBreakdown.length && <p className="m-0 text-sm text-slate-500">Chưa có phân bổ nguồn dữ liệu.</p>}
              </div>
            </BankSection>
          </BankSurface>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {healthScore > 0 && <BankScoreMeter label="Sức khỏe tài chính (FHS)" value={Math.round(healthScore)} suffix="/100" />}
        {trustScore > 0 && <BankScoreMeter label="Độ tin cậy dữ liệu" value={Math.round(trustScore)} suffix="/100" />}
      </div>

      <BankSurface>
        <BankSection title="Kết luận hồ sơ" description="Thông tin chính để bắt đầu thẩm định">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <span className="text-xs text-slate-500">Trạng thái</span>
              <p className="m-0 mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {healthScore >= 65 ? 'Có thể gửi thẩm định' : 'Nên bổ sung dữ liệu'}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Hạn mức tham khảo</span>
              <p className="m-0 mt-1 text-sm font-semibold text-slate-900 dark:text-white">{safeLimit > 0 ? fmtVND(safeLimit) : 'Chưa có'}</p>
            </div>
            <div>
              <span className="text-xs text-slate-500">Khả năng trả hàng tháng</span>
              <p className="m-0 mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {repaymentCapacity > 0 ? fmtVND(repaymentCapacity) : 'Chưa có'}
              </p>
            </div>
          </div>
        </BankSection>
      </BankSurface>

      {stressTest?.scenarios && Object.keys(stressTest.scenarios).length > 0 && (
        <BankSurface large>
          <BankSection title="Kiểm tra sức chịu tải dòng tiền (Stress Test)" description="Mô phỏng sốc doanh thu và khả năng trả nợ">
            <StressTestView
              baselineRevenue={stressTest.baseline_revenue}
              baselineNetCashFlow={stressTest.baseline_net_cash_flow}
              monthlyDebtService={stressTest.monthly_debt_service}
              scenarios={stressTest.scenarios}
            />
          </BankSection>
        </BankSurface>
      )}
    </div>
  );
}

export function BankFinanceModule({
  allowed,
  data,
  passport,
  showTrust,
  tier2Ready = true,
}: {
  allowed: { health: boolean; forecast: boolean; passport: boolean };
  data: BankFinanceExport;
  passport?: Record<string, unknown> | null;
  showTrust?: boolean;
  tier2Ready?: boolean;
}) {
  const tabs = useMemo(() => buildFinanceTabs(allowed), [allowed]);
  const [active, setActive] = useState<FinanceTab>(() => defaultFinanceTab(tabs));

  if (!tier2Ready) {
    return <SlotFinancePanelSkeleton />;
  }

  const hasAny = tabs.some(t => t.allowed);
  if (!hasAny) {
    return (
      <BankSurface>
        <BankSection title="Module Tài chính" description="Dữ liệu tương ứng /health, /forecast, /passport của hộ kinh doanh">
          <LockedPanel message="Hộ kinh doanh chưa chia sẻ module Tài chính (sức khỏe, dự báo hoặc hộ chiếu)." />
        </BankSection>
      </BankSurface>
    );
  }

  return (
    <div className="space-y-4">
      <BankSurface>
        <BankSection
          title="Module Tài chính"
          description="Giao diện tương đương trang Sức khỏe, Dự báo và Hộ chiếu - chỉ hiển thị phần đã được cấp quyền"
        >
          <BankFinanceTabs tabs={tabs} active={active} onChange={setActive} />
        </BankSection>
      </BankSurface>

      {active === 'health' && allowed.health && <BankHealthPanel health={data.financial_health} tier2Ready={tier2Ready} />}
      {active === 'forecast' && allowed.forecast && <BankForecastPanel forecast={data.forecast} cashFlow={data.cash_flow} tier2Ready={tier2Ready} />}
      {active === 'passport' && allowed.passport && (
        <BankPassportPanel passport={passport} trust={data.trust} stressTest={data.stress_test} showTrust={showTrust} tier2Ready={tier2Ready} />
      )}
    </div>
  );
}
