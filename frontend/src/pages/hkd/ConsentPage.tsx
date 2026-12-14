import { useEffect, useMemo, useState, Fragment, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Share2, Ban, ShieldCheck, Building2,
  ChevronDown, ChevronUp, MessageSquare, Search,
  Award, Activity, Layers, TrendingUp, FileSpreadsheet, FileCheck,
  X, Copy, Check, Clock, Lock, CheckCircle2, AlertCircle, AlertTriangle
} from 'lucide-react';
import { api, type ConsentPartner } from '../../api/client';
import { fetchCached, getCachedData, invalidateCache } from '../../api/queryCache';
import Pagination from '../../components/ui/Pagination';
import { fmtDate, fmtDaysLeft } from '../../utils/format';
import {
  CONSENT_FIELD_LABELS,
  TAX_AUTHORITY_SCOPES,
  CONSENT_STATUS_TABS,
  getPartnerBrandMeta,
  formatConsentRefId,
} from '../../constants/labels';
import { FINANCE_BANK_PRESET, type FinanceShareSource } from '../../constants/consent';
import { financeShareSourceLabel } from '../../utils/consentShare';
import { PageHeader } from '../../components/ui/ProductUI';
import { LEGAL_REFS } from '../../constants/legal';

interface ConsentFeedbackItem {
  id: number;
  message: string;
  status: string;
  created_at: string;
  bank_org_name?: string | null;
}

interface Consent {
  id: number;
  recipient_id: number;
  recipient_email?: string;
  recipient_name?: string;
  bank_org_id?: number | null;
  bank_org_name?: string | null;
  bank_org_code?: string | null;
  shared_fields: Record<string, boolean>;
  status: string;
  created_at: string;
  expires_at?: string;
  audit_hash?: string;
  feedback_items?: ConsentFeedbackItem[];
  feedback_count?: number;
}

type StatusFilter = 'all' | 'ACTIVE' | 'EXPIRED' | 'REVOKED';

const EXPIRY_OPTIONS = [
  { days: 30, label: '30 ngày' },
  { days: 90, label: '90 ngày (Khuyến nghị)' },
  { days: LEGAL_REFS.OPEN_API_EXPIRY_DAYS, label: `${LEGAL_REFS.OPEN_API_EXPIRY_DAYS} ngày (Tối đa theo ${LEGAL_REFS.OPEN_API_TECHNICAL})` },
];

const DEFAULT_FIELDS: Record<string, boolean> = {
  passport: false,
  health_score: false,
  trust_score: false,
  cash_flow: false,
  s1a: false,
  s2a: false,
  tax_readiness: false,
};

