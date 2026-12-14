import { LEGAL_REFS } from './legal';

export const CATEGORY_LABELS: Record<string, string> = {
  revenue: 'Doanh thu',
  expense: 'Chi phí',
  transfer: 'Chuyển khoản',
  tax: 'Thuế',
  loan: 'Vay / Trả nợ',
  other: 'Khác',
};

export const SOURCE_LABELS: Record<string, string> = {
  bank_statement: 'Sao kê ngân hàng (Tier 2)',
  invoice: 'Hóa đơn điện tử (Tier 1B/2)',
  pos: 'POS Bán lẻ (Tier 2)',
  ecommerce: 'Sàn TMĐT (Tier 2)',
  manual: 'Tự khai báo (Tier 3)',
};

export const STATUS_LABELS: Record<string, string> = {
  uploaded: 'Đã tải lên',
  pending: 'Đang xử lý',
  processing: 'Đang xử lý',
  processed: 'Hoàn tất',
  failed: 'Lỗi',
};

export const ROLE_LABELS: Record<string, string> = {
  hkd: 'Hộ kinh doanh',
  bank: 'Ngân hàng',
  tax: 'Cơ quan thuế',
  admin: 'Quản trị',
};

export const RISK_LABELS: Record<string, string> = {
  high_expense_ratio: 'Tỷ lệ chi phí vượt định mức',
  negative_cash_flow: 'Dòng tiền thuần thâm hụt',
  low_trust: 'Độ tin cậy dữ liệu chưa đạt chuẩn',
  anomalies: 'Giao dịch bất thường',
};

export const CONSENT_FIELD_LABELS: Record<string, string> = {
  passport: 'Hộ chiếu tín dụng HKD',
  cash_flow: 'Dòng tiền thuần & Dự báo',
  trust_score: 'Nguồn gốc & Độ tin cậy dữ liệu',
  s1a: `Sổ Kế toán S1a-HKD (${LEGAL_REFS.SHORT.CIRCULAR_152_MICRO})`,
  s2a: `Sổ Thuế S2a-HKD (GTGT/TNCN)`,
  tax_readiness: 'Sẵn sàng tuân thủ thuế',
  health_score: 'Sức khỏe tài chính (FHS)',
};

export const PASSPORT_INDICATOR_LABELS: Record<string, string> = {
  revenue_stability: 'Ổn định doanh thu',
  liquidity: 'Khả năng thanh khoản',
  business_efficiency: 'Hiệu quả kinh doanh',
  financial_discipline: 'Kỷ luật tài chính',
  data_quality: 'Chất lượng dữ liệu',
};

export const REASON_CODE_DESCRIPTIONS: Record<string, string> = {
  R1: 'Doanh thu biến động vừa phải, duy trì liên tục qua các tháng',
  R2: 'Dòng tiền thuần dương trong đa số các tháng quan sát',
  R3: 'Tỷ lệ chi phí trên doanh thu ổn định theo kỳ',
  R4: 'Kỷ luật tài chính tốt, ít giao dịch âm dòng tiền kéo dài',
  R5: 'Dữ liệu có nguồn gốc rõ ràng, tỷ trọng nguồn cấp 1-2 cao',
  'PR-02': 'Doanh thu có nguồn xác thực đa kênh (POS / TMĐT / Hóa đơn điện tử)',
  'PR-04': 'Tỷ trọng dữ liệu cấp 1 & cấp 2 đạt trên 70%',
  'PR-05': 'Kỷ luật tài chính vững chắc, không phát sinh cảnh báo bất thường trong kỳ',
  'AR-01': 'Dòng tiền thuần thâm hụt kéo dài',
  'AR-02': 'Doanh thu biến động mạnh (hệ số biến thiên CV > 0.40)',
  'AR-03': 'Chi phí vận hành chiếm tỷ trọng quá lớn (> 85% doanh thu)',
  'AR-05': 'Dữ liệu chủ yếu từ nguồn cấp 3 - độ tin cậy thấp',
  'AR-06': 'Phát hiện giao dịch bất thường vượt ngưỡng MAD',
  'AR-07': 'Chốt an toàn kích hoạt: Dòng tiền thuần âm hoặc không đủ ngưỡng sinh hoạt gia đình',
};

/** Danh mục trường dữ liệu tối thiểu cho phép Cơ quan Thuế tiếp cận theo Luật 91/2025/QH15 */
export const TAX_AUTHORITY_SCOPES = ['s1a', 's2a', 'tax_readiness'] as const;

/** Nhãn bộ lọc trạng thái ủy quyền đồng nhất giữa Tab và Badge */
export const CONSENT_STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'ACTIVE', label: 'Đang hiệu lực' },
  { key: 'EXPIRED', label: 'Hết hạn' },
  { key: 'REVOKED', label: 'Đã thu hồi' },
] as const;

export interface PartnerBrandMeta {
  shortName: string;
  code: string;
  typeLabel: string;
  badgeClass: string;
  brandTextClass: string;
  accentBorderClass: string;
}

