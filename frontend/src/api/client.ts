import type {
  TrustTierLevel,
  RuleExecutionResult,
  MetricSourceBreakdown,
  MetricAuditTrailData,
  PerMetricTrustResponse,
  StressTestResponseV3,
  StressScenarioDetail,
  TriangulationMatrixData,
  XAIAnomalyDetail,
} from '../types';

export * from '../types';

const getBaseApiUrl = (): string => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    const trimmed = envUrl.trim().replace(/\/+$/, '');
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      return `/${trimmed}`;
    }
    return trimmed;
  }
  return '/api/v1';
};

const API_URL = getBaseApiUrl();
const REQUEST_TIMEOUT_MS = 15000;
const UPLOAD_TIMEOUT_MS = 120000;
const TAX_READ_TIMEOUT_MS = 30000;

/** Sự kiện toàn cục khi token hết hạn - AuthContext lắng nghe để cập nhật UI */
export const AUTH_EXPIRED_EVENT = 'believeledger:auth-expired';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'hkd' | 'bank' | 'tax' | 'admin';
  business_name?: string;
  tax_code?: string;
  industry?: string;
  industry_group?: string;
  region?: string;
}

export interface IndicatorProvenance {
  tier?: string;
  sources?: string[];
  coverage_pct?: number;
}

export interface ReasonCodeItem {
  code: string;
  title: string;
  advice?: string | null;
  severity?: number;
  type?: 'positive' | 'adverse';
}

export interface PassportIndicatorDetail {
  score: number;
  reason_codes?: string[];
  reason_details?: ReasonCodeItem[];
  provenance?: IndicatorProvenance;
}

export interface PassportData {
  id?: number;
  passport_code?: string;
  created_at?: string;
  generated_at?: string;
  financial_health_score?: number;
  financial_health?: number;
  trust_score?: number;
  tax_readiness_score?: number;
  tax_readiness?: number;
  repayment_capacity?: number;
  safe_credit_limit?: number;
  fcfds?: number;
  net_cash_flow_monthly?: number;
  family_living_allowance?: number;
  economic_region?: number;
  seasonal_haircut?: number;
  circuit_breaker_triggered?: boolean;
  circuit_breaker_reason?: string | null;
  transaction_count?: number;
  sha256_hash?: string;
  data_completeness?: number;
  risk_indicators?: Record<string, boolean>;
  cash_flow_summary?: {
    total_revenue?: number;
    total_expense?: number;
    net_cash_flow?: number;
    transaction_count?: number;
    monthly_breakdown?: Record<string, { revenue: number; expense: number }>;
  };
  indicators?: {
    revenue_stability?: PassportIndicatorDetail;
    liquidity?: PassportIndicatorDetail;
    business_efficiency?: PassportIndicatorDetail;
    financial_discipline?: PassportIndicatorDetail;
    data_quality?: PassportIndicatorDetail;
  };
}

export interface ConsentItem {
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
  feedback_items?: FeedbackItem[];
  feedback_count?: number;
}

export interface FeedbackItem {
  id: number;
  message: string;
  status: string;
  created_at: string;
  bank_org_id?: number | null;
  bank_org_name?: string | null;
  bank_org_code?: string | null;
}

export interface BankOrg {
  id: number;
  code: string;
  name: string;
  contact_email: string;
}

export interface ConsentPartner {
  type: 'bank' | 'tax';
  id: number | null;
  code: string;
  name: string;
  contact_email: string;
}

export interface RepaymentEstimate {
  monthly_repayment_capacity: number;
  safe_credit_limit_12m: number;
  based_on_revenue: number;
  fcfds?: number;
  net_cash_flow_monthly?: number;
  family_living_allowance?: number;
  economic_region?: number;
  seasonal_haircut?: number;
  circuit_breaker_triggered?: boolean;
  circuit_breaker_reason?: string | null;
}

