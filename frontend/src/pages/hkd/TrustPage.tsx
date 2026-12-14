import { useEffect, useMemo, useState, useRef } from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle, Database } from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api, type TrustData, type TrustTierBreakdown } from '../../api/client';
import { fetchCached, getCachedData } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import MaskableAmount from '../../components/ui/MaskableAmount';
import { PageHeader } from '../../components/ui/ProductUI';
import CrossReferenceMatrix from '../../components/trust/CrossReferenceMatrix';

export default function TrustPage() {
  const [trust, setTrust] = useState<TrustData>(() => getCachedData('trust') || {});
  const [loading, setLoading] = useState(() => !getCachedData('trust'));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchCached('trust', () => api.getTrust())
      .then(setTrust)
      .catch(() => setTrust({ has_data: false }))
      .finally(() => setLoading(false));
  }, []);

  const tierBreakdown: TrustTierBreakdown[] = useMemo(() => {
    return trust.tier_breakdown || [];
  }, [trust]);

  const score = trust.score ?? 0;
  const txCount = trust.transaction_count ?? 0;
  const anomalyCount = trust.anomaly_count ?? 0;

  const t1 = tierBreakdown.find(t => t.tier === 1);
  const t2 = tierBreakdown.find(t => t.tier === 2);
  const t3 = tierBreakdown.find(t => t.tier === 3);

  const t1Pct = t1?.pct || 0;
  const t2Pct = t2?.pct || 0;
  const t3Pct = t3?.pct || 0;
  const verifiedPct = Number((t1Pct + t2Pct).toFixed(1));

  const isBankGrade = useMemo(() => {
    if (typeof trust.bank_grade_eligible === 'boolean') {
      return trust.bank_grade_eligible;
    }
    return verifiedPct >= 50 && anomalyCount === 0;
  }, [trust, verifiedPct, anomalyCount]);

  const isColdLoading = loading && !trust.score && (!trust.tier_breakdown || trust.tier_breakdown.length === 0);

  const activeTiers = useMemo(() => {
    return [
      { tier: 1, pct: t1Pct, color: 'bg-emerald-600', title: `Cấp 1: ${t1Pct}%` },
      { tier: 2, pct: t2Pct, color: 'bg-blue-600', title: `Cấp 2: ${t2Pct}%` }, // intentional-ai-blue
      { tier: 3, pct: t3Pct, color: 'bg-slate-400 dark:bg-slate-600', title: `Cấp 3: ${t3Pct}%` },
    ].filter(t => t.pct > 0);
  }, [t1Pct, t2Pct, t3Pct]);

  const displayTiers: TrustTierBreakdown[] = useMemo(() => {
    if (tierBreakdown.length > 0) return tierBreakdown;
    return [
      { tier: 1, pct: 0, amount: 0, label: 'Dữ liệu ngân hàng liên kết API', sources: [] },
      { tier: 2, pct: 0, amount: 0, label: 'Dữ liệu HĐĐT XML & POS', sources: [] },
      { tier: 3, pct: 0, amount: 0, label: 'Dữ liệu sao kê CSV chủ hộ tải lên', sources: [] },
    ];
  }, [tierBreakdown]);

  // GSAP Segmented Bar Fill Animation
  useGSAP(
    () => {
      if (!isColdLoading && activeTiers.length > 0) {
        const mm = gsap.matchMedia();

        mm.add(
          {
            noReduce: '(prefers-reduced-motion: no-preference)',
            reduce: '(prefers-reduced-motion: reduce)',
          },
          (context) => {
            const { reduce } = context.conditions!;

            if (reduce) {
              gsap.set('.trust-tier-seg', { scaleX: 1 });
              return;
            }

            gsap.fromTo(
              '.trust-tier-seg',
              { scaleX: 0, transformOrigin: 'left' },
              {
                scaleX: 1,
                duration: 0.8,
                stagger: 0.12,
                ease: 'power2.out',
                clearProps: 'transform',
              }
            );
          }
        );

        return () => mm.revert();
      }
    },
    { dependencies: [isColdLoading, activeTiers], scope: containerRef }
  );

  if (!loading && trust.has_data === false) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto w-full">
        <PageHeader
          title="Độ tin cậy dữ liệu"
          eyebrow="Phân tầng nguồn gốc & nhật ký kiểm toán"
          action={
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-semibold shadow-xs">
              <ShieldCheck size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>Toàn vẹn chuỗi băm SHA-256</span>
            </div>
          }
        />
        <div className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 rounded-[calc(2rem-0.5rem)] p-6 sm:p-8 shadow-xs">
            <EmptyState
              title="Chưa có dữ liệu độ tin cậy"
              description="Tải lên sao kê hoặc hóa đơn điện tử để hệ thống thiết lập chuỗi băm SHA-256 và phân tầng nguồn gốc."
              actionLabel="Tải lên dữ liệu ngay"
              actionTo="/upload"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <main id="main-content" ref={containerRef} aria-busy={loading} className="space-y-6 max-w-7xl mx-auto w-full">
      <PageHeader
        title="Độ tin cậy dữ liệu"
        eyebrow={isBankGrade ? 'Đủ điều kiện tiếp nhận hồ sơ vay ngân hàng' : 'Phân tầng nguồn gốc & kiểm toán SHA-256'}
        action={
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-semibold shadow-xs">
            <ShieldCheck size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>Toàn vẹn chuỗi băm SHA-256</span>
          </div>
        }
      />

      {/* Double-Bezel Stat-grid 4 Chỉ số */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Điểm Tin Cậy Tổng Hợp */}
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Điểm Tin Cậy Dữ Liệu
              </div>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shrink-0">
                <ShieldCheck size={16} />
              </div>
            </div>
            {isColdLoading ? (
              <div className="h-8 w-20 skeleton rounded my-1" />
            ) : (
              <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400 my-1 tabular-nums">
                {score}/100
              </div>
            )}
            {isColdLoading ? (
              <div className="h-4 w-44 skeleton rounded mt-0.5" />
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {score >= 80 ? 'Rất cao - Đạt chuẩn tiếp nhận của ngân hàng' : score >= 60 ? 'Tốt - Phù hợp cấp hạn mức' : 'Trung bình - Cần thêm nguồn cấp 1'}
              </div>
            )}
          </div>
        </div>

        {/* Chuẩn Bank-Grade */}
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Chuẩn hồ sơ tiếp nhận của ngân hàng
              </div>
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800 shrink-0">
                <CheckCircle2 size={16} />
              </div>
            </div>
            {isColdLoading ? (
              <div className="h-7 w-28 skeleton rounded my-1" />
            ) : (
              <div className="text-xl font-bold font-display text-slate-900 dark:text-slate-100 my-1">
                {isBankGrade ? 'Đủ điều kiện' : 'Cần bổ sung'}
              </div>
            )}
            {isColdLoading ? (
              <div className="h-4 w-48 skeleton rounded mt-0.5" />
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isBankGrade ? 'Hồ sơ đủ điều kiện tiếp nhận thẩm định' : 'Cần tăng tỷ trọng nguồn cấp 1 hoặc 2'}
              </div>
            )}
          </div>
        </div>

        {/* Tổng Giao Dịch Đối Soát */}
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Giao Dịch Đã Xác Minh
              </div>
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center border border-teal-200 dark:border-teal-800 shrink-0">
                <Database size={16} />
              </div>
            </div>
            {isColdLoading ? (
              <div className="h-8 w-24 skeleton rounded my-1" />
            ) : (
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 my-1 tabular-nums">
                {txCount} <span className="text-xs font-normal text-slate-400">GD</span>
              </div>
            )}
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Toàn bộ được băm SHA-256 đối soát
            </div>
          </div>
        </div>

        {/* Cảnh Báo Bất Thường */}
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Cảnh Báo Bất Thường
              </div>
              <div className={`w-8 h-8 rounded-xl ${anomalyCount === 0 && !isColdLoading ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800' : 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'} flex items-center justify-center shrink-0`}>
                {anomalyCount === 0 && !isColdLoading ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              </div>
            </div>
            {isColdLoading ? (
              <div className="h-8 w-16 skeleton rounded my-1" />
            ) : (
              <div className={`text-2xl font-bold font-mono my-1 tabular-nums ${anomalyCount === 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                {anomalyCount}
              </div>
            )}
            {isColdLoading ? (
              <div className="h-4 w-36 skeleton rounded mt-0.5" />
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {anomalyCount === 0 ? 'Không phát hiện giao dịch đáng ngờ' : 'Cần giải trình bổ sung'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Double-Bezel Hardware Phân Tầng Nguồn Gốc Dữ Liệu */}
      <div className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">
                Phân bổ tỷ trọng theo cấp nguồn gốc dữ liệu
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cơ cấu giá trị giao dịch theo 3 cấp độ xác thực bảo mật.
              </p>
            </div>
            {isColdLoading ? (
              <span className="h-7 w-48 skeleton rounded-xl self-start sm:self-auto" />
            ) : (
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl self-start sm:self-auto">
                Nguồn khách quan (Cấp 1 + 2): {verifiedPct}%
              </span>
            )}
          </div>

          {/* Visual Segmented Progress Bar */}
          <div className="space-y-2">
            <div className="w-full h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-0.5 p-0.5">
              {isColdLoading ? (
                <div className="w-full h-full skeleton rounded-full" />
              ) : activeTiers.length === 0 ? (
                <div className="w-full h-full bg-slate-200 dark:bg-slate-700 rounded-full" />
              ) : (
                activeTiers.map((tier, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === activeTiers.length - 1;
                  const roundingClass = isFirst && isLast
                    ? 'rounded-full'
                    : isFirst
                    ? 'rounded-l-full'
                    : isLast
                    ? 'rounded-r-full'
                    : '';

                  return (
                    <div
                      key={tier.tier}
                      style={{ width: `${tier.pct}%` }}
                      className={`trust-tier-seg h-full ${tier.color} ${roundingClass}`}
                      title={tier.title}
                    />
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                Cấp 1A - API mở ngân hàng ({t1Pct}%)
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /* intentional-ai-blue */ />
                Cấp 1B/2 - HĐĐT XML CQT / POS ({t2Pct}%)
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400 dark:bg-slate-600 inline-block" />
                Cấp 3 - Sao kê CSV / nhập tay ({t3Pct}%)
              </span>
            </div>
          </div>

          {/* 3 Tier Detailed Breakdown Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {displayTiers.map((tb) => {
              const isT1 = tb.tier === 1;
              const isT2 = tb.tier === 2;
              return (
                <div
                  key={tb.tier}
                  className={`p-4 rounded-2xl border ${
                    isT1
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                      : isT2
                      ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                      : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Tier {tb.tier}
                    </span>
                    {isColdLoading ? (
                      <span className="h-4 w-10 skeleton rounded" />
                    ) : (
                      <span className="font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                        {tb.pct}%
                      </span>
                    )}
                  </div>
                  <strong className="text-xs font-semibold block text-slate-800 dark:text-slate-200 mb-1">
                    {tb.label}
                  </strong>
                  {isColdLoading ? (
                    <div className="h-5 w-28 skeleton rounded my-1" />
                  ) : (
                    <div className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100 my-1">
                      <MaskableAmount amount={tb.amount} />
                    </div>
                  )}
                  <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-2">
                    {isT1
                      ? 'Dữ liệu từ tài khoản ngân hàng liên kết, được xếp loại nguồn độc lập (Tier 1A).'
                      : isT2
                      ? 'Dữ liệu HĐĐT XML có mã CQT (Tier 1B) hoặc ghi nhận qua máy POS / sàn TMĐT (Tier 2).'
                      : 'Dữ liệu tự trích xuất từ file sao kê CSV của chủ hộ, đã đối soát Merkle SHA-256.'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Ma Trận Đối Soát 3 Bên & Triangulation (CrossReferenceMatrix) */}
      <CrossReferenceMatrix />
    </main>
  );
}
