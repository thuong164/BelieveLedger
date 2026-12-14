import { describe, it, expect } from 'vitest';
import { selectMerchantDashboard } from '../merchantSelectors';

describe('merchantSelectors: selectMerchantDashboard', () => {
  it('tính đúng dòng tiền hôm nay từ todayTransactions và loại bỏ transfer lẫn personal_transfer', () => {
    const transactions = [
      { id: 1, amount: 150000, source: 'vietqr', category: 'revenue', transaction_date: '2026-09-09' },
      { id: 2, amount: 50000, source: 'cash', category: 'revenue', transaction_date: '2026-09-09' },
      { id: 3, amount: 2000000, source: 'bank_transfer', category: 'personal_transfer', transaction_date: '2026-09-09' }, // Phải bị loại
      { id: 4, amount: 5000000, source: 'bank_transfer', category: 'transfer', transaction_date: '2026-09-09' }, // Phải bị loại
      { id: 5, amount: -30000, source: 'cash', category: 'expense', transaction_date: '2026-09-09' }, // Số âm phải bị loại khỏi inflow
    ];

    const result = selectMerchantDashboard(null, null, null, transactions as any);

    expect(result.todayInflowAmount).toBe(200000);
    expect(result.todayInflowCount).toBe(2);
    expect(result.todayVietQRAmount).toBe(150000);
    expect(result.todayCashAmount).toBe(50000);
  });

  it('xử lý an toàn khi mảng todayTransactions rỗng', () => {
    const result = selectMerchantDashboard(null, null, null, []);

    expect(result.todayInflowAmount).toBe(0);
    expect(result.todayInflowCount).toBe(0);
    expect(result.todayInflowDisplay).toContain('0 đ');
  });

  it('giám sát đúng 3 trạng thái ngưỡng thuế 1 tỷ theo Nghị định 141/2026/NĐ-CP', () => {
    // Trạng thái 1: Dưới 800 triệu -> Safe, miễn thuế
    const resSafe = selectMerchantDashboard(null, null, { annual_revenue: 450000000 });
    expect(resSafe.taxSafetyStatus.badge).toBe('safe');
    expect(resSafe.taxSafetyStatus.requiresCashRegisterInvoice).toBe(false);
    expect(resSafe.taxSafetyStatus.thresholdProgressPct).toBe(45);
    expect(resSafe.taxSafetyStatus.remainingBeforeThreshold).toBe(550000000);

    // Trạng thái 2: 800 triệu đến 1 tỷ -> Near threshold (80%), cảnh báo HĐĐT máy tính tiền
    const resNear = selectMerchantDashboard(null, null, { annual_revenue: 850000000 });
    expect(resNear.taxSafetyStatus.badge).toBe('near_threshold');
    expect(resNear.taxSafetyStatus.requiresCashRegisterInvoice).toBe(true);
    expect(resNear.taxSafetyStatus.requiresIndustryGroupSelection).toBe(false);
    expect(resNear.taxSafetyStatus.thresholdProgressPct).toBe(85);

    // Trạng thái 3: Từ 1 tỷ trở lên -> Taxable, nộp thuế theo % và bắt buộc chọn nhóm ngành
    const resTaxable = selectMerchantDashboard(null, null, { annual_revenue: 1200000000 });
    expect(resTaxable.taxSafetyStatus.badge).toBe('taxable');
    expect(resTaxable.taxSafetyStatus.requiresCashRegisterInvoice).toBe(true);
    expect(resTaxable.taxSafetyStatus.requiresIndustryGroupSelection).toBe(true);
    expect(resTaxable.taxSafetyStatus.remainingBeforeThreshold).toBe(0);
  });

  it('phân loại chính xác áp lực nợ FCFDS và chốt an toàn mạch ngắt', () => {
    // Gánh nặng nợ an toàn (< 30%)
    const resSafe = selectMerchantDashboard(
      null,
      {
        monthly_repayment_capacity: 9000000,
        fcfds: 50000000,
        safe_credit_limit_12m: 100000000,
      },
      null
    );
    expect(resSafe.debtBurdenPct).toBe(18);
    expect(resSafe.debtBurdenBadge).toBe('safe');
    expect(resSafe.circuitBreakerActive).toBe(false);

    // Gánh nặng nợ cao (> 50%)
    const resHigh = selectMerchantDashboard(
      null,
      {
        monthly_repayment_capacity: 35000000,
        fcfds: 50000000,
        safe_credit_limit_12m: 150000000,
      },
      null
    );
    expect(resHigh.debtBurdenPct).toBe(70);
    expect(resHigh.debtBurdenBadge).toBe('high');

    // Mạch ngắt an toàn kích hoạt
    const resTriggered = selectMerchantDashboard(
      null,
      {
        circuit_breaker_triggered: true,
        safe_credit_limit_12m: 0,
      },
      null
    );
    expect(resTriggered.circuitBreakerActive).toBe(true);
    expect(resTriggered.safeCreditLimitDisplay).toBe('Tạm dừng đề xuất');
    expect(resTriggered.borrowingStatusNote).toContain('chốt an toàn');
  });

  it('Phương án 1: tính đúng Doanh thu kỳ kinh doanh đã đối soát, bóc tách sao kê ngân hàng và xác định ngày giao dịch gần nhất', () => {
    const allTransactions = [
      { id: 101, amount: 1000000, source: 'BANK_STATEMENT', category: 'revenue', transaction_date: '2026-07-28T09:00:00' },
      { id: 102, amount: 500000, source: 'bank_transfer', category: 'revenue', transaction_date: '2026-07-29T14:30:00' },
      { id: 103, amount: 300000, source: 'POS', category: 'revenue', transaction_date: '2026-07-30T16:00:00' },
      { id: 104, amount: 2000000, source: 'BANK_STATEMENT', category: 'transfer', transaction_date: '2026-07-30T17:00:00' }, // Loại trừ vì là transfer
      { id: 105, amount: -150000, source: 'cash', category: 'expense', transaction_date: '2026-07-30T18:00:00' }, // Loại trừ vì là expense
    ];

    const s1aData = {
      annual_revenue: 1697955000,
      total_transactions: 3,
    };

    const res = selectMerchantDashboard(null, null, s1aData, [], allTransactions as any);

    // 1. Doanh thu kỳ kinh doanh đã đối soát đồng bộ với Khối 3
    expect(res.totalAuditedRevenue).toBe(1697955000);
    expect(res.totalAuditedRevenueDisplay).toContain('1.697.955.000 đ');

    // 2. Tổng số giao dịch bán hàng đã làm sạch & đối soát
    expect(res.totalRevenueTxCount).toBe(3);

    // 3. Dòng tiền ngân hàng (sao kê) bóc tách chính xác
    expect(res.bankRevenueAmount).toBe(1500000);
    expect(res.bankRevenueCount).toBe(2);
    expect(res.bankRevenueDisplay).toContain('1.500.000 đ');

    // 4. Ngày giao dịch gần nhất
    expect(res.latestActiveDate).toBe('30/07/2026');
  });
});