export const CONSENT_PARTNER_METAS: Record<string, PartnerBrandMeta> = {
  BIDV: {
    shortName: 'BIDV',
    code: 'BIDV',
    typeLabel: 'Ngân hàng TMCP',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    brandTextClass: 'text-teal-700 dark:text-teal-400',
    accentBorderClass: 'border-teal-500 ring-teal-500/20',
  },
  VCB: {
    shortName: 'Vietcombank',
    code: 'VCB',
    typeLabel: 'Ngân hàng TMCP',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    brandTextClass: 'text-emerald-700 dark:text-emerald-400',
    accentBorderClass: 'border-emerald-500 ring-emerald-500/20',
  },
  CTG: {
    shortName: 'VietinBank',
    code: 'CTG',
    typeLabel: 'Ngân hàng TMCP',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    brandTextClass: 'text-blue-700 dark:text-blue-400',
    accentBorderClass: 'border-blue-500 ring-blue-500/20',
  },
  TAX: {
    shortName: 'Cơ Quan Thuế',
    code: 'TAX',
    typeLabel: 'Cơ quan Quản lý Thuế',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    brandTextClass: 'text-amber-700 dark:text-amber-400',
    accentBorderClass: 'border-amber-500 ring-amber-500/20',
  },
};

export function getPartnerBrandMeta(nameOrCode?: string | null, type?: string): PartnerBrandMeta {
  const str = (nameOrCode || '').toUpperCase();
  if (type === 'tax' || str.includes('THUẾ') || str.includes('TAX')) {
    return CONSENT_PARTNER_METAS.TAX;
  }
  if (str.includes('BIDV')) return CONSENT_PARTNER_METAS.BIDV;
  if (str.includes('VIETCOMBANK') || str.includes('VCB')) return CONSENT_PARTNER_METAS.VCB;
  if (str.includes('VIETINBANK') || str.includes('CTG')) return CONSENT_PARTNER_METAS.CTG;
  return {
    shortName: nameOrCode || 'Đối tác',
    code: 'PARTNER',
    typeLabel: type === 'bank' ? 'Ngân hàng' : 'Cơ quan quản lý',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    brandTextClass: 'text-slate-700 dark:text-slate-300',
    accentBorderClass: 'border-slate-400 ring-slate-400/20',
  };
}

export function formatConsentRefId(id: number, partnerCode?: string | null): string {
  const code = (partnerCode || 'CNS').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const pad = String(id).padStart(4, '0');
  return `#CNS-2026-${code}-${pad}`;
}


export const TRUST_TIER_LABELS = {
  '1A': {
    code: '1A',
    tier: 'Tier 1A',
    name: 'Mỏ neo ngân hàng (Đối soát Open Banking)',
    badgeName: 'Tier 1A • Mỏ neo ngân hàng',
    description: `Dữ liệu có mỏ neo xác thực độc lập: Open Banking API (OAuth2/mTLS theo ${LEGAL_REFS.SHORT.CIRCULAR_64}) hoặc sao kê ngân hàng đã đối soát Merkle + Triangulation khớp nguồn thứ ba.`,
    colorClass: 'bg-amber-50 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 ring-1 ring-amber-400/30',
    dotColor: 'bg-amber-500',
    confidenceScore: 98,
  },
  '1B': {
    code: '1B',
    tier: 'Tier 1B',
    name: 'Hóa đơn điện tử có mã CQT (Tier 1B)',
    badgeName: 'Tier 1B • Hóa đơn CQT',
    description: 'File XML Hóa đơn điện tử có chữ ký số hợp lệ của Tổng cục Thuế và mã cơ quan thuế xác thực.',
    colorClass: 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-400/30',
    dotColor: 'bg-emerald-500',
    confidenceScore: 92,
  },
  '2': {
    code: '2',
    tier: 'Tier 2',
    name: 'Dữ liệu đối soát POS / iBanking (Tier 2)',
    badgeName: 'Tier 2 • Đối soát POS',
    description: 'Dữ liệu POS xuất từ phần mềm chuẩn và Sao kê iBanking đối soát khớp dòng tiền trong cửa sổ 3-7 ngày.',
    colorClass: 'bg-blue-50 dark:bg-blue-950/80 text-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-700 ring-1 ring-blue-400/30',
    dotColor: 'bg-blue-500',
    confidenceScore: 82,
  },
  '3': {
    code: '3',
    tier: 'Tier 3',
    name: 'Dữ liệu tự khai báo nội bộ (Tier 3)',
    badgeName: 'Tier 3 • Tự khai báo',
    description: 'Dữ liệu tự khai báo, Excel nội bộ hoặc file chưa qua mỏ neo đối soát độc lập bên thứ 3.',
    colorClass: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
    dotColor: 'bg-slate-400',
    confidenceScore: 50,
  },
};

export const XAI_TYPE_LABELS: Record<string, { title: string; severity: 'medium' | 'high' | 'critical'; color: string }> = {
  REVENUE_INFLATION: {
    title: 'Thổi phồng Doanh thu (CSV can thiệp)',
    severity: 'critical',
    color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800',
  },
  INVALID_SIGNATURE_TAMPERED: {
    title: 'Chữ ký số Hóa đơn không hợp lệ / Bị sửa đổi',
    severity: 'critical',
    color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800',
  },
  BENFORD_ANOMALY: {
    title: 'Lệch Quy luật Chữ số Đầu (Benford Law)',
    severity: 'high',
    color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800',
  },
  CASH_CAPTURE_ANOMALY: {
    title: 'Sụt giảm Tỷ lệ Nộp Tiền mặt (Cash Capture)',
    severity: 'medium',
    color: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800',
  },
  MULTI_MONTH_VARIANCE_SPIKE: {
    title: 'Đột biến Dòng tiền Bất thường (MAD Spike)',
    severity: 'high',
    color: 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800',
  },
};

