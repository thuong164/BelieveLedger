import { useMemo } from 'react';
import { AlertTriangle, ArrowRight, Shield, Users } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import { useBankOrg } from '../../contexts/BankOrgContext';
import {
  BankComplianceBadge,
  BankDetailLink,
  BankHeroHeader,
  BankPill,
  BankShowcaseBanner,
  BankStatCard,
  BankStatGrid,
  BankStatusBadge,
  BankTableSurface,
  bankTableClasses,
} from './BankUi';
import { SlotTableRowsSkeleton, SlotValueSkeleton } from '../../components/fintech/BankSkeletons';
import { useBankProfiles } from '../../hooks/useBankProfiles';
import { initials } from './shared';

export default function BankRiskPage() {
  const { activeOrg, loading: orgLoading } = useBankOrg();
  const { profiles, loading: profilesLoading, error: profileError } = useBankProfiles(activeOrg?.id);

  const loading = orgLoading || profilesLoading;
  const isInitialLoading = loading && profiles.length === 0;

  const error = profileError?.message || '';

  const flagged = useMemo(
    () => profiles.filter(p => p.review?.marked_missing_documents || (p.risk_alerts?.length || 0) > 0),
    [profiles]
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <BankHeroHeader
        eyebrow="Cổng Thẩm Định Ngân Hàng"
        title="Kiểm Soát Rủi Ro"
        titleAccent="Phân loại danh mục cảnh báo."
        description="Ưu tiên các hồ sơ có cảnh báo hoặc cần bổ sung thông tin. Mở từng hồ sơ để xem mức độ, nguyên nhân và bằng chứng đối soát."
        badge={<BankComplianceBadge />}
      />

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      ) : (
        <>
          <BankShowcaseBanner
            icon={Shield}
            label="Danh mục rủi ro"
            title={isInitialLoading ? <SlotValueSkeleton size="md" className="w-56 mt-1" /> : `${flagged.length} hồ sơ cần ưu tiên xem xét`}
            stats={
              <>
                <div className="flex items-center gap-1.5">
                  <Users size={15} className="text-portal-text-muted" />
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong>{isInitialLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : profiles.length}</strong> hồ sơ được chia sẻ
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <AlertTriangle size={15} className="text-red-600 dark:text-red-400" />
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong className="text-red-700 dark:text-red-400">
                      {isInitialLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : flagged.length}
                    </strong> cần xem xét
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Shield size={15} className="text-emerald-600 dark:text-emerald-400" />
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {isInitialLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : Math.max(0, profiles.length - flagged.length)}
                    </strong>{' '}
                    không có tín hiệu
                  </span>
                </div>
              </>
            }
          />

          <BankStatGrid cols={3}>
            <BankStatCard
              label="Hồ sơ được chia sẻ"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : profiles.length}
              hint="Ủy quyền dữ liệu còn hiệu lực"
            />
            <BankStatCard
              label="Cần ưu tiên xem xét"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : flagged.length}
              hint="Cảnh báo hoặc thiếu hồ sơ"
              valueClassName={flagged.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}
            />
            <BankStatCard
              label="Không có tín hiệu"
              value={isInitialLoading ? <SlotValueSkeleton size="lg" /> : Math.max(0, profiles.length - flagged.length)}
              hint="An toàn để thẩm định"
              valueClassName="text-emerald-700 dark:text-emerald-400"
            />
          </BankStatGrid>

          <BankTableSurface
            title={`Hồ sơ cần ưu tiên (${isInitialLoading ? '...' : flagged.length})`}
            subtitle="Cảnh báo rủi ro và nhãn Thiếu hồ sơ được tách rõ để hỗ trợ phân loại xử lý"
          >
            {!isInitialLoading && !flagged.length ? (
              <div className="p-6">
                <EmptyState
                  title="Chưa có hồ sơ cần ưu tiên"
                  description="Không có cảnh báo hoặc nhãn thiếu thông tin trong các hồ sơ ủy quyền dữ liệu hiện tại."
                  icon={AlertTriangle}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className={bankTableClasses.table}>
                  <thead>
                    <tr className={bankTableClasses.thead}>
                      <th className="p-4 pl-5">Hộ kinh doanh</th>
                      <th className="p-4 text-center">Nhãn</th>
                      <th className="p-4">Cảnh báo</th>
                      <th className="p-4 pr-5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  {isInitialLoading ? (
                    <SlotTableRowsSkeleton
                      cols={4}
                      rows={4}
                      alignConfig={['left', 'center', 'left', 'right']}
                      className={bankTableClasses.tbody}
                    />
                  ) : (
                    <tbody className={bankTableClasses.tbody}>
                      {flagged.map(profile => (
                        <tr key={profile.owner.id} className={bankTableClasses.row}>
                          <td className="p-4 pl-5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-portal-border-strong bg-portal-light text-xs font-bold text-portal-text">
                                {initials(profile.owner.name)}
                              </div>
                            <div>
                              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                                {profile.owner.business || profile.owner.name}
                              </div>
                              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                                {profile.risk_alerts?.length
                                  ? `${profile.risk_alerts.length} cảnh báo cần phân tích`
                                  : 'Chưa có cảnh báo định lượng'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          {profile.review?.marked_missing_documents ? (
                            <BankStatusBadge tone="amber" icon={AlertTriangle}>
                              Thiếu hồ sơ
                            </BankStatusBadge>
                          ) : (
                            <BankStatusBadge tone="emerald">Đủ hồ sơ</BankStatusBadge>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1.5">
                            {(profile.risk_alerts || []).slice(0, 3).map(alert => (
                              <BankPill
                                key={alert.alert_type}
                                tone={alert.severity === 'high' || alert.severity === 'critical' ? 'red' : 'amber'}
                              >
                                {alert.title}
                              </BankPill>
                            ))}
                            {!profile.risk_alerts?.length && (
                              <span className="text-xs text-slate-500">Cần hoàn thiện hồ sơ</span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 pr-5 text-right whitespace-nowrap">
                          <BankDetailLink to={`/bank/risk/${profile.owner.id}`}>
                            <span>Phân tích rủi ro</span>
                            <ArrowRight size={12} />
                          </BankDetailLink>
                        </td>
                      </tr>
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
