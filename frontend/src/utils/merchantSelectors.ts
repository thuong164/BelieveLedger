import { LEGAL_REFS } from '../constants/legal';
import { DEBT_BURDEN_LABELS } from '../constants/labels';

export interface TodayTransactionItem {
  id?: string | number;
  amount: number;
  transaction_date: string;
  source: string; // 'vietqr' | 'cash' | 'pos' | 'bank_transfer'
  category?: string; // 'revenue' | 'expense' | 'transfer' | 'personal_transfer'
  description?: string;
}

export interface TaxSafetyStatus {
  badge: 'safe' | 'near_threshold' | 'taxable';
  title: string;
  description: string;
  thresholdProgressPct: number;
  annualRevenueVND: number;
  remainingBeforeThreshold: number;
  requiresCashRegisterInvoice: boolean;
  requiresIndustryGroupSelection: boolean;
}

export interface MerchantDashboardViewModel {
  todayInflowAmount: number;
  todayInflowDisplay: string;
  todayInflowCount: number;
  todayVietQRAmount: number;
  todayVietQRInflowDisplay: string;
  todayCashAmount: number;
  todayCashInflowDisplay: string;
  monthlyRevenueAmount: number;
  monthlyRevenueDisplay: string;
  netCashFlowAmount: number;
  netCashFlowDisplay: string;
  isPositiveNetCash: boolean;
  safeCreditLimitAmount: number;
  safeCreditLimitDisplay: string;
  monthlyInstallmentAmount: number;
  monthlyInstallmentDisplay: string;
  fcfdsSurplusAmount: number;
  debtBurdenPct: number;
  debtBurdenBadge: 'safe' | 'moderate' | 'high';
  debtBurdenNote: string;
  borrowingStatusNote: string;
  circuitBreakerActive: boolean;
  taxSafetyStatus: TaxSafetyStatus;

  // Phương án 1: Chuẩn mô hình KiotViet & App Ngân Hàng
  totalAuditedRevenue: number;
  totalAuditedRevenueDisplay: string;
  totalRevenueTxCount: number;
  bankRevenueAmount: number;
  bankRevenueDisplay: string;
  bankRevenueCount: number;
  latestActiveDate: string;
}

/**
 * Lớp chuyển đổi dữ liệu sạch cho Cổng Hộ Kinh Doanh (Merchant Mode).
 * Thay thế hoàn toàn các công thức ước tính giả (Math.round(rev / 30)).
 * Tính toán trực tiếp từ mảng todayTransactions thực tế và phân cấp ngưỡng thuế theo Nghị định 141/2026/NĐ-CP.
 * Phương án 1: Bóc tách doanh thu kỳ kinh doanh đã đối soát đồng bộ Khối 3 và hiển thị dòng tiền sao kê ngân hàng.
 */