// ----------------------------------------------------------------------------
// 1. DANH MỤC 4 NHÓM NGÀNH THUẾ THEO THÔNG TƯ 40/2021/TT-BTC & NĐ 141/2026/NĐ-CP
// ----------------------------------------------------------------------------
export interface TaxIndustryGroupMeta {
  key: string;
  name: string;
  shortName: string;
  description: string;
  vsicCodes: string;
  vatRatePct: number;
  pitRatePct: number;
  totalRatePct: number;
  vatRateDisplay: string;
  pitRateDisplay: string;
  totalRateDisplay: string;
  vatRate: string;
  pitRate: string;
  totalRate: string;
}

export const TAX_INDUSTRY_GROUPS: Record<string, TaxIndustryGroupMeta> = {
  distribution: {
    key: 'distribution',
    name: 'Phân phối, cung cấp hàng hóa (Bán buôn, bán lẻ, tạp hóa)',
    shortName: 'Phân phối, bán buôn, bán lẻ',
    description: 'Mã VSIC: 45, 46, 47 (bán buôn, bán lẻ hàng hóa, trừ hoa hồng đại lý).',
    vsicCodes: '45, 46, 47',
    vatRatePct: 1.0,
    pitRatePct: 0.5,
    totalRatePct: 1.5,
    vatRateDisplay: '1.0%',
    pitRateDisplay: '0.5%',
    totalRateDisplay: '1.5%',
    vatRate: '1.0%',
    pitRate: '0.5%',
    totalRate: '1.5%',
  },
  services_lodging: {
    key: 'services_lodging',
    name: 'Dịch vụ không bao thầu NVL, lưu trú, làm đẹp',
    shortName: 'Dịch vụ, lưu trú',
    description: 'Mã VSIC: 55 (khách sạn, nhà nghỉ), 68 (cho thuê BĐS), 69-70 (tư vấn), 96 (spa, làm đẹp).',
    vsicCodes: '55, 68, 69-70, 96',
    vatRatePct: 5.0,
    pitRatePct: 2.0,
    totalRatePct: 7.0,
    vatRateDisplay: '5.0%',
    pitRateDisplay: '2.0%',
    totalRateDisplay: '7.0%',
    vatRate: '5.0%',
    pitRate: '2.0%',
    totalRate: '7.0%',
  },
  manufacturing_transport_fb: {
    key: 'manufacturing_transport_fb',
    name: 'Sản xuất, vận tải, dịch vụ ăn uống F&B, xây lắp có bao thầu',
    shortName: 'Sản xuất, vận tải, F&B',
    description: 'Mã VSIC: 56 (quán ăn, cafe, giải khát), 10-33 (chế biến sản xuất), 49 (vận tải), 41-43 (xây dựng).',
    vsicCodes: '56, 10-33, 49, 41-43',
    vatRatePct: 3.0,
    pitRatePct: 1.5,
    totalRatePct: 4.5,
    vatRateDisplay: '3.0%',
    pitRateDisplay: '1.5%',
    totalRateDisplay: '4.5%',
    vatRate: '3.0%',
    pitRate: '1.5%',
    totalRate: '4.5%',
  },
  other: {
    key: 'other',
    name: 'Hoạt động kinh doanh khác',
    shortName: 'Kinh doanh khác',
    description: 'Mã VSIC khác: Các hoạt động sản xuất kinh doanh không thuộc 3 nhóm ngành trên.',
    vsicCodes: 'VSIC khác',
    vatRatePct: 2.0,
    pitRatePct: 1.0,
    totalRatePct: 3.0,
    vatRateDisplay: '2.0%',
    pitRateDisplay: '1.0%',
    totalRateDisplay: '3.0%',
    vatRate: '2.0%',
    pitRate: '1.0%',
    totalRate: '3.0%',
  },
};

export const TAX_INDUSTRY_GROUP_LIST: TaxIndustryGroupMeta[] = Object.values(TAX_INDUSTRY_GROUPS);

// ----------------------------------------------------------------------------
// 2. CHỈ SỐ FHS (FINANCIAL HEALTH SCORE) & TRỌNG SỐ CHUẨN THẨM ĐỊNH
// ----------------------------------------------------------------------------
export interface FhsIndicatorConfig {
  key: string;
  name: string;
  shortName: string;
  weightPct: number;
  weightDisplay: string;
  description: string;
  improvementAdvice: string;
  defaultTier: '1A' | '1B' | '2' | '3';
}

