export const HEALTH_INDICATORS = [
  { key: 'revenue_stability', name: 'Ổn định doanh thu', weight: 25, description: 'Mức độ đều đặn của dòng tiền vào.' },
  { key: 'liquidity', name: 'Thanh khoản', weight: 25, description: 'Khả năng đáp ứng các khoản phải chi.' },
  { key: 'business_efficiency', name: 'Hiệu quả kinh doanh', weight: 20, description: 'Khả năng tạo lợi nhuận từ doanh thu.' },
  { key: 'financial_discipline', name: 'Kỷ luật tài chính & Thuế', weight: 15, description: 'Mức độ đầy đủ của sổ và chứng từ.' },
  { key: 'data_quality', name: 'Chất lượng dữ liệu', weight: 15, description: 'Mức độ kiểm chứng của nguồn dữ liệu.' },
] as const;

export const PASSPORT_INDICATOR_KEYS = [
  'revenue_stability',
  'liquidity',
  'business_efficiency',
  'financial_discipline',
  'data_quality',
] as const;

export function indicatorStatus(score: number) {
  return score >= 75 ? 'Tốt' : score >= 60 ? 'Ổn định' : 'Cần cải thiện';
}

export function healthGrade(score: number) {
  return score >= 75 ? 'Sức khỏe tốt' : score >= 60 ? 'Vận hành ổn định' : 'Cần cải thiện';
}
