/**
 * Bank (Vietcombank SME) and Tax (Chi cuc Thue) fixtures for the demo-film
 * capture pipeline. installMockServer delegates /bank/*, /tax/* and the
 * bank-only analytics routes here so all three reels share one interceptor.
 *
 * Numbers stay locked to the HKD reel (capture/fixtures/caphexanh-state.json):
 * doanh thu 1.956B, chi phi 2.694B, dong tien rong -738M, FHS 30, trust 88,
 * tax readiness 72, thue S2a 88.020.000 d.
 */

export type DemoRole = 'hkd' | 'bank' | 'tax';

export interface DemoUser {
  id: number;
  email: string;
  full_name: string;
  role: DemoRole;
  business_name?: string;
}

export interface PortalSession {
  token: string;
  user: DemoUser;
}

export interface PortalReviewState {
  marked_missing_documents: boolean;
  note: string | null;
  approved_by_1: number | null;
  approved_by_2: number | null;
}

export interface PortalResponse {
  body: unknown;
  status?: number;
}

export interface PortalRouteContext {
  method: string;
  apiPath: string;
  query: Record<string, string>;
  body: Record<string, unknown>;
  actorId: number | null;
  review: PortalReviewState;
}

export const CAPHE_OWNER_ID = 101;
export const BANK_ORG_ID = 11;
export const CONSENT_ID = 7001;

export const BANK_TOKEN = 'demo-film-jwt-vcb';
export const TAX_TOKEN = 'demo-film-jwt-tax';

export const BANK_USER: DemoUser = {
  id: 201,
  email: 'demo-vcb@believeledger.vn',
  full_name: 'Cán bộ VCB',
  role: 'bank',
  business_name: 'Vietcombank',
};

export const TAX_USER: DemoUser = {
  id: 301,
  email: 'demo-tax@believeledger.vn',
  full_name: 'Cán bộ Thuế',
  role: 'tax',
  business_name: 'Chi cục Thuế',
};

const PORTAL_SESSIONS: PortalSession[] = [
  { token: BANK_TOKEN, user: BANK_USER },
  { token: TAX_TOKEN, user: TAX_USER },
];

export function portalSessionByEmail(email: string): PortalSession | null {
  const needle = email.trim().toLowerCase();
  return PORTAL_SESSIONS.find((s) => s.user.email.toLowerCase() === needle) ?? null;
}

export function portalSessionByToken(token: string): PortalSession | null {
  return PORTAL_SESSIONS.find((s) => s.token === token) ?? null;
}

export function initialReviewState(): PortalReviewState {
  return {
    marked_missing_documents: false,
    note: null,
    approved_by_1: null,
    approved_by_2: null,
  };
}

const TOTAL_REVENUE = 1956000000;
const TOTAL_EXPENSE = 2694000000;
const NET_CASH_FLOW = -738000000;
const TRANSACTION_COUNT = 128;
const MONTHLY_DEBT_SERVICE = 12000000;
const MERKLE_ROOT = 'b1c2d3e4f5a697887766554433221100ffeeddccbbaa99887766554433221100';
const LEAF_HASH = '4d1f0a7c9b3e5d2f8a6c4b0e7d9f1a3c5e7b9d0f2a4c6e8b0d2f4a6c8e0b2d4f';

const CASH_FLOW = {
  total_revenue: TOTAL_REVENUE,
  total_expense: TOTAL_EXPENSE,
  net_cash_flow: NET_CASH_FLOW,
  transaction_count: TRANSACTION_COUNT,
};

const MONTHLY_BREAKDOWN: Record<string, { revenue: number; expense: number }> = {
  '2026-01': { revenue: 140000000, expense: 210000000 },
  '2026-02': { revenue: 155000000, expense: 220000000 },
  '2026-03': { revenue: 168000000, expense: 235000000 },
  '2026-04': { revenue: 172000000, expense: 240000000 },
  '2026-05': { revenue: 180000000, expense: 255000000 },
  '2026-06': { revenue: 190000000, expense: 280000000 },
  '2026-07': { revenue: 175000000, expense: 265000000 },
  '2026-08': { revenue: 188000000, expense: 270000000 },
  '2026-09': { revenue: 198000000, expense: 289000000 },
};