export const FHS_INDICATOR_CONFIGS: Record<string, FhsIndicatorConfig> = {
  revenue_stability: {
    key: 'revenue_stability',
    name: 'Ổn định doanh thu',
    shortName: 'Doanh thu',
    weightPct: 25,
    weightDisplay: '25%',
    description: 'Mức độ đều đặn của dòng tiền vào qua các chu kỳ kinh doanh.',
    improvementAdvice: 'Duy trì dòng tiền vào đều hơn giữa các tuần và xác nhận các giao dịch doanh thu còn thiếu.',
    defaultTier: '1B',
  },
  liquidity: {
    key: 'liquidity',
    name: 'Khả năng thanh khoản',
    shortName: 'Thanh khoản',
    weightPct: 25,
    weightDisplay: '25%',
    description: 'Khả năng đáp ứng các khoản chi trả và nghĩa vụ tài chính ngắn hạn.',
    improvementAdvice: 'Duy trì một khoản dự phòng tối thiểu tương đương một tháng chi phí vận hành.',
    defaultTier: '1A',
  },
  business_efficiency: {
    key: 'business_efficiency',
    name: 'Hiệu quả kinh doanh',
    shortName: 'Hiệu quả',
    weightPct: 20,
    weightDisplay: '20%',
    description: 'Khả năng kiểm soát chi phí và tạo thặng dư từ doanh thu thực nhận.',
    improvementAdvice: 'Rà soát các khoản chi vận hành chưa cần thiết để cải thiện biên lợi nhuận.',
    defaultTier: '2',
  },
  financial_discipline: {
    key: 'financial_discipline',
    name: 'Kỷ luật tài chính & Thuế',
    shortName: 'Kỷ luật',
    weightPct: 15,
    weightDisplay: '15%',
    description: 'Mức độ tuân thủ sổ sách kế toán, chứng từ và không phát sinh số dư âm kéo dài.',
    improvementAdvice: 'Bổ sung chứng từ đầu vào và thực hiện khóa sổ định kỳ hàng tháng.',
    defaultTier: '1B',
  },
  data_quality: {
    key: 'data_quality',
    name: 'Chất lượng dữ liệu & Nguồn gốc',
    shortName: 'Dữ liệu',
    weightPct: 15,
    weightDisplay: '15%',
    description: 'Tỷ trọng dữ liệu có mỏ neo kiểm chứng độc lập (Tier 1A/1B/2 so với Tier 3).',
    improvementAdvice: 'Kết nối thêm Open Banking API, hóa đơn điện tử TCT hoặc POS để giảm dữ liệu tự kê khai.',
    defaultTier: '1B',
  },
};

export const INDICATOR_KEYS = [
  'revenue_stability',
  'liquidity',
  'business_efficiency',
  'financial_discipline',
  'data_quality',
] as const;

export type IndicatorKey = typeof INDICATOR_KEYS[number];

export const INDICATOR_WEIGHTS: Record<string, string> = Object.fromEntries(
  Object.entries(FHS_INDICATOR_CONFIGS).map(([k, v]) => [k, v.weightDisplay])
);

// ----------------------------------------------------------------------------
// 3. THỐNG NHẤT PHÂN HẠNG ĐIỂM FHS & TÍN NHIỆM TÍN DỤNG
// ----------------------------------------------------------------------------
export interface RatingTierMeta {
  grade: 'A' | 'B' | 'C' | 'D';
  gradeDisplay: string;
  fhsLabel: string;
  creditLabel: string;
  meterLabel: string;
  tone: 'success' | 'info' | 'warning' | 'danger';
  colorClasses: string;
  badge: string;
  minScore: number;
}

export const CREDIT_RATING_TIERS: RatingTierMeta[] = [
  {
    grade: 'A',
    gradeDisplay: 'HẠNG A',
    fhsLabel: 'Sức khỏe tài chính rất tốt',
    creditLabel: 'Tín nhiệm cao (Prime SME)',
    meterLabel: 'Hạng A (Rất tốt)',
    tone: 'success',
    colorClasses: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
    badge: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
    minScore: 80,
  },
  {
    grade: 'B',
    gradeDisplay: 'HẠNG B',
    fhsLabel: 'Vận hành ổn định',
    creditLabel: 'Tín nhiệm tốt (Good Credit)',
    meterLabel: 'Hạng B (Đạt chuẩn)',
    tone: 'info',
    colorClasses: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800',
    badge: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800',
    minScore: 65,
  },
  {
    grade: 'C',
    gradeDisplay: 'HẠNG C',
    fhsLabel: 'Cần chú ý cải thiện',
    creditLabel: 'Tín nhiệm trung bình (Fair)',
    meterLabel: 'Hạng C (Cần theo dõi)',
    tone: 'warning',
    colorClasses: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
    badge: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
    minScore: 50,
  },
  {
    grade: 'D',
    gradeDisplay: 'HẠNG D',
    fhsLabel: 'Rủi ro tài chính cao',
    creditLabel: 'Cần kiểm soát rủi ro (Watchlist)',
    meterLabel: 'Hạng D (Cảnh báo rủi ro)',
    tone: 'danger',
    colorClasses: 'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-300 dark:border-red-800',
    badge: 'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-300 dark:border-red-800',
    minScore: 0,
  },
];

export function getCreditRatingTier(score: number): RatingTierMeta {
  const rounded = Math.round(score);
  return CREDIT_RATING_TIERS.find((t) => rounded >= t.minScore) || CREDIT_RATING_TIERS[3];
}

