import { useEffect, useMemo, useState, useRef } from 'react';
import { AlertTriangle, FileWarning, Loader2, MessageSquare, Search, Send, Shield } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { fetchCached, getCachedData, invalidateCache } from '../../api/queryCache';
import { ActionItem, EmptyPanel, SectionCard, StatusPill } from '../../components/ui/ProductUI';
import { useProductReveal } from '../../hooks/useProductReveal';
import { useBankOrg } from '../../contexts/BankOrgContext';
import { fmtDate } from '../../utils/format';
import {
  BankComplianceBadge,
  BankHeroHeader,
  BankPill,
  BankPrimaryButton,
  BankSearchInput,
  BankSecondaryButton,
  BankShowcaseBanner,
  BankStatCard,
  BankStatGrid,
  BankTableSurface,
  BankToolbarSurface,
  bankTableClasses,
} from './BankUi';
import { SlotTableRowsSkeleton, SlotValueSkeleton } from '../../components/fintech/BankSkeletons';
import { dedupeProfilesByOwner, profileStatus, type BankProfile } from './shared';

type RequestItem = {
  id: number;
  hkd_user_id: number;
  hkd_name: string;
  hkd_business?: string;
  request_type: string;
  message: string;
  status: string;
  response_message?: string | null;
  responded_at?: string | null;
  created_at: string;
};

type QueueTab = 'all' | 'pending' | 'responded';

const TYPES = [
  { value: 'bank_statement', label: 'Sao kê ngân hàng' },
  { value: 'invoice', label: 'Hóa đơn / chứng từ' },
  { value: 'tax_report', label: 'Báo cáo thuế / S1a' },
  { value: 'explanation', label: 'Giải trình dòng tiền' },
];

const REQUEST_TYPE_LABELS: Record<string, string> = {
  bank_statement: 'Sao kê ngân hàng',
  invoice: 'Hóa đơn / chứng từ',
  tax_report: 'Báo cáo thuế / S1a',
  explanation: 'Giải trình dòng tiền',
};