export function selectMerchantDashboard(
  healthData: any,
  repaymentData: any,
  s1aData: any,
  todayTransactions: TodayTransactionItem[] = [],
  allTransactions: any[] = []
): MerchantDashboardViewModel {
  // 1. Tính toán dòng tiền thực hôm nay từ todayTransactions (loại trừ chuyển khoản cá nhân/nội bộ)
  const validTodayTx = (todayTransactions || []).filter(
    (t) => t && typeof t.amount === 'number' && t.amount > 0 && t.category !== 'transfer' && t.category !== 'personal_transfer' && t.category !== 'expense'
  );

  const todayInflow = validTodayTx.reduce((sum, t) => sum + t.amount, 0);
  const todayInflowCount = validTodayTx.length;

  const todayVietQR = validTodayTx
    .filter((t) => {
      const s = String(t.source || '').toLowerCase();
      return s.includes('vietqr') || s.includes('bank');
    })
    .reduce((sum, t) => sum + t.amount, 0);

  const todayCash = validTodayTx
    .filter((t) => {
      const s = String(t.source || '').toLowerCase();
      return s.includes('cash') || s.includes('pos');
    })
    .reduce((sum, t) => sum + t.amount, 0);

  // 2. Doanh thu & Hạn mức vay thực tế từ backend
  const rev = healthData?.total_revenue ?? repaymentData?.based_on_revenue ?? 0;
  const net = healthData?.net_cash_flow ?? 0;
  const limit = repaymentData?.safe_credit_limit_12m ?? repaymentData?.safe_credit_limit ?? 0;
  const installment = repaymentData?.monthly_repayment_capacity ?? 0;
  const fcfds = repaymentData?.fcfds ?? 0;
  const isTriggered = Boolean(repaymentData?.circuit_breaker_triggered);

  // 3. Tỷ lệ áp lực nợ FCFDS: Installment / FCFDS * 100%
  let debtBurdenPct = 0;
  let debtBurdenBadge: 'safe' | 'moderate' | 'high' = 'safe';
  let debtBurdenNote = DEBT_BURDEN_LABELS.safe.note;

  if (fcfds > 0 && installment > 0) {
    debtBurdenPct = Math.round((installment / fcfds) * 100);
    if (debtBurdenPct > 50) {
      debtBurdenBadge = 'high';
      debtBurdenNote = DEBT_BURDEN_LABELS.high.note;
    } else if (debtBurdenPct >= 30) {
      debtBurdenBadge = 'moderate';
      debtBurdenNote = DEBT_BURDEN_LABELS.moderate.note;
    }
  }

  // 4. Giám sát ngưỡng 1 tỷ NĐ 141/2026/NĐ-CP & TT 152/2025/TT-BTC
  const THRESHOLD_1B = LEGAL_REFS.TAX_THRESHOLD_1B_VND;
  const THRESHOLD_800M = LEGAL_REFS.TAX_THRESHOLD_NEAR_VND;
  const annualRev = s1aData?.annual_revenue ?? s1aData?.cumulative_revenue ?? (rev > 0 ? rev : 0);
  const rawPct = Math.round((annualRev / THRESHOLD_1B) * 100);
  const remaining = Math.max(0, THRESHOLD_1B - annualRev);

  let taxBadge: 'safe' | 'near_threshold' | 'taxable' = 'safe';
  let taxTitle = `TRONG HẠN MỨC MIỄN THUẾ (${rawPct}%)`;
  let taxDesc = `Doanh thu trong ngưỡng miễn thuế (< 1 tỷ đồng/năm) theo ${LEGAL_REFS.TAX_THRESHOLD_1B}.`;
  let requiresCashRegister = false;
  let requiresIndustryGroup = false;

  if (annualRev >= THRESHOLD_1B) {
    taxBadge = 'taxable';
    taxTitle = `ĐÃ VƯỢT NGƯỠNG (${rawPct}%)`;
    taxDesc = `Bắt buộc áp dụng HĐĐT máy tính tiền và lập sổ S2a-HKD nộp thuế theo % doanh thu (${LEGAL_REFS.TAX_THRESHOLD_1B} & ${LEGAL_REFS.TAX_ACCOUNTING}).`;
    requiresCashRegister = true;
    requiresIndustryGroup = true;
  } else if (annualRev >= THRESHOLD_800M) {
    taxBadge = 'near_threshold';
    taxTitle = `CẢNH BÁO TIỆM CẬN (${rawPct}%)`;
    taxDesc = `Doanh thu đạt trên 80% ngưỡng. Chuẩn bị kết nối giải pháp HĐĐT máy tính tiền theo quy định (${LEGAL_REFS.TAX_THRESHOLD_1B}).`;
    requiresCashRegister = true;
  }

  // 5. Bóc tách doanh thu lũy kế đã đối soát & bóc tách sao kê ngân hàng (Phương án 1)
  const totalAuditedRevenue = annualRev > 0 ? annualRev : rev;

  const validRevenueTxList = (allTransactions || []).filter(
    (t) =>
      t &&
      typeof t.amount === 'number' &&
      t.amount > 0 &&
      t.category !== 'transfer' &&
      t.category !== 'personal_transfer' &&
      t.category !== 'expense'
  );

  const totalRevenueTxCount =
    validRevenueTxList.length > 0
      ? validRevenueTxList.length
      : (s1aData?.transactions?.length ?? s1aData?.total_transactions ?? healthData?.transaction_count ?? 0);

  const BANK_SOURCES = new Set([
    'bank_statement',
    'open_banking',
    'ibanking_statement',
    'vietqr',
    'bank_transfer',
    'bank',
  ]);

  const bankTxList = validRevenueTxList.filter((t) => {
    const s = String(t.source || '').trim().toLowerCase();
    return BANK_SOURCES.has(s) || s.includes('bank') || s.includes('vietqr');
  });

  const bankRevenueAmount = bankTxList.reduce((sum, t) => sum + t.amount, 0);
  const bankRevenueCount = bankTxList.length;

  // Xác định ngày giao dịch gần nhất từ dữ liệu thực tế
  let latestActiveDate = '';
  const allTxDates = (allTransactions || [])
    .map((t) => t.transaction_date)
    .filter(Boolean)
    .sort();
  if (allTxDates.length > 0) {
    const lastIso = allTxDates[allTxDates.length - 1];
    const d = new Date(lastIso);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      latestActiveDate = `${day}/${month}/${year}`;
    }
  }

  return {
    todayInflowAmount: todayInflow,
    todayInflowDisplay:
      todayInflow > 0 ? `${Math.round(todayInflow).toLocaleString('vi-VN')} đ` : '0 đ (Chưa có giao dịch)',
    todayInflowCount,
    todayVietQRAmount: todayVietQR,
    todayVietQRInflowDisplay: `${Math.round(todayVietQR).toLocaleString('vi-VN')} đ`,
    todayCashAmount: todayCash,
    todayCashInflowDisplay: `${Math.round(todayCash).toLocaleString('vi-VN')} đ`,
    monthlyRevenueAmount: annualRev,
    monthlyRevenueDisplay: `${Math.round(annualRev).toLocaleString('vi-VN')} đ`,
    netCashFlowAmount: net,
    netCashFlowDisplay: `${net >= 0 ? '+' : ''}${Math.round(net).toLocaleString('vi-VN')} đ`,
    isPositiveNetCash: net >= 0,
    safeCreditLimitAmount: limit,
    safeCreditLimitDisplay: limit > 0 ? `${Math.round(limit).toLocaleString('vi-VN')} đ` : 'Tạm dừng đề xuất',
    monthlyInstallmentAmount: installment,
    monthlyInstallmentDisplay: installment > 0 ? `${Math.round(installment).toLocaleString('vi-VN')} đ/tháng` : '0 đ',
    fcfdsSurplusAmount: fcfds,
    debtBurdenPct,
    debtBurdenBadge,
    debtBurdenNote,
    borrowingStatusNote: isTriggered
      ? 'Dòng tiền chi phí cao hơn thu về. Hệ thống kích hoạt chốt an toàn, tạm dừng gợi ý gói vay.'
      : 'Dòng tiền kinh doanh ổn định, đủ điều kiện kết nối thẩm định hạn mức vay.',
    circuitBreakerActive: isTriggered,
    taxSafetyStatus: {
      badge: taxBadge,
      title: taxTitle,
      description: taxDesc,
      thresholdProgressPct: rawPct,
      annualRevenueVND: annualRev,
      remainingBeforeThreshold: remaining,
      requiresCashRegisterInvoice: requiresCashRegister,
      requiresIndustryGroupSelection: requiresIndustryGroup,
    },
    // Phương án 1
    totalAuditedRevenue,
    totalAuditedRevenueDisplay: `${Math.round(totalAuditedRevenue).toLocaleString('vi-VN')} đ`,
    totalRevenueTxCount,
    bankRevenueAmount,
    bankRevenueDisplay: `${Math.round(bankRevenueAmount).toLocaleString('vi-VN')} đ`,
    bankRevenueCount,
    latestActiveDate,
  };
}