// ----------------------------------------------------------------------------
// 4. PHANH AN TOÀN TÍN DỤNG (CIRCUIT BREAKERS) & ÁP LỰC NỢ FCFDS
// ----------------------------------------------------------------------------
export const CIRCUIT_BREAKER_LABELS = {
  SECTION_TITLE: 'Bóc Tách Khả Năng Trả Nợ FCFDS & Chốt An Toàn Mạch Ngắt',
  SECTION_SUBTITLE: 'Chuẩn thẩm định dòng tiền tự do phục vụ nợ sau khi khấu trừ mức sinh hoạt gia đình tối thiểu.',
  TRIGGERED_BADGE: 'Mạch Ngắt Kích Hoạt: Khóa Hạn Mức',
  READY_BADGE: 'Chốt An Toàn: Mạch Ngắt Sẵn Sàng',
  ALERT_TITLE: 'Tự động dừng cấp tín dụng để bảo vệ hộ kinh doanh:',
  DEFAULT_TRIGGERED_REASON:
    'Dòng tiền ròng hiện tại không đủ bù đắp mức sinh hoạt gia đình tối thiểu theo Nghị định 293/2025/NĐ-CP. Hệ thống tạm khóa hạn mức vay nhằm ngăn ngừa nợ quá tải và rủi ro kiệt quệ thanh khoản.',
  PILLARS: {
    NCF: { label: 'Tiền Ròng Trung Bình (NCF)', hint: 'Tổng thu trừ tổng chi thực tế' },
    LIVING_ALLOWANCE: { label: 'Sinh Hoạt Gia Đình', hint: 'Định mức Nghị định 293/2025/NĐ-CP' },
    FCFDS: { label: 'Dòng Tiền Tự Do FCFDS', hint: 'Đã chiết trừ đệm rủi ro mùa vụ' },
    SAFE_LIMIT: { label: 'Hạn Mức An Toàn 12T (Lvay)', hint: 'Hệ số an toàn trả nợ RC 70%' },
  },
};

export const DEBT_BURDEN_LABELS: Record<'safe' | 'moderate' | 'high', { label: string; badge: string; note: string }> = {
  safe: {
    label: 'Áp lực nợ an toàn',
    badge: 'An toàn',
    note: 'Mức trả góp phù hợp với dòng tiền thặng dư thực tế.',
  },
  moderate: {
    label: 'Áp lực nợ vừa phải',
    badge: 'Vừa sức',
    note: 'Mức trả góp vừa sức; cần duy trì doanh thu ổn định qua POS/QR.',
  },
  high: {
    label: 'Áp lực nợ cao',
    badge: 'Cảnh báo quá tải',
    note: 'Khoản trả góp chiếm tỷ trọng lớn trong dòng tiền thặng dư. Khuyến nghị giảm quy mô khoản vay.',
  },
};

// ----------------------------------------------------------------------------
// 5. KIỂM TOÁN THỐNG KÊ BENFORD (CONFORMITY & RETAIL INTEGRITY)
// ----------------------------------------------------------------------------
export const BENFORD_CONFORMITY_LABELS: Record<
  'close' | 'acceptable' | 'non_conforming',
  {
    code: string;
    label: string;
    badge: string;
    description: string;
    colorClass: string;
  }
> = {
  close: {
    code: 'close',
    label: 'Khớp chặt chẽ (Tuân thủ cao)',
    badge: 'Tuân thủ cao',
    description: 'Độ lệch tuyệt đối trung bình MAD ≤ 0.012, phân phối chữ số đầu khớp chuẩn quy luật thống kê tự nhiên.',
    colorClass: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
  },
  acceptable: {
    code: 'acceptable',
    label: 'Chấp nhận được (Biên độ chuẩn)',
    badge: 'Đạt chuẩn',
    description: 'Độ lệch tuyệt đối trung bình 0.012 < MAD ≤ 0.025, nằm trong dung sai cho phép của giao dịch thương mại.',
    colorClass: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800',
  },
  non_conforming: {
    code: 'non_conforming',
    label: 'Lệch chuẩn thống kê (Không tuân thủ)',
    badge: 'Lệch phân phối',
    description: 'MAD > 0.025, phát hiện cụm số bất thường hoặc dấu hiệu can thiệp nhân tạo vào dữ liệu doanh thu.',
    colorClass: 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800',
  },
};

export const BENFORD_STATUS_LABELS: Record<string, { label: string; badge: string; note: string }> = {
  NORMAL: {
    label: 'Bình thường',
    badge: 'Khớp chuẩn',
    note: 'Dữ liệu giao dịch khớp chuẩn toàn vẹn và chữ ký số hợp lệ.',
  },
  RETAIL_EXEMPT: {
    label: 'Miễn trừ bán lẻ / F&B',
    badge: 'Miễn trừ Benford',
    note: 'Menu F&B giá cố định hoặc đơn hàng đóng gói chuẩn được miễn trừ kiểm tra Benford để tránh báo động giả.',
  },
  SUSPICIOUS: {
    label: 'Nghi vấn lệch phân bổ',
    badge: 'Nghi vấn',
    note: 'Tần suất xuất hiện chữ số đầu lệch nhẹ khỏi phân phối Benford, cần đối chiếu hóa đơn gốc.',
  },
  ANOMALOUS: {
    label: 'Bất thường nghiêm trọng',
    badge: 'Dị biệt cao',
    note: 'Phát hiện can thiệp số liệu hoặc giao dịch làm tròn bất thường vượt ngưỡng kiểm định.',
  },
  INSUFFICIENT_DATA: {
    label: 'Chưa đủ mẫu kiểm định',
    badge: 'Thiếu dữ liệu',
    note: 'Cần tối thiểu 100 giao dịch độc lập để chạy thuật toán phân tích chữ số đầu Benford.',
  },
};