const PASSPORT_INDICATORS = {
  revenue_stability: { score: 28, reason_codes: ['SEASONAL_STOCK'] },
  liquidity: { score: 22, reason_codes: ['NEG_CASH_FLOW'] },
  business_efficiency: { score: 35, reason_codes: ['SUPPLY_CHAIN_LINK'] },
  financial_discipline: { score: 40, reason_codes: ['HITL_CLEAN'] },
  data_quality: { score: 88, reason_codes: ['TIER_1A_1B'] },
};

const CAPHE_PASSPORT = {
  id: 501,
  passport_code: 'BL-PASSPORT-2026-CAPHE',
  created_at: '2026-09-20T08:00:00+07:00',
  generated_at: '2026-09-20T08:00:00+07:00',
  financial_health_score: 30,
  financial_health: 30,
  trust_score: 88,
  tax_readiness_score: 72,
  safe_credit_limit: 100000000,
  monthly_repayment_capacity_vnd: 8500000,
  repayment_capacity: 0.78,
  seasonal_haircut: 0.15,
  circuit_breaker_triggered: false,
  transaction_count: TRANSACTION_COUNT,
  sha256_hash: 'a7f3c91e2b84d05f6e1a9c8b7d4e3f2109876543210fedcba9876543210abcdef',
  cash_flow_summary: CASH_FLOW,
  indicators: PASSPORT_INDICATORS,
  reason_details: [
    {
      code: 'SEASONAL_STOCK',
      title: 'Nhập trữ hạt cà phê mùa vụ từ Hộ Nông Sản Tây Nguyên',
      advice:
        'Dòng tiền âm phản ánh tồn kho nguyên liệu có hóa đơn XML hợp lệ, không phải thua lỗ vận hành.',
      type: 'adverse',
    },
  ],
};

const SHARED_FIELDS = {
  passport: true,
  health_score: true,
  trust_score: true,
  cash_flow: true,
  tax_readiness: true,
  s1a: false,
  s2a: false,
};

const BANK_ORGANIZATIONS = [
  { id: BANK_ORG_ID, name: 'Vietcombank - Khối KHDN Vừa & Nhỏ', code: 'VCB' },
];

function bankProfile(review: PortalReviewState) {
  return {
    consent_id: CONSENT_ID,
    consent_created_at: '2026-09-25T10:00:00+07:00',
    consent_expires_at: '2026-12-24T10:00:00+07:00',
    bank_org_id: BANK_ORG_ID,
    bank_org_name: 'Vietcombank - Khối KHDN Vừa & Nhỏ',
    bank_org_code: 'VCB',
    sharing_status: 'ACTIVE',
    owner: {
      id: CAPHE_OWNER_ID,
      name: 'Chị Lan',
      business: 'Hộ KD Cà Phê Xanh',
      tax_code: '0312345678',
      industry: 'F&B',
      region: 'TP.HCM',
    },
    shared_fields: { ...SHARED_FIELDS },
    passport: CAPHE_PASSPORT,
    risk_alerts: [],
    feedback_items: [],
    feedback_count: 0,
    review: { ...review },
  };
}

const STRESS_SCENARIOS = {
  '-10': {
    key: '-10',
    name: 'Sốc nhẹ (-10%)',
    dropPct: 10,
    stressedRevenue: Math.round(TOTAL_REVENUE * 0.9),
    monthlyRepaymentCapacity: 11000000,
    dscr: 1.05,
    cashBufferMonths: 2.1,
    liquidityRunwayDays: 45,
    status: 'watch',
    notes: 'Sức chịu đựng còn biên an toàn mỏng',
    creditAssessment: 'Cần theo dõi dòng tiền định kỳ và duy trì tài khoản thu hộ.',
  },
  '-25': {
    key: '-25',
    name: 'Sốc vừa (-25%)',
    dropPct: 25,
    stressedRevenue: Math.round(TOTAL_REVENUE * 0.75),
    monthlyRepaymentCapacity: 8500000,
    dscr: 0.78,
    cashBufferMonths: 1.2,
    liquidityRunwayDays: 28,
    status: 'caution',
    notes:
      'Đề xuất gói vay tuần hoàn 100 triệu có kiểm soát hạn mức giải ngân từng đợt',
    creditAssessment:
      'Cảnh báo thâm hụt dòng tiền sau sốc. Đề xuất hạn mức tuần hoàn 100 triệu giải ngân từng đợt.',
  },
  '-40': {
    key: '-40',
    name: 'Sốc nặng (-40%)',
    dropPct: 40,
    stressedRevenue: Math.round(TOTAL_REVENUE * 0.6),
    monthlyRepaymentCapacity: 5200000,
    dscr: 0.55,
    cashBufferMonths: 0.6,
    liquidityRunwayDays: 14,
    status: 'caution',
    notes: 'Cần tái cấu trúc hạn mức và bổ sung tài sản bảo đảm',
    creditAssessment:
      'Thâm hụt nặng sau sốc. Cần thẩm tra thực địa và bổ sung biện pháp bảo đảm rủi ro.',
  },
};

