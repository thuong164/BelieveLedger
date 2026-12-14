import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import UploadPage from '../hkd/UploadPage';
import { api } from '../../api/client';
import { invalidateCache } from '../../api/queryCache';

vi.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }: any) => <a href={to} {...props}>{children}</a>,
}));

vi.mock('gsap', () => ({
  default: {
    matchMedia: () => ({
      add: (_obj: Record<string, string>, cb: any) => cb({ conditions: { reduce: true } }),
      revert: vi.fn(),
    }),
    fromTo: vi.fn(),
  },
}));

vi.mock('../../api/client', () => ({
  api: {
    getDocuments: vi.fn(),
    uploadFile: vi.fn(),
    previewUpload: vi.fn(),
  },
}));

const mockDocuments = [
  {
    id: 1,
    filename: 'hoadon-cqt-thang-08-2026.xml',
    source: 'invoice',
    transaction_count: 42,
    created_at: '2026-08-15T09:30:00Z',
    status: 'PROCESSED',
  },
  {
    id: 2,
    filename: 'saoke-vcb-082026.csv',
    source: 'bank_statement',
    transaction_count: 128,
    created_at: '2026-08-16T14:20:00Z',
    status: 'PROCESSED',
  },
  {
    id: 3,
    filename: 'pos-kiotviet-082026.xlsx',
    source: 'pos',
    transaction_count: 95,
    created_at: '2026-08-17T11:00:00Z',
    status: 'PROCESSED',
  },
];

