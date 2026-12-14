/**
 * ============================================================================
 * BELIEVELEDGER - CROSS-REFERENCE TRIANGULATION MATRIX (ĐỐI SOÁT TAM GIÁC & BÁN LẺ)
 * ============================================================================
 * [CHÚ THÍCH KIẾN TRÚC & CẢNH BÁO CHO DEV / AI AUDITOR]:
 * - Nghiệp vụ: Động cơ đối soát chéo tam giác 3 nguồn độc lập (POS / Sàn TMĐT ↔
 *   Sao kê Ngân hàng ↔ Hóa đơn điện tử XML CQT). Tích hợp Bộ 3 chỉ báo kiểm toán
 *   bán lẻ (TSR - Ticket Size Range IQR, Settlement Gap độ trễ gom lô T+1..T+3,
 *   Transfer Split phân rã thanh toán) và cơ chế Miễn trừ Benford (RETAIL_EXEMPT)
 *   cho giao diện Cổng Hộ Kinh Doanh (HKD Portal).
 * - Trạng thái: [ACTIVE INTEGRATION] Được tích hợp phục vụ HKD trên màn hình
 *   Đối soát Giao dịch (frontend/src/pages/TransactionsPage.tsx).
 * - CẢNH BÁO: KHÔNG ĐƯỢC TỰ Ý XÓA HOẶC SỬA SAI LỆCH LOGIC ĐỐI SOÁT!
 * ============================================================================
 */

import { useEffect, useState } from 'react';
import {
  Layers,
  Building2,
  Receipt,
  ShoppingCart,
  CheckCircle2,
  Percent,
  Calendar,
  Activity,
  FileCheck2,
} from 'lucide-react';
import type { TriangulationMatrixData } from '../../types';
import { api } from '../../api/client';
import MaskableAmount from '../ui/MaskableAmount';
import { fetchCached, getCachedData } from '../../api/queryCache';
import { BENFORD_STATUS_LABELS } from '../../constants/labels';

export interface CrossReferenceMatrixProps {
  ownerId?: number;
  data?: TriangulationMatrixData;
  className?: string;
}

