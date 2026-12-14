import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize: number;
  total?: number;
  totalItems?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}

function pageRange(page: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);

  return pages;
}

export default function Pagination({
  page,
  pageSize,
  total,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100, 200],
  itemLabel = 'giao dịch',
}: PaginationProps) {
  const count = total ?? totalItems ?? 0;
  if (count === 0) return null;

  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const safePage = Math.min(page, totalPages);
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, count);

  const items = pageRange(safePage, totalPages);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border text-xs sm:text-sm text-ink-secondary">
      {/* Left: Range and Page Size Selector */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted font-medium">
        <span>
          Hiển thị <strong className="font-semibold text-ink font-mono">{from}-{to}</strong> trong{' '}
          <strong className="font-semibold text-ink font-mono">{total}</strong> {itemLabel}
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5 pl-2 sm:border-l sm:border-border">
            <span className="text-muted">Mỗi trang:</span>
            <select
              value={pageSize}
              onChange={e => onPageSizeChange(Number(e.target.value))}
              className="text-xs py-1 px-2 bg-surface border border-border rounded-lg outline-none font-semibold text-ink cursor-pointer focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
            >
              {pageSizeOptions.map(size => (
                <option key={size} value={size}>
                  {size} dòng
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right: Page Navigation Controls */}
      {totalPages > 1 ? (
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-ink text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.98] min-h-[34px] cursor-pointer"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Trang trước"
          >
            <ChevronLeft size={16} />
            Trước
          </button>

          <div className="flex items-center gap-1" role="navigation" aria-label="Phân trang">
            {items.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`ellipsis-${idx}`} className="w-8 text-center text-muted font-bold" aria-hidden>
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold transition-colors cursor-pointer ${
                    item === safePage
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-surface hover:bg-surface-hover text-ink border border-border'
                  }`}
                  onClick={() => onPageChange(item)}
                  aria-label={`Trang ${item}`}
                  aria-current={item === safePage ? 'page' : undefined}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-ink text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.98] min-h-[34px] cursor-pointer"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Trang sau"
          >
            Sau
            <ChevronRight size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
