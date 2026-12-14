/**
 * Hằng số cấu hình ủy quyền chia sẻ dữ liệu (Consent Presets)
 * Căn cứ pháp lý: Luật 91/2025/QH15, Nghị định 356/2025/NĐ-CP (kế thừa Nghị định 13/2023/NĐ-CP) & Thông tư 64/2024/TT-NHNN
 */

/** Gói chia sẻ khớp menu Tài chính HKD → Cổng thẩm định ngân hàng */
export const FINANCE_BANK_PRESET: Record<string, boolean> = {
  passport: true,
  health_score: true,
  trust_score: true,
  cash_flow: true,
  tax_readiness: true,
  s1a: false,
  s2a: false,
};

export type FinanceShareSource = 'health' | 'passport' | 'forecast' | 'dashboard';
 
export const FINANCE_SHARE_SOURCE_LABELS: Record<FinanceShareSource, string> = {
  health: 'Sức khỏe tài chính',
  passport: 'Hộ chiếu tín dụng HKD',
  forecast: 'Dự báo dòng tiền 30 ngày',
  dashboard: 'Bàn làm việc HKD',
};

export const FINANCE_PRESET_ITEMS = [
  { key: 'passport', label: 'Hộ chiếu tín dụng HKD' },
  { key: 'health_score', label: 'Sức khỏe tài chính (FHS)' },
  { key: 'trust_score', label: 'Độ tin cậy dữ liệu' },
  { key: 'cash_flow', label: 'Dòng tiền & dự báo 30 ngày' },
  { key: 'tax_readiness', label: 'Sẵn sàng quyết toán thuế' },
] as const;
