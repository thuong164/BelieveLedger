import { useMemo, useState } from 'react';
import { ArrowRight, FileText, RefreshCw, Search, ShieldCheck, TrendingUp, Users } from 'lucide-react';
import { type PassportData } from '../../api/client';
import EmptyState from '../../components/ui/EmptyState';
import { useBankOrg } from '../../contexts/BankOrgContext';
import { fmtVND } from '../../utils/format';
import {
  BankComplianceBadge,
  BankDetailLink,
  BankHeroHeader,
  BankSearchInput,
  BankSecondaryButton,
  BankShowcaseBanner,
  BankStatCard,
  BankStatGrid,
  BankStatusBadge,
  BankTableSurface,
  BankToolbarSurface,
  bankTableClasses,
} from './BankUi';
import { SlotTableRowsSkeleton, SlotValueSkeleton } from '../../components/fintech/BankSkeletons';
import { useBankProfiles } from '../../hooks/useBankProfiles';
import {
  computeBankSummary,
  initials,
  profileStatus,
  type BankProfile,
} from './shared';

export default function BankProfilesPage() {
  const { activeOrg, loading: orgLoading } = useBankOrg();
  const { profiles, loading: profilesLoading, error: profileError, reload } = useBankProfiles(activeOrg?.id);
  const [query, setQuery] = useState('');

  const loading = orgLoading || profilesLoading;
  const isInitialLoading = loading && profiles.length === 0;

  const error = profileError?.message || '';

  const load = (force = false) => {
    if (force) reload();
  };

  const summary = useMemo(() => computeBankSummary(profiles), [profiles]);
  const readyCount = profiles.filter(p => profileStatus(p).label === 'Sẵn sàng thẩm định').length;
  const missingCount = profiles.filter(p => p.review?.marked_missing_documents).length;

  const shown = useMemo(
    () =>
      profiles.filter(profile =>
        `${profile.owner.name} ${profile.owner.business || ''}`.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [profiles, query]
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <BankHeroHeader
        eyebrow="Cổng Thẩm Định Ngân Hàng"
        title="Hồ Sơ Tiếp Nhận"
        titleAccent="Danh sách làm việc chính."
        description="Chọn một hồ sơ để xem điểm số, phạm vi ủy quyền dữ liệu và hành động tiếp theo (bổ sung / rủi ro / trích xuất)."
        badge={<BankComplianceBadge />}
        actions={
          <BankSecondaryButton onClick={() => load(true)}>
            <RefreshCw size={15} />
            Tải lại
          </BankSecondaryButton>
        }
      />

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          <strong>Không thể tải hồ sơ.</strong>
          <p className="mt-1 mb-2">{error}</p>
          <button onClick={() => load(true)} className="font-bold underline">
            Thử lại
          </button>
        </div>
      ) : (
        <>
          <BankShowcaseBanner
            icon={Users}
            label="Hồ sơ tín dụng tiếp nhận"
            title={isInitialLoading ? <SlotValueSkeleton size="md" className="w-52 mt-1" /> : `${shown.length} hộ kinh doanh đang chia sẻ dữ liệu`}
            stats={
              <>
                <div className="flex items-center gap-1.5">
                  <Users size={15} className="text-portal-text-muted" />
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong>{isInitialLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : summary.count}</strong> hồ sơ
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileText size={15} className="text-portal-text-muted" />
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong>{isInitialLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : summary.withPassport}</strong> hộ chiếu tín dụng
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={15} className="text-portal-text-muted" />
                  <span className="text-slate-600 dark:text-slate-400">
                    FHS bình quân:{' '}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {isInitialLoading ? <SlotValueSkeleton size="sm" className="w-10 inline-block" /> : (summary.count ? `${summary.avgHealth.toFixed(0)}/100` : '-')}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-portal-text-muted" />
                  <span className="text-slate-600 dark:text-slate-400">
                    Sẵn sàng: <strong className="text-emerald-700 dark:text-emerald-400">
                      {isInitialLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : readyCount}
                    </strong>
                  </span>
                </div>
              </>
            }
          />

          <BankStatGrid>
            <BankStatCard
              label="Tổng hồ sơ ủy quyền"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : summary.count}
              hint="Ủy quyền dữ liệu còn hiệu lực"
            />
            <BankStatCard
              label="Có hộ chiếu tín dụng"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : (summary.count ? `${Math.round((summary.withPassport / summary.count) * 100)}%` : '-')}
              hint={isInitialLoading ? undefined : (summary.count ? `${summary.withPassport} / ${summary.count} hồ sơ` : 'Chưa có hồ sơ')}
              valueClassName="text-emerald-700 dark:text-emerald-400"
            />
            <BankStatCard
              label="Thiếu hồ sơ"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : missingCount}
              hint="Cần bổ sung chứng từ"
              valueClassName={missingCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'}
            />
            <BankStatCard
              label="Sẵn sàng thẩm định"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : readyCount}
              hint="Đủ dữ liệu cơ bản"
              valueClassName="text-emerald-700 dark:text-emerald-400"
            />
          </BankStatGrid>

          <BankToolbarSurface>
            <div className="relative w-full flex-1 md:max-w-md">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <BankSearchInput
                value={query}
                onChange={setQuery}
                placeholder="Tìm theo tên chủ hộ, tên hộ kinh doanh..."
              />
            </div>
            <p className="m-0 shrink-0 text-xs text-slate-500 dark:text-slate-400">Trung tâm ủy quyền ngân hàng mở</p>
          </BankToolbarSurface>

          <BankTableSurface
            title={`Danh sách hộ kinh doanh ủy quyền (${isInitialLoading ? '...' : shown.length})`}
            subtitle="Trung tâm ủy quyền ngân hàng mở"
          >
            {!isInitialLoading && !shown.length ? (
              <div className="p-6">
                <EmptyState
                  title={query ? 'Không tìm thấy hồ sơ' : 'Chưa có hồ sơ được chia sẻ'}
                  description={
                    query
                      ? `Không có kết quả nào khớp với "${query}".`
                      : 'Hộ kinh doanh cần cấp ủy quyền dữ liệu còn hiệu lực cho ngân hàng hiện tại.'
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className={bankTableClasses.table}>
                  <thead>
                    <tr className={bankTableClasses.thead}>
                      <th className="p-4 pl-5">Chủ hộ / Hộ kinh doanh</th>
                      <th className="p-4 text-center">Sức khỏe FHS</th>
                      <th className="p-4 text-center">Độ tin cậy</th>
                      <th className="p-4 text-right">Hạn mức khuyến nghị</th>
                      <th className="p-4 text-center">Trạng thái</th>
                      <th className="p-4 pr-5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  {isInitialLoading ? (
                    <SlotTableRowsSkeleton
                      cols={6}
                      rows={5}
                      alignConfig={['left', 'center', 'center', 'right', 'center', 'right']}
                      className={bankTableClasses.tbody}
                    />
                  ) : (
                    <tbody className={bankTableClasses.tbody}>
                      {shown.map(profile => (
                        <ProfileRow key={profile.owner.id} profile={profile} />
                      ))}
                    </tbody>
                  )}
                </table>
              </div>
            )}
          </BankTableSurface>
        </>
      )}
    </div>
  );
}