export default function BankRequestsPage() {
  const { activeOrg, loading: orgLoading } = useBankOrg();
  const [params] = useSearchParams();

  const orgId = activeOrg?.id ?? 'none';
  const initialCachedProfiles = activeOrg?.id ? getCachedData<BankProfile[]>(`bank-profiles:${orgId}`) : undefined;
  const initialCachedRequests = activeOrg?.id ? getCachedData<RequestItem[]>(`bank-requests:${orgId}`) : undefined;
  const hasWarmCache = Boolean(
    initialCachedProfiles && initialCachedProfiles.length > 0 && initialCachedRequests
  );

  const [profiles, setProfiles] = useState<BankProfile[]>(() =>
    initialCachedProfiles ? dedupeProfilesByOwner(initialCachedProfiles) : []
  );
  const [requests, setRequests] = useState<RequestItem[]>(() =>
    initialCachedRequests
      ? (initialCachedRequests.filter(row => row.request_type !== 'appraisal_feedback') as RequestItem[])
      : []
  );
  const [loading, setLoading] = useState(!hasWarmCache);
  const isPageLoading = orgLoading || loading;
  const isRequestsLoading = isPageLoading && requests.length === 0;
  const isProfilesLoading = isPageLoading && profiles.length === 0;
  const activeRequestRef = useRef(0);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [type, setType] = useState(TYPES[0].value);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [queueTab, setQueueTab] = useState<QueueTab>('all');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [reviewBusy, setReviewBusy] = useState<number | null>(null);
  const scope = useProductReveal(!loading);

  const load = async () => {
    const reqId = ++activeRequestRef.current;
    const currentOrgId = activeOrg?.id ?? 'none';
    const cachedP = getCachedData<BankProfile[]>(`bank-profiles:${currentOrgId}`);
    const cachedR = getCachedData<RequestItem[]>(`bank-requests:${currentOrgId}`);
    if (cachedP && cachedR) {
      setProfiles(dedupeProfilesByOwner(cachedP));
      setRequests(cachedR.filter(row => row.request_type !== 'appraisal_feedback') as RequestItem[]);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const [p, r] = await Promise.all([
        fetchCached(`bank-profiles:${currentOrgId}`, () => api.bankProfiles()),
        fetchCached(`bank-requests:${currentOrgId}`, () => api.bankDataRequests()),
      ]);
      if (reqId !== activeRequestRef.current) return;
      const unique = dedupeProfilesByOwner(p);
      setProfiles(unique);
      setRequests(r.filter(row => row.request_type !== 'appraisal_feedback') as RequestItem[]);
      const profileParam = params.get('profile');
      const fromUrl = profileParam !== null ? Number(profileParam) : NaN;
      setSelectedId(current => {
        if (Number.isInteger(fromUrl) && unique.some(item => item.owner.id === fromUrl)) return fromUrl;
        return current ?? unique[0]?.owner.id ?? null;
      });
    } catch (e) {
      if (reqId !== activeRequestRef.current) return;
      setNotice(e instanceof Error ? e.message : 'Không tải được hàng đợi xử lý hồ sơ tín dụng.');
    } finally {
      if (reqId === activeRequestRef.current) {
        setLoading(false);
      }
    }
  };

  const profileFromUrl = params.get('profile');

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when org or deep-linked profile changes
  }, [activeOrg?.id, profileFromUrl]);

  const selected = profiles.find(profile => profile.owner.id === selectedId);
  const pending = requests.filter(row => row.status.toLowerCase() === 'pending').length;
  const responded = requests.filter(row => row.status.toLowerCase() === 'responded').length;
  const missing = profiles.filter(profile => profile.review?.marked_missing_documents).length;
  const flagged = profiles.filter(p => profileStatus(p).label.includes('cảnh báo'));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return requests.filter(row => {
      const matchesQuery = `${row.hkd_name} ${row.hkd_business || ''} ${row.message}`.toLowerCase().includes(q);
      const matchesTab =
        queueTab === 'all' ||
        (queueTab === 'pending' && row.status.toLowerCase() === 'pending') ||
        (queueTab === 'responded' && row.status.toLowerCase() === 'responded');
      return matchesQuery && matchesTab;
    });
  }, [requests, query, queueTab]);

  const priorityTasks = useMemo(() => {
    const items: Array<{ title: string; detail: string; to: string; icon: typeof AlertTriangle; tone: 'warning' | 'danger' | 'neutral' }> = [];
    profiles
      .filter(p => p.review?.marked_missing_documents)
      .slice(0, 3)
      .forEach(p => {
        items.push({
          title: p.owner.business || p.owner.name,
          detail: 'Thiếu hồ sơ: Cần gửi yêu cầu bổ sung',
          to: `/bank/requests?profile=${p.owner.id}`,
          icon: FileWarning,
          tone: 'warning',
        });
      });
    flagged.slice(0, 2).forEach(p => {
      items.push({
        title: p.owner.business || p.owner.name,
        detail: 'Có cảnh báo rủi ro: Cần kiểm tra phân tích',
        to: `/bank/risk/${p.owner.id}`,
        icon: AlertTriangle,
        tone: 'danger',
      });
    });
    return items;
  }, [profiles, flagged]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedId || !message.trim()) return;
    setSubmitting(true);
    try {
      await api.bankRequestData({ hkd_user_id: selectedId, request_type: type, message: message.trim() });
      invalidateCache('bank-requests');
      if (activeOrg?.id) {
        invalidateCache(`bank-requests:${activeOrg.id}`);
      }
      setMessage('');
      setNotice('Đã gửi yêu cầu bổ sung.');
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Không thể gửi yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMissing = async (profile: BankProfile) => {
    setReviewBusy(profile.owner.id);
    try {
      const review = await api.updateBankProfileReview(profile.owner.id, {
        marked_missing_documents: !profile.review?.marked_missing_documents,
        note: profile.review?.note,
      });
      invalidateCache('bank-profiles');
      if (activeOrg?.id) {
        invalidateCache(`bank-profiles:${activeOrg.id}`);
      }
      invalidateCache(`bank-profile:${profile.owner.id}`);
      setProfiles(current =>
        current.map(item => (item.owner.id === profile.owner.id ? { ...item, review: review as BankProfile['review'] } : item))
      );
    } finally {
      setReviewBusy(null);
    }
  };

  return (
    <div ref={scope} className="mx-auto w-full max-w-7xl space-y-6">
      <BankHeroHeader
        eyebrow="Cổng Thẩm Định Ngân Hàng"
        title="Yêu Cầu Bổ Sung"
        titleAccent="Hàng đợi xử lý hồ sơ tín dụng."
        description="Phân loại hồ sơ cần xử lý, đánh dấu thiếu thông tin và gửi yêu cầu có cấu trúc tới HKD."
        badge={<BankComplianceBadge />}
        actions={
          <>
            <BankPill tone="amber">
              {isRequestsLoading ? <SlotValueSkeleton size="sm" className="w-16" /> : `${pending} chờ phản hồi`}
            </BankPill>
            <BankPill tone="red">
              {isProfilesLoading ? <SlotValueSkeleton size="sm" className="w-14" /> : `${missing} thiếu hồ sơ`}
            </BankPill>
          </>
        }
      />

      {notice && (
        <div className="rounded-xl border border-portal-border-strong bg-portal-light p-3 text-sm font-semibold text-portal-text">
          {notice}
        </div>
      )}

      <BankShowcaseBanner
        icon={MessageSquare}
        label="Hàng đợi yêu cầu"
        title={isRequestsLoading ? <SlotValueSkeleton size="md" className="w-56 mt-1" /> : `${requests.length} yêu cầu bổ sung chứng từ`}
        stats={
          <>
            <span className="text-slate-600 dark:text-slate-400">
              <strong className="text-amber-700 dark:text-amber-400">
                {isRequestsLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : pending}
              </strong> chờ HKD
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              <strong className="text-emerald-700 dark:text-emerald-400">
                {isRequestsLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : responded}
              </strong> đã phản hồi
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              <strong>{isProfilesLoading ? <SlotValueSkeleton size="sm" className="w-6 inline-block" /> : profiles.length}</strong> hồ sơ khả dụng
            </span>
          </>
        }
      />

      <BankStatGrid cols={3}>
        <BankStatCard
          label="Chờ phản hồi"
          value={isRequestsLoading ? <SlotValueSkeleton size="lg" /> : pending}
          hint="Yêu cầu đang chờ HKD"
          valueClassName={pending > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-slate-100'}
        />
        <BankStatCard
          label="Đã phản hồi"
          value={isRequestsLoading ? <SlotValueSkeleton size="lg" /> : responded}
          hint="HKD đã cung cấp thông tin"
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <BankStatCard
          label="Thiếu hồ sơ"
          value={isProfilesLoading ? <SlotValueSkeleton size="lg" /> : missing}
          hint="Cần hoàn thiện trước thẩm định"
          valueClassName={missing > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}
        />
      </BankStatGrid>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <SectionCard title="Tạo yêu cầu mới" description="Chọn hồ sơ, loại yêu cầu và nội dung gửi tới hộ kinh doanh.">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-muted">Hồ sơ cần xử lý</label>
                <select
                  value={selectedId || ''}
                  onChange={event => setSelectedId(Number(event.target.value))}
                  disabled={loading || !profiles.length}
                  className="w-full rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm outline-none focus:border-portal-ring focus:ring-3 focus:ring-portal-ring/15 disabled:opacity-60"
                >
                  {loading && !profiles.length ? (
                    <option value="">Đang tải danh sách hồ sơ...</option>
                  ) : !profiles.length ? (
                    <option value="">Chưa có hồ sơ được chia sẻ</option>
                  ) : (
                    profiles.map(profile => (
                      <option key={profile.owner.id} value={profile.owner.id}>
                        {profile.owner.business || profile.owner.name}
                        {profile.review?.marked_missing_documents ? ' · Thiếu hồ sơ' : ''}
                      </option>
                    ))
                  )}
                </select>
                {selected && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/bank/profiles/${selected.owner.id}`} className="text-xs font-bold text-portal-text no-underline">
                      Mở chi tiết hồ sơ →
                    </Link>
                    <BankSecondaryButton type="button" disabled={reviewBusy === selected.owner.id} onClick={() => toggleMissing(selected)}>
                      <FileWarning size={13} />
                      {selected.review?.marked_missing_documents ? 'Bỏ nhãn Thiếu hồ sơ' : 'Gắn nhãn Thiếu hồ sơ'}
                    </BankSecondaryButton>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-muted">Loại yêu cầu</label>
                <select
                  value={type}
                  onChange={event => setType(event.target.value)}
                  disabled={loading || !profiles.length}
                  className="w-full rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm outline-none focus:border-portal-ring focus:ring-3 focus:ring-portal-ring/15 disabled:opacity-60"
                >
                  {TYPES.map(item => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted">Nội dung gửi HKD</label>
              <textarea
                value={message}
                onChange={event => setMessage(event.target.value)}
                rows={3}
                required
                disabled={loading || !profiles.length}
                placeholder="Nêu rõ chứng từ hoặc thông tin cần bổ sung…"
                className="mt-2 w-full rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm outline-none focus:border-portal-ring focus:ring-3 focus:ring-portal-ring/15 disabled:opacity-60"
              />
            </div>
            <BankPrimaryButton disabled={submitting || !message.trim() || loading || !profiles.length}>
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              Gửi yêu cầu bổ sung
            </BankPrimaryButton>
          </form>
        </SectionCard>

        <SectionCard title="Hồ sơ cần ưu tiên" description={priorityTasks.length ? 'Gợi ý từ nhãn thiếu hồ sơ và cảnh báo rủi ro' : 'Không có hồ sơ cần ưu tiên'}>
          <div className="space-y-2">
            {loading && !profiles.length ? (
              <div className="space-y-2">
                <div className="h-12 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-12 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
              </div>
            ) : priorityTasks.length ? (
              priorityTasks.map(item => <ActionItem key={item.to} {...item} />)
            ) : (
              <div className="flex items-center gap-3 rounded-xl bg-success-light p-4 text-sm text-success">
                <Shield size={18} />
                Mọi hồ sơ đang ở trạng thái bình thường.
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      <BankToolbarSurface>
        <div className="relative w-full flex-1 md:max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <BankSearchInput value={query} onChange={setQuery} placeholder="Tìm hồ sơ hoặc nội dung…" />
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'pending', 'responded'] as QueueTab[]).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setQueueTab(tab)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                queueTab === tab
                  ? 'bg-portal-primary text-portal-primary-text'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab === 'all' ? 'Tất cả' : tab === 'pending' ? 'Chờ HKD' : 'Đã phản hồi'}
            </button>
          ))}
        </div>
      </BankToolbarSurface>

      <BankTableSurface title={`Hàng đợi xử lý hồ sơ tín dụng (${isRequestsLoading ? '...' : filtered.length})`} subtitle="Theo dõi yêu cầu mới và phản hồi từ HKD">
        {!isRequestsLoading && !filtered.length ? (
          <div className="p-6">
            <EmptyPanel title="Không có yêu cầu phù hợp" description={!profiles.length ? 'Cần ủy quyền dữ liệu còn hiệu lực trước khi lập yêu cầu bổ sung.' : 'Điều chỉnh bộ lọc hoặc tạo yêu cầu mới.'} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={bankTableClasses.table}>
              <thead>
                <tr className={bankTableClasses.thead}>
                  <th className="p-4 pl-5">Hộ kinh doanh</th>
                  <th className="p-4">Loại</th>
                  <th className="p-4">Nội dung</th>
                  <th className="p-4 text-center">Trạng thái</th>
                  <th className="p-4 pr-5 text-right">Ngày tạo</th>
                </tr>
              </thead>
              {isRequestsLoading ? (
                <SlotTableRowsSkeleton
                  cols={5}
                  rows={3}
                  alignConfig={['left', 'left', 'left', 'center', 'right']}
                  className={bankTableClasses.tbody}
                />
              ) : (
                <tbody className={bankTableClasses.tbody}>
                  {filtered.map(row => {
                    const isResponded = row.status.toLowerCase() === 'responded';
                    return (
                      <tr key={row.id} className={bankTableClasses.row}>
                        <td className="p-4 pl-5">
                          <Link
                            to={`/bank/profiles/${row.hkd_user_id}`}
                            className="text-xs font-bold text-ink no-underline hover:text-portal-text sm:text-sm"
                          >
                            {row.hkd_name}
                          </Link>
                          {row.hkd_business && <div className="text-[0.6875rem] text-muted">{row.hkd_business}</div>}
                        </td>
                        <td className="p-4 text-xs font-medium text-muted">
                          {REQUEST_TYPE_LABELS[row.request_type] || row.request_type}
                        </td>
                        <td className="max-w-xs p-4">
                          <p className="m-0 text-sm text-muted">{row.message}</p>
                          {isResponded && row.response_message && (
                            <p className="mt-1.5 mb-0 rounded-lg bg-success-light px-2 py-1 text-xs text-success">
                              Phản hồi: {row.response_message}
                            </p>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          <StatusPill tone={isResponded ? 'success' : 'warning'}>{isResponded ? 'Đã phản hồi' : 'Chờ HKD'}</StatusPill>
                        </td>
                        <td className="p-4 pr-5 text-right text-xs text-muted">{fmtDate(row.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              )}
            </table>
          </div>
        )}
      </BankTableSurface>
    </div>
  );
}