describe('UploadPage - Progressive Loading & 1-Click Dropzones', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateCache();
  });

  it('renders intact shell (Header, 4 Dropzones, Table Headers) during loading state', async () => {
    let resolveDocs: (value: any) => void;
    const docsPromise = new Promise(resolve => {
      resolveDocs = resolve;
    });
    (api.getDocuments as any).mockReturnValue(docsPromise);

    const { container } = render(<UploadPage />);

    // 1. Page Header is immediately visible
    expect(screen.getByText('Bạn muốn thêm dữ liệu từ đâu?')).not.toBeNull();
    expect(screen.getByText('Kết nối dữ liệu')).not.toBeNull();

    // 2. All 4 Dropzones are immediately visible
    expect(screen.getByText('Sao kê ngân hàng')).not.toBeNull();
    expect(screen.getByText('Hóa đơn điện tử')).not.toBeNull();
    expect(screen.getByText('POS / Bán hàng')).not.toBeNull();
    expect(screen.getByText('Sàn TMĐT')).not.toBeNull();

    // 3. Table title and columns thead are intact even while loading
    expect(screen.getByText('Lịch sử tài liệu đã nạp & gán nhãn')).not.toBeNull();
    expect(screen.getByText('Tên file')).not.toBeNull();
    expect(screen.getByText('Nguồn dữ liệu')).not.toBeNull();
    expect(screen.getByText('Số giao dịch')).not.toBeNull();
    expect(screen.getByText('Ngày nạp')).not.toBeNull();
    expect(screen.getByText('Trạng thái')).not.toBeNull();
    expect(screen.getByText('Thao tác')).not.toBeNull();

    // 4. aria-busy is active on tbody
    const tbodyBusy = container.querySelector('tbody[aria-busy="true"]');
    expect(tbodyBusy).not.toBeNull();

    // 5. Skeleton shimmer rows exist
    const skeletonRows = container.querySelectorAll('tbody tr.animate-pulse');
    expect(skeletonRows.length).toBe(5);

    // Clean up promise
    resolveDocs!(mockDocuments);
    await waitFor(() => {
      expect(screen.getAllByText('hoadon-cqt-thang-08-2026.xml').length).toBeGreaterThan(0);
    });
  });

  it('displays unified Tier 1B badge and format pills without surprise hiding', async () => {
    (api.getDocuments as any).mockResolvedValue(mockDocuments);

    render(<UploadPage />);

    await waitFor(() => {
      expect(screen.getAllByText('hoadon-cqt-thang-08-2026.xml').length).toBeGreaterThan(0);
    });

    // Check unified XML CQT Tier 1B badge
    expect(screen.getByText('Cấp 1B • Ưu tiên XML CQT')).not.toBeNull();

    // Check format pills
    expect(screen.getByText('XML CQT (Tier 1B)')).not.toBeNull();
    expect(screen.getByText('KiotViet')).not.toBeNull();
    expect(screen.getByText('TikTok Shop')).not.toBeNull();

    // Check bottom prompt
    expect(screen.getAllByText('Kéo thả hoặc bấm để tải tệp').length).toBe(4);

    // Verify all 4 dropzones are visible
    const bankZone = screen.getByText('Sao kê ngân hàng').closest('.upload-zone-card');
    const invoiceZone = screen.getByText('Hóa đơn điện tử').closest('.upload-zone-card');
    expect(bankZone).not.toBeNull();
    expect(invoiceZone).not.toBeNull();

    // Click on Bank zone should NOT hide other 3 zones
    fireEvent.click(bankZone!);
    expect(screen.getByText('Hóa đơn điện tử')).not.toBeNull();
    expect(screen.getByText('POS / Bán hàng')).not.toBeNull();
    expect(screen.getByText('Sàn TMĐT')).not.toBeNull();
  });

  it('renders semantic badges and transaction links for documents', async () => {
    (api.getDocuments as any).mockResolvedValue(mockDocuments);

    render(<UploadPage />);

    await waitFor(() => {
      expect(screen.getAllByText('hoadon-cqt-thang-08-2026.xml').length).toBeGreaterThan(0);
    });

    // XML document gets Tier 1B badge in history table
    expect(screen.getAllByText('HĐĐT XML CQT (Tier 1B)').length).toBeGreaterThan(0);

    // Number of transactions (both desktop table and mobile card view)
    expect(screen.getAllByText('42 GD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('128 GD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('95 GD').length).toBeGreaterThan(0);
  });

  it('displays normalization preview modal when a file is selected', async () => {
    (api.getDocuments as any).mockResolvedValue([]);
    (api.previewUpload as any).mockResolvedValue({
      filename: 'sample-statement.csv',
      detected_columns: { date: 'transaction_date', amount: 'amount', description: 'desc' },
      summary: {
        total_rows: 10,
        valid_rows: 9,
        error_rows: 1,
        changed_rows: 2,
        preview_rows: 10,
        truncated: false,
      },
      anomaly_threshold_preview: 50000000,
      rows: [
        {
          row_index: 1,
          status: 'ok',
          original: { date: '2026-08-01', amount: '1500000', description: 'Tien hang' },
          normalized: { date: '2026-08-01', amount: 1500000, description: 'Tien hang' },
          changes: [],
          errors: [],
        },
      ],
    });

    render(<UploadPage />);

    await waitFor(() => {
      expect(screen.getByText('Chưa có tài liệu nào được nạp. Hãy chọn một nguồn ở trên để tải lên giao dịch.')).not.toBeNull();
    });

    // Select file on the bank dropzone
    const fileInputs = document.querySelectorAll('input[type="file"]');
    expect(fileInputs.length).toBe(4);

    const testFile = new File(['date,amount\n2026-08-01,1500000'], 'sample-statement.csv', { type: 'text/csv' });
    fireEvent.change(fileInputs[0], { target: { files: [testFile] } });

    await waitFor(() => {
      expect(screen.getByText('Bước chuẩn hóa dữ liệu')).not.toBeNull();
      expect(screen.getByText(/Xác nhận nạp 9 dòng hợp lệ/i)).not.toBeNull();
    });

    // Cancel preview
    const cancelBtn = screen.getByText('Hủy');
    fireEvent.click(cancelBtn);

    await waitFor(() => {
      expect(screen.queryByText('Bước chuẩn hóa dữ liệu')).toBeNull();
    });
  });
});