function ProfileRow({ profile }: { profile: BankProfile }) {
  const passport = profile.passport as PassportData | null | undefined;
  const status = profileStatus(profile);
  const healthScore = passport?.financial_health_score ?? passport?.financial_health;
  const trustScore = passport?.trust_score;
  const safeLimit = passport?.safe_credit_limit;

  const tone =
    status.label.includes('cảnh báo') || status.label.includes('Có cảnh báo')
      ? 'red'
      : status.label.includes('Thiếu')
        ? 'amber'
        : status.label.includes('Chờ')
          ? 'slate'
          : 'emerald';

  return (
    <tr className={bankTableClasses.row}>
      <td className="p-4 pl-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-portal-border-strong bg-portal-light text-xs font-bold text-portal-text">
            {initials(profile.owner.name)}
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">{profile.owner.name}</div>
            <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
              {profile.owner.business || 'Hộ kinh doanh'}
            </div>
          </div>
        </div>
      </td>
      <td className="p-4 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
        {typeof healthScore === 'number' ? `${Math.round(healthScore)}/100` : '-'}
      </td>
      <td className="p-4 text-center font-mono font-bold text-portal-text">
        {typeof trustScore === 'number' ? `${Math.round(trustScore)}/100` : '-'}
      </td>
      <td className="p-4 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
        {typeof safeLimit === 'number' ? fmtVND(safeLimit) : 'Chưa có'}
      </td>
      <td className="p-4 text-center">
        <BankStatusBadge tone={tone} icon={status.icon}>
          {status.label}
        </BankStatusBadge>
      </td>
      <td className="p-4 pr-5 text-right whitespace-nowrap">
        <BankDetailLink to={`/bank/profiles/${profile.owner.id}`}>
          <span>Xem chi tiết</span>
          <ArrowRight size={12} />
        </BankDetailLink>
      </td>
    </tr>
  );
}
