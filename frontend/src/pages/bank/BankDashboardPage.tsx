import { useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, FileText, LayoutDashboard, Shield, TrendingUp, Users, Search,
} from 'lucide-react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api, type PassportData } from '../../api/client';
import { fetchCached, getCachedData } from '../../api/queryCache';
import { useBankOrg } from '../../contexts/BankOrgContext';
import { computeBankSummary, initials } from './shared';
import { BankComplianceBadge } from './BankUi';
import { fmtVND } from '../../utils/format';
import { useBankProfiles } from '../../hooks/useBankProfiles';
import { RecentProfilesBar } from '../../components/fintech/RecentProfilesBar';
import { SlotTableRowsSkeleton, SlotValueSkeleton } from '../../components/fintech/BankSkeletons';

export default function BankDashboardPage() {
  const { activeOrg, loading: orgLoading } = useBankOrg();
  const { profiles, loading: profilesLoading } = useBankProfiles(activeOrg?.id);

  const initialReqs = activeOrg?.id ? getCachedData<Array<{ status: string }>>(`bank-requests:${activeOrg.id}`) : null;
  const [requestCount, setRequestCount] = useState<number>(() =>
    initialReqs ? initialReqs.filter(r => (r.status || '').toLowerCase() === 'pending').length : 0
  );
  const [reqLoading, setReqLoading] = useState(() => !initialReqs);
  const [search, setSearch] = useState('');
  const activeRequestRef = useRef(0);

  const isProfilesLoading = orgLoading || profilesLoading;
  const isReqLoading = orgLoading || reqLoading;
  const loading = isProfilesLoading || isReqLoading;
  const isInitialProfilesLoading = isProfilesLoading && profiles.length === 0;
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeOrg?.id) {
      setRequestCount(0);
      setReqLoading(Boolean(orgLoading));
      return;
    }
    const reqId = ++activeRequestRef.current;
    const cached = getCachedData<Array<{ status: string }>>(`bank-requests:${activeOrg.id}`);
    if (cached) {
      setRequestCount(cached.filter(r => (r.status || '').toLowerCase() === 'pending').length);
      setReqLoading(false);
    } else {
      setReqLoading(true);
    }
    fetchCached(`bank-requests:${activeOrg.id}`, () => api.bankDataRequests().catch(() => []))
      .then((reqs) => {
        if (reqId !== activeRequestRef.current) return;
        setRequestCount((reqs as Array<{ status: string }>).filter(r => (r.status || '').toLowerCase() === 'pending').length);
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) {
          setReqLoading(false);
        }
      });
  }, [activeOrg?.id]);

  const summary = useMemo(() => computeBankSummary(profiles), [profiles]);

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(p =>
      p.owner.name.toLowerCase().includes(q) ||
      (p.owner.business || '').toLowerCase().includes(q)
    );
  }, [profiles, search]);

  // GSAP Animation
  useGSAP(
    () => {
      if (!loading && profiles.length > 0) {
        const mm = gsap.matchMedia();

        mm.add(
          {
            noReduce: '(prefers-reduced-motion: no-preference)',
            reduce: '(prefers-reduced-motion: reduce)',
          },
          (context) => {
            const { reduce } = context.conditions!;

            if (reduce) {
              gsap.set('.stat-card-bank', { y: 0, opacity: 1 });
              return;
            }

            gsap.fromTo(
              '.stat-card-bank',
              { y: 20, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power2.out', clearProps: 'all' }
            );
          }
        );

        return () => mm.revert();
      }
    },
    { dependencies: [loading, profiles], scope: containerRef }
  );

  return (
    <div ref={containerRef} className="space-y-6 max-w-7xl mx-auto w-full">
      {/* 2-Line Hero Iron Rule Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-portal-badge-bg border border-portal-badge-border text-portal-badge-text text-[0.6875rem] font-bold tracking-wide uppercase">
            Cổng Thẩm Định Ngân Hàng
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight m-0">
            Thẩm Định Tín Dụng.{' '}
            <span className="text-portal-text">Danh mục ủy quyền.</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Điểm vào nhanh: mở hồ sơ tiếp nhận để thẩm định. Các số liệu dưới đây chỉ dùng để triage.
          </p>
        </div>

        <BankComplianceBadge />
      </div>

      {/* Quick Switcher Recent Profiles Bar */}
      <RecentProfilesBar activeOrgId={activeOrg?.id} />

      {/* Double-Bezel Hardware Showcase Banner */}
      <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-portal-primary text-portal-primary-text flex items-center justify-center shadow-xs shrink-0" aria-hidden>
              <LayoutDashboard size={22} />
            </div>
            <div>
              <span className="text-[0.6875rem] font-bold text-portal-text uppercase tracking-wider block">Danh mục ủy quyền ngân hàng mở</span>
              <strong className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 block">
                {isInitialProfilesLoading ? (
                  <SlotValueSkeleton size="md" className="w-52 mt-1" />
                ) : (
                  `${summary.count} Hộ kinh doanh đang chia sẻ dữ liệu`
                )}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <Users size={15} className="text-portal-text-muted" />
              <span className="text-slate-600 dark:text-slate-400">
                <strong>{isInitialProfilesLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : summary.count}</strong> hồ sơ
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <FileText size={15} className="text-portal-text-muted" />
              <span className="text-slate-600 dark:text-slate-400">
                <strong>{isInitialProfilesLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : summary.withPassport}</strong> passport
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <TrendingUp size={15} className="text-portal-text-muted" />
              <span className="text-slate-600 dark:text-slate-400">
                Điểm FHS bình quân: <strong className="text-emerald-700 dark:text-emerald-400">
                  {isInitialProfilesLoading ? <SlotValueSkeleton size="sm" className="w-10 inline-block" /> : (summary.count ? `${summary.avgHealth.toFixed(0)}/100` : '-')}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Shield size={15} className="text-portal-text-muted" />
              <span className="text-slate-600 dark:text-slate-400">
                Độ tin cậy bình quân: <strong className="text-emerald-700 dark:text-emerald-400">
                  {isInitialProfilesLoading ? <SlotValueSkeleton size="sm" className="w-12 inline-block" /> : (summary.count ? `${summary.avgTrust.toFixed(1)}/100` : '-')}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Triage KPIs - clickable */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/bank/risk" className="stat-card-bank block no-underline p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md transition-transform hover:-translate-y-0.5">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Cảnh báo rủi ro</div>
            <div className={`text-2xl font-bold font-mono tabular-nums ${summary.flaggedProfiles > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
              {isInitialProfilesLoading ? <SlotValueSkeleton size="lg" /> : summary.flaggedProfiles}
            </div>
            <div className="text-xs text-portal-text mt-1 font-semibold">Mở danh sách rủi ro →</div>
          </div>
        </Link>
        <Link to="/bank/requests" className="stat-card-bank block no-underline p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md transition-transform hover:-translate-y-0.5">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Yêu cầu chờ xử lý</div>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
              {isReqLoading ? <SlotValueSkeleton size="lg" /> : requestCount}
            </div>
            <div className="text-xs text-portal-text mt-1 font-semibold">Mở hàng đợi xử lý hồ sơ tín dụng →</div>
          </div>
        </Link>
        <Link to="/bank/profiles" className="stat-card-bank block no-underline p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md transition-transform hover:-translate-y-0.5">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Chưa có hộ chiếu</div>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
              {isInitialProfilesLoading ? <SlotValueSkeleton size="lg" /> : summary.count - summary.withPassport}
            </div>
            <div className="text-xs text-portal-text mt-1 font-semibold">Xem hồ sơ tiếp nhận →</div>
          </div>
        </Link>
        <Link to="/bank/profiles" className="stat-card-bank block no-underline p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md transition-transform hover:-translate-y-0.5">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Có hộ chiếu tín dụng</div>
            <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
              {isInitialProfilesLoading ? (
                <SlotValueSkeleton size="lg" />
              ) : summary.count ? (
                `${Math.round((summary.withPassport / summary.count) * 100)}%`
              ) : (
                '-'
              )}
            </div>
            <div className="text-xs text-portal-text mt-1 font-semibold">Mở danh sách hồ sơ →</div>
          </div>
        </Link>
      </div>

      {/* Double-Bezel Hardware Quick Actions / Search Toolbar */}
      <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative flex-1 w-full md:max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Tìm theo tên chủ hộ, tên hộ kinh doanh..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:border-portal-ring focus:ring-3 focus:ring-portal-ring/15 focus:bg-white dark:focus:bg-slate-900 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
            <Link
              to="/bank/risk"
              className="group inline-flex items-center justify-between gap-2 px-3.5 py-2 min-h-[40px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-colors no-underline"
            >
              <span>Xem phân tích rủi ro</span>
              <ArrowRight size={13} />
            </Link>
            <Link
              to="/bank/profiles"
              className="group inline-flex items-center justify-between gap-2 px-3.5 py-2 min-h-[40px] bg-portal-primary hover:bg-portal-primary-hover text-portal-primary-text text-xs font-bold rounded-xl shadow-xs transition-colors no-underline"
            >
              <span>Mở hồ sơ tiếp nhận</span>
              <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-transform shrink-0">
                <ArrowRight size={11} />
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Double-Bezel Table Danh Sách Hồ Sơ */}
      <div className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex justify-between items-center">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 m-0">
              Danh sách hộ kinh doanh ủy quyền ({isInitialProfilesLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : filteredProfiles.length})
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Trung tâm ủy quyền ngân hàng mở</span>
          </div>

          <div className="overflow-x-auto">
            {!isInitialProfilesLoading && filteredProfiles.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                {search ? 'Không tìm thấy hộ kinh doanh phù hợp với từ khóa.' : 'Chưa có hộ kinh doanh nào trong danh mục ủy quyền.'}
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                    <th className="p-4 pl-5">Chủ hộ / Hộ kinh doanh</th>
                    <th className="p-4 text-center">Sức khỏe FHS</th>
                    <th className="p-4 text-center">Độ tin cậy</th>
                    <th className="p-4 text-right">Hạn mức khuyến nghị</th>
                    <th className="p-4 text-center">Cảnh báo</th>
                    <th className="p-4 pr-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                {isInitialProfilesLoading ? (
                  <SlotTableRowsSkeleton
                    cols={6}
                    rows={5}
                    alignConfig={['left', 'center', 'center', 'right', 'center', 'right']}
                    className="divide-y divide-slate-100 dark:divide-slate-800/80"
                  />
                ) : (
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredProfiles.map((p) => {
                    const passport = p.passport as PassportData | null | undefined;
                    const healthScore = passport?.financial_health_score ?? passport?.financial_health;
                    const trustScore = passport?.trust_score;
                    const safeLimit = passport?.safe_credit_limit;
                    const hasAnomaly = Boolean(
                      (p.risk_alerts?.length || 0) > 0
                      || (passport?.risk_indicators && Object.values(passport.risk_indicators).some(Boolean))
                    );
                    const needsMoreInformation = Boolean(p.review?.marked_missing_documents);

                    return (
                      <tr key={p.owner.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="p-4 pl-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-portal-light text-portal-text font-bold flex items-center justify-center border border-portal-border-strong shrink-0">
                              {initials(p.owner.name)}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">{p.owner.name}</div>
                              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">{p.owner.business || 'Hộ kinh doanh'}</div>
                            </div>
                          </div>
                        </td>

                        <td className="p-4 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {typeof healthScore === 'number' ? `${Math.round(healthScore)}/100` : '-'}
                        </td>

                        <td className="p-4 text-center font-mono font-bold text-portal-text">
                          {typeof trustScore === 'number' ? `${Math.round(trustScore)}/100` : '-'}
                        </td>

                        <td className="p-4 text-right font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {typeof safeLimit === 'number' ? fmtVND(safeLimit) : 'Chưa có'}
                        </td>

                        <td className="p-4 text-center">
                          {hasAnomaly ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                              <AlertTriangle size={11} /> Có cảnh báo
                            </span>
                          ) : needsMoreInformation ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              <AlertTriangle size={11} /> Thiếu hồ sơ
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              Sẵn sàng
                            </span>
                          )}
                        </td>

                        <td className="p-4 pr-5 text-right whitespace-nowrap">
                          <Link
                            to={`/bank/profiles/${p.owner.id}`}
                            data-testid={
                              /cà phê xanh/i.test(p.owner.business || '') || /cà phê xanh/i.test(p.owner.name)
                                ? 'bank-profile-caphe'
                                : undefined
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-portal-light text-portal-text border border-portal-border-strong text-xs font-bold hover:bg-portal-primary hover:text-portal-primary-text transition-colors no-underline"
                          >
                            <span>Mở hồ sơ</span>
                            <ArrowRight size={12} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              )}
            </table>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
