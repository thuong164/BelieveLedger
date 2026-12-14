import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCheck,
  CheckCircle2,
  Clock3,
  FileWarning,
  LockKeyhole,
  MapPin,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api } from '../../api/client';
import { fetchCached, invalidateCache, getCachedData } from '../../api/queryCache';
import { useToast } from '../../components/ui/Toast';
import EmptyState from '../../components/ui/EmptyState';
import { fmtDate, fmtVND } from '../../utils/format';
import { CONSENT_FIELD_LABELS } from '../../constants/labels';
import {
  BankComplianceBadge,
  BankHeroHeader,
  BankLinkButton,
  BankPill,
  BankSecondaryButton,
  BankSection,
  BankShowcaseBanner,
  BankStatCard,
  BankStatGrid,
  BankStatusBadge,
  BankSurface,
  BankTableSurface,
  BankToolbarSurface,
  bankTableClasses,
  BankPrimaryButton,
} from './BankUi';
import ConfirmationModal from '../../components/ui/ConfirmationModal';
import { BankCompactScore } from './BankScoreMeter';
import { BankFinanceModule, type BankFinanceExport } from './BankSharedFinanceViews';
import { initials, profileStatus, type BankProfile } from './shared';
import { useAuth } from '../../hooks/useAuth';
import { useBankOrg } from '../../hooks/useBankOrg';
import { useBankProfiles } from '../../hooks/useBankProfiles';
import { useRecentProfiles } from '../../hooks/useRecentProfiles';
import { useUnderwriterHotkeys } from '../../hooks/useUnderwriterHotkeys';
import { RecentProfilesBar } from '../../components/fintech/RecentProfilesBar';
import { StickyDecisionBar } from '../../components/fintech/StickyDecisionBar';
import BankMerkleAuditDrawer from '../../components/fintech/BankMerkleAuditDrawer';
import {
  SlotHeroHeaderSkeleton,
  SlotKpiCardSkeleton,
  SlotProfileHeroSkeleton,
  SlotRiskSignalSkeleton,
  SlotTableRowsSkeleton,
  SlotValueSkeleton,
} from '../../components/fintech/BankSkeletons';

gsap.registerPlugin(useGSAP);

type ExportData = BankFinanceExport & {
  exported_at?: string;
};

const isShared = (p: BankProfile | null | undefined, ...keys: string[]) => keys.some(key => p?.shared_fields?.[key] === true);
const num = (value: unknown) => (typeof value === 'number' ? value : null);

function consentDaysLeft(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(ms)) return null;
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

const RISK_INDICATOR_LABELS: Record<string, string> = {
  high_expense_ratio: 'Tỷ lệ chi phí cao',
  negative_cash_flow: 'Dòng tiền thuần âm',
  low_trust: 'Độ tin cậy dữ liệu thấp',
  anomalies: 'Có giao dịch bất thường',
};

