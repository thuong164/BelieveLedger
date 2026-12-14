import { useState, useMemo } from 'react';
import {
  SlidersHorizontal,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Coins,
  CheckCircle2,
} from 'lucide-react';
import type { StressScenarioDetail } from '../../types';
import { STRESS_TEST_SCENARIOS, getDscrStatusZone } from '../../constants/labels';
import MaskableAmount from '../ui/MaskableAmount';

export interface StressTestViewProps {
  baselineRevenue?: number;
  baselineNetCashFlow?: number;
  monthlyDebtService?: number;
  scenarios?: Record<string, StressScenarioDetail | Record<string, unknown>>;
  onScenarioSelect?: (scenarioKey: string) => void;
  className?: string;
  showComparisonTable?: boolean;
}

function num(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Chấp nhận cả camelCase (FE) và snake_case (API thô) - bảo đảm tính nhất quán DSCR Basel III. */
function normalizeScenario(key: string, raw: StressScenarioDetail | Record<string, unknown>): StressScenarioDetail {
  const sc = raw as Record<string, unknown>;
  const rawDrop = num(sc.dropPct ?? sc.revenue_drop_pct);
  // FE dùng dropPct âm (-10); API revenue_drop_pct dương (10).
  const dropPct = rawDrop > 0 ? -rawDrop : rawDrop;
  const cashBufferMonths = num(sc.cashBufferMonths ?? sc.cash_buffer_months);
  const dscr = num(sc.dscr);
  const zone = getDscrStatusZone(dscr);

  // Chuẩn mực Basel III: DSCR là tiêu chí tiên quyết. Nếu DSCR < 1.0 thì BẮT BUỘC là 'caution', không thể là 'safe' hay 'watch'.
  const status: StressScenarioDetail['status'] =
    zone.tone === 'safe'
      ? (String(sc.status) === 'watch' ? 'watch' : 'safe')
      : zone.tone === 'watch'
      ? 'watch'
      : 'caution';

  const dropAbs = Math.abs(dropPct);
  let notes = String(sc.notes ?? '');
  if (dscr < 1.0 && (!notes || notes.includes('đảm bảo khả năng trả nợ tốt') || notes.includes('ổn định') || notes.includes('thặng dư'))) {
    notes = `Kịch bản sụt giảm ${dropAbs}%: Cảnh báo thâm hụt dòng tiền (DSCR = ${dscr.toFixed(2)}x < 1.0x), không đủ bù đắp nghĩa vụ nợ từ dòng tiền vận hành.`;
  } else if (!notes) {
    notes = dscr >= 1.5
      ? `Kịch bản sụt giảm ${dropAbs}%: Dòng tiền vận hành thặng dư vững chắc (DSCR = ${dscr.toFixed(2)}x ≥ 1.5x), đảm bảo khả năng trả nợ tốt.`
      : `Kịch bản sụt giảm ${dropAbs}%: Dòng tiền hòa vốn vừa đủ bù đắp nghĩa vụ nợ (DSCR = ${dscr.toFixed(2)}x), cần theo dõi định kỳ.`;
  }

  const creditAssessment =
    status === 'safe'
      ? 'Đủ điều kiện phê duyệt hạn mức tín chấp theo chính sách tín dụng.'
      : status === 'watch'
      ? 'Cần theo dõi dòng tiền định kỳ và duy trì tài khoản thu hộ.'
      : 'Cảnh báo thâm hụt dòng tiền sau sốc. Cần thẩm tra thực địa và bổ sung biện pháp bảo đảm rủi ro (TSBĐ).';

  return {
    key: String(sc.key ?? key),
    name: String(sc.name ?? `Kịch bản ${key}`),
    dropPct,
    stressedRevenue: num(sc.stressedRevenue ?? sc.stressed_monthly_revenue),
    monthlyRepaymentCapacity: num(sc.monthlyRepaymentCapacity ?? sc.monthly_repayment_capacity),
    dscr,
    cashBufferMonths,
    liquidityRunwayDays: num(sc.liquidityRunwayDays, Math.round(cashBufferMonths * 30)),
    status,
    notes,
    creditAssessment,
  };
}

export default function StressTestView({
  baselineRevenue = 0,
  baselineNetCashFlow = 0,
  monthlyDebtService = 0,
  scenarios: customScenarios,
  onScenarioSelect,
  className = '',
  showComparisonTable = true,
}: StressTestViewProps) {
  const [selectedKey, setSelectedKey] = useState<string>('-10');

  const defaultScenarios: Record<string, StressScenarioDetail> = useMemo(() => {
    const debtSvc = monthlyDebtService > 0 ? monthlyDebtService : Math.max(Math.round((baselineRevenue * 0.3) / 12), 1);
    const mNet = baselineNetCashFlow / 6;

    const calcScenario = (key: string, name: string, dropPct: number, factor: number, status: 'safe' | 'watch' | 'caution', notes: string, creditAssessment: string): StressScenarioDetail => {
      const stressedRev = Math.round(baselineRevenue * factor);
      const repaymentCap = Math.max(Math.round((baselineRevenue * factor * 0.3) / 12), 0);
      const stressedNet = Math.max(mNet * factor, 0);
      const dscr = debtSvc > 0 ? Number((stressedNet / debtSvc).toFixed(2)) : 0;
      const cashBufferMonths = debtSvc > 0 ? Number((stressedNet / debtSvc).toFixed(1)) : 0;
      const liquidityRunwayDays = Math.round(cashBufferMonths * 30);

      return {
        key,
        name,
        dropPct,
        stressedRevenue: stressedRev,
        monthlyRepaymentCapacity: repaymentCap,
        dscr,
        cashBufferMonths,
        liquidityRunwayDays,
        status,
        notes,
        creditAssessment,
      };
    };

    return {
      '-10': calcScenario(
        '-10',
        STRESS_TEST_SCENARIOS['-10'].name,
        -10,
        0.9,
        STRESS_TEST_SCENARIOS['-10'].status,
        STRESS_TEST_SCENARIOS['-10'].notes,
        STRESS_TEST_SCENARIOS['-10'].creditAssessment
      ),
      '-25': calcScenario(
        '-25',
        STRESS_TEST_SCENARIOS['-25'].name,
        -25,
        0.75,
        STRESS_TEST_SCENARIOS['-25'].status,
        STRESS_TEST_SCENARIOS['-25'].notes,
        STRESS_TEST_SCENARIOS['-25'].creditAssessment
      ),
      '-40': calcScenario(
        '-40',
        STRESS_TEST_SCENARIOS['-40'].name,
        -40,
        0.6,
        STRESS_TEST_SCENARIOS['-40'].status,
        STRESS_TEST_SCENARIOS['-40'].notes,
        STRESS_TEST_SCENARIOS['-40'].creditAssessment
      ),
    };
  }, [baselineRevenue, baselineNetCashFlow, monthlyDebtService]);

  const activeScenarios = useMemo(() => {
    const source =
      customScenarios !== undefined
        ? customScenarios
        : defaultScenarios;
    const normalized: Record<string, StressScenarioDetail> = {};
    for (const [key, value] of Object.entries(source)) {
      normalized[key] = normalizeScenario(key, value);
    }
    return normalized;
  }, [customScenarios, defaultScenarios]);

  const scenarioKeys = Object.keys(activeScenarios);
  const currentScenario =
    activeScenarios[selectedKey]
    ?? activeScenarios['-10']
    ?? activeScenarios[scenarioKeys[0]];

  const handleSelect = (key: string) => {
    setSelectedKey(key);
    if (onScenarioSelect) {
      onScenarioSelect(key);
    }
  };

  const getDscrColor = (dscr: number) => {
    if (dscr >= 1.5) return 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800';
    if (dscr >= 1.1) return 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800';
    return 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800';
  };

  const getDscrGaugePct = (dscr: number) => {
    // Normalizes 0.0 -> 3.0 scale into 0 - 100%
    return Math.min(100, Math.max(0, (dscr / 3.0) * 100));
  };

  if (!currentScenario) {
    return (
      <div className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-5 text-sm text-slate-500 ${className}`}>
        Chưa có dữ liệu kiểm tra sức chịu tải dòng tiền (Stress Test) để hiển thị.
      </div>
    );
  }

  return (
    <div className={`space-y-5 ${className}`}>
      {/* Header & Scenario Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-emerald-700 dark:text-emerald-400" />
            Kiểm Định Sức Chịu Đựng Dòng Tiền (Stress Testing)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
            Mô phỏng 3 kịch bản sụt giảm doanh thu (-10%, -25%, -40%) để đánh giá khả năng trả nợ và đệm thanh khoản.
          </p>
        </div>

        {/* 3 Scenario Toggle Buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 shrink-0">
          {[
            { key: '-10', label: 'Sốc nhẹ (-10%)' },
            { key: '-25', label: 'Sốc vừa (-25%)' },
            { key: '-40', label: 'Sốc nặng (-40%)' },
          ].map((item) => {
            const isSelected = selectedKey === item.key;
            const sc = activeScenarios[item.key];
            const zone = getDscrStatusZone(sc ? sc.dscr : (item.key === '-10' ? 1.5 : item.key === '-25' ? 1.1 : 0.8));
            return (
              <button
                key={item.key}
                type="button"
                data-testid={`stress-chip-${item.key}`}
                onClick={() => handleSelect(item.key)}
                className={`py-1.5 px-3 rounded-xl text-xs font-semibold transition-colors duration-150 cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm border border-slate-300 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`text-[0.625rem] px-1.5 py-0.5 rounded uppercase font-bold border ${zone.badgeClasses}`}
                >
                  {zone.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Active Scenario Hero Card */}
      <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-5 sm:p-6 space-y-5">
          {/* Top Row: Scenario Title & Status Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <div>
              <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Kịch bản đang chọn:
              </span>
              <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 m-0">
                {currentScenario.name}
              </h4>
            </div>

            {(() => {
              const currentZone = getDscrStatusZone(currentScenario.dscr);
              return (
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${currentZone.badgeClasses}`}
                  >
                    {currentZone.tone === 'safe' ? (
                      <ShieldCheck size={14} />
                    ) : currentZone.tone === 'watch' ? (
                      <AlertTriangle size={14} />
                    ) : (
                      <ShieldAlert size={14} />
                    )}
                    <span>{currentZone.statusZone}</span>
                  </span>
                </div>
              );
            })()}
          </div>

          {/* 3 Metric Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* DSCR Meter Card */}
            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Hệ Số Phục Vụ Nợ (DSCR)</span>
                <span className="text-[0.6875rem] font-mono">Chuẩn: ≥ 1.5x</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <strong className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${getDscrColor(currentScenario.dscr).split(' ')[0]}`}>
                  {currentScenario.dscr.toFixed(2)}x
                </strong>
                <span className="text-xs text-slate-400 font-medium">
                  {currentScenario.dscr >= 1.5 ? '(Tốt)' : currentScenario.dscr >= 1.1 ? '(Đạt)' : '(Dưới chuẩn)'}
                </span>
              </div>
              {/* Progress bar with threshold markings */}
              <div className="space-y-1 pt-1">
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      currentScenario.dscr >= 1.5
                        ? 'bg-emerald-600'
                        : currentScenario.dscr >= 1.1
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${getDscrGaugePct(currentScenario.dscr)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[0.625rem] text-slate-400 font-mono">
                  <span>0.0x</span>
                  <span>1.0x (Nợ)</span>
                  <span>1.5x (Safe)</span>
                  <span>3.0x</span>
                </div>
              </div>
            </div>

            {/* Repayment Capacity Card */}
            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold flex items-center gap-1">
                  <Coins size={13} /> Khả Năng Trả Nợ/Tháng
                </span>
                <span className="text-[0.6875rem] text-slate-400">Sau sốc</span>
              </div>
              <div className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
                currentScenario.monthlyRepaymentCapacity >= monthlyDebtService
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}>
                <MaskableAmount amount={currentScenario.monthlyRepaymentCapacity} />
              </div>
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                Nghĩa vụ nợ gốc + lãi: <strong className="font-mono text-slate-700 dark:text-slate-300"><MaskableAmount amount={monthlyDebtService} />/tháng</strong>
                {currentScenario.monthlyRepaymentCapacity < monthlyDebtService && monthlyDebtService > 0 && (
                  <span className="block text-rose-600 dark:text-rose-400 font-semibold mt-0.5">
                    (Thâm hụt: -<MaskableAmount amount={monthlyDebtService - currentScenario.monthlyRepaymentCapacity} />/tháng)
                  </span>
                )}
              </div>
            </div>

            {/* Cash Buffer & Liquidity Runway Card */}
            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold flex items-center gap-1">
                  <Clock size={13} /> Đệm Tiền Mặt Vận Hành
                </span>
                <span className="text-[0.6875rem] text-slate-400">Thanh khoản</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                  {currentScenario.cashBufferMonths.toFixed(1)}
                </span>
                <span className="text-xs text-slate-500 font-semibold">tháng ({currentScenario.liquidityRunwayDays} ngày)</span>
              </div>
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                Doanh thu tháng sau sốc: <strong className="font-mono text-slate-800 dark:text-slate-200"><MaskableAmount amount={currentScenario.stressedRevenue} /></strong>
              </div>
            </div>
          </div>

          {/* Underwriting Recommendation & Notes - Tone động phản ánh chuẩn xác rủi ro */}
          {(() => {
            const currentZone = getDscrStatusZone(currentScenario.dscr);
            const boxTheme = currentZone.tone === 'safe'
              ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100'
              : currentZone.tone === 'watch'
              ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/60 text-amber-950 dark:text-amber-100'
              : 'bg-red-50/50 dark:bg-red-950/30 border-red-200/80 dark:border-red-800/60 text-red-950 dark:text-red-100';
            const iconColor = currentZone.tone === 'safe'
              ? 'text-emerald-700 dark:text-emerald-400'
              : currentZone.tone === 'watch'
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-red-600 dark:text-red-400';
            return (
              <div className={`p-4 rounded-xl border space-y-1.5 ${boxTheme}`}>
                <div className="flex items-center gap-2 text-xs font-bold">
                  {currentZone.tone === 'safe' ? (
                    <CheckCircle2 size={15} className={`${iconColor} shrink-0`} />
                  ) : currentZone.tone === 'watch' ? (
                    <AlertTriangle size={15} className={`${iconColor} shrink-0`} />
                  ) : (
                    <ShieldAlert size={15} className={`${iconColor} shrink-0`} />
                  )}
                  <span>Nhận Định Thẩm Định Tín Dụng & Đề Xuất Phê Duyệt:</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pl-6 m-0">
                  {currentScenario.creditAssessment}
                </p>
                <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400 italic pl-6 m-0">
                  Ghi chú rủi ro: {currentScenario.notes}
                </p>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Multi-Scenario Comparative Table for Credit Committee */}
      {showComparisonTable && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 m-0">
              Bảng Tổng Hợp 3 Kịch Bản Sức Chịu Đựng (In Tờ Trình Thẩm Định)
            </h4>
            <span className="text-[0.6875rem] text-slate-400 font-mono">Dòng tiền cơ sở: <MaskableAmount amount={baselineRevenue} /></span>
          </div>

          <div className="w-full overflow-x-auto overscroll-x-contain touch-pan-y border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[0.625rem]">
                  <th className="p-3 pl-4">Kịch bản</th>
                  <th className="p-3 text-right">Doanh thu năm sau sốc</th>
                  <th className="p-3 text-center">Hệ số DSCR</th>
                  <th className="p-3 text-right">Khả năng trả nợ/tháng</th>
                  <th className="p-3 text-center">Đệm tiền mặt</th>
                  <th className="p-3 text-center">Trạng thái</th>
                  <th className="p-3 pr-4">Nhận định thẩm định</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {Object.values(activeScenarios).map((sc) => {
                  const isSelected = selectedKey === sc.key;
                  const rowZone = getDscrStatusZone(sc.dscr);
                  return (
                    <tr
                      key={sc.key}
                      onClick={() => handleSelect(sc.key)}
                      className={`transition-colors cursor-pointer text-xs ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/40 font-medium'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <td className="p-3 pl-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {sc.name}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        <MaskableAmount amount={sc.stressedRevenue} />
                      </td>
                      <td className="p-3 text-center font-mono font-bold whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-md ${getDscrColor(sc.dscr)}`}>
                          {sc.dscr.toFixed(2)}x
                        </span>
                      </td>
                      <td className={`p-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                        sc.monthlyRepaymentCapacity >= monthlyDebtService
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}>
                        <MaskableAmount amount={sc.monthlyRepaymentCapacity} />
                      </td>
                      <td className="p-3 text-center font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {sc.cashBufferMonths.toFixed(1)} tháng
                      </td>
                      <td className="p-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[0.6875rem] font-bold uppercase border ${rowZone.badgeClasses}`}
                        >
                          {rowZone.label}
                        </span>
                      </td>
                      <td className="p-3 pr-4 text-slate-600 dark:text-slate-400 leading-snug max-w-xs truncate" title={sc.notes}>
                        {sc.notes}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