export interface AuditLogItem {
  id: number;
  user_id: number | null;
  action: string;
  resource: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface AdminStats {
  users: number;
  transactions: number;
  documents: number;
}

export interface StressScenario {
  monthly_repayment_capacity: number;
  cash_buffer_months: number;
  status: 'safe' | 'watch' | 'caution';
  notes: string;
}

export interface StressTestResponse {
  scenarios: Record<string, StressScenario>;
}

export interface TrustTierBreakdown {
  tier: number;
  label: string;
  amount: number;
  pct: number;
  sources: string[];
}

export interface TrustData {
  has_data?: boolean;
  score?: number;
  transaction_count?: number;
  anomaly_count?: number;
  verified_sources?: string[];
  tier_breakdown?: TrustTierBreakdown[];
  bank_grade_eligible?: boolean;
}

export interface UploadPreviewRow {
  row_index: number;
  status: 'ok' | 'error';
  original: { date: string; amount: string; description: string };
  normalized: { date: string; amount: number; description: string } | null;
  changes: Array<{ field: string; from: string | number; to: string | number; rule: string }>;
  errors: string[];
}

export interface UploadPreviewResult {
  filename: string;
  detected_columns: { date?: string; amount?: string; description?: string };
  summary: {
    total_rows: number;
    preview_rows: number;
    valid_rows: number;
    error_rows: number;
    changed_rows: number;
    truncated: boolean;
  };
  anomaly_threshold_preview?: number;
  rows: UploadPreviewRow[];
}

export interface RiskAlertItem {
  alert_type: string;
  severity: string;
  reason_code?: string;
  title: string;
  detail?: string;
  metric_value?: number;
  threshold?: number;
  transaction_id?: number;
  explanation?: Record<string, unknown>;
  source?: string;
}

export interface HkdInboxItem {
  id: number;
  bank_user_id: number;
  bank_org_id?: number | null;
  bank_org_name?: string | null;
  bank_org_code?: string | null;
  bank_name?: string;
  bank_email?: string;
  consent_id?: number | null;
  shared_fields?: Record<string, boolean> | null;
  consent_created_at?: string | null;
  request_type: string;
  message: string;
  status: string;
  response_message?: string;
  responded_at?: string;
  created_at: string;
  is_feedback: boolean;
}

export interface S1aExportData {
  form?: string;
  business_name?: string;
  tax_code?: string;
  period?: string;
  total_revenue?: number;
  total_expense?: number;
  net_income?: number;
  annual_revenue?: number;
  exceeds_threshold?: boolean;
  monthly_breakdown?: Record<string, { revenue: number; expense: number }>;
  transactions?: Array<{
    date: string;
    doc_no?: string;
    description: string;
    revenue: number;
    taxable_group?: string;
  }>;
  generated_at?: string;
}

export interface S2aExportData {
  form?: string;
  business_name?: string;
  tax_code?: string;
  period?: string;
  industry_group?: string;
  industry_group_label?: string;
  tax_rates?: { label: string; gtgt: number; tncn: number };
  total_revenue?: number;
  total_expense?: number;
  period_revenue?: number;
  period_expense?: number;
  annual_revenue?: number;
  exceeds_threshold?: boolean;
  threshold_warning?: string | null;
  estimated_tax?: { tax_gtgt: number; tax_tncn: number; total_tax: number };
  annual_estimated_tax?: { tax_gtgt: number; tax_tncn: number; total_tax: number };
  monthly_breakdown?: Record<string, { revenue: number; expense: number }>;
  transactions?: Array<{
    date: string;
    doc_no?: string;
    description: string;
    revenue: number;
    industry_group_label?: string;
    gtgt_rate_pct?: number;
    tncn_rate_pct?: number;
    tax_gtgt?: number;
    tax_tncn?: number;
  }>;
  generated_at?: string;
}

export interface ClassificationRule {
  id: number;
  pattern: string;
  category: string;
  match_count: number;
  created_at?: string;
  updated_at?: string;
}

export const METRIC_LABELS_VN: Record<string, string> = {
  total_revenue: 'Tổng Doanh Thu Hợp Lệ (Rolling 12T)',
  net_cash_flow: 'Dòng Tiền Thuần Vận Hành',
  repayment_capacity: 'Khả Năng Trả Nợ An Toàn Hàng Tháng',
  financial_health_score: 'Điểm Sức Khỏe Tài Chính FHS',
  transaction_count: 'Tổng Số Giao Dịch Đã Đối Soát',
  trust_score: 'Điểm Tín Nhiệm Dữ Liệu',
  revenue_stability: 'Tính Ổn Định Doanh Thu',
  liquidity: 'Thanh Khoản & Đệm Tiền Mặt',
  debt_service_coverage: 'Hệ Số Phủ Nợ (DSCR)',
  financial_discipline: 'Kỷ Luật Tài Chính & Thuế',
  data_quality: 'Chất Lượng Dữ Liệu Mỏ Neo',
};

export const SOURCE_NAMES_VN: Record<string, { name: string; tier: TrustTierLevel; defaultRef: string; verifiedBy: string }> = {
  BANK_STMT_RECONCILED: {
    name: 'Sao kê ngân hàng (đã đối soát)',
    tier: '1A',
    defaultRef: 'VCB-STMT-RECON',
    verifiedBy: 'Đối soát Merkle + Triangulation Engine',
  },
  XML_INVOICE: {
    name: 'XML Hóa Đơn Điện Tử (Tổng cục Thuế)',
    tier: '1B',
    defaultRef: 'HDon-XML-TT78',
    verifiedBy: 'Cơ quan Thuế eTax (TT 78/2021)',
  },
  POS: {
    name: 'POS Bán Lẻ (KiotViet / iPOS / Sapo)',
    tier: '2',
    defaultRef: 'KV-POS-08',
    verifiedBy: 'Triangulation Engine (Đối soát chéo)',
  },
  POS_BANK_RECONCILED: {
    name: 'Dòng Tiền POS Đã Khớp Ngân Hàng',
    tier: '2',
    defaultRef: 'DSCR-RECONCILED',
    verifiedBy: 'Triangulation Engine',
  },
  ECOMMERCE: {
    name: 'Sàn Thương Mại Điện Tử (Shopee / TikTok)',
    tier: '2',
    defaultRef: 'ECOM-ORDER-SYNC',
    verifiedBy: 'Triangulation Engine',
  },
  MANUAL_CSV: {
    name: 'Sổ CSV / Kê Khai Tự Nạp',
    tier: '3',
    defaultRef: 'MANUAL-CSV-01',
    verifiedBy: 'Dữ liệu tự khai (Chưa kiểm chứng)',
  },
  MANUAL: {
    name: 'Sổ CSV / Kê Khai Tự Nạp',
    tier: '3',
    defaultRef: 'MANUAL-CSV-01',
    verifiedBy: 'Dữ liệu tự khai (Chưa kiểm chứng)',
  },
};

function attachCallerSignal<T>(promise: Promise<T>, signal?: AbortSignal | null): Promise<T> {
  if (!signal) return promise;
  const createAbortError = () => (signal.reason as Error) || new DOMException('Aborted', 'AbortError');
  if (signal.aborted) {
    return Promise.reject(createAbortError());
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener('abort', onAbort);
      reject(createAbortError());
    };
    signal.addEventListener('abort', onAbort);
    promise.then(
      val => {
        signal.removeEventListener('abort', onAbort);
        resolve(val);
      },
      err => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

class ApiClient {
  private token: string | null = localStorage.getItem('token');
  private bankOrgId: number | null = (() => {
    const raw = localStorage.getItem('believeledger:bank-org-id');
    return raw ? Number(raw) : null;
  })();

  setToken(token: string | null) {
    if (this.token === token) return;
    this.clearInFlightRequests();
    this.token = token;
    if (token) localStorage.setItem('token', token);
    else {
      localStorage.removeItem('token');
      this.setBankOrgId(null);
    }
  }

  setBankOrgId(id: number | null) {
    if (this.bankOrgId === id) return;
    this.clearInFlightRequests();
    this.bankOrgId = id;
    if (id) localStorage.setItem('believeledger:bank-org-id', String(id));
    else localStorage.removeItem('believeledger:bank-org-id');
  }

  getBankOrgId() {
    return this.bankOrgId;
  }

  getToken() {
    return this.token;
  }

  private inFlightGetRequests = new Map<string, Promise<unknown>>();

  clearInFlightRequests(): void {
    this.inFlightGetRequests.clear();
  }

  private async taxRead<T>(path: string): Promise<T> {
    // Tax views aggregate consented records and can legitimately take longer
    // than interactive per-account calls. Retry one transient GET failure so a
    // cold database connection does not make the Tax actor see a random error.
    try {
      return await this.request<T>(path, { timeoutMs: TAX_READ_TIMEOUT_MS });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (!message.includes('Hết thời gian') && !message.includes('Không thể kết nối')) {
        throw error;
      }
      await new Promise<void>(resolve => window.setTimeout(resolve, 300));
      return this.request<T>(path, { timeoutMs: TAX_READ_TIMEOUT_MS });
    }
  }

  private async request<T = unknown>(
    path: string,
    options: RequestInit & { timeoutMs?: number } = {},
    allowNotFound = false,
  ): Promise<T> {
    const method = (options.method || 'GET').toUpperCase();
    const isGet = method === 'GET' && !options.body;

    if (!isGet) {
      this.inFlightGetRequests.clear();
      return this.executeRequest<T>(path, options, allowNotFound);
    }

    const dedupeKey = `${path}::${this.token || ''}::${this.bankOrgId || ''}::${allowNotFound}`;
    const existing = this.inFlightGetRequests.get(dedupeKey);
    if (existing) {
      return attachCallerSignal(existing as Promise<T>, options.signal);
    }

    const { signal: callerSignal, ...baseOptions } = options;
    const executePromise = (async () => {
      try {
        return await this.executeRequest<T>(path, baseOptions, allowNotFound);
      } finally {
        this.inFlightGetRequests.delete(dedupeKey);
      }
    })();

    this.inFlightGetRequests.set(dedupeKey, executePromise);
    return attachCallerSignal(executePromise, callerSignal);
  }

  private async executeRequest<T = unknown>(
    path: string,
    options: RequestInit & { timeoutMs?: number } = {},
    allowNotFound = false,
  ): Promise<T> {
    const { timeoutMs: configuredTimeoutMs, ...fetchOptions } = options;
    const headers: Record<string, string> = {
      ...(fetchOptions.headers as Record<string, string>),
    };
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;
    if (this.bankOrgId) {
      headers['X-Bank-Org-Id'] = String(this.bankOrgId);
    }
    if (!(fetchOptions.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    let res: Response;
    const timeoutMs = configuredTimeoutMs ?? (fetchOptions.body instanceof FormData ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS);
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const combinedSignal = fetchOptions.signal
      ? (typeof (AbortSignal as unknown as { any?: (signals: AbortSignal[]) => AbortSignal }).any === 'function'
          ? (AbortSignal as unknown as { any: (signals: AbortSignal[]) => AbortSignal }).any([fetchOptions.signal, timeoutSignal])
          : fetchOptions.signal)
      : timeoutSignal;

    try {
      res = await fetch(`${API_URL}${path}`, {
        ...fetchOptions,
        headers,
        signal: combinedSignal,
      });
    } catch (err) {
      if (fetchOptions.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (err instanceof DOMException && err.name === 'TimeoutError') {
        throw new Error('Hết thời gian chờ phản hồi từ máy chủ. Vui lòng thử lại.');
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      throw new Error('Không thể kết nối máy chủ. Kiểm tra kết nối mạng.');
    }

    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      // Token hết hạn giữa phiên → logout tập trung, tránh "kẹt cứng"
      this.setToken(null);
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    }

    if (res.status === 404 && allowNotFound) {
      return null as T;
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      const detail = Array.isArray(err.detail)
        ? err.detail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join('; ')
        : err.detail;
      throw new Error(detail || 'Lỗi API');
    }
    return res.json();
  }

  login(email: string, password: string) {
    return this.request<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  register(data: Record<string, string>) {
    return this.request<{ access_token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  me() {
    return this.request<User>('/auth/me');
  }

  getCashFlow(days = 0): Promise<Record<string, number>> {
    return this.request(`/analytics/cash-flow?days=${days}`);
  }

  getForecast(horizon = 30): Promise<{ forecast: Array<Record<string, unknown>>; method: string; message?: string }> {
    return this.request(`/analytics/forecast?horizon=${horizon}`);
  }

  getHealth(): Promise<Record<string, unknown>> {
    return this.request('/analytics/health');
  }

  getTrust(): Promise<TrustData> {
    return this.request<TrustData>('/analytics/trust');
  }

  getAlerts(): Promise<Array<{ id: number; alert_date: string; predicted_balance: number; threshold: number; message: string; is_read: boolean }>> {
    return this.request('/analytics/alerts');
  }

  getTransactions(): Promise<Array<{ id: number; transaction_date: string; amount: number; description: string; source: string; category: string; auto_classified: boolean; trust_score: number; is_anomaly: boolean }>> {
    return this.request('/transactions');
  }

  updateTransaction(id: number, category: string): Promise<Record<string, unknown>> {
    return this.request(`/transactions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ category }),
    });
  }

  getDocuments(): Promise<Array<{ id: number; filename: string; source_type: string; status: string; created_at: string; meta?: Record<string, unknown> }>> {
    return this.request('/ingestion/documents');
  }

  bankProfiles(): Promise<Array<{
    consent_id: number;
    consent_created_at?: string;
    consent_expires_at?: string;
    bank_org_id?: number;
    bank_org_name?: string;
    owner: { id: number; name: string; business?: string };
    shared_fields: Record<string, boolean>;
    passport: Record<string, unknown> | null;
    risk_alerts?: RiskAlertItem[];
    feedback_items?: FeedbackItem[];
    feedback_count?: number;
    sharing_status?: string;
    review?: { marked_missing_documents: boolean; note?: string | null };
  }>> {
    return this.request('/bank/profiles');
  }

  bankProfile(ownerId: number) {
    return this.request(`/bank/profiles/${ownerId}`);
  }

  updateBankProfileReview(
    ownerId: number,
    data: { marked_missing_documents?: boolean; note?: string | null; approve?: boolean | null }
  ) {
    return this.request<{
      owner_id: number;
      marked_missing_documents: boolean;
      note: string | null;
      approved_by_1: number | null;
      approved_by_2: number | null;
    }>(`/bank/profiles/${ownerId}/review`, { method: 'PATCH', body: JSON.stringify(data) });
  }

  bankOrganizations(): Promise<BankOrg[]> {
    return this.request<BankOrg[]>('/bank/organizations');
  }

  consentPartners(): Promise<ConsentPartner[]> {
    return this.request<ConsentPartner[]>('/consent/partners');
  }

  previewUpload(sourceType: string, file: File): Promise<UploadPreviewResult> {
    const form = new FormData();
    form.append('file', file);
    return this.request(`/ingestion/preview/${sourceType}`, { method: 'POST', body: form });
  }

  uploadFile(sourceType: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.request(`/ingestion/upload/${sourceType}`, { method: 'POST', body: form });
  }

  exportS1a(period?: string): Promise<S1aExportData> {
    const q = period ? `?period=${encodeURIComponent(period)}` : '';
    return this.request<S1aExportData>(`/s1a/export${q}`);
  }

  exportS2a(period?: string, industryGroup?: string): Promise<S2aExportData> {
    const params = new URLSearchParams();
    if (period) params.set('period', period);
    if (industryGroup) params.set('industry_group', industryGroup);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<S2aExportData>(`/s2a/export${q}`);
  }

  listClassificationRules(): Promise<ClassificationRule[]> {
    return this.request<ClassificationRule[]>('/classification-rules');
  }

  deleteClassificationRule(ruleId: number) {
    return this.request<{ message: string; rule_id: number }>(`/classification-rules/${ruleId}`, {
      method: 'DELETE',
    });
  }

  generatePassport(): Promise<PassportData> {
    return this.request<PassportData>('/passport/generate', { method: 'POST' });
  }

  getLatestPassport(): Promise<PassportData | null> {
    return this.request<PassportData | null>('/passport/latest');
  }

  getRepaymentEstimate(): Promise<RepaymentEstimate> {
    return this.request<RepaymentEstimate>('/passport/repayment-estimate');
  }

  shareConsent(data: {
    recipient_email?: string;
    bank_org_id?: number;
    shared_fields: Record<string, boolean>;
    expires_days?: number;
  }) {
    return this.request('/consent/share', { method: 'POST', body: JSON.stringify(data) });
  }

  listConsents(): Promise<ConsentItem[]> {
    return this.request<ConsentItem[]>('/consent/list');
  }

  revokeConsent(id: number) {
    return this.request(`/consent/${id}/revoke`, { method: 'POST' });
  }

  bankExport(ownerId: number) {
    return this.request(`/bank/export/${ownerId}`);
  }

  bankDataRequests(): Promise<Array<{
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
  }>> {
    return this.request('/bank/data-requests');
  }

  bankRequestData(data: { hkd_user_id: number; request_type: string; message: string }) {
    return this.request('/bank/data-request', { method: 'POST', body: JSON.stringify(data) });
  }

  bankAppraisalFeedback(data: {
    hkd_user_id: number;
    consent_id: number;
    message: string;
    subject?: string;
  }): Promise<{
    id: number;
    status: string;
    duplicate?: boolean;
    bank_org_name?: string;
    consent_id?: number;
    message?: string;
    created_at?: string;
  }> {
    return this.request('/bank/appraisal-feedback', { method: 'POST', body: JSON.stringify(data) });
  }

  createBankExtraction(ownerId: number, idempotencyKey: string) {
    return this.request<{ id: number; fee_vnd: number; status: string; created_at: string; duplicate: boolean }>('/bank/extractions', { method: 'POST', body: JSON.stringify({ owner_id: ownerId, idempotency_key: idempotencyKey }) });
  }

  bankBilling() {
    return this.request<{ unit_price_vnd: number; used_count: number; total_cost_vnd: number; breakdown: Array<{ month: string; uses: number; cost_vnd: number }>; history: Array<{ id: number; owner_id: number; owner_name: string; owner_business?: string; fee_vnd: number; status: string; created_at: string }> }>('/bank/billing');
  }

  hkdInbox(): Promise<HkdInboxItem[]> {
    return this.request<HkdInboxItem[]>('/hkd/inbox');
  }

  hkdRespondInbox(requestId: number, response_message: string) {
    return this.request(`/hkd/inbox/${requestId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ response_message }),
    });
  }

  taxReports(period?: string): Promise<Array<{
    owner_id: number;
    business_name: string;
    tax_code?: string;
    region?: string;
    industry?: string;
    tax_readiness_score: number;
    s1a: Record<string, unknown>;
  }>> {
    const q = period ? `?period=${encodeURIComponent(period)}` : '';
    return this.taxRead(`/tax/reports${q}`);
  }

  taxCompliance(ownerId: number, period?: string) {
    const q = period ? `?period=${encodeURIComponent(period)}` : '';
    return this.taxRead(`/tax/compliance/${ownerId}${q}`);
  }

  taxS2a(ownerId: number, period?: string): Promise<S2aExportData> {
    const q = period ? `?period=${encodeURIComponent(period)}` : '';
    return this.taxRead<S2aExportData>(`/tax/s2a/${ownerId}${q}`);
  }

  taxDashboard(): Promise<Record<string, unknown>> {
    return this.taxRead('/tax/dashboard');
  }

  taxAnonymousReport(): Promise<Record<string, unknown>> {
    return this.taxRead('/tax/anonymous-report');
  }

  auditLogs(): Promise<AuditLogItem[]> {
    return this.request<AuditLogItem[]>('/admin/audit-logs');
  }

  adminStats(): Promise<AdminStats> {
    return this.request<AdminStats>('/admin/stats');
  }

  // =========================================================================
  // MILESTONE 2: PER-METRIC TRUST, AUDIT TRAIL, STRESS TEST, TRIANGULATION, XAI
  // =========================================================================

  async getPerMetricTrust(userId?: number): Promise<PerMetricTrustResponse> {
    const q = userId ? `?user_id=${userId}` : '';
    return await this.request<PerMetricTrustResponse>(`/analytics/per-metric-trust${q}`);
  }

  async getMetricAuditTrail(metricKey: string, userId?: number): Promise<MetricAuditTrailData> {
    const q = userId ? `?user_id=${userId}` : '';
    const res = await this.request<any>(`/analytics/audit-trail/${metricKey}${q}`);
    const now = res.timestamp || new Date().toISOString();
      const sourcesBreakdown: MetricSourceBreakdown[] = (res.sources || []).map((s: any) => ({
        sourceName: s.source_name || s.source || 'Nguồn dữ liệu',
        tier: (s.tier || '2') as TrustTierLevel,
        score: s.score,
        amount: s.amount || 0,
        percentage: s.pct ?? (s.weight != null ? Math.round((s.weight || 0) * 100) : 0),
        documentRef: s.ref || 'REF-DOC',
        verifiedBy: s.verified_by || 'Triangulation Engine',
      }));

      const rulesExecuted: RuleExecutionResult[] = (res.rules_executed || []).map((r: any) => ({
        ruleId: r.rule_id || r.rule_code || 'RULE',
        ruleName: r.rule_name || r.rule_code || 'Quy tắc đối soát',
        description: r.description || '',
        status: (r.status || 'passed').toLowerCase() as 'passed' | 'warning' | 'failed',
        details: r.details || '',
        timestamp: r.timestamp || now,
      }));

      const tierClean = (res.tier?.replace('Tier ', '') || '3') as TrustTierLevel;
      const score = typeof res.score === 'number' ? res.score : 50.0;
      const metricLabel = res.metric_label || METRIC_LABELS_VN[metricKey] || `Chỉ báo: ${metricKey}`;
      const formattedVal = res.formatted_value || (typeof res.value === 'number' ? (metricKey === 'transaction_count' ? `${res.value.toLocaleString('vi-VN')} giao dịch` : `${res.value.toLocaleString('vi-VN')} đ`) : 'Đã xác thực');

      const formula = res.formula
        ? {
            expression: res.formula.expression || 'TrustScore = Σ(Weight_i × Score_i) - Penalties',
            components: (res.formula.components || []).map((c: any) => ({
              name: c.name,
              weight: c.weight,
              score: c.score,
            })),
            penaltiesApplied: res.formula.penalties_applied || [],
            finalScore: res.formula.final_score ?? score,
          }
        : {
            expression: 'TrustScore = Σ(Weight_i × Score_i) - Penalties',
            components: sourcesBreakdown.map((s) => ({
              name: s.sourceName,
              weight: s.percentage / 100,
              score: s.score ?? score,
            })),
            penaltiesApplied: [],
            finalScore: score,
          };

      return {
        metricKey,
        metricName: metricLabel,
        formattedValue: formattedVal,
        tier: tierClean,
        trustScore: score,
        sourcesBreakdown,
        ingestionTimestamp: now,
        sessionId: res.session_id || `SES-${userId || 'HKD'}-${now.slice(0, 10)}`,
        sha256Hash: res.sha256_hash || '',
        merkleRootHash: res.merkle_root_hash || res.sha256_hash || '',
        treeSize: res.tree_size || 0,
        merkleAlgorithm: res.merkle_algorithm || 'RFC6962-SHA256',
        digitalSignatureStatus: res.tier?.includes('1') ? 'valid' : 'unverified',
        rulesExecuted,
        formula,
      };
  }

  async getMerkleProof(metricId: string, leafIndex = 0, txId?: number, userId?: number): Promise<{
    metricId: string;
    merkleRootHash: string;
    leafIndex: number;
    leafHash: string;
    transactionId?: number;
    proof: Array<{ position: 'left' | 'right'; hash: string }>;
    treeSize: number;
    proofLength: number;
    algorithm: string;
    verified: boolean;
  }> {
    let q = `?metric_id=${encodeURIComponent(metricId)}&leaf_index=${leafIndex}`;
    if (txId !== undefined) q += `&transaction_id=${txId}`;
    if (userId !== undefined) q += `&user_id=${userId}`;
    const res = await this.request<any>(`/analytics/trust/merkle-proof${q}`);
    return {
      metricId: res.metric_id,
      merkleRootHash: res.merkle_root_hash,
      leafIndex: res.leaf_index,
      leafHash: res.leaf_hash,
      transactionId: res.transaction_id,
      proof: res.proof || [],
      treeSize: res.tree_size || 0,
      proofLength: res.proof_length || 0,
      algorithm: res.algorithm || 'RFC6962-SHA256',
      verified: Boolean(res.verified),
    };
  }

  async verifyMerkleProof(
    leafHash: string,
    proof: Array<{ position: 'left' | 'right'; hash: string }>,
    rootHash: string
  ): Promise<{
    valid: boolean;
    computedRoot: string;
    expectedRoot: string;
    proofLength: number;
    message: string;
  }> {
    const res = await this.request<any>('/analytics/trust/verify-merkle-proof', {
      method: 'POST',
      body: JSON.stringify({
        leaf_hash: leafHash,
        proof,
        merkle_root_hash: rootHash,
      }),
    });
    return {
      valid: Boolean(res.valid),
      computedRoot: res.computed_root || '',
      expectedRoot: res.expected_root || rootHash,
      proofLength: typeof res.proof_length === 'number' ? res.proof_length : (proof?.length || 0),
      message: res.message || (res.valid ? 'Bằng chứng hợp lệ' : 'Bằng chứng không hợp lệ'),
    };
  }

  async getTriangulationMatrix(userId?: number): Promise<TriangulationMatrixData> {
    const q = userId ? `?user_id=${userId}` : '';
    return await this.request<TriangulationMatrixData>(`/analytics/triangulation-matrix${q}`);
  }

  async getStressTestV3(userId?: number): Promise<StressTestResponseV3> {
    const q = userId ? `?user_id=${userId}` : '';
    const res = await this.request<{
      scenarios: Record<string, any>;
      baseline_revenue?: number;
      baseline_net_cash_flow?: number;
      monthly_debt_service?: number;
    }>(`/analytics/stress-test${q}`);

    const baselineRevenue = res.baseline_revenue ?? 0;
    const baselineNetCashFlow = res.baseline_net_cash_flow ?? 0;
    const monthlyDebtService = res.monthly_debt_service ?? 0;

    const formattedScenarios: Record<string, StressScenarioDetail> = {};
    for (const [key, val] of Object.entries(res.scenarios || {})) {
      const drop = val.revenue_drop_pct ?? Math.abs(val.dropPct || 0);
      formattedScenarios[key] = {
        key,
        name: `Kịch bản ${drop}%`,
        dropPct: -drop,
        stressedRevenue: val.stressed_monthly_revenue ?? Math.round(baselineRevenue * (1 - drop / 100)),
        monthlyRepaymentCapacity: val.monthly_repayment_capacity ?? 0,
        dscr: val.dscr ?? 0,
        cashBufferMonths: val.cash_buffer_months ?? 0,
        liquidityRunwayDays: Math.round((val.cash_buffer_months ?? 0) * 30),
        status: val.status || 'safe',
        notes: val.notes || '',
        creditAssessment: val.status === 'safe'
          ? 'Đủ điều kiện phê duyệt hạn mức tín chấp theo chính sách tín dụng.'
          : val.status === 'watch'
          ? 'Cần theo dõi dòng tiền định kỳ và duy trì tài khoản thu hộ.'
          : 'Cần thẩm tra kỹ hoặc bổ sung biện pháp bảo đảm rủi ro.',
      };
    }

    return {
      baselineRevenue,
      baselineNetCashFlow,
      monthlyDebtService,
      scenarios: formattedScenarios,
    };
  }

  async getTransactionAnomalyXAI(txId: number): Promise<XAIAnomalyDetail> {
    return await this.request<XAIAnomalyDetail>(`/transactions/${txId}/xai`);
  }

  async resolveTransactionAnomaly(
    txId: number,
    action: 'confirm_classification' | 'reclassify_equity' | 'request_field_audit',
    note?: string
  ): Promise<{ success: boolean; message: string }> {
    return await this.request<{ success: boolean; message: string }>(`/transactions/${txId}/resolve-anomaly`, {
      method: 'POST',
      body: JSON.stringify({ action, note }),
    });
  }
}

export const api = new ApiClient();
