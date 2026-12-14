import { useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  ShieldAlert,
  FileSearch,
} from 'lucide-react';
import { api } from '../../api/client';
import { fetchCached, getCachedData } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import ShareWithBankCard from './components/ShareWithBankCard';
import { PageHeader, SectionCard, StatusPill } from '../../components/ui/ProductUI';
import MaskableAmount from '../../components/ui/MaskableAmount';
import { FHS_INDICATOR_CONFIGS, getCreditRatingTier } from '../../constants/labels';

interface IndicatorDetail {
  score: number;
  weight?: number;
}

interface HealthData {
  score?: number;
  has_data?: boolean;
  profit_margin_pct?: number;
  expense_ratio_pct?: number;
  net_cash_flow?: number;
  indicators?: Record<string, IndicatorDetail | undefined>;
}

const INDICATORS = Object.values(FHS_INDICATOR_CONFIGS).map((cfg) => ({
  key: cfg.key,
  name: cfg.name,
  weight: cfg.weightPct,
  description: cfg.description,
}));

function getNextGoalText(currentScore: number): string {
  const rounded = Math.round(currentScore);
  if (rounded >= 80) {
    return 'Duy trì chất lượng dữ liệu và thặng dư dòng tiền hiện tại.';
  }
  if (rounded >= 65) {
    const diff = 80 - rounded;
    return `Cần thêm ${diff} điểm để đạt Hạng A (Sức khỏe tài chính rất tốt).`;
  }
  if (rounded >= 50) {
    const diff = 65 - rounded;
    return `Cần thêm ${diff} điểm để đạt Hạng B (Vận hành ổn định).`;
  }
  const diff = 50 - rounded;
  return `Cần thêm ${diff} điểm để đạt Hạng C (Cần chú ý cải thiện).`;
}

function getIndicatorBarColor(score: number): string {
  const tier = getCreditRatingTier(score);
  if (tier.grade === 'A') return 'bg-emerald-600';
  if (tier.grade === 'B') return 'bg-sky-600';
  if (tier.grade === 'C') return 'bg-amber-500';
  return 'bg-rose-600';
}

function improvementAdvice(key?: string): string {
  return (
    FHS_INDICATOR_CONFIGS[key || '']?.improvementAdvice ||
    'Tiếp tục cập nhật dữ liệu để nhận gợi ý phù hợp hơn.'
  );
}

