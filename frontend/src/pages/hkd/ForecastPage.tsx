import { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { Activity, TrendingUp, ArrowRight, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import ShareWithBankCard from './components/ShareWithBankCard';
import { fmtVND, fmtDate } from '../../utils/format';
import { useTheme } from '../../hooks/useTheme';
import { useDualMode } from '../../hooks/useDualMode';
import MaskableAmount from '../../components/ui/MaskableAmount';
import { PageHeader, SectionCard, StatusPill } from '../../components/ui/ProductUI';

interface CashAlert {
  id: number;
  alert_date: string;
  predicted_balance: number;
  threshold: number;
  message: string;
  is_read: boolean;
}

const VIETNAMESE_DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

const METHOD_LABELS: Record<string, string> = {
  active_day_seasonal_decomposition: 'Phân rã chu kỳ mùa vụ theo ngày giao dịch thực (Seasonal Decomposition)',
  zero_imputed_active_day_seasonal_momentum: 'Phân rã chu kỳ mùa vụ & quán tính dòng tiền (Seasonal Momentum)',
  linear_trend: 'Hồi quy xu hướng tuyến tính (Linear Trend)',
  insufficient_data: 'Chưa đủ dữ liệu lịch sử',
};

function getDayName(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    return VIETNAMESE_DAYS[d.getDay()];
  } catch {
    return '';
  }
}

export default function ForecastPage() {
  const { isPrivacyMasked } = useDualMode();
  const [horizon, setHorizon] = useState<number>(30);
  const [viewMode, setViewMode] = useState<'daily' | 'cumulative'>('daily');
  const [showCI, setShowCI] = useState<boolean>(false);
  const [data, setData] = useState<{ forecast: Array<Record<string, unknown>>; method: string; message?: string }>({
    forecast: [],
    method: '',
  });
  const [alerts, setAlerts] = useState<CashAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const totalRef = useRef<HTMLDivElement>(null);
  const troughRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(0);

  useEffect(() => {
    const reqId = ++activeRequestRef.current;
    setLoading(true);
    setError('');
    Promise.all([
      fetchCached(`forecast:${horizon}`, () => api.getForecast(horizon), { force: reloadKey > 0 }),
      fetchCached('alerts', () => api.getAlerts(), { force: reloadKey > 0 }),
    ])
      .then(([fc, al]) => {
        if (reqId !== activeRequestRef.current) return;
        setData(fc);
        setAlerts(al || []);
      })
      .catch((err: unknown) => {
        if (reqId !== activeRequestRef.current) return;
        setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu dự báo.');
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) setLoading(false);
      });
  }, [horizon, reloadKey]);

  const chartData = useMemo(() => {
    return (data.forecast || []).map(f => {
      const duBao = Number(f.predicted_flow || 0);
      const duoi = Number(f.lower_bound || 0);
      const tren = Number(f.upper_bound || 0);
      const tichLuy = Number(f.predicted_balance || 0);
      return {
        date: (f.date as string).slice(5), // MM-DD
        fullDate: f.date as string,
        duBao,
        duoi,
        tren,
        ciRange: [duoi, tren],
        tichLuy,
      };
    });
  }, [data]);

  const totalPredicted = useMemo(() => {
    return chartData.reduce((acc, curr) => acc + curr.duBao, 0);
  }, [chartData]);

  const lowestTrough = useMemo(() => {
    if (chartData.length === 0) return 0;
    return Math.min(...chartData.map(c => c.duoi));
  }, [chartData]);

  const xAxisInterval = useMemo(() => {
    if (horizon === 7) return 0;
    if (horizon === 30) return 4;
    return 13;
  }, [horizon]);

  // GSAP Kinetic Counter
  useGSAP(
    () => {
      if (!loading && chartData.length > 0) {
        const mm = gsap.matchMedia();

        mm.add(
          {
            noReduce: '(prefers-reduced-motion: no-preference)',
            reduce: '(prefers-reduced-motion: reduce)',
          },
          (context) => {
            const { reduce } = context.conditions!;

            if (reduce || isPrivacyMasked) {
              return;
            }

            const totalObj = { val: 0 };
            gsap.to(totalObj, {
              val: totalPredicted,
              duration: 0.8,
              ease: 'power2.out',
              onUpdate: () => {
                if (totalRef.current) totalRef.current.textContent = fmtVND(Math.round(totalObj.val));
              },
            });

            const troughObj = { val: 0 };
            gsap.to(troughObj, {
              val: lowestTrough,
              duration: 0.8,
              ease: 'power2.out',
              onUpdate: () => {
                if (troughRef.current) troughRef.current.textContent = fmtVND(Math.round(troughObj.val));
              },
            });
          }
        );

        return () => mm.revert();
      }
    },
    { dependencies: [loading, chartData, totalPredicted, lowestTrough, isPrivacyMasked], scope: containerRef }
  );

  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const isColdLoading = loading && chartData.length === 0;

  return (
    <main ref={containerRef} aria-busy={loading} className="space-y-6 max-w-7xl mx-auto w-full">
      <PageHeader
        title={`Dự báo ${horizon} ngày`}
        eyebrow={
          isColdLoading ? (
            <span data-testid="forecast-eyebrow-skeleton" className="skeleton inline-block h-4 w-36 rounded my-0.5" />
          ) : totalPredicted < 0 ? (
            <span>Có thể thiếu <MaskableAmount amount={Math.abs(totalPredicted)} /></span>
          ) : (
            <span>Dự kiến còn dư <MaskableAmount amount={totalPredicted} /></span>
          )
        }
        action={
          <StatusPill tone={isColdLoading ? 'neutral' : alerts.length ? 'warning' : 'success'}>
            {isColdLoading ? 'Đang phân tích...' : alerts.length ? `${alerts.length} cảnh báo` : 'Chưa có cảnh báo'}
          </StatusPill>
        }
      />

      {error && (
        <div className="p-4 rounded-xl text-xs sm:text-sm bg-red-50 dark:bg-red-950/60 text-red-900 dark:text-red-200 border border-red-200 dark:border-red-800 flex items-center justify-between gap-3 shadow-xs">
          <div>
            <span className="font-bold">Lỗi tải dữ liệu: </span>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey(k => k + 1)}
            className="px-3 py-1.5 rounded-lg bg-red-200 dark:bg-red-900 text-red-900 dark:text-red-100 text-xs font-bold hover:opacity-80 cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Double-Bezel Hardware KPI Cards */}
      <section aria-label="Chỉ số dự báo dòng tiền then chốt" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Tổng dòng tiền thuần dự kiến ({horizon} ngày)
              </div>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shrink-0">
                <TrendingUp size={16} />
              </div>
            </div>
            {isColdLoading ? (
              <div className="my-1">
                <span data-testid="kpi-total-skeleton" className="skeleton inline-block h-8 w-40 rounded" />
              </div>
            ) : (
              <div ref={totalRef} className={`text-xl xl:text-2xl font-bold font-mono my-1 tabular-nums tracking-tight ${totalPredicted >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                <MaskableAmount amount={Math.round(totalPredicted)} />
              </div>
            )}
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isColdLoading ? (
                <span className="skeleton inline-block h-3.5 w-48 rounded" />
              ) : totalPredicted >= 0 ? (
                'Dự báo thặng dư thanh khoản dương'
              ) : (
                'Cần chuẩn bị hạn mức dự phòng bù đắp'
              )}
            </div>
          </div>
        </div>

        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Mức đáy dòng tiền dự kiến ({viewMode === 'daily' ? 'Ngày thấp nhất' : 'Tích lũy tối thiểu'})
              </div>
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-200 dark:border-teal-800 shrink-0">
                <Activity size={16} />
              </div>
            </div>
            {isColdLoading ? (
              <div className="my-1">
                <span data-testid="kpi-trough-skeleton" className="skeleton inline-block h-8 w-40 rounded" />
              </div>
            ) : (
              <div ref={troughRef} className={`text-xl xl:text-2xl font-bold font-mono my-1 tabular-nums tracking-tight ${lowestTrough >= 0 ? 'text-teal-700 dark:text-teal-300' : 'text-amber-600 dark:text-amber-400'}`}>
                <MaskableAmount amount={Math.round(lowestTrough)} />
              </div>
            )}
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isColdLoading ? (
                <span className="skeleton inline-block h-3.5 w-56 rounded" />
              ) : viewMode === 'daily' ? (
                'Mức chịu đựng rủi ro theo kịch bản thận trọng (Dải tin cậy 95%)'
              ) : (
                'Điểm trũng thanh khoản thấp nhất dự kiến trong kỳ'
              )}
            </div>
          </div>
        </div>
      </section>

      <SectionCard title="Cách đọc dự báo">
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <span className="text-xs text-muted">Phương pháp</span>
            {isColdLoading ? (
              <div className="mt-1">
                <span className="skeleton inline-block h-4 w-48 rounded" />
              </div>
            ) : (
              <p className="m-0 mt-1 font-medium text-ink">{METHOD_LABELS[data.method] || data.method || 'Phân tích chuỗi thời gian'}</p>
            )}
          </div>
          <div>
            <span className="text-xs text-muted">Khoảng dao động</span>
            <p className="m-0 mt-1 text-ink-secondary">Bật khoảng tin cậy trên biểu đồ để xem vùng kết quả có thể thay đổi.</p>
          </div>
        </div>
      </SectionCard>

      {/* Double-Bezel Hardware Chart Card */}
      <section aria-label="Biểu đồ dự báo dòng tiền" className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] p-5 sm:p-7 shadow-xs space-y-4">
          
          {/* Toolbar Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">
                Dự báo theo ngày
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Theo dõi xu hướng dòng tiền và vùng dao động dự kiến.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Horizon Selector */}
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                {[7, 30, 90].map(h => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHorizon(h)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer border-none inline-flex items-center gap-1.5 ${
                      horizon === h
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {loading && horizon === h && (
                      <span data-testid="horizon-spinner" className="inline-block w-2.5 h-2.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    )}
                    <span>{h} ngày</span>
                  </button>
                ))}
              </div>

              {/* View Mode Toggle */}
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setViewMode('daily')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer border-none ${
                    viewMode === 'daily'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'bg-transparent text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Dòng tiền ngày
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cumulative')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer border-none ${
                    viewMode === 'cumulative'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'bg-transparent text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Số dư tích lũy
                </button>
              </div>

              {/* CI Range Toggle */}
              <button
                type="button"
                onClick={() => setShowCI(prev => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                  showCI
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
              >
                {showCI ? <Eye size={13} /> : <EyeOff size={13} />}
                <span>Dải tin cậy 95%</span>
              </button>
            </div>
          </div>

          {/* Chart Content Area */}
          {isColdLoading ? (
            <div data-testid="forecast-chart-skeleton" className="h-80 w-full pt-2 flex flex-col justify-center items-center rounded-xl bg-slate-50/60 dark:bg-slate-900/30 border border-dashed border-slate-200 dark:border-slate-800">
              <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800/80">
                  <Activity size={20} />
                </div>
                <div className="text-center space-y-1">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Đang phân tích chuỗi thời gian {horizon} ngày...</p>
                  <p className="text-[0.6875rem] text-slate-400 dark:text-slate-500">Hệ thống đang chạy mô hình dự báo và tính toán dải tin cậy 95%</p>
                </div>
                <div className="w-48 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full animate-pulse w-full" />
                </div>
              </div>
            </div>
          ) : !loading && chartData.length === 0 ? (
            <div className="py-6">
              <EmptyState
                title="Chưa đủ dữ liệu để dự báo"
                description="Hệ thống cần tối thiểu 14 ngày giao dịch để ước tính xu hướng thu chi. Hãy tải thêm sao kê hoặc hóa đơn."
                actionLabel="Tải lên dữ liệu ngay"
                actionTo="/upload"
              />
            </div>
          ) : (
            <div className={`h-80 w-full pt-2 relative transition-opacity duration-200 ${loading ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
              {loading && (
                <div className="absolute top-2 right-2 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[0.6875rem] font-bold shadow-xs">
                  <span className="w-2 h-2 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  <span>Đang nạp lại {horizon} ngày...</span>
                </div>
              )}
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 15, right: 15, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#f1f5f9'} vertical={false} />
                  <ReferenceLine y={0} stroke={isDark ? '#475569' : '#cbd5e1'} strokeWidth={1} />
                  <XAxis
                    dataKey="date"
                    interval={xAxisInterval}
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                    axisLine={{ stroke: isDark ? '#334155' : '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis
                    width={52}
                    tickFormatter={v => {
                      if (v === 0) return '0M';
                      if (Math.abs(v) >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`;
                      return `${(v / 1_000_000).toFixed(0)}M`;
                    }}
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                    axisLine={{ stroke: isDark ? '#334155' : '#e2e8f0' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ stroke: isDark ? '#334155' : '#cbd5e1', strokeWidth: 1, strokeDasharray: '2 2' }}
                    formatter={(v: unknown, name: unknown) => [
                      isPrivacyMasked ? '•••••••• đ' : fmtVND(typeof v === 'number' ? v : Number(v) || 0),
                      name === 'duBao'
                        ? 'Dòng tiền ngày'
                        : name === 'tichLuy'
                        ? 'Số dư tích lũy'
                        : name === 'tren'
                        ? 'Cận trên (95%)'
                        : name === 'duoi'
                        ? 'Cận dưới (95%)'
                        : String(name),
                    ]}
                    labelFormatter={(label) => {
                      const item = chartData.find(c => c.date === label);
                      return item ? `${getDayName(item.fullDate)}, ${fmtDate(item.fullDate)}` : String(label ?? '');
                    }}
                    contentStyle={{
                      background: isDark ? '#0c111c' : '#ffffff',
                      border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                      borderRadius: '14px',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
                      color: isDark ? '#f8fafc' : '#0f172a',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    content={() => (
                      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 pt-4 text-xs font-medium">
                        {viewMode === 'daily' ? (
                          <div className="flex items-center gap-2">
                            <span className={`w-3 h-3 rounded-xs ${isDark ? 'bg-[#10b981]' : 'bg-[#047857]'} inline-block`} />
                            <span className="text-slate-700 dark:text-slate-300 font-semibold">Dòng tiền ngày dự báo (VND)</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-xs bg-[#2563eb] inline-block" />
                            <span className="text-slate-700 dark:text-slate-300 font-semibold">Số dư tích lũy (VND)</span>
                          </div>
                        )}
                        {showCI && (
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-xs bg-[#10b981]/20 inline-block border border-[#10b981]" />
                            <span className="text-slate-700 dark:text-slate-300 font-semibold">Khoảng tin cậy 95% [Cận dưới - Cận trên]</span>
                          </div>
                        )}
                      </div>
                    )}
                  />

                  {showCI && (
                    <Area
                      type="monotone"
                      dataKey="ciRange"
                      stroke="#10b981"
                      fill="#10b981"
                      fillOpacity={isDark ? 0.22 : 0.12}
                      strokeDasharray="3 3"
                      strokeWidth={1.5}
                    />
                  )}

                  {viewMode === 'daily' ? (
                    <Line
                      type="monotone"
                      dataKey="duBao"
                      stroke={isDark ? '#10b981' : '#047857'}
                      strokeWidth={2.5}
                      dot={horizon === 7 ? { r: 4, fill: isDark ? '#10b981' : '#047857', strokeWidth: 2 } : false}
                      activeDot={{ r: 6, fill: isDark ? '#10b981' : '#047857' }}
                    />
                  ) : (
                    <Line
                      type="monotone"
                      dataKey="tichLuy"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      dot={horizon === 7 ? { r: 4, fill: '#2563eb', strokeWidth: 2 } : false}
                      activeDot={{ r: 6, fill: '#2563eb' }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Double-Bezel Early Warning Alerts Section */}
      {!isColdLoading && alerts.length > 0 && (
        <section aria-label="Cảnh báo sớm ngưỡng an toàn thanh khoản" className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert size={18} className="text-amber-600 dark:text-amber-400 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-slate-100 m-0">
                Cảnh báo sớm ngưỡng an toàn thanh khoản
              </h3>
            </div>

            <div className="space-y-2 pt-1">
              {alerts.map((al, idx) => (
                <article
                  key={idx}
                  className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-amber-950 dark:text-amber-200">
                      {al.message || `Cảnh báo thiếu hụt thanh khoản dự kiến vào ngày ${fmtDate(al.alert_date)}`}
                    </div>
                    <div className="text-[0.6875rem] text-amber-800 dark:text-amber-400 font-mono">
                      Số dư dự kiến: <MaskableAmount amount={al.predicted_balance} /> • Ngưỡng an toàn tối thiểu: <MaskableAmount amount={al.threshold} />
                    </div>
                  </div>
                  <Link
                    to="/health"
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline no-underline shrink-0"
                  >
                    <span>Mô phỏng khắc phục</span>
                    <ArrowRight size={12} />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {!isColdLoading && chartData.length > 0 && (
        <ShareWithBankCard
          from="forecast"
          highlight={
            totalPredicted < 0 ? (
              <span>Dự báo {horizon} ngày cảnh báo thiếu hụt - ngân hàng thấy khi bạn bật quyền Dòng tiền.</span>
            ) : (
              <span>Dự báo {horizon} ngày dương <MaskableAmount amount={totalPredicted} /> - đi kèm gói Dòng tiền khi chia sẻ.</span>
            )
          }
        />
      )}
    </main>
  );
}