const TRUST_SUMMARY = {
  score: 88,
  tier: '1A',
  status: 'Đã xác minh',
  anomaly_count: 1,
  reconciliation_match_pct: 94,
  reconciled_volume_pct: 94,
  benford_status: 'RETAIL_EXEMPT',
  sha256: CAPHE_PASSPORT.sha256_hash,
  merkle_root_hash: MERKLE_ROOT,
  tier_breakdown: [
    { tier: 1, label: 'Ngân hàng Tier 1A', pct: 46 },
    { tier: 1, label: 'Hóa đơn XML Tier 1B', pct: 31 },
    { tier: 2, label: 'POS Tier 2', pct: 23 },
  ],
};

function forecastSeries() {
  const rows: Array<Record<string, number | string>> = [];
  let balance = -18000000;
  for (let i = 0; i < 30; i += 1) {
    const date = new Date(Date.UTC(2026, 8, 26));
    date.setUTCDate(date.getUTCDate() + i);
    const weekday = date.getUTCDay();
    const base = weekday === 0 || weekday === 6 ? 7400000 : 5200000;
    const flow = base - 6100000 - (i % 5) * 180000;
    balance += flow;
    rows.push({
      date: date.toISOString().slice(0, 10),
      predicted_flow: Math.round(flow),
      lower_bound: Math.round(flow - 1850000),
      upper_bound: Math.round(flow + 1850000),
      predicted_balance: Math.round(balance),
    });
  }
  return rows;
}

function bankExport() {
  return {
    owner_id: CAPHE_OWNER_ID,
    exported_at: '2026-09-25T10:00:00+07:00',
    cash_flow: CASH_FLOW,
    financial_health: {
      score: 30,
      grade: 'D',
      has_data: true,
      profit_margin_pct: -37.7,
      expense_ratio_pct: 137.7,
      net_cash_flow: NET_CASH_FLOW,
      indicators: PASSPORT_INDICATORS,
    },
    trust: TRUST_SUMMARY,
    forecast: { forecast: forecastSeries(), method: 'moving_average' },
    stress_test: {
      baseline_revenue: TOTAL_REVENUE,
      baseline_net_cash_flow: NET_CASH_FLOW,
      monthly_debt_service: MONTHLY_DEBT_SERVICE,
      scenarios: STRESS_SCENARIOS,
    },
  };
}

const MERKLE_PROOF_STEPS = [
  { position: 'right', hash: '9c1a7f4e2d0b8c6a4f2e0d8b6c4a2f0e8d6b4c2a0f8e6d4b2c0a8f6e4d2b0c8a' },
  { position: 'left', hash: '3f5d7b9a1c3e5f7d9b1a3c5e7f9d1b3a5c7e9f1d3b5a7c9e1f3d5b7a9c1e3f5d' },
  { position: 'right', hash: 'd0c2b4a6f8e0d2c4b6a8f0e2d4c6b8a0f2e4d6c8b0a2f4e6d8c0b2a4f6e8d0c2' },
  { position: 'right', hash: '7a9c1e3f5d7b9a1c3e5f7d9b1a3c5e7f9d1b3a5c7e9f1d3b5a7c9e1f3d5b7a9c' },
  { position: 'left', hash: 'e8d6c4b2a0f8e6d4c2b0a8f6e4d2c0b8a6f4e2d0c8b6a4f2e0d8c6b4a2f0e8d6' },
  { position: 'left', hash: '1b3a5c7e9f1d3b5a7c9e1f3d5b7a9c1e3f5d7b9a1c3e5f7d9b1a3c5e7f9d1b3a' },
  { position: 'right', hash: 'c4b6a8f0e2d4c6b8a0f2e4d6c8b0a2f4e6d8c0b2a4f6e8d0c2b4a6f8e0d2c4b6' },
];