export default function BankProfileDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const ownerId = Number(id);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(0);
  const { showToast, ToastContainer } = useToast();
  const { activeOrg } = useBankOrg();
  const { profiles } = useBankProfiles(activeOrg?.id);
  const { addRecentProfile } = useRecentProfiles(activeOrg?.id);

  const initialCachedProfile = Number.isInteger(ownerId)
    ? getCachedData<BankProfile>(`bank-profile:${ownerId}`)
    : undefined;
  const initialCachedExport = Number.isInteger(ownerId)
    ? getCachedData<ExportData>(`bank-export:${ownerId}`)
    : undefined;

  const [profile, setProfile] = useState<BankProfile | null>(() => initialCachedProfile ?? null);
  const [data, setData] = useState<ExportData>(() => initialCachedExport ?? {});
  const [tier1Ready, setTier1Ready] = useState(() => Boolean(initialCachedProfile));
  const [tier2Ready, setTier2Ready] = useState(() => Boolean(initialCachedExport && Object.keys(initialCachedExport).length > 0));
  const [tier3Ready, setTier3Ready] = useState(() => Boolean(initialCachedExport && Object.keys(initialCachedExport).length > 0));
  const [loading, setLoading] = useState(() => !initialCachedProfile);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const backTo = location.pathname.startsWith('/bank/risk/') ? '/bank/risk' : '/bank/profiles';
  const backLabel = location.pathname.startsWith('/bank/risk/') ? 'Quay lại danh mục rủi ro' : 'Quay lại danh sách hồ sơ';

  const currentIndex = profiles.findIndex((p) => p.owner.id === ownerId);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < profiles.length - 1;

  const onPrevProfile = useCallback(() => {
    if (hasPrev) {
      navigate(`/bank/profiles/${profiles[currentIndex - 1].owner.id}`);
    }
  }, [hasPrev, currentIndex, profiles, navigate]);

  const onNextProfile = useCallback(() => {
    if (hasNext) {
      navigate(`/bank/profiles/${profiles[currentIndex + 1].owner.id}`);
    }
  }, [hasNext, currentIndex, profiles, navigate]);

  // Sync cache on ownerId change
  useEffect(() => {
    if (!Number.isInteger(ownerId)) {
      setError('Mã hồ sơ không hợp lệ.');
      setLoading(false);
      return;
    }
    const cachedP = getCachedData<BankProfile>(`bank-profile:${ownerId}`);
    const cachedD = getCachedData<ExportData>(`bank-export:${ownerId}`);
    if (cachedP) {
      setProfile(cachedP);
      setTier1Ready(true);
      setLoading(false);
    } else {
      setProfile(null);
      setTier1Ready(false);
      setLoading(true);
    }
    if (cachedD && Object.keys(cachedD).length > 0) {
      setData(cachedD);
      setTier2Ready(true);
      setTier3Ready(true);
    } else {
      setData({});
      setTier2Ready(false);
      setTier3Ready(false);
    }
    setError('');
  }, [ownerId]);

  // Add to recent profiles once profile is loaded
  useEffect(() => {
    if (profile?.owner) {
      const passport = profile.passport as Record<string, unknown> | null;
      const hasAnomaly = Boolean(
        (profile.risk_alerts?.length || 0) > 0 ||
        (passport?.risk_indicators && Object.values(passport.risk_indicators as Record<string, boolean>).some(Boolean))
      );
      addRecentProfile({
        id: profile.owner.id,
        name: profile.owner.name,
        business: profile.owner.business,
        taxCode: profile.owner.tax_code,
        hasRiskAlert: hasAnomaly,
        missingDocs: Boolean(profile.review?.marked_missing_documents),
      });
    }
  }, [profile, addRecentProfile]);

  // 3-Tier Progressive Loading with activeRequestRef race condition cancellation
  const load = useCallback(async () => {
    if (!Number.isInteger(ownerId)) return;
    const reqId = ++activeRequestRef.current;

    // Tier 1: Critical Identity & 4-Eyes Approval (<100ms)
    fetchCached(`bank-profile:${ownerId}`, () => api.bankProfile(ownerId))
      .then((detail) => {
        if (activeRequestRef.current !== reqId) return; // Discard outdated response
        setProfile(detail as BankProfile);
        setTier1Ready(true);
        setLoading(false);
      })
      .catch((err) => {
        if (activeRequestRef.current !== reqId) return;
        setError(err instanceof Error ? err.message : 'Không tải được hồ sơ.');
        setLoading(false);
      });

    // Tier 2 & 3: Deep Financials & Statements (<250ms - <500ms)
    fetchCached(`bank-export:${ownerId}`, () => api.bankExport(ownerId).catch(() => ({})))
      .then((exported) => {
        if (activeRequestRef.current !== reqId) return; // Discard outdated response
        setData(exported as ExportData);
        setTier2Ready(true);
        setTier3Ready(true);
      })
      .catch(() => {
        if (activeRequestRef.current !== reqId) return;
        setTier2Ready(true);
        setTier3Ready(true);
      });
  }, [ownerId]);

  useEffect(() => {
    load();
  }, [load]);

  // Independent GSAP Reveals for each tier
  const t1Animated = useRef(false);
  const t2Animated = useRef(false);
  const t3Animated = useRef(false);

  useEffect(() => {
    t1Animated.current = false;
    t2Animated.current = false;
    t3Animated.current = false;
  }, [ownerId]);

  useEffect(() => {
    if (!tier1Ready || t1Animated.current || !containerRef.current) return;
    t1Animated.current = true;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = containerRef.current.querySelectorAll('.product-reveal-t1');
    if (targets.length) {
      if (reduceMotion) {
        gsap.set(targets, { autoAlpha: 1, y: 0 });
      } else {
        gsap.fromTo(
          targets,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity,visibility' }
        );
      }
    }
  }, [tier1Ready, ownerId]);

  useEffect(() => {
    if (!tier2Ready || t2Animated.current || !containerRef.current) return;
    t2Animated.current = true;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = containerRef.current.querySelectorAll('.product-reveal-t2');
    if (targets.length) {
      if (reduceMotion) {
        gsap.set(targets, { autoAlpha: 1, y: 0 });
      } else {
        gsap.fromTo(
          targets,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity,visibility' }
        );
      }
    }
  }, [tier2Ready, ownerId]);

  useEffect(() => {
    if (!tier3Ready || t3Animated.current || !containerRef.current) return;
    t3Animated.current = true;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = containerRef.current.querySelectorAll('.product-reveal-t3');
    if (targets.length) {
      if (reduceMotion) {
        gsap.set(targets, { autoAlpha: 1, y: 0 });
      } else {
        gsap.fromTo(
          targets,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity,visibility' }
        );
      }
    }
  }, [tier3Ready, ownerId]);

  const handleReviewUpdate = async (updateData: { marked_missing_documents?: boolean; note?: string | null; approve?: boolean | null }) => {
    if (!profile) return;
    setSaving(true);
    try {
      const res = await api.updateBankProfileReview(ownerId, {
        marked_missing_documents: profile.review?.marked_missing_documents ?? false,
        note: profile.review?.note,
        ...updateData,
      });
      setProfile({
        ...profile,
        review: {
          ...profile.review,
          ...res,
        },
      });
      invalidateCache('bank-profiles');
      const activeOrgId = api.getBankOrgId();
      if (activeOrgId) {
        invalidateCache(`bank-profiles:${activeOrgId}`);
      }
      invalidateCache(`bank-profile:${ownerId}`);
      if (updateData.approve === true) {
        showToast({ message: 'Đã phê duyệt hồ sơ thẩm định thành công', variant: 'success' });
      } else if (updateData.approve === false) {
        showToast({ message: 'Đã từ chối hồ sơ thẩm định', variant: 'warning' });
      } else if (updateData.marked_missing_documents !== undefined) {
        showToast({
          message: updateData.marked_missing_documents
            ? 'Đã đánh dấu hồ sơ còn thiếu chứng từ'
            : 'Đã gỡ đánh dấu thiếu chứng từ',
          variant: 'success',
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi cập nhật thẩm định hồ sơ';
      showToast({ message: msg, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const toggleMissing = () =>
    handleReviewUpdate({ marked_missing_documents: !profile?.review?.marked_missing_documents });
  const handleApprove = () => handleReviewUpdate({ approve: true });
  const handleReject = () => handleReviewUpdate({ approve: false });

  if (!loading && !profile && error) {
    return (
      <>
        <div className="mx-auto w-full max-w-7xl space-y-6 pb-28 lg:pb-32">
          <BankHeroHeader eyebrow="Cổng Thẩm Định Ngân Hàng" title="Không thể mở hồ sơ" backTo={backTo} backLabel={backLabel} />
          <EmptyState title="Hồ sơ không khả dụng" description={error || 'Ủy quyền dữ liệu đã hết hiệu lực hoặc bạn không có quyền xem.'} />
        </div>
        <ToastContainer />
      </>
    );
  }

  if (location.pathname.startsWith('/bank/risk/')) {
    return (
      <>
        <RiskPage
          profile={profile}
          ownerId={ownerId}
          backTo={backTo}
          backLabel={backLabel}
          data={data}
          containerRef={containerRef}
          tier2Ready={tier2Ready}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <ProfileDetailView
        profile={profile}
        data={data}
        ownerId={ownerId}
        backTo={backTo}
        backLabel={backLabel}
        saving={saving}
        containerRef={containerRef}
        onToggleMissing={toggleMissing}
        onApprove={handleApprove}
        onReject={handleReject}
        tier1Ready={tier1Ready}
        tier2Ready={tier2Ready}
        tier3Ready={tier3Ready}
        onPrevProfile={onPrevProfile}
        onNextProfile={onNextProfile}
        hasPrev={hasPrev}
        hasNext={hasNext}
        activeOrgId={activeOrg?.id}
      />
      <ToastContainer />
    </>
  );
}

function ProfileDetailView({
  profile,
  data,
  ownerId,
  backTo,
  backLabel,
  saving,
  containerRef,
  onToggleMissing,
  onApprove,
  onReject,
  tier1Ready: _tier1Ready,
  tier2Ready,
  tier3Ready: _tier3Ready,
  onPrevProfile,
  onNextProfile,
  hasPrev,
  hasNext,
  activeOrgId,
}: {
  profile: BankProfile | null;
  data: ExportData;
  ownerId: number;
  backTo: string;
  backLabel: string;
  saving: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onToggleMissing: () => void;
  onApprove: () => void | Promise<void>;
  onReject: () => void | Promise<void>;
  tier1Ready?: boolean;
  tier2Ready?: boolean;
  tier3Ready?: boolean;
  onPrevProfile?: () => void;
  onNextProfile?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  activeOrgId?: string | number;
}) {
  const { user } = useAuth();
  const [actionModal, setActionModal] = useState<'missing' | 'approve' | 'reject' | null>(null);
  const [isAuditDrawerOpen, setIsAuditDrawerOpen] = useState(false);
  const approver1 = profile?.review?.approved_by_1;
  const approver2 = profile?.review?.approved_by_2;
  const approverCount = (approver1 ? 1 : 0) + (approver2 ? 1 : 0);
  const isMissing = Boolean(profile?.review?.marked_missing_documents);
  const isSelfSecondApproval = approverCount === 1 && String(approver1) === String(user?.id);
  const canApprove = profile ? approverCount < 2 && !isSelfSecondApproval && !isMissing && !saving : false;

  // Underwriter Hotkeys with IME Safety & 4-Eyes Compliance
  useUnderwriterHotkeys({
    onApprove: canApprove ? () => setActionModal('approve') : undefined,
    onReject: profile && !saving ? () => setActionModal('reject') : undefined,
    onMarkMissing: profile && !saving ? () => setActionModal('missing') : undefined,
    onPrevProfile,
    onNextProfile,
    onPrint: () => window.print(),
    onCloseModal: () => setActionModal(null),
    isModalOpen: actionModal !== null,
    disabled: saving || !profile,
  });

  const passport = profile?.passport as Record<string, unknown> | null;
  const state = profile ? profileStatus(profile) : { label: 'Đang tải...', icon: undefined };
  const fields = Object.entries(profile?.shared_fields || {}).filter(([, allowed]) => allowed);
  const statusTone = state.label.includes('cảnh báo') ? 'red' : state.label.includes('Thiếu') ? 'amber' : state.label.includes('Chờ') ? 'slate' : 'emerald';
  const cf = data.cash_flow as Record<string, number> | null | undefined;
  const health = data.financial_health;
  const healthScore = num(passport?.financial_health_score) ?? num(health?.score);
  const trustScore = num(passport?.trust_score) ?? num((data.trust as Record<string, number> | null)?.score);
  const safeLimit = num(passport?.safe_credit_limit);
  const alertCount = profile?.risk_alerts?.length || 0;
  const hasCashFlow = profile ? isShared(profile, 'cash_flow') && Number(cf?.transaction_count || 0) > 0 : false;
  const financeAllowed = {
    health: isShared(profile, 'financial_health', 'health_score', 'passport'),
    forecast: isShared(profile, 'cash_flow'),
    passport: isShared(profile, 'passport'),
  };
  const showTrust = isShared(profile, 'provenance', 'trust_score', 'data_trust');
  const daysLeft = consentDaysLeft(profile?.consent_expires_at);
  const displayName = profile?.owner?.business || profile?.owner?.name || 'Đang tải hồ sơ...';
  const netFlow = Number(cf?.net_cash_flow || 0);

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-7xl space-y-6 pb-28 lg:pb-32">
      <RecentProfilesBar activeOrgId={activeOrgId} currentOwnerId={ownerId} />

      <div className="hidden print:block print:pb-4 print:mb-4 print:border-b print:border-slate-800">
        <h1 className="text-xl font-bold font-display text-slate-900">BelieveLedger · Báo cáo Thẩm định Tín dụng Số</h1>
        <p className="text-xs text-slate-500">Hồ sơ kết xuất tự động từ dữ liệu hộ chiếu tín dụng được ủy quyền.</p>
      </div>

      <BankHeroHeader
        eyebrow="Cổng Thẩm Định Ngân Hàng"
        title={displayName}
        titleAccent="Hồ sơ ủy quyền"
        description="Chỉ số và nhóm dữ liệu dưới đây phản ánh đúng phạm vi ủy quyền dữ liệu: các mục chưa cấp quyền sẽ không hiển thị số liệu."
        backTo={backTo}
        backLabel={backLabel}
        badge={<BankComplianceBadge />}
        actions={
          profile ? (
            <>
              <BankStatusBadge tone={statusTone} icon={state.icon}>
                {state.label}
              </BankStatusBadge>
              <BankSecondaryButton data-testid="bank-memo-export" onClick={() => window.print()}>
                Xuất Memo PDF
              </BankSecondaryButton>
              {state.label === 'Thiếu hồ sơ' ? (
                <BankLinkButton to={`/bank/requests?profile=${ownerId}`} primary>
                  <span>Gửi yêu cầu bổ sung</span>
                  <ArrowRight size={13} />
                </BankLinkButton>
              ) : state.label === 'Có cảnh báo' ? (
                <BankLinkButton to={`/bank/risk/${ownerId}`} primary>
                  <span>Xem bằng chứng rủi ro</span>
                  <ArrowRight size={13} />
                </BankLinkButton>
              ) : (
                <BankLinkButton to={`/bank/handle?profile=${ownerId}`} primary>
                  <span>Trích xuất hồ sơ</span>
                  <ArrowRight size={13} />
                </BankLinkButton>
              )}
            </>
          ) : (
            <SlotHeroHeaderSkeleton />
          )
        }
      />

      {/* Tier 1: Critical Identity & 4-Eyes Approval */}
      <section className="product-reveal-t1 rounded-[1.75rem] border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#0c111c] sm:p-6">
        {!profile ? (
          <SlotProfileHeroSkeleton />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="flex gap-4 lg:col-span-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-portal-primary text-sm font-bold tracking-wide text-portal-primary-text"
                aria-hidden
              >
                {initials(displayName)}
              </div>
              <div className="min-w-0 space-y-2">
                <div>
                <p className="m-0 text-[0.6875rem] font-bold uppercase tracking-wider text-portal-text">
                  Chủ hộ / HKD
                </p>
                <h2 className="m-0 truncate text-lg font-bold text-slate-950 dark:text-white">{profile.owner.name}</h2>
                {profile.owner.business && profile.owner.business !== profile.owner.name && (
                  <p className="mt-0.5 mb-0 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                    <Building2 size={14} className="shrink-0" />
                    <span className="truncate">{profile.owner.business}</span>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {profile.owner.industry && (
                  <span className="inline-flex items-center gap-1">
                    <User size={12} /> {profile.owner.industry}
                  </span>
                )}
                {profile.owner.region && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {profile.owner.region}
                  </span>
                )}
                {isShared(profile, 's1a', 's2a') && profile.owner.tax_code && (
                  <span className="font-mono">MST {profile.owner.tax_code}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <BankPill tone="bank">Ủy quyền: {profile.sharing_status === 'ACTIVE' ? 'Đang hiệu lực' : profile.sharing_status || 'Đang hiệu lực'}</BankPill>
                <BankPill tone="slate">{fields.length} nhóm dữ liệu</BankPill>
                {daysLeft != null && (
                  <BankPill tone={daysLeft <= 14 ? 'amber' : 'slate'}>
                    <span className="inline-flex items-center gap-1">
                      <Clock3 size={11} />
                      {daysLeft < 0 ? 'Đã hết hạn' : `Còn ${daysLeft} ngày`}
                    </span>
                  </BankPill>
                )}
                {profile.review?.marked_missing_documents && (
                  <BankPill tone="amber">
                    <span className="inline-flex items-center gap-1">
                      <FileWarning size={11} /> Thiếu hồ sơ
                    </span>
                  </BankPill>
                )}
                {profile.review?.approved_by_1 && !profile.review?.approved_by_2 && (
                  <BankPill tone="amber">
                    <span className="inline-flex items-center gap-1">
                      <Users size={11} /> Chờ phê duyệt kép
                    </span>
                  </BankPill>
                )}
                {profile.review?.approved_by_1 && profile.review?.approved_by_2 && (
                  <BankPill tone="emerald">
                    <span className="inline-flex items-center gap-1">
                      <CheckCheck size={11} /> Đã phê duyệt
                    </span>
                  </BankPill>
                )}
              </div>
            </div>
          </div>

          <div className="product-reveal-t2 flex flex-col gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            {!tier2Ready ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-5">
                  <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                  <div className="h-16 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                </div>
                <div className="h-20 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-5">
                  {healthScore == null ? (
                    <LockedScore label="Sức khỏe FHS" />
                  ) : (
                    <BankCompactScore label="Sức khỏe FHS" value={healthScore} />
                  )}
                  {trustScore == null ? (
                    <LockedScore label="Độ tin cậy" />
                  ) : (
                    <BankCompactScore label="Độ tin cậy" value={trustScore} />
                  )}
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <p className="m-0 text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">Hạn mức khuyến nghị</p>
                  <p className="mt-1.5 mb-0 text-xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
                    {safeLimit == null ? '-' : fmtVND(safeLimit)}
                  </p>
                  <p className="mt-1 mb-0 text-xs text-slate-500">
                    Theo hộ chiếu tín dụng đã chia sẻ
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="product-reveal-t2 flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 lg:col-span-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            {!tier2Ready ? (
              <SlotRiskSignalSkeleton />
            ) : (
              <>
                <div>
                  <p className="m-0 text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">Cảnh báo rủi ro</p>
                  <Link
                    to={`/bank/risk/${ownerId}`}
                    className={`mt-1 inline-block text-3xl font-bold font-mono tabular-nums no-underline ${
                      alertCount > 0 ? 'text-red-600 hover:text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {alertCount}
                  </Link>
                  <p className="mt-1 mb-0 text-xs text-slate-500">
                    {alertCount > 0 ? (
                      <>
                        Cần xem{' '}
                        <Link to={`/bank/risk/${ownerId}`} className="font-semibold text-portal-text no-underline hover:underline">
                          bằng chứng rủi ro
                        </Link>{' '}
                        trước khi phê duyệt
                      </>
                    ) : (
                      'Không có tín hiệu bất thường'
                    )}
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  {state.label === 'Thiếu hồ sơ' ? (
                    <>
                      <Link
                        to={`/bank/requests?profile=${ownerId}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-portal-primary px-3.5 py-2 text-xs font-bold text-portal-primary-text no-underline shadow-xs transition-colors hover:bg-portal-primary-hover"
                      >
                        Gửi yêu cầu bổ sung
                        <ArrowRight size={13} />
                      </Link>
                      <Link
                        to={`/bank/handle?profile=${ownerId}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 no-underline transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        Trích xuất hồ sơ
                      </Link>
                    </>
                  ) : state.label === 'Có cảnh báo' ? (
                    <>
                      <Link
                        to={`/bank/risk/${ownerId}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-portal-primary px-3.5 py-2 text-xs font-bold text-portal-primary-text no-underline shadow-xs transition-colors hover:bg-portal-primary-hover"
                      >
                        Xem bằng chứng rủi ro
                        <ArrowRight size={13} />
                      </Link>
                      <Link
                        to={`/bank/requests?profile=${ownerId}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 no-underline transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        Yêu cầu bổ sung
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to={`/bank/handle?profile=${ownerId}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-portal-primary px-3.5 py-2 text-xs font-bold text-portal-primary-text no-underline shadow-xs transition-colors hover:bg-portal-primary-hover"
                      >
                        Trích xuất hồ sơ
                        <ArrowRight size={13} />
                      </Link>
                      <Link
                        to={`/bank/requests?profile=${ownerId}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 no-underline transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        Yêu cầu bổ sung
                      </Link>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
      </section>

      {hasCashFlow ? (
        <div className="product-reveal-t2">
          <BankStatGrid cols={3}>
            <BankStatCard
              label="Doanh thu"
              value={fmtVND(Number(cf?.total_revenue || 0))}
              hint="Dòng tiền được chia sẻ"
              valueClassName="text-emerald-700 dark:text-emerald-400"
            />
            <BankStatCard label="Chi phí" value={fmtVND(Number(cf?.total_expense || 0))} hint="Tổng chi trong kỳ" />
            <BankStatCard
              label="Dòng tiền ròng"
              value={fmtVND(netFlow)}
              hint={`${Number(cf?.transaction_count || 0).toLocaleString('vi-VN')} giao dịch`}
              valueClassName={netFlow >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}
            />
          </BankStatGrid>
        </div>
      ) : !profile || (!tier2Ready && isShared(profile, 'cash_flow')) ? (
        <div className="product-reveal-t2 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <BankSurface key={i}>
              <SlotKpiCardSkeleton />
            </BankSurface>
          ))}
        </div>
      ) : null}

      {profile?.consent_expires_at && (
        <p className="product-reveal-t1 m-0 text-xs text-slate-500 dark:text-slate-400">
          Ủy quyền dữ liệu #{profile.consent_id} hết hạn {fmtDate(profile.consent_expires_at)}
          {daysLeft != null && daysLeft >= 0 ? ` · còn ${daysLeft} ngày hiệu lực` : ''}.
        </p>
      )}

      <div className="product-reveal-t3">
        <BankFinanceModule allowed={financeAllowed} data={data} passport={passport} showTrust={showTrust} tier2Ready={tier2Ready} />
      </div>

      <BankSurface large className="product-reveal-t1">
        <BankSection title="Phạm vi đã chia sẻ" description="Ngân hàng chỉ xem đúng các nhóm quyền dưới đây.">
          <div className="flex flex-wrap gap-2">
            {fields.length ? (
              fields.map(([key]) => (
                <BankPill key={key} tone="bank">
                  {CONSENT_FIELD_LABELS[key] || key}
                </BankPill>
              ))
            ) : (
              <p className="m-0 text-sm text-slate-500">{profile ? 'Chưa có nhóm dữ liệu nào được cấp.' : 'Đang tải phạm vi quyền...'}</p>
            )}
          </div>
        </BankSection>

        <Shared allowed={showTrust} title="Nguồn gốc và độ tin cậy dữ liệu" empty="Chưa được cấp quyền xem nguồn gốc và độ tin cậy dữ liệu.">
          <div className="space-y-4">
            <KeyValue data={data.trust} />
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <BankPrimaryButton data-testid="bank-merkle-open" onClick={() => setIsAuditDrawerOpen(true)}>
                Kiểm Toán Mật Mã & Đối Soát Tam Giác
              </BankPrimaryButton>
            </div>
          </div>
        </Shared>

        <Shared allowed={isShared(profile, 's1a', 's2a', 'transactions')} title="Sổ sách và giao dịch" empty="Chưa được cấp quyền xem sổ sách hoặc giao dịch.">
          <p className="m-0 text-sm text-slate-600 dark:text-slate-400">
            Dữ liệu sổ sách/giao dịch đã được cấp quyền. Các dấu hiệu bất thường xem tại{' '}
            <Link to={`/bank/risk/${ownerId}`} className="font-bold text-portal-text no-underline">
              Phân tích rủi ro
            </Link>
            .
          </p>
        </Shared>

        <BankSection title="Tình trạng hồ sơ">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="m-0 text-sm font-semibold text-slate-900 dark:text-white">
                {profile?.review?.marked_missing_documents ? 'Đang gắn nhãn Thiếu hồ sơ' : 'Hồ sơ chưa đánh dấu thiếu thông tin'}
              </p>
              <p className="mt-1 mb-0 text-sm text-slate-500">Nhãn đồng bộ ở danh sách hồ sơ và hàng đợi xử lý hồ sơ tín dụng.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <BankSecondaryButton disabled={saving || !profile} onClick={() => setActionModal('missing')}>
                {profile?.review?.marked_missing_documents ? 'Bỏ nhãn Thiếu hồ sơ' : 'Gắn nhãn Thiếu hồ sơ'}
              </BankSecondaryButton>
              <BankSecondaryButton disabled={saving || !profile} onClick={() => setActionModal('reject')}>
                Từ chối
              </BankSecondaryButton>
              {approverCount >= 2 ? (
                <BankPill tone="emerald">
                  <span className="inline-flex items-center gap-1.5 py-1 px-1 text-sm font-semibold">
                    <CheckCheck size={15} /> Đã phê duyệt
                  </span>
                </BankPill>
              ) : isSelfSecondApproval ? (
                <span title="Chờ cán bộ khác" className="inline-flex cursor-not-allowed">
                  <BankPrimaryButton disabled title="Chờ cán bộ khác">
                    Phê duyệt
                  </BankPrimaryButton>
                </span>
              ) : approverCount === 1 ? (
                <BankPrimaryButton disabled={saving || !canApprove} onClick={() => setActionModal('approve')}>
                  Phê duyệt (lần 2)
                </BankPrimaryButton>
              ) : (
                <BankPrimaryButton disabled={saving || !canApprove} onClick={() => setActionModal('approve')}>
                  Phê duyệt
                </BankPrimaryButton>
              )}
            </div>
          </div>
        </BankSection>
      </BankSurface>

      {/* Sticky Decision Bar (4-Eyes & Hotkeys Enabled) */}
      <StickyDecisionBar
        profile={profile}
        userId={user?.id}
        saving={saving}
        onOpenApproveModal={() => setActionModal('approve')}
        onOpenRejectModal={() => setActionModal('reject')}
        onOpenMissingModal={() => setActionModal('missing')}
        onPrevProfile={onPrevProfile}
        onNextProfile={onNextProfile}
        hasPrev={hasPrev}
        hasNext={hasNext}
      />

      <ConfirmationModal
        isOpen={actionModal === 'missing'}
        title={profile?.review?.marked_missing_documents ? 'Bỏ nhãn Thiếu hồ sơ?' : 'Gắn nhãn Thiếu hồ sơ?'}
        message={
          profile?.review?.marked_missing_documents
            ? 'Bạn có chắc chắn muốn bỏ nhãn này? Hồ sơ sẽ hiển thị bình thường trở lại.'
            : 'Hồ sơ này sẽ được đánh dấu là thiếu chứng từ. Bạn có muốn tiếp tục?'
        }
        confirmLabel="Xác nhận"
        onConfirm={() => {
          onToggleMissing();
          setActionModal(null);
        }}
        onCancel={() => setActionModal(null)}
      />

      <ConfirmationModal
        isOpen={actionModal === 'approve'}
        title={approverCount === 1 ? 'Phê duyệt hồ sơ (lần 2)?' : 'Phê duyệt hồ sơ?'}
        message={
          approverCount === 1
            ? 'Bạn đang thực hiện phê duyệt lần 2 theo quy trình kiểm soát kép (4-Eyes) để hoàn tất hồ sơ. Bạn có chắc chắn?'
            : 'Hồ sơ sẽ được ghi nhận phê duyệt lần 1 và chuyển sang trạng thái Chờ phê duyệt kép. Bạn có chắc chắn?'
        }
        confirmLabel={approverCount === 1 ? 'Phê duyệt (lần 2)' : 'Phê duyệt'}
        onConfirm={async () => {
          setActionModal(null);
          await onApprove();
        }}
        onCancel={() => setActionModal(null)}
      />

      <ConfirmationModal
        isOpen={actionModal === 'reject'}
        title="Từ chối hồ sơ?"
        message="Hồ sơ sẽ bị hủy các phê duyệt trước đó và chuyển về trạng thái ban đầu. Bạn có chắc chắn?"
        confirmLabel="Từ chối"
        isDangerous
        onConfirm={async () => {
          setActionModal(null);
          await onReject();
        }}
        onCancel={() => setActionModal(null)}
      />

      <BankMerkleAuditDrawer
        isOpen={isAuditDrawerOpen}
        onClose={() => setIsAuditDrawerOpen(false)}
        ownerId={ownerId}
        consentAllowed={Boolean(showTrust || financeAllowed.health || financeAllowed.passport)}
        metricKey="financial_health_score"
      />
    </div>
  );
}

function LockedScore({ label }: { label: string }) {
  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-500">{label}</span>
        <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-slate-400">
          <LockKeyhole size={12} /> Chưa chia sẻ
        </span>
      </div>
      <div className="h-2 rounded-full border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40" />
    </div>
  );
}

function RiskPage({
  profile,
  ownerId,
  backTo,
  backLabel,
  data,
  containerRef,
  tier2Ready = true,
}: {
  profile: BankProfile | null;
  ownerId: number;
  backTo: string;
  backLabel: string;
  data: ExportData;
  containerRef: React.RefObject<HTMLDivElement | null>;
  tier2Ready?: boolean;
}) {
  const state = profile ? profileStatus(profile) : { label: 'Đang tải...', icon: undefined };
  const statusTone = state.label.includes('cảnh báo') ? 'red' : 'emerald';
  const alertCount = profile?.risk_alerts?.length || 0;
  const highSeverity = (profile?.risk_alerts || []).filter(a => a.severity === 'high' || a.severity === 'critical').length;
  const passport = profile?.passport as Record<string, unknown> | null;
  const indicators = (passport?.risk_indicators as Record<string, boolean>) || {};
  const activeIndicators = Object.entries(indicators).filter(([, v]) => v);
  const trust = data.trust as Record<string, unknown> | null;
  const anomalyCount = Number(trust?.anomaly_count || 0);
  const displayName = profile?.owner?.business || profile?.owner?.name || 'Đang tải hồ sơ...';

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-7xl space-y-6 pb-28 lg:pb-32">
      <BankHeroHeader
        eyebrow="Cổng Thẩm Định Ngân Hàng"
        title={displayName}
        titleAccent="Phân tích rủi ro chi tiết."
        description="Tổng hợp cảnh báo từ Hộ chiếu tín dụng, giao dịch bất thường và nhãn thiếu hồ sơ."
        backTo={backTo}
        backLabel={backLabel}
        badge={<BankComplianceBadge />}
        actions={<BankLinkButton to={`/bank/profiles/${ownerId}`}>Mở hồ sơ đã chia sẻ →</BankLinkButton>}
      />

      <BankShowcaseBanner
        icon={Shield}
        label="Phân tích rủi ro"
        title={!profile ? <SlotValueSkeleton size="md" className="w-48 mt-1" /> : state.label}
        stats={
          !profile ? (
            <span className="text-slate-600 dark:text-slate-400">
              <SlotValueSkeleton size="sm" className="w-32 inline-block" />
            </span>
          ) : (
            <>
              <span className="text-slate-600 dark:text-slate-400">
                <strong>{alertCount}</strong> cảnh báo
              </span>
              {highSeverity > 0 && (
                <span className="text-slate-600 dark:text-slate-400">
                  <strong className="text-red-700 dark:text-red-400">{highSeverity}</strong> mức cao/critical
                </span>
              )}
              {!tier2Ready ? (
                <span className="text-slate-600 dark:text-slate-400">
                  <SlotValueSkeleton size="sm" className="w-24 inline-block" />
                </span>
              ) : anomalyCount > 0 ? (
                <span className="text-slate-600 dark:text-slate-400">
                  <strong className="text-red-700 dark:text-red-400">{anomalyCount}</strong> giao dịch bất thường
                </span>
              ) : null}
              {profile?.review?.marked_missing_documents && (
                <span className="text-slate-600 dark:text-slate-400">
                  <strong className="text-amber-700 dark:text-amber-400">Thiếu hồ sơ</strong>
                </span>
              )}
            </>
          )
        }
      />

      <BankStatGrid cols={3}>
        <BankStatCard
          label="Mức độ rủi ro"
          value={!profile ? <SlotValueSkeleton size="lg" /> : state.label}
          hint="Tổng hợp tín hiệu"
          valueClassName={statusTone === 'red' ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}
        />
        <BankStatCard
          label="Tổng cảnh báo"
          value={!profile ? <SlotValueSkeleton size="lg" /> : alertCount}
          hint="Tín hiệu từ dữ liệu được chia sẻ"
        />
        <BankStatCard
          label="Giao dịch bất thường"
          value={!tier2Ready ? <SlotValueSkeleton size="lg" /> : anomalyCount}
          hint="Từ phân tích trust"
          valueClassName={anomalyCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}
        />
      </BankStatGrid>

      <BankToolbarSurface>
        <p className="m-0 shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">Hành động tiếp theo</p>
        <div className="flex w-full flex-wrap items-center justify-end gap-2.5">
          <BankLinkButton to={`/bank/profiles/${ownerId}`}>
            <span>Xem hồ sơ đầy đủ</span>
            <ArrowRight size={13} />
          </BankLinkButton>
          <Link
            to={`/bank/requests?profile=${ownerId}`}
            className="group inline-flex min-h-[40px] items-center justify-between gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 no-underline transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <span>Gửi yêu cầu bổ sung</span>
            <ArrowRight size={13} />
          </Link>
          <Link
            to={`/bank/handle?profile=${ownerId}`}
            className="group inline-flex min-h-[40px] items-center justify-between gap-2 rounded-xl bg-portal-primary px-3.5 py-2 text-xs font-bold text-portal-primary-text no-underline shadow-xs transition-colors hover:bg-portal-primary-hover"
          >
            <span>Trích xuất hồ sơ</span>
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 transition-transform group-hover:translate-x-0.5">
              <ArrowRight size={11} />
            </div>
          </Link>
        </div>
      </BankToolbarSurface>

      {activeIndicators.length > 0 && (
        <BankSurface>
          <BankSection title="Chỉ báo rủi ro từ Hộ chiếu tín dụng" description="Các cờ được lưu trong snapshot hộ chiếu tín dụng.">
            <div className="flex flex-wrap gap-2">
              {activeIndicators.map(([key]) => (
                <BankStatusBadge key={key} tone="red" icon={AlertTriangle}>
                  {RISK_INDICATOR_LABELS[key] || key}
                </BankStatusBadge>
              ))}
            </div>
          </BankSection>
        </BankSurface>
      )}

      <BankTableSurface
        title={!profile ? 'Cảnh báo và bằng chứng đối soát' : `Cảnh báo và bằng chứng đối soát (${alertCount})`}
        subtitle="Nguyên nhân, mức độ và bằng chứng liên quan"
      >
        {!profile ? (
          <div className="overflow-x-auto">
            <table className={bankTableClasses.table}>
              <thead>
                <tr className={bankTableClasses.thead}>
                  <th className="p-4 pl-5">Mức độ</th>
                  <th className="p-4">Cảnh báo</th>
                  <th className="p-4">Chi tiết / Nguyên nhân</th>
                  <th className="p-4 pr-5 text-right">Bằng chứng đối soát</th>
                </tr>
              </thead>
                <SlotTableRowsSkeleton
                  cols={4}
                  rows={3}
                  alignConfig={['left', 'left', 'left', 'right']}
                  className={bankTableClasses.tbody}
                />
              </table>
          </div>
        ) : !profile.risk_alerts?.length ? (
          <div className="p-6">
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={18} />
              Không có cảnh báo cần xử lý.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={bankTableClasses.table}>
              <thead>
                <tr className={bankTableClasses.thead}>
                  <th className="p-4 pl-5">Mức độ</th>
                  <th className="p-4">Cảnh báo</th>
                  <th className="p-4">Chi tiết / Nguyên nhân</th>
                  <th className="p-4 pr-5 text-right">Bằng chứng đối soát</th>
                </tr>
              </thead>
              <tbody className={bankTableClasses.tbody}>
                {profile.risk_alerts.map((alert, index) => (
                  <tr key={`${alert.alert_type}-${index}`} className={bankTableClasses.row}>
                    <td className="p-4 pl-5">
                      <BankStatusBadge
                        tone={alert.severity === 'critical' || alert.severity === 'high' ? 'red' : 'amber'}
                        icon={AlertTriangle}
                      >
                        {alert.severity || 'medium'}
                      </BankStatusBadge>
                    </td>
                    <td className="p-4">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">{alert.title}</div>
                      {alert.reason_code && (
                        <div className="mt-0.5 text-[0.6875rem] font-mono text-slate-500">{alert.reason_code}</div>
                      )}
                    </td>
                    <td className="max-w-md p-4 text-sm text-slate-600 dark:text-slate-400">
                      {alert.detail || 'Chưa có diễn giải bổ sung.'}
                    </td>
                    <td className="p-4 pr-5 text-right text-xs font-semibold text-slate-500">
                      {alert.transaction_id ? `#${alert.transaction_id}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </BankTableSurface>
    </div>
  );
}

function Shared({ allowed, title, empty, children }: { allowed: boolean; title: string; empty: string; children: ReactNode }) {
  return (
    <BankSection title={title}>
      {allowed ? children : (
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <LockKeyhole size={15} />
          {empty}
        </div>
      )}
    </BankSection>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold text-slate-900 dark:text-white">{value}</dd>
    </div>
  );
}


function KeyValue({ data }: { data?: Record<string, unknown> | null }) {
  const skip = new Set(['indicators', 'monthly_breakdown', 'tier_breakdown']);
  const entries = Object.entries(data || {}).filter(
    ([key, value]) => !skip.has(key) && ['string', 'number', 'boolean'].includes(typeof value)
  );
  return entries.length ? (
    <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(([key, value]) => (
        <Item
          key={key}
          label={CONSENT_FIELD_LABELS[key] || key.replaceAll('_', ' ')}
          value={
            typeof value === 'number'
              ? key.includes('vnd') || key.includes('amount') || key.includes('revenue') || key.includes('expense') || key.includes('cash')
                ? fmtVND(value)
                : value.toLocaleString('vi-VN')
              : String(value)
          }
        />
      ))}
    </dl>
  ) : (
    <p className="m-0 text-sm text-slate-500">Chưa có dữ liệu trong nhóm này.</p>
  );
}