// ----------------------------------------------------------------------------
// 6. KIỂM ĐỊNH SỨC CHỊU ĐỰNG (STRESS TESTING) & CHỈ SỐ DSCR
// ----------------------------------------------------------------------------
export const STRESS_TEST_SCENARIOS: Record<
  string,
  {
    name: string;
    dropPctDisplay: string;
    tag: string;
    status: 'safe' | 'watch' | 'caution';
    statusBadge: string;
    statusZone: string;
    notes: string;
    creditAssessment: string;
  }
> = {
  '-10': {
    name: 'Kịch bản 1: Sốc nhẹ (-10%)',
    dropPctDisplay: '-10%',
    tag: 'Safe',
    status: 'safe',
    statusBadge: 'An Toàn',
    statusZone: 'VÙNG AN TOÀN (SAFE)',
    notes: 'Dòng tiền thặng dư đủ hấp thụ cú sốc ngắn hạn, không cần bổ sung điều khoản tài sản đảm bảo.',
    creditAssessment: 'Đủ điều kiện phê duyệt hạn mức tín chấp theo chính sách tín dụng.',
  },
  '-20': {
    name: 'Kịch bản Giảm 20%',
    dropPctDisplay: '-20%',
    tag: 'Safe',
    status: 'safe',
    statusBadge: 'An Toàn',
    statusZone: 'VÙNG AN TOÀN (SAFE)',
    notes: 'Dòng tiền và đệm tiền mặt cần theo dõi định kỳ.',
    creditAssessment: 'Duy trì hạn mức thông thường, báo cáo giám sát dòng tiền mỗi 60 ngày.',
  },
  '-25': {
    name: 'Kịch bản 2: Sốc vừa (-25%)',
    dropPctDisplay: '-25%',
    tag: 'Watch',
    status: 'watch',
    statusBadge: 'Theo Dõi',
    statusZone: 'VÙNG THEO DÕI (WATCH)',
    notes: 'Cần yêu cầu duy trì tài khoản phong tỏa dự phòng nợ 1 kỳ hoặc cam kết duy trì doanh thu qua POS/QR.',
    creditAssessment: 'Khuyến nghị cấp hạn mức vừa phải, giám sát dòng tiền định kỳ 30 ngày.',
  },
  '-30': {
    name: 'Kịch bản Giảm 30%',
    dropPctDisplay: '-30%',
    tag: 'Watch',
    status: 'watch',
    statusBadge: 'Theo Dõi',
    statusZone: 'VÙNG THEO DÕI (WATCH)',
    notes: 'Áp lực dòng tiền gia tăng, khuyến nghị cắt giảm các khoản chi định kỳ.',
    creditAssessment: 'Thắt chặt thời hạn vay dưới 9 tháng, yêu cầu bảo lãnh hoặc giữ số dư tối thiểu.',
  },
  '-40': {
    name: 'Kịch bản 3: Sốc nặng (-40%)',
    dropPctDisplay: '-40%',
    tag: 'Caution',
    status: 'caution',
    statusBadge: 'Cảnh Báo',
    statusZone: 'CẢNH BÁO RỦI RO (DISTRESS)',
    notes: 'Hạn chế thời hạn cho vay dưới 6 tháng hạn mức quay vòng, bắt buộc có bảo lãnh cá nhân hoặc tài sản thế chấp phụ.',
    creditAssessment: 'Cảnh báo rủi ro thanh khoản cao; DSCR không đủ bù đắp nghĩa vụ nợ nếu thiếu vốn đối ứng.',
  },
};

export const DSCR_EVALUATION_LABELS = {
  SAFE: { label: '(Tốt)', min: 1.5, text: '≥ 1.5x (Vùng an toàn tín dụng)' },
  ACCEPTABLE: { label: '(Đạt)', min: 1.1, text: '1.1x - 1.5x (Ngưỡng hòa vốn dòng tiền)' },
  DISTRESS: { label: '(Dưới chuẩn)', min: 0, text: '< 1.1x (Nguy cơ thiếu hụt dòng tiền trả nợ)' },
};

export const getDscrStatusZone = (dscr: number): {
  label: string;
  tone: 'safe' | 'watch' | 'distress';
  statusZone: string;
  badgeClasses: string;
} => {
  if (dscr >= 1.5) {
    return {
      label: 'An Toàn',
      tone: 'safe',
      statusZone: 'VÙNG AN TOÀN (SAFE)',
      badgeClasses: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    };
  }
  if (dscr >= 1.0) {
    return {
      label: 'Theo Dõi',
      tone: 'watch',
      statusZone: 'VÙNG THEO DÕI (WATCH)',
      badgeClasses: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    };
  }
  return {
    label: 'Cảnh Báo',
    tone: 'distress',
    statusZone: 'CẢNH BÁO RỦI RO (DISTRESS)',
    badgeClasses: 'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800',
  };
};