function merkleProof(metricId: string) {
  return {
    metric_id: metricId || 'financial_health_score',
    merkle_root_hash: MERKLE_ROOT,
    leaf_index: 0,
    leaf_hash: LEAF_HASH,
    transaction_id: 9004,
    proof: MERKLE_PROOF_STEPS,
    tree_size: TRANSACTION_COUNT,
    proof_length: MERKLE_PROOF_STEPS.length,
    algorithm: 'RFC6962-SHA256',
    verified: true,
  };
}

const TRIANGULATION_MATRIX = {
  bank_inflow: 900000000,
  pos_sales: 456000000,
  tax_invoices: 600000000,
  cash_capture_ratio: 0.94,
  industry_benchmark: 0.91,
  benford_mad: 0.0042,
  benford_status: 'RETAIL_EXEMPT',
  timing_lag_buffer_days: 3,
  tamper_status: 'CLEAN',
  reconciliation_match_pct: 94,
  reconciled_volume_pct: 94,
  multi_month_variance_pct: 6.2,
  flags: [
    {
      code: 'CASH_CAPTURE_ANOMALY',
      title: 'Một giao dịch tiền mặt đã xử lý HITL',
      message:
        'Giao dịch 5.000.000 d đã được chủ hộ phân loại lại sang Tiền riêng chủ hộ, không tính vào doanh thu.',
      severity: 'low',
    },
  ],
};

const TAX_S1A = {
  period: '2026-Q3',
  annual_revenue: TOTAL_REVENUE,
  total_revenue: TOTAL_REVENUE,
  total_expense: TOTAL_EXPENSE,
  net_income: NET_CASH_FLOW,
  exceeds_threshold: true,
  monthly_breakdown: MONTHLY_BREAKDOWN,
};

const TAX_REPORTS = [
  {
    owner_id: CAPHE_OWNER_ID,
    business_name: 'Hộ KD Cà Phê Xanh',
    tax_code: '0312345678',
    region: 'TP.HCM',
    industry: 'F&B',
    tax_readiness_score: 72,
    s1a: TAX_S1A,
  },
];

const TAX_COMPLIANCE = {
  tax_readiness_score: 72,
  data_completeness: 88,
  anomaly_count: 1,
  anomalies: [],
  reconciliation: {
    total_revenue: TOTAL_REVENUE,
    total_expense: TOTAL_EXPENSE,
    net_cash_flow: NET_CASH_FLOW,
    transaction_count: TRANSACTION_COUNT,
  },
  owner: { business_name: 'Hộ KD Cà Phê Xanh', tax_code: '0312345678' },
};

const TAX_S2A = {
  form: 'S2a-HKD',
  business_name: 'Hộ KD Cà Phê Xanh',
  tax_code: '0312345678',
  period: '2026-Q3',
  exceeds_threshold: true,
  industry_group: '3',
  industry_group_label: 'Nhóm 3 - F&B',
  tax_rates: { gtgt: 3, tncn: 1.5, label: 'F&B' },
  total_revenue: TOTAL_REVENUE,
  annual_revenue: TOTAL_REVENUE,
  estimated_tax: {
    tax_gtgt: 58680000,
    tax_tncn: 29340000,
    total_tax: 88020000,
    rate_gtgt: 0.03,
    rate_tncn: 0.015,
  },
  annual_estimated_tax: {
    tax_gtgt: 58680000,
    tax_tncn: 29340000,
    total_tax: 88020000,
  },
  monthly_breakdown: MONTHLY_BREAKDOWN,
  transactions: [],
};

const BY_REGION = { 'TP.HCM': 12, 'Hà Nội': 8, 'Đắk Lắk': 6, 'Huế': 2 };
const BY_INDUSTRY = { 'F&B': 10, 'Nông sản': 7, 'Bán lẻ': 9, Khác: 3 };

/** Macro stats shared by /tax/dashboard and /tax/stats. */
const TAX_MACRO = {
  hkd_count: 3,
  avg_readiness: 75,
  total_transactions: 12500,
  anomaly_count: 40,
  by_region: BY_REGION,
  by_industry: BY_INDUSTRY,
};

/** Huế (2) and Khác (3) fall under K = 5 so the UI suppresses both cells. */
const TAX_ANONYMOUS = {
  aggregate_transactions: 12500,
  aggregate_anomalies: 40,
  by_region: BY_REGION,
  by_industry: BY_INDUSTRY,
};