function statusBadge(status: string) {
  const s = status.toUpperCase();
  if (s === 'ACTIVE') {
    return {
      label: 'Đang hiệu lực',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (s === 'EXPIRED') {
    return {
      label: 'Hết hạn',
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    };
  }
  return {
    label: 'Đã thu hồi',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  };
}

const SCOPE_CONFIG = [
  {
    key: 'passport',
    label: 'Hộ chiếu tín dụng',
    desc: 'Điểm số tín nhiệm, hạn mức an toàn và xếp hạng tín dụng tổng hợp',
    icon: Award,
  },
  {
    key: 'health_score',
    label: 'Sức khỏe tài chính',
    desc: '5 trụ cột chỉ báo cốt lõi và biểu đồ Radar Scorecard',
    icon: Activity,
  },
  {
    key: 'trust_score',
    label: 'Độ tin cậy dữ liệu',
    desc: 'Phân tầng nguồn gốc cấp 1, 2, 3 và bằng chứng chuỗi băm SHA-256',
    icon: Layers,
  },
  {
    key: 'cash_flow',
    label: 'Dòng tiền & Dự báo',
    desc: 'Lịch sử dòng tiền 12 tháng, thặng dư và mô phỏng sức chịu đựng',
    icon: TrendingUp,
  },
  {
    key: 's1a',
    label: 'Sổ kế toán S1a-HKD',
    desc: `Sổ chi tiết doanh thu theo quy định ${LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR}`,
    icon: FileSpreadsheet,
  },
  {
    key: 's2a',
    label: 'Sổ kế toán S2a-HKD',
    desc: 'Sổ chi tiết thuế GTGT & TNCN theo nhóm ngành kinh doanh',
    icon: FileSpreadsheet,
  },
  {
    key: 'tax_readiness',
    label: 'Sẵn sàng quyết toán thuế',
    desc: 'Chỉ số tuân thủ thuế và đối soát hóa đơn điện tử',
    icon: FileCheck,
  },
];

export default function ConsentPage() {
  const [searchParams] = useSearchParams();
  const financePreset = searchParams.get('preset') === 'finance';
  const shareFrom = (searchParams.get('from') || 'dashboard') as FinanceShareSource;

  const [consents, setConsents] = useState<Consent[]>(() => getCachedData('consents') || []);
  const [partners, setPartners] = useState<ConsentPartner[]>(() => getCachedData('consent-partners') || []);
  const hasWarmCache = Boolean(getCachedData('consents') && getCachedData('consent-partners'));
  const [loading, setLoading] = useState(!hasWarmCache);
  const [sharing, setSharing] = useState(false);
  const [selectedPartnerKey, setSelectedPartnerKey] = useState('');
  const [expiresDays, setExpiresDays] = useState(90);
  const [fields, setFields] = useState(DEFAULT_FIELDS);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [revokingLoading, setRevokingLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [copiedHashId, setCopiedHashId] = useState<number | null>(null);
  const activeRequestRef = useRef(0);

  const load = useCallback(() => {
    const reqId = ++activeRequestRef.current;
    if (!hasWarmCache) setLoading(true);
    Promise.all([
      fetchCached('consents', () => api.listConsents()),
      fetchCached('consent-partners', () => api.consentPartners()),
    ])
      .then(([data, partnerList]) => {
        if (reqId !== activeRequestRef.current) return;
        setConsents(data as Consent[]);
        if (partnerList && partnerList.length) setPartners(partnerList);
      })
      .catch((err) => {
        if (reqId !== activeRequestRef.current) return;
        setMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Không thể tải danh sách ủy quyền/đối tác.',
        });
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) setLoading(false);
      });
  }, [hasWarmCache]);

  useEffect(() => {
    load();
  }, [load]);

  // Áp dụng Preset khi chuyển đối tác hoặc chọn từ URL
  const selectedPartner = useMemo(
    () => partners.find((p) => `${p.type}:${p.id ?? p.contact_email}` === selectedPartnerKey) ?? null,
    [partners, selectedPartnerKey],
  );

  const handleSelectPartner = (key: string, partner: ConsentPartner) => {
    setSelectedPartnerKey(key);
    if (partner.type === 'tax') {
      // Cơ quan Thuế: Áp dụng nghiêm ngặt Least Privilege (s1a, s2a, tax_readiness)
      const taxFields = Object.fromEntries(
        SCOPE_CONFIG.map((k) => [k.key, (TAX_AUTHORITY_SCOPES as readonly string[]).includes(k.key)]),
      );
      setFields(taxFields);
      setMessage({
        type: 'success',
        text: `Đã áp dụng gói dữ liệu Cơ quan Thuế (Nguyên tắc tối thiểu hóa dữ liệu - ${LEGAL_REFS.DATA_PROTECTION}).`,
      });
    } else {
      // Ngân hàng: Áp dụng Finance Bank Preset
      setFields({ ...FINANCE_BANK_PRESET });
    }
  };

  useEffect(() => {
    if (!financePreset || !partners.length) return;
    setFields({ ...FINANCE_BANK_PRESET });
    const firstBank = partners.find((p) => p.type === 'bank');
    if (firstBank) {
      setSelectedPartnerKey(`${firstBank.type}:${firstBank.id ?? firstBank.contact_email}`);
    }
    setMessage({
      type: 'success',
      text: `Gói Tài chính từ ${financeShareSourceLabel(shareFrom)} - chọn ngân hàng và xác nhận quyền chia sẻ.`,
    });
  }, [financePreset, partners, shareFrom]);

  // Đóng modal khi nhấn phím Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && revokingId !== null && !revokingLoading) {
        setRevokingId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [revokingId, revokingLoading]);

  const targetConsent = useMemo(() => {
    if (!revokingId) return null;
    return consents.find((c) => c.id === revokingId) ?? null;
  }, [consents, revokingId]);

  // KPI Metrics Calculation
  const metrics = useMemo(() => {
    const total = consents.length;
    let active = 0;
    let expiringSoon = 0;
    let revokedOrExpired = 0;
    const now = Date.now();

    for (const c of consents) {
      const st = (c.status || '').toUpperCase();
      if (st === 'ACTIVE') {
        active++;
        if (c.expires_at) {
          const expTime = new Date(c.expires_at).getTime();
          const diffDays = Math.ceil((expTime - now) / (1000 * 60 * 60 * 24));
          if (diffDays > 0 && diffDays <= 14) {
            expiringSoon++;
          }
        }
      } else if (st === 'EXPIRED' || st === 'REVOKED') {
        revokedOrExpired++;
      }
    }

    return { total, active, expiringSoon, revokedOrExpired };
  }, [consents]);

  const filteredConsents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return consents.filter((c) => {
      const st = (c.status || '').toUpperCase();
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      const name = (c.bank_org_name || c.recipient_name || c.recipient_email || '').toLowerCase();
      const code = (c.bank_org_code || '').toLowerCase();
      const refId = formatConsentRefId(c.id, c.bank_org_code || c.bank_org_name).toLowerCase();
      return name.includes(q) || code.includes(q) || refId.includes(q);
    });
  }, [consents, statusFilter, search]);

  const paginatedConsents = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredConsents.slice(start, start + pageSize);
  }, [filteredConsents, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search, pageSize]);

  const selectedCount = Object.values(fields).filter(Boolean).length;

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartner) {
      setMessage({ type: 'error', text: 'Vui lòng chọn đối tác nhận quyền chia sẻ.' });
      return;
    }
    if (selectedCount === 0) {
      setMessage({ type: 'error', text: 'Vui lòng chọn ít nhất 1 mục dữ liệu chia sẻ.' });
      return;
    }
    setSharing(true);
    setMessage(null);
    const payload =
      selectedPartner.type === 'bank' && selectedPartner.id
        ? { bank_org_id: selectedPartner.id, shared_fields: fields, expires_days: expiresDays }
        : { recipient_email: selectedPartner.contact_email, shared_fields: fields, expires_days: expiresDays };
    try {
      const res = (await api.shareConsent(payload)) as {
        recipient?: string;
        bank_org_name?: string;
        updated?: boolean;
      };
      invalidateCache('consents');
      const target = res.bank_org_name || res.recipient || selectedPartner.name;
      setMessage({
        type: 'success',
        text: res.updated ? `Đã cập nhật quyền chia sẻ cho ${target}.` : `Đã cấp quyền chia sẻ cho ${target}.`,
      });
      load();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Chia sẻ thất bại' });
    } finally {
      setSharing(false);
    }
  };

  const confirmRevoke = async () => {
    if (!revokingId) return;
    setRevokingLoading(true);
    try {
      await api.revokeConsent(revokingId);
      invalidateCache('consents');
      setMessage({ type: 'success', text: 'Đã thu hồi quyền truy cập thành công.' });
      setRevokingId(null);
      load();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Thu hồi thất bại' });
    } finally {
      setRevokingLoading(false);
    }
  };

  const copyProofHash = (c: Consent) => {
    const hash = c.audit_hash ? (c.audit_hash.startsWith('sha256:') ? c.audit_hash : `sha256:${c.audit_hash}`) : `#CNS-${c.id}`;
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(hash)
        .then(() => {
          setCopiedHashId(c.id);
          setTimeout(() => setCopiedHashId(null), 2000);
        })
        .catch(() => {});
    }
  };

  return (
    <main id="main-content" className="space-y-6 max-w-7xl mx-auto w-full">
      {/* 1. Page Header với căn cứ pháp lý */}
      <PageHeader
        title="Chia sẻ dữ liệu"
        eyebrow={`${LEGAL_REFS.DATA_PROTECTION} • Quyền thu hồi truy cập tức thì`}
      />

      {/* 2. Thông báo thao tác */}
      {message && (
        <div
          role="status"
          className={`p-3.5 rounded-xl text-sm border flex items-center justify-between gap-2 animate-in fade-in duration-150 ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 text-red-900 border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle size={16} className="text-red-600 dark:text-red-400 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer border-none bg-transparent p-1"
            aria-label="Đóng thông báo"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 3. KPI Summary Strip (4 cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tổng số ủy quyền</span>
            <Lock size={14} className="text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-slate-100 font-display">
            {metrics.total}
          </div>
          <p className="text-xs text-slate-500 mt-1 m-0">Toàn bộ lịch sử chia sẻ</p>
        </div>

        <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Đang hiệu lực</span>
            <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-display">
            {metrics.active}
          </div>
          <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-1 m-0">Kết nối Open API khả dụng</p>
        </div>

        <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">Sắp hết hạn</span>
            <Clock size={14} className="text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-700 dark:text-amber-400 font-display">
            {metrics.expiringSoon}
          </div>
          <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-1 m-0">Hết hạn trong 14 ngày tới</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Đã thu hồi / Hết hạn</span>
            <Ban size={14} className="text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-700 dark:text-slate-300 font-display">
            {metrics.revokedOrExpired}
          </div>
          <p className="text-xs text-slate-500 mt-1 m-0">Đã ngắt quyền truy cập</p>
        </div>
      </div>

      {/* 4. Interactive Consent Builder (2 Cột Responsive) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2 [text-wrap:balance]">
            <Share2 size={18} className="text-emerald-600 dark:text-emerald-400" />
            Cấp quyền chia sẻ mới
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            Open Banking mTLS
          </span>
        </div>

        <form onSubmit={handleShare} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cột trái: Đối tác & Thời hạn (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                1. Chọn đối tác nhận dữ liệu
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {partners.map((p) => {
                  const key = `${p.type}:${p.id ?? p.contact_email}`;
                  const selected = selectedPartnerKey === key;
                  const brand = getPartnerBrandMeta(p.name, p.type);
                  return (
                    <button
                      key={key}
                      type="button"
                      data-testid={
                        brand.shortName.toLowerCase().includes('vcb') ||
                        /vietcombank/i.test(p.name)
                          ? 'consent-partner-vcb'
                          : undefined
                      }
                      onClick={() => handleSelectPartner(key, p)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer relative ${
                        selected
                          ? `border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 ring-2 ring-emerald-500/30 ${brand.accentBorderClass}`
                          : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/50 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`text-2xs font-extrabold uppercase px-1.5 py-0.5 rounded-md border ${brand.badgeClass}`}
                        >
                          {brand.shortName}
                        </span>
                        {selected ? (
                          <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Building2 size={15} className="text-slate-400" />
                        )}
                      </div>
                      <span className="block text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {p.name}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {brand.typeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                2. Thời hạn ủy quyền truy vấn
              </label>
              <div className="grid grid-cols-1 gap-2">
                {EXPIRY_OPTIONS.map((o) => {
                  const isChecked = expiresDays === o.days;
                  return (
                    <label
                      key={o.days}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors text-xs ${
                        isChecked
                          ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="expiry_days"
                          value={o.days}
                          checked={isChecked}
                          onChange={() => setExpiresDays(o.days)}
                          className="accent-emerald-600"
                        />
                        <span>{o.label}</span>
                      </div>
                      {o.days === 90 && (
                        <span className="text-2xs font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                          Khuyên dùng
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              <p className="text-2xs text-slate-500 dark:text-slate-400 mt-1.5 m-0">
                Tuân thủ Điều 6 & 11 {LEGAL_REFS.OPEN_API_TECHNICAL}: Thời hạn ủy quyền tối đa không vượt quá 180 ngày.
              </p>
            </div>
          </div>

          {/* Cột phải: Phạm vi dữ liệu & Tóm tắt ký số (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                3. Phạm vi dữ liệu chia sẻ ({selectedCount}/7 chỉ báo)
              </label>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFields({ ...FINANCE_BANK_PRESET })}
                  className="px-2 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 font-semibold border border-teal-200 dark:border-teal-800 cursor-pointer transition-colors"
                >
                  Gói Ngân Hàng
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFields(
                      Object.fromEntries(
                        SCOPE_CONFIG.map((k) => [k.key, (TAX_AUTHORITY_SCOPES as readonly string[]).includes(k.key)]),
                      ),
                    )
                  }
                  className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-800 cursor-pointer transition-colors"
                >
                  Gói Cơ Quan Thuế
                </button>
                <button
                  type="button"
                  onClick={() => setFields(Object.fromEntries(SCOPE_CONFIG.map((k) => [k.key, true])))}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
                >
                  Chọn tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setFields(Object.fromEntries(SCOPE_CONFIG.map((k) => [k.key, false])))}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400 font-medium border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {/* Cảnh báo Least Privilege nếu chọn Cơ quan Thuế */}
            {selectedPartner?.type === 'tax' && (
              <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold">Thiết lập sẵn: Quyền tối thiểu (Least Privilege) · Nguyên tắc thu thập tối thiểu ({LEGAL_REFS.DATA_PROTECTION}):</span>
                  <p className="m-0 leading-relaxed text-amber-800 dark:text-amber-300">
                    Cơ quan Thuế chỉ yêu cầu dữ liệu kế toán và nghĩa vụ thuế (S1a, S2a, Sẵn sàng quyết toán thuế). Hộ chiếu tín dụng và Radar FHS được bảo lưu bí mật tài chính.
                  </p>
                </div>
              </div>
            )}

            {/* Danh sách 7 trường dữ liệu */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SCOPE_CONFIG.map((cfg) => {
                const checked = Boolean(fields[cfg.key]);
                return (
                  <label
                    key={cfg.key}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors text-xs ${
                      checked
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900 opacity-80'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setFields((f) => ({ ...f, [cfg.key]: !f[cfg.key] }))}
                      className="accent-emerald-600 mt-0.5"
                    />
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                        <cfg.icon
                          size={14}
                          className={checked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}
                        />
                        <span>{cfg.label}</span>
                      </div>
                      <p className="text-2xs text-slate-500 dark:text-slate-400 m-0 leading-snug line-clamp-2">
                        {cfg.desc}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Khung tóm tắt và nút cấp quyền ký số */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-600 dark:text-slate-300 gap-2">
                <div>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Đối tác: </span>
                  <strong className="text-slate-900 dark:text-slate-100">
                    {selectedPartner ? selectedPartner.name : 'Chưa chọn đối tác'}
                  </strong>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Thời hạn: </span>
                  <strong className="text-slate-900 dark:text-slate-100">{expiresDays} ngày</strong>
                </div>
                <div>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">Chỉ báo: </span>
                  <strong className="text-emerald-600 dark:text-emerald-400">{selectedCount}/7 danh mục</strong>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div className="text-2xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Ký số ủy quyền tức thì · Có quyền rút lại bất kỳ lúc nào</span>
                </div>
                <button
                  type="submit"
                  data-testid="consent-sign"
                  disabled={sharing || !selectedPartner || selectedCount === 0}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white text-sm font-bold rounded-xl border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs min-h-[44px]"
                >
                  <ShieldCheck size={16} />
                  <span>{sharing ? 'Đang xác thực & gửi…' : 'Ký số & Cấp quyền chia sẻ'}</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* 5. Danh mục ủy quyền & Bảng quản trị */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        {/* Header bảng: Tìm kiếm & Bộ lọc Tab */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">
                Danh mục ủy quyền dữ liệu
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                {metrics.active} đang hoạt động · {consents.length} tổng cộng
              </p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Tìm ngân hàng, CQT, mã ủy quyền..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Tab filters có counter badge */}
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Bộ lọc trạng thái">
            {CONSENT_STATUS_TABS.map(({ key, label }) => {
              const isSelected = statusFilter === key;
              const count =
                key === 'all'
                  ? consents.length
                  : consents.filter((c) => (c.status || '').toUpperCase() === key).length;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border inline-flex items-center gap-1.5 transition-colors ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-2xs ${
                      isSelected
                        ? 'bg-emerald-800/80 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Trạng thái nội dung: Loading Skeleton vs Empty vs Table */}
        {loading ? (
          <div className="p-6 space-y-3" aria-busy="true" aria-label="Đang tải danh sách ủy quyền">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800"
              >
                <div className="space-y-2">
                  <div className="skeleton h-4 w-48 rounded" />
                  <div className="skeleton h-3 w-32 rounded" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="skeleton h-6 w-24 rounded-full" />
                  <div className="skeleton h-8 w-16 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredConsents.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Lock size={28} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 m-0">
              Không tìm thấy ủy quyền nào phù hợp bộ lọc.
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 m-0">
              Hãy thử tìm kiếm với từ khóa khác hoặc chọn xem Tất cả trạng thái.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="px-4 py-3.5 font-bold">Đối tác nhận dữ liệu</th>
                    <th className="px-4 py-3.5 font-bold hidden md:table-cell">Phạm vi chia sẻ</th>
                    <th className="px-4 py-3.5 font-bold">Trạng thái</th>
                    <th className="px-4 py-3.5 font-bold hidden sm:table-cell">Thời hạn</th>
                    <th className="px-4 py-3.5 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedConsents.map((c) => {
                    const st = statusBadge(c.status);
                    const isActive = (c.status || '').toUpperCase() === 'ACTIVE';
                    const sharedKeys = Object.entries(c.shared_fields || {})
                      .filter(([, v]) => v)
                      .map(([k]) => k);
                    const expanded = expandedId === c.id;
                    const partnerName = c.bank_org_name || c.recipient_name || c.recipient_email || 'Đối tác';
                    const brand = getPartnerBrandMeta(partnerName, c.bank_org_id ? 'bank' : 'other');
                    const refId = formatConsentRefId(c.id, c.bank_org_code || c.bank_org_name);
                    const hash = c.audit_hash ? (c.audit_hash.startsWith('sha256:') ? c.audit_hash : `sha256:${c.audit_hash}`) : `#CNS-${c.id}`;
                    const isCopied = copiedHashId === c.id;

                    return (
                      <Fragment key={c.id}>
                        <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`text-2xs font-extrabold uppercase px-1.5 py-0.5 rounded-md border shrink-0 ${brand.badgeClass}`}
                              >
                                {brand.shortName}
                              </span>
                              <div>
                                <p className="font-bold text-slate-900 dark:text-slate-100 m-0 line-clamp-1">
                                  {partnerName}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  <span>Cấp {fmtDate(c.created_at)}</span>
                                  <span>•</span>
                                  <span className="font-mono text-2xs">{refId}</span>
                                </div>
                                {(c.feedback_count ?? 0) > 0 && (
                                  <span className="inline-flex items-center gap-1 text-xs text-teal-700 dark:text-teal-400 mt-1 font-semibold">
                                    <MessageSquare size={12} /> {c.feedback_count} phản hồi
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 hidden md:table-cell">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                {sharedKeys.length}/7 mục
                              </span>
                              <span className="text-2xs text-slate-400 dark:text-slate-500">
                                ({sharedKeys.slice(0, 2).map((k) => CONSENT_FIELD_LABELS[k] || k).join(', ')}
                                {sharedKeys.length > 2 ? '...' : ''})
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.cls}`}
                            >
                              {st.label}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 hidden sm:table-cell text-xs text-slate-600 dark:text-slate-400">
                            {c.expires_at ? (
                              <div>
                                <span className="font-medium">{fmtDaysLeft(c.expires_at)}</span>
                                <span className="block text-2xs text-slate-400">{fmtDate(c.expires_at)}</span>
                              </div>
                            ) : (
                              '-'
                            )}
                          </td>

                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setExpandedId(expanded ? null : c.id)}
                                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                                aria-label={expanded ? 'Thu gọn chi tiết' : 'Mở rộng chi tiết'}
                                title="Xem chứng thực băm & chi tiết dữ liệu"
                              >
                                {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                              </button>
                              {isActive && (
                                <button
                                  type="button"
                                  onClick={() => setRevokingId(c.id)}
                                  data-testid="consent-revoke"
                                  className="p-2 rounded-lg text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer bg-white dark:bg-slate-900 transition-colors shadow-2xs"
                                  aria-label={`Thu hồi quyền truy cập của ${partnerName}`}
                                  title="Thu hồi quyền truy cập tức thì"
                                >
                                  <Ban size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Dòng mở rộng (Expanded Row): Chứng thực SHA-256 + Pills + Phản hồi */}
                        {expanded && (
                          <tr className="bg-slate-50/70 dark:bg-slate-800/30">
                            <td colSpan={5} className="px-5 py-4 border-t border-slate-100 dark:border-slate-800/80">
                              <div className="space-y-3.5 max-w-4xl">
                                {/* Proof audit banner */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                                  <div className="space-y-0.5">
                                    <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                      Bằng chứng chứng thực băm (Audit Trail Proof)
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-slate-700 dark:text-slate-300 font-bold">
                                        {hash}
                                      </span>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => copyProofHash(c)}
                                    className="inline-flex items-center justify-center min-w-[125px] gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer font-medium transition-colors self-start sm:self-auto"
                                    title="Sao chép mã chuỗi băm chứng thực"
                                  >
                                    {isCopied ? (
                                      <>
                                        <Check size={13} className="text-emerald-600 dark:text-emerald-400" />
                                        <span className="text-emerald-700 dark:text-emerald-300">Đã chép!</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy size={13} />
                                        <span>Sao chép băm</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {/* Chi tiết danh sách trường dữ liệu */}
                                <div>
                                  <span className="block text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                                    Các chỉ báo được ủy quyền truy cập:
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {sharedKeys.map((k) => (
                                      <span
                                        key={k}
                                        className="text-xs px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold inline-flex items-center gap-1 shadow-2xs"
                                      >
                                        <CheckCircle2 size={12} className="text-emerald-600 dark:text-emerald-400" />
                                        <span>{CONSENT_FIELD_LABELS[k] || k}</span>
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                {/* Phản hồi từ đối tác nếu có */}
                                {(c.feedback_items?.length ?? 0) > 0 ? (
                                  <div className="space-y-2 pt-1">
                                    <span className="block text-2xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                                      Nhận xét & Phản hồi thẩm định từ đối tác:
                                    </span>
                                    {c.feedback_items!.map((fb) => (
                                      <div
                                        key={fb.id}
                                        className="p-3 rounded-xl bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-sm"
                                      >
                                        <p className="text-xs font-semibold text-teal-900 dark:text-teal-300 m-0 mb-1">
                                          {fb.bank_org_name || partnerName} · {fmtDate(fb.created_at)}
                                        </p>
                                        <p className="text-sm text-slate-800 dark:text-slate-200 m-0 whitespace-pre-wrap">
                                          {fb.message}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-xs text-slate-400 dark:text-slate-500 m-0 pt-1">
                                    Chưa có phản hồi thẩm định từ phía đối tác.
                                  </p>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Phân trang */}
            <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800">
              <Pagination
                page={page}
                pageSize={pageSize}
                totalItems={filteredConsents.length}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[5, 10, 20]}
                itemLabel="ủy quyền"
              />
            </div>
          </>
        )}
      </section>

      {/* 6. Modal xác nhận thu hồi quyền chia sẻ (Instant Revocation Modal) */}
      {revokingId !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-modal-title"
          onClick={() => !revokingLoading && setRevokingId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800/90 rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-7 overflow-hidden animate-in zoom-in-95 duration-150"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => !revokingLoading && setRevokingId(null)}
              aria-label="Đóng cửa sổ"
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border-none bg-transparent"
            >
              <X size={18} />
            </button>

            {/* Warning Icon Badge */}
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 flex items-center justify-center mx-auto mb-3.5 shadow-xs">
              <Ban size={22} />
            </div>

            {/* Modal Title */}
            <h3
              id="revoke-modal-title"
              className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 m-0 text-center tracking-tight"
            >
              Thu Hồi Quyền Truy Cập?
            </h3>

            {/* Target Consent Context Box */}
            {targetConsent && (
              <div className="my-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Đối tác bị thu hồi:</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {targetConsent.bank_org_name || targetConsent.recipient_name || targetConsent.recipient_email}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Thời hạn còn lại:</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    {targetConsent.expires_at ? fmtDaysLeft(targetConsent.expires_at) : '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Phạm vi đang chia sẻ:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {Object.values(targetConsent.shared_fields || {}).filter(Boolean).length}/7 chỉ báo
                  </span>
                </div>
              </div>
            )}

            {/* Description & Impact Warning */}
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 text-center leading-relaxed m-0 mb-3">
              Sau khi thu hồi, đối tác sẽ ngay lập tức bị ngắt kết nối Open API và không còn quyền truy vấn dữ liệu tài chính theo {LEGAL_REFS.DATA_PROTECTION}.
            </p>

            <div className="mb-5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs leading-relaxed text-left">
              <strong>Lưu ý quan trọng:</strong> Nếu hồ sơ vay vốn của bạn đang được ngân hàng thẩm định, việc thu hồi quyền truy cập sẽ <strong>tạm ngưng quá trình xét duyệt</strong> ngay lập tức.
            </div>

            {/* Action Buttons >= 48px */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRevokingId(null)}
                disabled={revokingLoading}
                className="min-h-[48px] px-4 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
              >
                GIỮ KẾT NỐI VAY VỐN
              </button>
              <button
                type="button"
                onClick={confirmRevoke}
                disabled={revokingLoading}
                className="min-h-[48px] px-4 rounded-xl text-sm font-bold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 border border-red-700/60 transition-colors cursor-pointer shadow-xs shadow-red-600/30 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Ban size={16} />
                <span>{revokingLoading ? 'ĐANG THU HỒI...' : 'XÁC NHẬN THU HỒI'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