export default function CrossReferenceMatrix({
  ownerId,
  data: propData,
  className = '',
}: CrossReferenceMatrixProps) {
  const cacheKey = `triangulation:${ownerId || 'current'}`;
  const [matrixData, setMatrixData] = useState<TriangulationMatrixData | null>(() => propData || getCachedData(cacheKey) || null);
  const hasWarm = Boolean(propData || getCachedData(cacheKey));
  const [loading, setLoading] = useState<boolean>(!hasWarm);

  useEffect(() => {
    if (propData) {
      setMatrixData(propData);
      return;
    }
    if (!hasWarm) setLoading(true);
    fetchCached(cacheKey, () => api.getTriangulationMatrix(ownerId))
      .then((res) => setMatrixData(res))
      .catch(() => {
        setMatrixData(null);
      })
      .finally(() => setLoading(false));
  }, [ownerId, propData, cacheKey, hasWarm]);

  const isColdLoading = loading && !matrixData;
  const isBenfordClean = matrixData?.benford_status === 'NORMAL';

  return (
    <div className={`space-y-5 ${className}`} aria-busy={loading}>
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2">
            <Layers size={18} className="text-emerald-700 dark:text-emerald-400" />
            Đối soát tam giác: POS, Ngân hàng và Hóa đơn điện tử
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
            Nguyên lý Mỏ neo: Đối chiếu chéo POS ↔ Sao kê Ngân hàng ↔ Hóa đơn Thuế XML với độ trễ đệm 3-7 ngày.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isColdLoading ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
              <CheckCircle2 size={14} className="text-slate-400" />
              <span className="h-3.5 w-24 skeleton rounded inline-block" />
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shadow-xs">
              <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>Khớp SHA-256: {matrixData ? (matrixData.reconciled_volume_pct ?? matrixData.reconciliation_match_pct ?? 0) : 0}%</span>
            </span>
          )}
        </div>
      </div>

      {/* 3 Pillars Triangulation Flow Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Source 1: POS & E-commerce */}
        <div className="p-1.5 rounded-[1.5rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-sm">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 rounded-[calc(1.5rem-0.375rem)] p-4 h-full flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center border border-blue-200 dark:border-blue-800">
                  <ShoppingCart size={16} />
                </div>
                <div>
                  <span className="text-[0.6875rem] font-bold text-slate-400 dark:text-slate-500 uppercase block">
                    Nguồn [A]: POS / TMĐT
                  </span>
                  <strong className="text-xs text-slate-900 dark:text-slate-100">
                    Doanh thu bán lẻ POS
                  </strong>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[0.625rem] font-bold bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                Tier 2
              </span>
            </div>

            <div className="space-y-1">
              {isColdLoading ? (
                <div className="h-7 w-32 skeleton rounded my-1" />
              ) : (
                <div className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                  <MaskableAmount amount={matrixData?.pos_sales ?? 0} />
                </div>
              )}
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                Dữ liệu doanh thu POS / Phần mềm quản lý bán hàng
              </div>
            </div>
          </div>
        </div>

        {/* Source 2: Bank Statement */}
        <div className="p-1.5 rounded-[1.5rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-sm">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 rounded-[calc(1.5rem-0.375rem)] p-4 h-full flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center border border-amber-200 dark:border-amber-800">
                  <Building2 size={16} />
                </div>
                <div>
                  <span className="text-[0.6875rem] font-bold text-slate-400 dark:text-slate-500 uppercase block">
                    Nguồn [B]: Ngân Hàng (Mỏ Neo)
                  </span>
                  <strong className="text-xs text-slate-900 dark:text-slate-100">
                    Dòng tiền nộp thực tế
                  </strong>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[0.625rem] font-bold bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                {matrixData?.bank_inflow ? 'Tier 1A' : 'Tier 3 (Tự khai)'}
              </span>
            </div>

            <div className="space-y-1">
              {isColdLoading ? (
                <div className="h-7 w-32 skeleton rounded my-1" />
              ) : (
                <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                  <MaskableAmount amount={matrixData?.bank_inflow ?? 0} />
                </div>
              )}
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                Sao kê tài khoản Ngân hàng / Open Banking API đối soát
              </div>
            </div>
          </div>
        </div>

        {/* Source 3: Tax Invoices */}
        <div className="p-1.5 rounded-[1.5rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-sm">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200 dark:border-slate-800 rounded-[calc(1.5rem-0.375rem)] p-4 h-full flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
                  <Receipt size={16} />
                </div>
                <div>
                  <span className="text-[0.6875rem] font-bold text-slate-400 dark:text-slate-500 uppercase block">
                    Nguồn [C]: Hóa Đơn TCT
                  </span>
                  <strong className="text-xs text-slate-900 dark:text-slate-100">
                    Hóa đơn XML có mã CQT
                  </strong>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[0.625rem] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                Tier 1B
              </span>
            </div>

            <div className="space-y-1">
              {isColdLoading ? (
                <div className="h-7 w-32 skeleton rounded my-1" />
              ) : (
                <div className="text-xl font-bold font-mono text-indigo-700 dark:text-indigo-400 tabular-nums">
                  <MaskableAmount amount={matrixData?.tax_invoices ?? 0} />
                </div>
              )}
              <div className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                Chữ ký số RSA-4096 còn hiệu lực, không bị hủy
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Retail Audit & Batch Settlement Deep Indicators Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. TSR (Ticket Size Range) */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Percent size={13} /> Dải Giá Đơn Hàng (TSR)
            </span>
            {isColdLoading ? (
              <span className="h-4 w-12 skeleton rounded" />
            ) : (
              <span
                className={`text-[0.625rem] px-1.5 py-0.5 rounded font-bold ${
                  matrixData?.retail_audit?.tsr.status === 'ANOMALY'
                    ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {matrixData?.retail_audit?.tsr.status === 'ANOMALY' ? 'DỊ BIỆT' : 'HỢP LÝ'}
              </span>
            )}
          </div>
          {isColdLoading ? (
            <div className="h-6 w-24 skeleton rounded my-1" />
          ) : (
            <div className="flex items-baseline gap-2">
              <strong className={`text-xl font-bold font-mono tabular-nums ${
                matrixData?.retail_audit?.tsr.status === 'ANOMALY'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}>
                {matrixData?.retail_audit?.tsr.median ? <MaskableAmount amount={matrixData.retail_audit.tsr.median} /> : '-'}
              </strong>
              <span className="text-[0.6875rem] text-slate-400 font-medium">
                (Median đơn)
              </span>
            </div>
          )}
          {isColdLoading ? (
            <div className="h-3 w-36 skeleton rounded mt-1" />
          ) : (
            <p className="text-[0.625rem] text-slate-500 dark:text-slate-400 leading-tight">
              Dải IQR: {matrixData?.retail_audit?.tsr ? `${(matrixData.retail_audit.tsr.q1 / 1000).toFixed(0)}k-${(matrixData.retail_audit.tsr.q3 / 1000).toFixed(0)}k` : '-'} | Dị biệt: {matrixData?.retail_audit?.tsr.outlier_rate ?? 0}%
            </p>
          )}
        </div>

        {/* 2. Batch Settlement (Gom lô POS & TMĐT) */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Calendar size={13} /> Gom Lô POS & Sàn T+1
            </span>
            {isColdLoading ? (
              <span className="h-4 w-14 skeleton rounded" />
            ) : (
              <span className="text-[0.625rem] px-1.5 py-0.5 rounded font-bold bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                {matrixData?.batch_reconciliation ? `${matrixData.batch_reconciliation.matched_batches_count}/${matrixData.batch_reconciliation.daily_batches_count} LÔ` : 'T+1..T+3'}
              </span>
            )}
          </div>
          {isColdLoading ? (
            <div className="h-6 w-20 skeleton rounded my-1" />
          ) : (
            <div className="flex items-baseline gap-2">
              <strong className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                {matrixData?.batch_reconciliation != null ? `${matrixData.batch_reconciliation.batch_reconciled_pct}%` : '-'}
              </strong>
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                (Khớp lô)
              </span>
            </div>
          )}
          <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400 leading-tight">
            Tự động gộp đơn POS/Shopee theo ca, bù trừ chiết khấu sàn TMĐT 10% (chu kỳ T+1..T+3) và phí POS.
          </p>
        </div>

        {/* 3. Bank Transfer Split (Dòng tiền số vs Tiền mặt) */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <Activity size={13} /> Kênh Chuyển Khoản QR
            </span>
            {isColdLoading ? (
              <span className="h-4 w-16 skeleton rounded" />
            ) : (
              <span
                className={`text-[0.625rem] px-1.5 py-0.5 rounded font-bold ${
                  matrixData?.retail_audit?.transfer_split.status === 'HIGH_CASH_RISK'
                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {matrixData?.retail_audit?.transfer_split.status === 'HIGH_CASH_RISK' ? 'NHIỀU TIỀN MẶT' : 'LÀNH MẠNH'}
              </span>
            )}
          </div>
          {isColdLoading ? (
            <div className="h-6 w-20 skeleton rounded my-1" />
          ) : (
            <div className="flex items-baseline gap-2">
              <strong className={`text-xl font-bold font-mono tabular-nums ${
                matrixData?.retail_audit?.transfer_split.status === 'HIGH_CASH_RISK'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}>
                {matrixData?.retail_audit?.transfer_split != null ? `${matrixData.retail_audit.transfer_split.digital_transfer_pct}%` : '-'}
              </strong>
              <span className="text-xs text-slate-400 font-medium">Số hóa QR</span>
            </div>
          )}
          {isColdLoading ? (
            <div className="h-3 w-44 skeleton rounded mt-1" />
          ) : (
            <p className="text-[0.625rem] text-slate-500 dark:text-slate-400 leading-tight">
              {matrixData?.retail_audit?.transfer_split != null
                ? `Khớp ngân hàng: ${matrixData.retail_audit.transfer_split.bank_reconciled_pct}% | Tiền mặt: ${matrixData.retail_audit.transfer_split.cash_pct}%`
                : 'Chưa có phân tích phân tách kênh thanh toán.'}
            </p>
          )}
        </div>

        {/* 4. Retail Integrity & Benford Status */}
        <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
              <FileCheck2 size={13} /> Kiểm Toán Toàn Vẹn Benford
            </span>
            {isColdLoading ? (
              <span className="h-4 w-16 skeleton rounded" />
            ) : (
              <span
                className={`text-[0.625rem] px-1.5 py-0.5 rounded font-bold ${
                  matrixData?.benford_status === 'RETAIL_EXEMPT'
                    ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300'
                    : isBenfordClean
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                }`}
              >
                {matrixData?.benford_status ? (BENFORD_STATUS_LABELS[matrixData.benford_status]?.badge ?? matrixData.benford_status) : '-'}
              </span>
            )}
          </div>
          {isColdLoading ? (
            <div className="h-6 w-16 skeleton rounded my-1" />
          ) : (
            <div className="flex items-baseline gap-2">
              <strong className={`text-xl font-bold font-mono tabular-nums ${
                (matrixData?.retail_audit?.retail_risk_score ?? 100) >= 80
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : (matrixData?.retail_audit?.retail_risk_score ?? 100) >= 60
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}>
                {matrixData?.retail_audit != null ? `${matrixData.retail_audit.retail_risk_score}/100` : '-'}
              </strong>
              <span className="text-xs text-slate-400 font-medium">Điểm bán lẻ</span>
            </div>
          )}
          {isColdLoading ? (
            <div className="h-3 w-48 skeleton rounded mt-1" />
          ) : (
            <p className="text-[0.625rem] text-slate-500 dark:text-slate-400 leading-tight">
              {matrixData?.benford_status ? (BENFORD_STATUS_LABELS[matrixData.benford_status]?.note
                ?? (matrixData.benford_status === 'RETAIL_EXEMPT'
                  ? 'Menu F&B giá cố định được miễn trừ Benford, không báo động giả.'
                  : 'Dữ liệu giao dịch khớp chuẩn toàn vẹn và chữ ký số hợp lệ.')) : 'Dữ liệu giao dịch khớp chuẩn toàn vẹn.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