// ----------------------------------------------------------------------------
// 7. TRẠNG THÁI TUÂN THỦ THUẾ & GIÁM SÁT NGƯỠNG 1 TỶ
// ----------------------------------------------------------------------------
export const TAX_COMPLIANCE_STATUS_LABELS = {
  MONITORING_THRESHOLD_BADGE: 'Ngưỡng giám sát 1 tỷ VND',
  EXCEEDS_THRESHOLD_BADGE: 'Vượt ngưỡng 1 tỷ',
  MONITORING_BADGE: 'Đang theo dõi',
  REVIEW_NEEDED_BADGE: (count: number) => `${count} giao dịch cần rà soát`,
  FORM_S1A_NAME: `Mẫu S1a-HKD (≤ 1 tỷ)`,
  FORM_S2A_NAME: `Mẫu S2a-HKD (> 1 tỷ)`,
  EXEMPTION_NOTICE_TITLE: `0 đ (Miễn thuế ${LEGAL_REFS.SHORT.DECREE_141_MICRO})`,
  EXEMPTION_NOTICE_DESC: `Hộ kinh doanh có doanh thu năm dưới 1 tỷ đồng thuộc diện miễn thuế theo ${LEGAL_REFS.DECREE_141_2026} (${LEGAL_REFS.FORM_S1A}). Số liệu thuế theo nhóm ngành chỉ mang tính tham khảo.`,
  NO_ANOMALY_CLEAN: 'Chưa phát hiện giao dịch bất thường theo bộ quy tắc kiểm tra hiện tại.',
};

// ----------------------------------------------------------------------------
// 8. CỔNG ĐIỀU HƯỚNG (PORTAL SUBHEADERS) & NAVIGATION GROUPS
// ----------------------------------------------------------------------------
export const PORTAL_METAS = {
  hkd: {
    role: 'hkd',
    sidebarSubtitle: `Hộ Kinh Doanh • ${LEGAL_REFS.SHORT.CIRCULAR_152_MICRO}`,
    topbarTitle: 'Cổng Hộ Kinh Doanh',
    topbarDescription: `Chuẩn hóa Sổ S1a/S2a theo ${LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR} & ${LEGAL_REFS.DECREE_141_2026}`,
  },
  bank: {
    role: 'bank',
    sidebarSubtitle: `Cổng Ngân Hàng • ${LEGAL_REFS.SHORT.LAW_32_SHORT}`,
    topbarTitle: 'Cổng Thẩm Định Ngân Hàng',
    topbarDescription: `Thẩm định hồ sơ tín dụng số & đối soát dòng tiền theo ${LEGAL_REFS.BANKING_CREDIT_LAW}`,
  },
  tax: {
    role: 'tax',
    sidebarSubtitle: `Cổng Thuế • ${LEGAL_REFS.SHORT.CIRCULAR_152_MICRO}`,
    topbarTitle: 'Cơ Quan Quản Lý Thuế',
    topbarDescription: 'Giám sát tuân thủ thuế & đối soát hóa đơn điện tử máy tính tiền',
  },
  admin: {
    role: 'admin',
    sidebarSubtitle: 'Quản Trị Hệ Thống',
    topbarTitle: 'Bảng Điều Khiển Quản Trị Hệ Thống',
    topbarDescription: 'Kiểm toán CSDL, Nguồn gốc dữ liệu & Cấu hình bảo mật',
  },
};

