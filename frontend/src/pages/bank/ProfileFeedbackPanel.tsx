/**
 * ============================================================================
 * BELIEVELEDGER - PROFILE FEEDBACK PANEL (PHẢN HỒI THẨM ĐỊNH TÍN DỤNG TỚI HKD)
 * ============================================================================
 * [CHÚ THÍCH KIẾN TRÚC & CẢNH BÁO CHO DEV / AI AUDITOR]:
 * - Nghiệp vụ: Khung tương tác phản hồi thẩm định từ Cán bộ Ngân hàng gửi trực tiếp
 *   về Hòm thư Cổng Hộ kinh doanh (frontend/src/pages/HkdInboxPage.tsx) thông qua
 *   endpoint POST /bank/appraisal-feedback theo từng Consent ID chia sẻ.
 * - Trạng thái: [PENDING INTEGRATION / ĐANG CHỜ TÍCH HỢP] vào màn hình chi tiết
 *   hồ sơ ngân hàng (frontend/src/pages/bank/BankProfileDetailPage.tsx).
 * - CẢNH BÁO: KHÔNG ĐƯỢC TỰ Ý XÓA HOẶC COI LÀ DEAD CODE!
 *   Đây là tính năng tương tác hai chiều (Bidirectional Communication) giữa
 *   Ngân hàng và HKD, phân công cho nhóm phụ trách Cổng Ngân hàng (Bank Portal).
 * ============================================================================
 */

import { useState } from 'react';
import { CheckCircle2, Loader2, MessageSquare, Send } from 'lucide-react';
import { api, type FeedbackItem } from '../../api/client';
import { fmtDate } from '../../utils/format';
import { CONSENT_FIELD_LABELS } from '../../constants/labels';

interface ProfileFeedbackPanelProps {
  profile: {
    consent_id: number;
    consent_created_at?: string;
    owner: { id: number; name: string; business?: string };
    shared_fields: Record<string, boolean>;
    feedback_items?: FeedbackItem[];
    bank_org_name?: string;
  };
  onFeedbackSent: (item: FeedbackItem) => void;
}

export default function ProfileFeedbackPanel({ profile, onFeedbackSent }: ProfileFeedbackPanelProps) {
  const [message, setMessage] = useState('');
  const [subject, setSubject] = useState('Phản hồi thẩm định tín dụng');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');
  const sharedKeys = Object.entries(profile.shared_fields || {}).filter(([, v]) => v).map(([k]) => k);
  const history = profile.feedback_items ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || status === 'sending') return;
    setStatus('sending');
    setErrorText('');
    try {
      const res = await api.bankAppraisalFeedback({
        hkd_user_id: profile.owner.id,
        consent_id: profile.consent_id,
        message: message.trim(),
        subject: subject.trim(),
      });
      const newItem: FeedbackItem = {
        id: res.id,
        message: res.message || `[${subject.trim()}] ${message.trim()}`,
        status: res.status,
        created_at: res.created_at || new Date().toISOString(),
        bank_org_name: res.bank_org_name || profile.bank_org_name,
      };
      onFeedbackSent(newItem);
      setMessage('');
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch (err) {
      setStatus('error');
      setErrorText(err instanceof Error ? err.message : 'Gửi phản hồi thất bại');
    }
  };

  return (
    <div className="rounded-xl border border-portal-border-strong bg-portal-light p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2">
            <MessageSquare size={16} className="text-portal-primary dark:text-portal-text" />
            Phản hồi thẩm định
          </h3>
          <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400 mt-1 m-0">
            Gửi phản hồi cho <strong>{profile.owner.business || profile.owner.name}</strong>
            {profile.bank_org_name ? ` dưới danh nghĩa ${profile.bank_org_name}` : ''}.
            {profile.consent_created_at && (
              <> Lần chia sẻ: {fmtDate(profile.consent_created_at)}.</>
            )}
          </p>
          {sharedKeys.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {sharedKeys.map(key => (
                <span key={key} className="text-[0.625rem] px-2 py-0.5 rounded-md bg-portal-badge-bg border border-portal-badge-border text-portal-badge-text">
                  {CONSENT_FIELD_LABELS[key] || key}
                </span>
              ))}
            </div>
          )}
        </div>
        {status === 'success' && (
          <span className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200">
            <CheckCircle2 size={12} /> Đã gửi
          </span>
        )}
      </div>

      {history.length > 0 && (
        <div className="space-y-2">
          <p className="text-[0.6875rem] font-bold uppercase text-slate-500 m-0">Phản hồi trước đó ({history.length})</p>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {history.map(item => (
              <div key={item.id} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex justify-between gap-2 mb-1">
                  <strong className="text-portal-text">{item.bank_org_name || profile.bank_org_name || 'Ngân hàng'}</strong>
                  <span className="text-[0.625rem] text-slate-400 shrink-0">{fmtDate(item.created_at)}</span>
                </div>
                <p className="m-0 text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">{item.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-2">
        <input
          type="text"
          value={subject}
          onChange={e => setSubject(e.target.value)}
          className="w-full px-3 py-2 text-xs border rounded-xl dark:bg-slate-950"
          placeholder="Tiêu đề phản hồi"
        />
        <textarea
          rows={4}
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Nhập nội dung phản hồi thẩm định cho hộ kinh doanh…"
          className="w-full px-3 py-2 text-xs border rounded-xl resize-y min-h-[96px] dark:bg-slate-950"
          disabled={status === 'sending'}
        />
        {status === 'error' && errorText && (
          <p className="text-xs text-red-600 m-0">{errorText}</p>
        )}
        <button
          type="submit"
          disabled={!message.trim() || status === 'sending'}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-portal-primary hover:bg-portal-primary-hover text-portal-primary-text text-xs font-bold rounded-xl border-none cursor-pointer disabled:opacity-50"
        >
          {status === 'sending' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          {status === 'sending' ? 'Đang gửi…' : 'Gửi phản hồi'}
        </button>
      </form>
    </div>
  );
}