function applyReview(
  review: PortalReviewState,
  body: Record<string, unknown>,
  actorId: number | null,
): PortalReviewState {
  const next: PortalReviewState = { ...review };
  if (typeof body.marked_missing_documents === 'boolean') {
    next.marked_missing_documents = body.marked_missing_documents;
  }
  if ('note' in body) {
    next.note = typeof body.note === 'string' ? body.note : null;
  }
  if (body.approve === true) {
    const approver = actorId ?? BANK_USER.id;
    if (next.approved_by_1 == null) next.approved_by_1 = approver;
    else if (next.approved_by_2 == null) next.approved_by_2 = approver;
  } else if (body.approve === false) {
    next.approved_by_1 = null;
    next.approved_by_2 = null;
  }
  return next;
}

/**
 * Resolves bank/tax portal routes plus the analytics endpoints only the bank
 * underwriting screens call. Returns null when the path belongs to the HKD
 * handlers so installMockServer can keep its own chain intact.
 */
export function matchPortalRoute(ctx: PortalRouteContext): PortalResponse | null {
  const { method, apiPath, body, actorId } = ctx;
  const isGet = method === 'GET';

  if (isGet && apiPath.includes('/analytics/trust/merkle-proof')) {
    return { body: merkleProof(ctx.query.metric_id ?? 'financial_health_score') };
  }
  if (method === 'POST' && apiPath.includes('/analytics/trust/verify-merkle-proof')) {
    const proof = Array.isArray(body.proof) ? body.proof : MERKLE_PROOF_STEPS;
    return {
      body: {
        valid: true,
        computed_root: MERKLE_ROOT,
        expected_root: String(body.merkle_root_hash ?? MERKLE_ROOT),
        proof_length: proof.length,
        message: 'Bằng chứng hợp lệ - chuỗi băm khớp Merkle root đã niêm phong',
      },
    };
  }
  if (isGet && apiPath.includes('/analytics/triangulation-matrix')) {
    return { body: TRIANGULATION_MATRIX };
  }

  if (isGet && apiPath.endsWith('/bank/organizations')) {
    return { body: BANK_ORGANIZATIONS };
  }
  if (isGet && apiPath.endsWith('/bank/profiles')) {
    return { body: [bankProfile(ctx.review)] };
  }
  const profileMatch = apiPath.match(/\/bank\/profiles\/(\d+)$/);
  if (isGet && profileMatch) {
    return { body: bankProfile(ctx.review) };
  }
  const reviewMatch = apiPath.match(/\/bank\/profiles\/(\d+)\/review$/);
  if (method === 'PATCH' && reviewMatch) {
    const next = applyReview(ctx.review, body, actorId);
    ctx.review.marked_missing_documents = next.marked_missing_documents;
    ctx.review.note = next.note;
    ctx.review.approved_by_1 = next.approved_by_1;
    ctx.review.approved_by_2 = next.approved_by_2;
    return {
      body: {
        owner_id: Number(reviewMatch[1]),
        marked_missing_documents: next.marked_missing_documents,
        note: next.note,
        approved_by_1: next.approved_by_1,
        approved_by_2: next.approved_by_2,
      },
    };
  }
  const exportMatch = apiPath.match(/\/bank\/export\/(\d+)$/);
  if (isGet && exportMatch) {
    return { body: bankExport() };
  }
  if (isGet && apiPath.endsWith('/bank/data-requests')) {
    return { body: [] };
  }
  if (isGet && apiPath.endsWith('/bank/billing')) {
    return {
      body: {
        unit_price_vnd: 25000,
        used_count: 4,
        total_cost_vnd: 100000,
        breakdown: [{ month: '2026-09', uses: 4, cost_vnd: 100000 }],
        history: [],
      },
    };
  }
  if (isGet && apiPath.includes('/bank/')) {
    return { body: [] };
  }

  if (isGet && apiPath.endsWith('/tax/reports')) {
    return { body: TAX_REPORTS };
  }
  if (isGet && apiPath.endsWith('/tax/dashboard')) {
    return { body: TAX_MACRO };
  }
  if (isGet && apiPath.endsWith('/tax/stats')) {
    return { body: TAX_MACRO };
  }
  if (isGet && apiPath.endsWith('/tax/anonymous-report')) {
    return { body: TAX_ANONYMOUS };
  }
  if (isGet && /\/tax\/compliance\/(\d+)$/.test(apiPath)) {
    return { body: TAX_COMPLIANCE };
  }
  if (isGet && /\/tax\/s2a\/(\d+)$/.test(apiPath)) {
    return { body: TAX_S2A };
  }
  if (isGet && apiPath.includes('/tax/')) {
    return { body: [] };
  }

  return null;
}
