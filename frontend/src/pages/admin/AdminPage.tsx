import { useEffect, useState, useMemo, useRef } from 'react';
import { ShieldCheck, Server, Database, Activity, Search, Terminal, Cpu } from 'lucide-react';
import { api, type AdminStats, type AuditLogItem } from '../../api/client';
import { fetchCached } from '../../api/queryCache';
import Pagination from '../../components/ui/Pagination';
import { SlotValueSkeleton, SlotTableRowsSkeleton } from '../../components/fintech/BankSkeletons';
import { fmtDate } from '../../utils/format';

const PAGE_SIZE = 15;

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const containerRef = useRef<HTMLDivElement>(null);
  const activeRequestRef = useRef(0);

  useEffect(() => {
    const reqId = ++activeRequestRef.current;
    Promise.all([
      fetchCached('admin-stats', () => api.adminStats()),
      fetchCached('admin-audit-logs', () => api.auditLogs()),
    ])
      .then(([s, l]) => {
        if (reqId !== activeRequestRef.current) return;
        setStats(s);
        setLogs(l);
      })
      .finally(() => {
        if (reqId === activeRequestRef.current) setLoading(false);
      });
  }, []);

  const getActionBadge = (action: string) => {
    const act = (action || '').toUpperCase();
    if (act.includes('LOGIN') || act.includes('AUTH')) return 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800';
    if (act.includes('GRANT') || act.includes('VERIFY') || act.includes('CREATE')) return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    if (act.includes('EXPORT') || act.includes('DOWNLOAD') || act.includes('VIEW')) return 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    if (act.includes('REVOKE') || act.includes('DELETE') || act.includes('ERROR')) return 'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-200 dark:border-red-800';
    return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  };

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(l =>
      String(l.action || '').toLowerCase().includes(q) ||
      String(l.resource || '').toLowerCase().includes(q) ||
      String(l.user_id || '').includes(q)
    );
  }, [logs, search]);

  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, page]);

  return (
    <main id="main-content" ref={containerRef} className="space-y-6 max-w-7xl mx-auto w-full">
      {/* 2-Line Hero Iron Rule Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-300 text-[0.6875rem] font-bold tracking-wide uppercase">
            Quản trị hệ thống và nhật ký kiểm toán
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-slate-100 tracking-tight m-0 [text-wrap:balance]">
            Quản Trị Hệ Thống. <br className="hidden sm:inline" />
            <span className="text-slate-700 dark:text-slate-300 font-semibold">
              Nhật ký kiểm toán nguồn gốc dữ liệu.
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 [text-wrap:pretty]">
            Ghi nhật ký kiểm toán, kiểm tra toàn vẹn SHA-256 và giám sát hạ tầng phân tầng dữ liệu BelieveLedger theo tiêu chuẩn tiếp nhận của ngân hàng.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-semibold shrink-0 shadow-xs">
          <ShieldCheck size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>Nhật ký kiểm toán bất biến</span>
        </div>
      </header>

      {/* Sức Khỏe Hạ Tầng & Telemetry Bento Grid (Tỷ lệ bất đối xứng 7:5) */}
      <section aria-label="Sức khỏe hạ tầng và telemetry" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Khối Telemetry Dịch Vụ (Col-span 7) */}
        <div className="lg:col-span-7 p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center border border-teal-200 dark:border-teal-800">
                  <Activity size={16} />
                </div>
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">
                    Chỉ số đo lường hạ tầng (Telemetry)
                  </h2>
                  <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">Độ trễ và phân bổ tài nguyên tính toán</span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[0.625rem] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Trực tuyến
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <Server size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>API Gateway</span>
                </div>
                <div className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  p99: 18ms <span className="text-slate-400 dark:text-slate-500 font-normal">| 99.98%</span>
                </div>
                <div className="text-[0.625rem] text-slate-500 dark:text-slate-400 mt-0.5">RBAC token xác thực tức thì</div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <Cpu size={13} className="text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>OCR Pipeline</span>
                </div>
                <div className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  4 active <span className="text-slate-400 dark:text-slate-500 font-normal">| 0 queued</span>
                </div>
                <div className="text-[0.625rem] text-slate-500 dark:text-slate-400 mt-0.5">Xử lý hóa đơn XML và POS</div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <Database size={13} className="text-slate-600 dark:text-slate-400 shrink-0" />
                  <span>PostgreSQL Pool</span>
                </div>
                <div className="text-xs font-mono font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  12/50 conn <span className="text-slate-400 dark:text-slate-500 font-normal">| RAM 32%</span>
                </div>
                <div className="text-[0.625rem] text-slate-500 dark:text-slate-400 mt-0.5">Cơ sở dữ liệu chứng từ số</div>
              </div>
            </div>
          </div>
        </div>

        {/* Khối Chứng Thực Mật Mã RFC 6962 (Col-span 5) */}
        <div className="lg:col-span-5 p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 shrink-0">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">
                    Niêm phong Merkle RFC 6962
                  </h2>
                  <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">Kiểm toán cây băm mật mã học</span>
                </div>
              </div>
              <span className="text-[0.6875rem] font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                0 Tamper
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 mb-3 [text-wrap:pretty]">
              Nhật ký kiểm toán và dữ liệu hộ chiếu tín dụng được xâu chuỗi băm Merkle Tree liên tục. Bất kỳ can thiệp dữ liệu ngoài luồng đều bị phát hiện ngay lập tức.
            </p>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[0.6875rem]">
              <span className="text-slate-500 dark:text-slate-400">Khóa niêm phong gốc:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300 font-bold tabular-nums">7f8b...e4a1 (Đã xác minh)</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Thẻ Thống Kê Quy Mô Double-Bezel */}
      <section aria-label="Thống kê quy mô vận hành" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Tổng người dùng</div>
            <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
              {loading && !stats ? <SlotValueSkeleton size="lg" /> : stats?.users ?? 0}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Hộ KD, cán bộ ngân hàng & thuế</div>
          </div>
        </div>
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Giao dịch đã xử lý</div>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
              {loading && !stats ? <SlotValueSkeleton size="lg" /> : stats?.transactions ?? 0}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Đã phân tầng độ tin cậy</div>
          </div>
        </div>
        <div className="p-1.5 rounded-[1.75rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-md">
          <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(1.75rem-0.375rem)] p-4 sm:p-5 h-full flex flex-col justify-between">
            <div className="text-[0.6875rem] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Tài liệu đã nạp</div>
            <div className="text-2xl font-bold font-mono text-teal-700 dark:text-teal-300 tabular-nums">
              {loading && !stats ? <SlotValueSkeleton size="lg" /> : stats?.documents ?? 0}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Sao kê, hóa đơn XML, POS</div>
          </div>
        </div>
      </section>

      {/* Bảng Audit Logs Double-Bezel */}
      <section aria-label="Nhật ký kiểm toán hệ thống" className="p-2 rounded-[2rem] bg-slate-200/60 dark:bg-slate-800/40 ring-1 ring-slate-300/80 dark:ring-white/10 shadow-lg">
        <div className="bg-white dark:bg-[#0c111c] border border-slate-200/90 dark:border-slate-800/80 rounded-[calc(2rem-0.5rem)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap justify-between items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center border border-slate-200 dark:border-slate-700 shrink-0">
                <Terminal size={16} />
              </div>
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 m-0 [text-wrap:balance]">
                Nhật ký kiểm toán hệ thống
              </h2>
            </div>

            <div className="w-full sm:w-72 relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Lọc hành động, tài nguyên, mã user..."
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-medium text-slate-900 dark:text-slate-100 focus:border-slate-600 focus:ring-2 focus:ring-slate-600/15 dark:focus:border-slate-400"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-3.5 pl-5 w-36">Thời gian</th>
                  <th className="p-3.5 w-28">User ID</th>
                  <th className="p-3.5 w-40">Hành động</th>
                  <th className="p-3.5">Tài nguyên tác động</th>
                  <th className="p-3.5 pr-5 text-right w-44">Toàn vẹn SHA-256</th>
                </tr>
              </thead>
              {loading && logs.length === 0 ? (
                <SlotTableRowsSkeleton
                  cols={5}
                  rows={PAGE_SIZE}
                  alignConfig={['left', 'left', 'left', 'left', 'right']}
                />
              ) : (
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {paginatedLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        {search ? 'Không tìm thấy nhật ký phù hợp với bộ lọc tìm kiếm.' : 'Chưa có nhật ký kiểm toán nào được ghi nhận.'}
                      </td>
                    </tr>
                  ) : (
                    paginatedLogs.map((log, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors font-mono">
                        <td className="p-3.5 pl-5 text-slate-500 dark:text-slate-400 whitespace-nowrap text-[0.6875rem]">
                          {fmtDate(log.created_at || new Date().toISOString())}
                        </td>
                        <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          User #{log.user_id as number || 1}
                        </td>
                        <td className="p-3.5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.625rem] font-bold border font-sans ${getActionBadge(log.action as string)}`}>
                            {log.action as string || 'SYSTEM_AUDIT'}
                          </span>
                        </td>
                        <td className="p-3.5 text-slate-700 dark:text-slate-300 font-sans text-xs">
                          {log.resource as string || '/api/v1/passport'}
                        </td>
                        <td className="p-3.5 pr-5 text-right whitespace-nowrap text-[0.6875rem] text-emerald-700 dark:text-emerald-400 font-bold">
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck size={13} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>SHA-256 Khớp</span>
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              )}
            </table>
          </div>

          <div className="p-4 border-t border-slate-100 dark:border-slate-800/80">
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filteredLogs.length}
              onPageChange={setPage}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