export const BANK_PROFILE_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  missing_documents: {
    label: 'Thiếu hồ sơ',
    cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  risk_alert: {
    label: 'Có cảnh báo',
    cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  },
  waiting_passport: {
    label: 'Chờ hồ sơ tín dụng',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  ready_underwriting: {
    label: 'Sẵn sàng thẩm định',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
};

// ----------------------------------------------------------------------------
// 9. QUY TRÌNH CAN THIỆP HUMAN-IN-THE-LOOP (HITL) TRÊN XAI PANEL
// ----------------------------------------------------------------------------
export const HITL_ACTION_LABELS = {
  CONFIRM_CLASSIFICATION: {
    key: 'confirm_classification',
    label: 'Xác nhận phân loại',
    description: 'Chấp thuận đề xuất phân loại tự động của thuật toán.',
  },
  RECLASSIFY_EQUITY: {
    key: 'reclassify_equity',
    label: 'Chuyển Tiền Riêng Chủ Hộ',
    description: `Chuyển đổi giao dịch thành dòng vốn chủ hộ / rút hoặc nộp tiền riêng không tính thuế theo ${LEGAL_REFS.SHORT.CIRCULAR_152}.`,
  },
  REQUEST_FIELD_AUDIT: {
    key: 'request_field_audit',
    label: 'Thẩm định thực địa',
    description: 'Yêu cầu kiểm tra hóa đơn chứng từ giấy tại địa điểm kinh doanh.',
  },
};

// ----------------------------------------------------------------------------
// 10. TÀI KHOẢN DEMO HỆ THỐNG PHỤC VỤ TRẢI NGHIỆM ĐA CHIỀU (QUY CHUẨN 09/2026)
// ----------------------------------------------------------------------------
export interface DemoPersona {
  id: string;
  email: string;
  password: 'password123';
  role: 'hkd' | 'bank' | 'tax' | 'admin';
  category: 'hkd' | 'bank' | 'mgmt';
  name: string;
  subName?: string;
  badge: string;
  badgeCls: string;
  desc: string;
  meta: string;
}

export const AUTH_DEMO_CATEGORIES = [
  { key: 'hkd', label: 'Hộ Kinh Doanh', count: 3 },
  { key: 'bank', label: 'Ngân Hàng', count: 3 },
  { key: 'mgmt', label: 'Quản Lý & Thuế', count: 2 },
] as const;

export const AUTH_DEMO_PERSONAS: DemoPersona[] = [
  // 3 Hộ Kinh Doanh
  {
    id: 'hkd1',
    email: 'demo-hkd@believeledger.vn',
    password: 'password123',
    role: 'hkd',
    category: 'hkd',
    name: 'Hộ KD Cà Phê Xanh',
    subName: 'F&B • TP. Hồ Chí Minh • MST 0312345678',
    badge: 'FHS 30 • Hạng D (Báo động)',
    badgeCls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    desc: 'Thâm hụt dòng tiền âm (-738 triệu), phục vụ demo cảnh báo sớm & tái cơ cấu',
    meta: 'Nhóm 3 TT 40/2021 (Thuế 4.5%)',
  },
  {
    id: 'hkd2',
    email: 'demo-hkd2@believeledger.vn',
    password: 'password123',
    role: 'hkd',
    category: 'hkd',
    name: 'Hộ KD Nông Sản Tây Nguyên',
    subName: 'Nông sản • Đắk Lắk • MST 6001234567',
    badge: 'Doanh thu > 1 tỷ • Sổ S2a',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    desc: `Quy mô lớn > 1 tỷ/năm, tính thuế theo % doanh thu theo ${LEGAL_REFS.TAX_ACCOUNTING_CIRCULAR}`,
    meta: `Nhóm 1 ${LEGAL_REFS.SHORT.CIRCULAR_40_MICRO} (Thuế 1.5%)`,
  },
  {
    id: 'hkd3',
    email: 'demo-hkd3@believeledger.vn',
    password: 'password123',
    role: 'hkd',
    category: 'hkd',
    name: 'Hộ KD Thời Trang Hà Thành',
    subName: 'Bán lẻ may mặc • Hà Nội • MST 0109876543',
    badge: 'Đa kênh • Đối soát 3 bên',
    badgeCls: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    desc: 'Omnichannel Shopee + POS KiotViet + Bank, kiểm định luật Benford',
    meta: `Nhóm 1 ${LEGAL_REFS.SHORT.CIRCULAR_40_MICRO} (Thuế 1.5%)`,
  },
  // 3 Ngân Hàng
  {
    id: 'vcb',
    email: 'demo-vcb@believeledger.vn',
    password: 'password123',
    role: 'bank',
    category: 'bank',
    name: 'Vietcombank (Demo)',
    subName: 'Cán bộ Thẩm định Tín dụng SME',
    badge: 'Thẩm định tín dụng',
    badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    desc: `Thẩm định hạn mức tín dụng và luân chuyển dòng tiền HKD theo ${LEGAL_REFS.SHORT.LAW_32_SHORT}`,
    meta: 'Đối tác VCB • 2 Hồ sơ (S1a & S2a > 1 tỷ)',
  },
  {
    id: 'bidv',
    email: 'demo-bidv@believeledger.vn',
    password: 'password123',
    role: 'bank',
    category: 'bank',
    name: 'BIDV SME Banking (Demo)',
    subName: 'Cán bộ Tín dụng Chuỗi cung ứng',
    badge: 'Tài trợ chuỗi cung ứng',
    badgeCls: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    desc: 'Tài trợ vốn lưu động và thẩm định bảo lãnh thu mua nông sản',
    meta: 'Đối tác BIDV • Chuỗi nông sản (1 Pending Request)',
  },
  {
    id: 'vietin',
    email: 'demo-vietin@believeledger.vn',
    password: 'password123',
    role: 'bank',
    category: 'bank',
    name: 'VietinBank SME (Demo)',
    subName: 'Cán bộ Chấm điểm Tín dụng Số',
    badge: 'Chấm điểm tín dụng số',
    badgeCls: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
    desc: `Chấm điểm rủi ro tự động qua Open API ${LEGAL_REFS.OPEN_API_TECHNICAL}`,
    meta: `Đối tác VietinBank • Đa kênh & Masking ${LEGAL_REFS.SHORT.DECREE_356_MICRO}`,
  },
  // 2 Cơ Quan Quản Lý & Thuế
  {
    id: 'tax',
    email: 'demo-tax@believeledger.vn',
    password: 'password123',
    role: 'tax',
    category: 'mgmt',
    name: 'Chi cục Thuế (Demo)',
    subName: 'Cán bộ Quản lý Thuế HKD',
    badge: `Giám sát thuế ${LEGAL_REFS.SHORT.CIRCULAR_152_MICRO}`,
    badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    desc: `Giám sát Mẫu S1a/S2a và mức độ sẵn sàng kê khai khi bỏ thuế khoán (${LEGAL_REFS.SHORT.RES_198_MICRO})`,
    meta: 'Cơ quan quản lý thuế',
  },
  {
    id: 'admin',
    email: 'demo-admin@believeledger.vn',
    password: 'password123',
    role: 'admin',
    category: 'mgmt',
    name: 'BelieveLedger Admin',
    subName: 'Quản Trị Viên Hệ Thống',
    badge: 'Quản trị hệ thống',
    badgeCls: 'bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    desc: 'Kiểm toán hệ thống, phân quyền đối tác và nhật ký bảo mật',
    meta: 'Quản trị cấp cao',
  },
];

export const TAX_CODE_REGEX = /^(\d{10}|\d{10}-\d{3}|\d{13})$/;

