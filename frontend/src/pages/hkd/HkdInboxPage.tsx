import { useEffect, useMemo, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, MessageSquare, Send, Inbox, Loader2 } from 'lucide-react';
import { api, type HkdInboxItem } from '../../api/client';
import { fetchCached, getCachedData, invalidateCache } from '../../api/queryCache';
import Pagination from '../../components/ui/Pagination';
import { fmtDate } from '../../utils/format';
import { CONSENT_FIELD_LABELS } from '../../constants/labels';
import { PageHeader } from '../../components/ui/ProductUI';

const REQUEST_TYPE_LABELS: Record<string, string> = {
  bank_statement: 'Sao kê ngân hàng bổ sung',
  invoice: 'Hóa đơn / chứng từ',
  tax_report: 'Báo cáo thuế / S1a',
  explanation: 'Giải trình dòng tiền',
  appraisal_feedback: 'Phản hồi thẩm định',
  other: 'Yêu cầu khác',
};

type Tab = 'all' | 'feedback' | 'requests';

export default function HkdInboxPage() {
  const [items, setItems] = useState<HkdInboxItem[]>(() => getCachedData('hkd-inbox') || []);
  const [loading, setLoading] = useState(() => !getCachedData('hkd-inbox'));
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [respondingId, setRespondingId] = useState<number | null>(null);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [responseText, setResponseText] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const activeRequestRef = useRef(0);

  const load = () => {
    const reqId = ++activeRequestRef.current;
    if (!getCachedData('hkd-inbox')) setLoading(true);
    fetchCached('hkd-inbox', () => api.hkdInbox())
      .then(data => {
        if (reqId !== activeRequestRef.current) return;
        setItems(data);
      })
      .catch(() => {
        if (reqId !== activeRequestRef.current) return;
        setItems([]);
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) setLoading(false);
      });
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (tab === 'feedback') return items.filter(i => i.is_feedback);
    if (tab === 'requests') return items.filter(i => !i.is_feedback);
    return items;
  }, [items, tab]);

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  useEffect(() => { setPage(1); }, [tab, pageSize]);

  const feedbackCount = items.filter(i => i.is_feedback).length;
  const requestCount = items.filter(i => !i.is_feedback).length;

  const handleRespond = async (id: number) => {
    if (submittingId !== null || !responseText.trim()) return;
    setSubmittingId(id);
    setMessage(null);
    try {
      await api.hkdRespondInbox(id, responseText.trim());
      invalidateCache('hkd-inbox');
      setResponseText('');
      setRespondingId(null);
      setMessage({ type: 'success', text: 'Đã gửi phản hồi tới ngân hàng.' });
      load();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Gửi phản hồi thất bại.' });
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full font-sans antialiased">
      <PageHeader title="Hộp thư thông báo" eyebrow={requestCount ? `${requestCount} yêu cầu cần phản hồi` : `${items.length} cuộc trao đổi`} />

      {message && (
        <div className={`p-3 rounded-xl text-sm border ${message.type === 'success' ? 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-red-50 text-red-900 border-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {([
          ['all', `Tất cả (${items.length})`],
          ['feedback', `Phản hồi (${feedbackCount})`],
          ['requests', `Yêu cầu (${requestCount})`],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold cursor-pointer border ${
              tab === key
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid items-start gap-3 lg:grid-cols-2" aria-busy="true">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="skeleton h-8 w-8 rounded-lg" />
                  <div className="space-y-1.5">
                    <div className="skeleton h-4 w-32 rounded" />
                    <div className="skeleton h-3 w-24 rounded" />
                  </div>
                </div>
                <div className="skeleton h-3 w-16 rounded" />
              </div>
              <div className="skeleton h-12 w-full rounded-lg" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Inbox size={24} />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0">Hộp thư chưa có tin nhắn</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Các phản hồi thẩm định hồ sơ tín dụng hoặc yêu cầu bổ sung chứng từ từ ngân hàng đối tác sẽ hiển thị tại đây khi bạn chia sẻ dữ liệu.
          </p>
          <div className="pt-2">
            <Link
              to="/consent"
              className="inline-flex items-center gap-2 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
            >
              Cấp quyền chia sẻ với ngân hàng
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-3 lg:grid-cols-2">
          {paginated.map(item => (
            <article
              key={item.id}
              className={`p-4 rounded-xl border space-y-2 ${
                item.is_feedback
                  ? 'border-teal-200 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Building2 size={18} className="text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0 truncate">
                      {item.bank_org_name || item.bank_name || 'Ngân hàng'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                      {item.is_feedback
                        ? 'Phản hồi thẩm định'
                        : (REQUEST_TYPE_LABELS[item.request_type] || item.request_type)}
                    </p>
                  </div>
                </div>
                <time className="text-xs text-slate-500 dark:text-slate-400 shrink-0">{fmtDate(item.created_at)}</time>
              </div>

              {item.shared_fields && (
                <div className="flex flex-wrap gap-1">
                  {Object.entries(item.shared_fields).filter(([, v]) => v).map(([k]) => (
                    <span key={k} className="text-xs px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      {CONSENT_FIELD_LABELS[k] || k}
                    </span>
                  ))}
                </div>
              )}

              {item.consent_created_at && (
                <p className="text-xs text-slate-500 dark:text-slate-400 m-0 flex items-center gap-1">
                  <Clock size={12} /> Lần chia sẻ: {fmtDate(item.consent_created_at)}
                </p>
              )}

              <p className="text-sm text-slate-800 dark:text-slate-200 m-0 leading-relaxed whitespace-pre-wrap break-words">
                {item.message}
              </p>

              {item.response_message && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-sm text-slate-800 dark:text-slate-200">
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 m-0 mb-1">Phản hồi của bạn</p>
                  <p className="m-0 whitespace-pre-wrap">{item.response_message}</p>
                </div>
              )}

              {!item.is_feedback && item.status !== 'responded' && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <textarea
                    rows={3}
                    value={respondingId === item.id ? responseText : ''}
                    onChange={e => { setRespondingId(item.id); setResponseText(e.target.value); }}
                    placeholder="Nhập phản hồi / giải trình…"
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-xl resize-y min-h-[80px] bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans"
                  />
                  <button
                    type="button"
                    disabled={submittingId === item.id || !responseText.trim() || respondingId !== item.id}
                    onClick={() => handleRespond(item.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 text-white text-sm font-semibold rounded-xl border-none cursor-pointer disabled:opacity-50"
                  >
                    {submittingId === item.id ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Đang gửi...</span>
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        <span>Gửi phản hồi</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {item.is_feedback && (
                <p className="text-xs text-teal-700 dark:text-teal-400 m-0 flex items-center gap-1">
                  <MessageSquare size={12} /> Chỉ xem - phản hồi thẩm định từ ngân hàng
                </p>
              )}
            </article>
          ))}

          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[8, 16, 32]}
            itemLabel="thư"
          />
        </div>
      )}
    </div>
  );
}