export default function HealthPage() {
  const [health, setHealth] = useState<HealthData>(() => getCachedData('health') || {});
  const [loading, setLoading] = useState(() => !getCachedData('health'));
  const [refreshing, setRefreshing] = useState(false);
  const activeRequestRef = useRef(0);

  const load = async (force = false) => {
    const reqId = ++activeRequestRef.current;
    try {
      const data = (await fetchCached('health', () => api.getHealth(), { force })) as HealthData;
      if (reqId !== activeRequestRef.current) return;
      setHealth(data);
    } catch {
      if (reqId !== activeRequestRef.current) return;
      setHealth({});
    } finally {
      if (reqId === activeRequestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  const score = Number(health.score || 0);
  const hasData = health.has_data !== false && score > 0;
  const currentTier = getCreditRatingTier(score);

  const indicatorRows = useMemo(
    () =>
      INDICATORS.map((item) => {
        const itemScore = Number(health.indicators?.[item.key]?.score || 0);
        const itemWeight = Number(health.indicators?.[item.key]?.weight ?? item.weight);
        const contribution = (itemScore * itemWeight) / 100;
        return {
          ...item,
          weight: itemWeight,
          score: itemScore,
          contribution,
        };
      }),
    [health.indicators]
  );

  const ranked = useMemo(() => [...indicatorRows].sort((a, b) => b.score - a.score), [indicatorRows]);
  const strengths = useMemo(() => ranked.filter((item) => item.score >= 65), [ranked]);
  const criticalWeaknesses = useMemo(() => ranked.filter((item) => item.score < 50), [ranked]);
  const moderateWeaknesses = useMemo(
    () => ranked.filter((item) => item.score >= 50 && item.score < 65),
    [ranked]
  );

  const profitMargin = Number(health.profit_margin_pct || 0);
  const expenseRatio = Number(health.expense_ratio_pct || 0);
  const netCash = Number(health.net_cash_flow || 0);

  // Shell-Intact Empty State: Chỉ hiển thị khi đã load xong và thực sự không có dữ liệu
  if (!loading && !hasData) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <PageHeader
          title="Sức khỏe tài chính"
          eyebrow="Hồ sơ năng lực tài chính"
        />
        <SectionCard>
          <EmptyState
            title="Chưa có dữ liệu giao dịch"
            description="Kết nối sao kê hoặc hóa đơn để hệ thống đánh giá sức khỏe tài chính FHS."
            actionLabel="Kết nối dữ liệu"
            actionTo="/upload"
          />
        </SectionCard>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5" aria-busy={loading}>
      <PageHeader
        title="Sức khỏe tài chính"
        eyebrow={
          loading && !hasData ? (
            <span className="text-muted text-xs font-semibold animate-pulse">
              Đang tính toán chỉ số FHS…
            </span>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 font-bold text-xs ${
                currentTier.grade === 'A'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : currentTier.grade === 'B'
                    ? 'text-blue-700 dark:text-blue-400'
                    : currentTier.grade === 'C'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {currentTier.grade === 'D' && <AlertTriangle size={13} className="shrink-0" />}
              {currentTier.fhsLabel}
            </span>
          )
        }
        action={
          <button
            type="button"
            className="btn-secondary min-h-[44px] cursor-pointer"
            onClick={() => {
              setRefreshing(true);
              load(true);
            }}
            disabled={refreshing || loading}
            title="Cập nhật lại dữ liệu chỉ số sức khỏe tài chính"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Đang cập nhật…' : 'Cập nhật'}
          </button>
        }
      />

      {/* Row 1: Tổng quan điểm FHS (tích hợp 3 chỉ số tài chính then chốt) & Cảnh báo trọng yếu */}
      <section aria-label="Tổng quan điểm FHS và cảnh báo trọng yếu" className="grid items-stretch gap-4 lg:grid-cols-2">
        <SectionCard className="h-full">
          {loading && !hasData ? (
            <div className="flex h-full flex-col justify-between gap-5 p-1 animate-pulse">
              <div className="flex items-center gap-5">
                <div className="h-24 w-24 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                <div className="space-y-3 flex-1">
                  <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-7 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5 border-t border-border-subtle pt-4">
                <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between gap-5">
              {/* Nửa trên: Đồng hồ điểm FHS & Mục tiêu kế tiếp */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                      <circle
                        cx="50"
                        cy="50"
                        r="43"
                        pathLength="100"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="9"
                        className="text-surface-sunken"
                      />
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
                        className={
                          currentTier.grade === 'A'
                            ? 'text-emerald-600'
                            : currentTier.grade === 'B'
                              ? 'text-blue-600'
                              : currentTier.grade === 'C'
                                ? 'text-amber-500'
                                : 'text-rose-600'
                        }
                      />
                    </svg>
                    <strong className="absolute text-2xl tabular-nums text-ink font-mono font-bold">
                      {Math.round(score)}
                    </strong>
                  </div>
                  <div>
                    <p className="m-0 text-xs text-muted font-medium">Điểm tổng FHS</p>
                    <h2 className="m-0 mt-1 text-xl font-bold text-ink [text-wrap:balance]">{currentTier.fhsLabel}</h2>
                    <div className="mt-2">
                      <StatusPill tone={currentTier.tone}>
                        {Math.round(score)}/100 điểm • {currentTier.gradeDisplay}
                      </StatusPill>
                    </div>
                  </div>
                </div>
                <div className="min-w-0 border-t border-border-subtle pt-3 sm:max-w-48 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                  <p className="m-0 text-xs font-bold uppercase tracking-wider text-muted">
                    Mục tiêu kế tiếp
                  </p>
                  <p className="m-0 mt-1.5 text-xs sm:text-sm leading-relaxed text-ink-secondary">
                    {getNextGoalText(score)}
                  </p>
                </div>
              </div>

              {/* Nửa dưới: 3 Chỉ số tài chính then chốt (Lấp đầy khoảng trắng) */}
              <div className="border-t border-border-subtle pt-3.5">
                <p className="m-0 mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  3 Chỉ số tài chính then chốt trong kỳ
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <div
                    className={`p-2.5 rounded-xl border ${
                      profitMargin < 0
                        ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50'
                        : 'bg-surface-sunken/40 border-border-subtle'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-muted">Biên lợi nhuận</span>
                      {profitMargin < 0 ? (
                        <TrendingDown size={13} className="text-rose-600 dark:text-rose-400 shrink-0" />
                      ) : (
                        <TrendingUp size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <strong
                      className={`mt-1 block text-sm sm:text-base font-bold font-mono ${
                        profitMargin < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-ink'
                      }`}
                    >
                      {profitMargin.toFixed(1)}%
                    </strong>
                    <span
                      className="text-[10px] text-muted line-clamp-1 block mt-0.5"
                      title={
                        profitMargin < 0
                          ? 'Biên lợi nhuận âm: Doanh thu thực nhận chưa bù đắp được chi phí'
                          : 'Tỷ suất sau chi phí'
                      }
                    >
                      {profitMargin < 0 ? 'Âm lợi nhuận' : 'Tỷ suất sau CP'}
                    </span>
                  </div>

                  <div
                    className={`p-2.5 rounded-xl border ${
                      expenseRatio > 100
                        ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50'
                        : 'bg-surface-sunken/40 border-border-subtle'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-muted">Tỷ lệ chi phí</span>
                      {expenseRatio > 100 ? (
                        <AlertTriangle size={13} className="text-rose-600 dark:text-rose-400 shrink-0" />
                      ) : (
                        <CheckCircle2 size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <strong
                      className={`mt-1 block text-sm sm:text-base font-bold font-mono ${
                        expenseRatio > 100 ? 'text-rose-600 dark:text-rose-400' : 'text-ink'
                      }`}
                    >
                      {expenseRatio.toFixed(1)}%
                    </strong>
                    <span
                      className="text-[10px] text-muted line-clamp-1 block mt-0.5"
                      title={
                        expenseRatio > 100
                          ? 'Báo động: Tổng chi phí vận hành vượt quá 100% doanh thu'
                          : 'Trên dòng tiền vào'
                      }
                    >
                      {expenseRatio > 100 ? 'Vượt 100%' : 'Trên dòng tiền'}
                    </span>
                  </div>

                  <div
                    className={`p-2.5 rounded-xl border ${
                      netCash < 0
                        ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50'
                        : 'bg-surface-sunken/40 border-border-subtle'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-muted">Dòng tiền ròng</span>
                      {netCash < 0 ? (
                        <TrendingDown size={13} className="text-rose-600 dark:text-rose-400 shrink-0" />
                      ) : (
                        <TrendingUp size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <strong
                      className={`mt-1 block text-xs sm:text-sm font-bold font-mono truncate ${
                        netCash < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <MaskableAmount amount={netCash} />
                    </strong>
                    <span
                      className="text-[10px] text-muted line-clamp-1 block mt-0.5"
                      title={
                        netCash < 0
                          ? 'Thâm hụt dòng tiền vận hành thực nhận trong kỳ'
                          : 'Thặng dư dòng tiền'
                      }
                    >
                      {netCash < 0 ? 'Thâm hụt ròng' : 'Thặng dư ròng'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Phát hiện tài chính & Cảnh báo trọng yếu" className="h-full">
          {loading && !hasData ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : (
            <div className="space-y-2.5">
              {strengths.length > 0 && (
                <div
                  className={`grid gap-2.5 ${strengths.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}
                >
                  {strengths.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 p-3 border border-emerald-200 dark:border-emerald-800/60"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                        <CheckCircle2 size={13} /> Điểm tốt (≥ 65)
                      </span>
                      <p className="m-0 mt-1 text-xs font-semibold text-ink">{item.name}</p>
                      <strong className="mt-1 block text-base tabular-nums font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {Math.round(item.score)}/100
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              {/* Nhóm Báo động đỏ (< 50 điểm) */}
              {criticalWeaknesses.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 border border-rose-200 dark:border-rose-800/60"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1">
                      <ShieldAlert size={13} /> Báo động đỏ (&lt; 50 điểm)
                    </span>
                    <p className="m-0 mt-0.5 text-xs font-semibold text-ink truncate">{item.name}</p>
                    <p className="m-0 text-[11px] text-rose-800 dark:text-rose-300/90 leading-tight">
                      {item.score === 0 ? 'Chưa ghi nhận thặng dư hoặc dòng tiền âm' : item.description}
                    </p>
                  </div>
                  <strong className="text-base tabular-nums font-mono font-bold text-rose-700 dark:text-rose-400 shrink-0">
                    {Math.round(item.score)}/100
                  </strong>
                </div>
              ))}

              {/* Nhóm Cần theo dõi (50 - 64 điểm) */}
              {moderateWeaknesses.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 border border-amber-200 dark:border-amber-800/60"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1">
                      <AlertTriangle size={13} /> Cần theo dõi (50 - 64 điểm)
                    </span>
                    <p className="m-0 mt-0.5 text-xs font-semibold text-ink truncate">{item.name}</p>
                  </div>
                  <strong className="text-base tabular-nums font-mono font-bold text-amber-700 dark:text-amber-400 shrink-0">
                    {Math.round(item.score)}/100
                  </strong>
                </div>
              ))}

              {strengths.length === 0 && criticalWeaknesses.length === 0 && moderateWeaknesses.length === 0 && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <p className="m-0 text-xs text-muted leading-relaxed">
                    Hệ thống đang tiếp tục ghi nhận và đồng bộ các giao dịch tài chính.
                  </p>
                </div>
              )}
            </div>
          )}
        </SectionCard>
      </section>

      {/* Row 2: 5 Chỉ số sức khỏe cốt lõi */}
      <SectionCard
        title="5 chỉ số sức khỏe"
        description="Trọng số cấu thành điểm FHS theo chuẩn thẩm định tài chính hộ kinh doanh"
      >
        <div className="mb-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-1">
            Công thức tổng hợp FHS:
          </span>
          <code className="text-emerald-700 dark:text-emerald-400 font-mono font-bold block text-[11px]">
            FHS = (Ổn định × 25%) + (Thanh khoản × 25%) + (Hiệu quả × 20%) + (Kỷ luật × 15%) + (Dữ liệu × 15%)
          </code>
        </div>

        {loading && !hasData ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {indicatorRows.map((item) => {
              const tier = getCreditRatingTier(item.score);
              return (
                <div
                  key={item.key}
                  className="grid gap-2 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[1.3fr_1fr_auto] sm:items-center sm:gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="m-0 text-sm font-semibold text-ink">{item.name}</h3>
                      <span className="text-xs font-mono font-bold text-muted bg-surface-sunken px-1.5 py-0.5 rounded border border-border-subtle">
                        {item.weight}%
                      </span>
                    </div>
                    <p className="m-0 mt-0.5 text-xs text-muted leading-relaxed">
                      {item.description}
                    </p>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 block mt-1">
                      Điểm đóng góp: <strong>{item.contribution.toFixed(2)}</strong> điểm FHS
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="h-2.5 overflow-hidden rounded-full bg-surface-sunken">
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ${getIndicatorBarColor(item.score)}`}
                        style={{
                          width: `${item.score === 0 ? 0 : Math.max(3, Math.min(100, item.score))}%`,
                        }}
                      />
                    </div>
                    {item.score === 0 && (
                      <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400 block">
                        • Điểm 0: Dòng tiền chưa đủ đệm chi trả
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                    <strong className="text-sm tabular-nums font-mono font-bold text-ink">
                      {Math.round(item.score)}/100
                    </strong>
                    <StatusPill tone={tier.tone}>{tier.meterLabel}</StatusPill>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* Row 3: Việc nên làm tiếp (Được xếp TRÊN thẻ Chia sẻ ngân hàng theo hành trình chuẩn) */}
      <SectionCard
        title="Việc nên làm tiếp"
        description="Khuyến nghị cải thiện chỉ số nhằm nâng hạng tín nhiệm và hạn mức tín dụng"
      >
        {criticalWeaknesses.length > 0 || moderateWeaknesses.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 m-0">
              Danh sách khuyến nghị chi tiết cho các trụ cột cần cải thiện:
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {ranked
                .filter((item) => item.score < 65)
                .map((item) => (
                  <div
                    key={item.key}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-surface-sunken/40 flex flex-col justify-between space-y-2"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-ink">{item.name}</span>
                        <span
                          className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${
                            item.score < 50
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {Math.round(item.score)}/100
                        </span>
                      </div>
                      <p className="text-xs text-muted mt-1 leading-relaxed">
                        {improvementAdvice(item.key)}
                      </p>
                    </div>
                    <div className="pt-1 flex items-center gap-2">
                      {item.key === 'liquidity' && (
                        <Link
                          to="/transactions"
                          className="btn-secondary text-[11px] py-1.5 px-2.5 min-h-[36px] inline-flex items-center gap-1"
                        >
                          <FileSearch size={12} /> Kiểm tra dòng tiền ra
                        </Link>
                      )}
                      {item.key === 'business_efficiency' && (
                        <Link
                          to="/s2a"
                          className="btn-secondary text-[11px] py-1.5 px-2.5 min-h-[36px] inline-flex items-center gap-1"
                        >
                          <FileSearch size={12} /> Rà soát chi phí S2a
                        </Link>
                      )}
                      {item.key === 'data_quality' && (
                        <Link
                          to="/upload"
                          className="btn-secondary text-[11px] py-1.5 px-2.5 min-h-[36px] inline-flex items-center gap-1"
                        >
                          <FileSearch size={12} /> Bổ sung XML hóa đơn
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
            </div>
            <div className="pt-2 flex justify-end">
              <Link to="/passport" className="btn-primary min-h-[44px]">
                Xem tờ trình thẩm định Hộ chiếu tín dụng <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="m-0 text-sm font-semibold text-ink">
                Hồ sơ tài chính đạt chuẩn tín nhiệm tốt
              </p>
              <p className="m-0 mt-1 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                Tất cả các trụ cột FHS đều duy trì ở mức an toàn (≥ 65 điểm). Tiếp tục duy trì kỷ luật dòng tiền và tính toàn vẹn dữ liệu.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5 items-center">
              <Link to="/transactions" className="btn-secondary min-h-[44px]">
                Kiểm tra giao dịch
              </Link>
              <Link to="/passport" className="btn-primary min-h-[44px]">
                Xem hộ chiếu <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        )}
      </SectionCard>

      {/* Row 4: Chia sẻ với ngân hàng */}
      <ShareWithBankCard
        from="health"
        highlight={
          score >= 80
            ? `FHS ${Math.round(score)}/100 (Hạng A): Hồ sơ tài chính đạt chuẩn, đủ điều kiện tiếp nhận thẩm định hạn mức.`
            : score >= 65
              ? `FHS ${Math.round(score)}/100 (Hạng B): Vận hành ổn định, sẵn sàng chia sẻ minh bạch cho ngân hàng.`
              : `FHS ${Math.round(score)}/100 (${currentTier.gradeDisplay}): Chia sẻ minh bạch giúp tổ chức tín dụng có cơ sở xem xét hỗ trợ cơ cấu dòng tiền.`
        }
      />
    </main>
  );
}
