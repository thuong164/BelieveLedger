import { useEffect, useRef, useState } from 'react';
import { ReceiptText } from 'lucide-react';
import { api } from '../../api/client';
import { fetchCached, getCachedData } from '../../api/queryCache';
import EmptyState from '../../components/ui/EmptyState';
import { useBankOrg } from '../../contexts/BankOrgContext';
import { fmtVND } from '../../utils/format';
import {
  BankComplianceBadge,
  BankHeroHeader,
  BankPill,
  BankShowcaseBanner,
  BankStatCard,
  BankStatGrid,
  BankSection,
  BankSurface,
  BankTableSurface,
  bankTableClasses,
} from './BankUi';
import { SlotTableRowsSkeleton, SlotValueSkeleton } from '../../components/fintech/BankSkeletons';

type Billing = Awaited<ReturnType<typeof api.bankBilling>>;

export default function BankPricingPage() {
  const { activeOrg, loading: orgLoading } = useBankOrg();
  const cacheKey = activeOrg?.id ? `bank-billing:${activeOrg.id}` : 'bank-billing';
  const initialCached = getCachedData<Billing>(cacheKey) || getCachedData<Billing>('bank-billing');
  const [billing, setBilling] = useState<Billing | null>(() => initialCached ?? null);
  const [loading, setLoading] = useState(!initialCached);
  const isPageLoading = orgLoading || loading;
  const [error, setError] = useState('');
  const activeRequestRef = useRef(0);

  useEffect(() => {
    const reqId = ++activeRequestRef.current;
    const cached = getCachedData<Billing>(cacheKey) || getCachedData<Billing>('bank-billing');
    if (cached) {
      setBilling(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    fetchCached(cacheKey, () => api.bankBilling())
      .then((data) => {
        if (reqId !== activeRequestRef.current) return;
        setBilling(data);
      })
      .catch(e => {
        if (reqId !== activeRequestRef.current) return;
        setError(e instanceof Error ? e.message : 'Không tải được thông tin biểu phí.');
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) {
          setLoading(false);
        }
      });
  }, [cacheKey]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <BankHeroHeader
        eyebrow="Cổng Thẩm Định Ngân Hàng"
        title="Biểu Phí & Gói Giải Pháp"
        titleAccent="Biểu phí theo lượt trích xuất dữ liệu."
        description="Theo dõi chi phí trích xuất hiện tại. Cấu trúc biểu phí sẵn sàng mở rộng theo gói thuê bao định kỳ hoặc chiết khấu theo sản lượng trích xuất."
        badge={<BankComplianceBadge />}
        actions={billing ? <BankPill tone="bank">Thu phí theo lượt trích xuất</BankPill> : isPageLoading ? <SlotValueSkeleton size="sm" className="w-24" /> : undefined}
      />

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      ) : (
        <>
          <BankShowcaseBanner
            icon={ReceiptText}
            label="Biểu phí hiện tại"
            title={billing ? `Tổng chi phí lũy kế: ${fmtVND(billing.total_cost_vnd)}` : isPageLoading ? <SlotValueSkeleton size="md" className="w-56 mt-1" /> : 'Chưa có thông tin biểu phí'}
            stats={
              billing ? (
                <>
                  <span className="text-slate-600 dark:text-slate-400">
                    Đơn giá: <strong>{fmtVND(billing.unit_price_vnd)}</strong>/lượt
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong>{billing.used_count}</strong> lượt đã sử dụng
                  </span>
                  <span className="text-slate-600 dark:text-slate-400">
                    <strong>{billing.breakdown.length}</strong> tháng có dữ liệu
                  </span>
                </>
              ) : (
                <span className="text-slate-600 dark:text-slate-400">
                  <SlotValueSkeleton size="sm" className="w-36 inline-block" />
                </span>
              )
            }
          />

          <BankStatGrid cols={3}>
            <BankStatCard
              label="Đơn giá hiện tại"
              value={billing ? fmtVND(billing.unit_price_vnd) : isPageLoading ? <SlotValueSkeleton size="lg" /> : '200.000 ₫'}
              hint="Mỗi lượt trích xuất"
              valueClassName="text-portal-text"
            />
            <BankStatCard
              label="Lượt đã sử dụng"
              value={billing ? billing.used_count : isPageLoading ? <SlotValueSkeleton size="lg" /> : 0}
              hint="Tổng lượt trích xuất"
            />
            <BankStatCard
              label="Tổng chi phí lũy kế"
              value={billing ? fmtVND(billing.total_cost_vnd) : isPageLoading ? <SlotValueSkeleton size="lg" /> : '0 ₫'}
              hint="Chi phí tích lũy"
            />
          </BankStatGrid>

          <BankSurface large>
            <BankSection title="Bảng kê chi tiết theo thời gian" description="Chi phí và số lượt trích xuất theo từng tháng.">
              {!isPageLoading && billing && !billing.breakdown.length ? (
                <EmptyState title="Chưa có lượt sử dụng" description="Bảng kê chi tiết sẽ xuất hiện sau lượt trích xuất đầu tiên." />
              ) : (
                <div className="overflow-x-auto">
                  <table className={bankTableClasses.table}>
                    <thead>
                      <tr className={bankTableClasses.thead}>
                        <th className="p-4 pl-5">Tháng</th>
                        <th className="p-4 text-center">Số lượt</th>
                        <th className="p-4 pr-5 text-right">Chi phí</th>
                      </tr>
                    </thead>
                    {isPageLoading && !billing ? (
                      <SlotTableRowsSkeleton
                        cols={3}
                        rows={3}
                        alignConfig={['left', 'center', 'right']}
                        className={bankTableClasses.tbody}
                      />
                    ) : (
                      <tbody className={bankTableClasses.tbody}>
                        {billing?.breakdown.map(row => (
                          <tr key={row.month} className={bankTableClasses.row}>
                            <td className="p-4 pl-5 font-semibold text-slate-900 dark:text-slate-100">{row.month}</td>
                            <td className="p-4 text-center font-mono text-sm text-slate-600 dark:text-slate-400">
                              {row.uses} lượt
                            </td>
                            <td className="p-4 pr-5 text-right font-mono font-bold text-slate-950 dark:text-white">
                              {fmtVND(row.cost_vnd)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    )}
                  </table>
                </div>
              )}
            </BankSection>
          </BankSurface>

          <BankTableSurface title={`Lịch sử trích xuất (${billing?.history.length ?? 0})`} subtitle="Mỗi dòng tương ứng một lượt ủy quyền dữ liệu">
            {!loading && billing && !billing.history.length ? (
              <div className="p-6">
                <EmptyState
                  title="Chưa có lịch sử"
                  description="Khi có lượt trích xuất, lịch sử sẽ được ghi nhận ở đây."
                  icon={ReceiptText}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className={bankTableClasses.table}>
                  <thead>
                    <tr className={bankTableClasses.thead}>
                      <th className="p-4 pl-5">Hộ kinh doanh</th>
                      <th className="p-4">Thời gian</th>
                      <th className="p-4 text-center">Trạng thái</th>
                      <th className="p-4 pr-5 text-right">Chi phí</th>
                    </tr>
                  </thead>
                  {loading && !billing ? (
                    <SlotTableRowsSkeleton
                      cols={4}
                      rows={3}
                      alignConfig={['left', 'left', 'center', 'right']}
                      className={bankTableClasses.tbody}
                    />
                  ) : (
                    <tbody className={bankTableClasses.tbody}>
                      {billing?.history.map(item => (
                        <tr key={item.id} className={bankTableClasses.row}>
                          <td className="p-4 pl-5">
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                              {item.owner_business || item.owner_name}
                            </div>
                          </td>
                          <td className="p-4 text-sm text-slate-500">
                            {new Date(item.created_at).toLocaleString('vi-VN')}
                          </td>
                          <td className="p-4 text-center">
                            <BankPill tone="emerald">{item.status}</BankPill>
                          </td>
                          <td className="p-4 pr-5 text-right font-mono font-bold text-slate-950 dark:text-white">
                            {fmtVND(item.fee_vnd)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  )}
                </table>
              </div>
            )}
          </BankTableSurface>
        </>
      )}
    </div>
  );
}
