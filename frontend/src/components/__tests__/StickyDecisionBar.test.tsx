import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { StickyDecisionBar } from '../fintech/StickyDecisionBar';
import type { BankProfile } from '../../pages/bank/shared';

const mockProfile: BankProfile = {
  owner: {
    id: 1,
    name: 'Nguyễn Văn Test',
    business: 'Cửa hàng Test',
  },
  consent_id: 10,
  sharing_status: 'ACTIVE',
  shared_fields: {},
  passport: null,
  review: {
    marked_missing_documents: false,
    note: null,
    approved_by_1: null,
    approved_by_2: null,
  },
};

describe('StickyDecisionBar (4-Eyes Compliance)', () => {
  const onOpenApprove = vi.fn();
  const onOpenReject = vi.fn();
  const onOpenMissing = vi.fn();

  it('hiển thị nút Phê duyệt khi chưa có ai duyệt', () => {
    render(
      <StickyDecisionBar
        profile={mockProfile}
        userId={99}
        onOpenApproveModal={onOpenApprove}
        onOpenRejectModal={onOpenReject}
        onOpenMissingModal={onOpenMissing}
      />
    );

    const approveBtn = screen.getByRole('button', { name: /Phê duyệt/i }) as HTMLButtonElement;
    expect(approveBtn).not.toBeNull();
    expect(approveBtn.disabled).toBe(false);

    fireEvent.click(approveBtn);
    expect(onOpenApprove).toHaveBeenCalled();
  });

  it('vô hiệu hóa nút và đổi sang "Chờ cán bộ khác" khi chính user là người đã duyệt lần 1 (Chống tự duyệt kép)', () => {
    const profileWithOneApproval: BankProfile = {
      ...mockProfile,
      review: {
        marked_missing_documents: false,
        note: null,
        approved_by_1: 99,
        approved_by_2: null,
      },
    };

    render(
      <StickyDecisionBar
        profile={profileWithOneApproval}
        userId={99}
        onOpenApproveModal={onOpenApprove}
        onOpenRejectModal={onOpenReject}
        onOpenMissingModal={onOpenMissing}
      />
    );

    const waitingBtn = screen.getByRole('button', { name: /Chờ cán bộ khác/i }) as HTMLButtonElement;
    expect(waitingBtn).not.toBeNull();
    expect(waitingBtn.disabled).toBe(true);
    expect(waitingBtn.getAttribute('title')).toContain('Quy tắc 4-Eyes');
  });

  it('cho phép cán bộ khác phê duyệt lần 2 (Phê duyệt lần 2)', () => {
    const profileWithOneApproval: BankProfile = {
      ...mockProfile,
      review: {
        marked_missing_documents: false,
        note: null,
        approved_by_1: 88, // Another officer
        approved_by_2: null,
      },
    };

    render(
      <StickyDecisionBar
        profile={profileWithOneApproval}
        userId={99} // Current officer
        onOpenApproveModal={onOpenApprove}
        onOpenRejectModal={onOpenReject}
        onOpenMissingModal={onOpenMissing}
      />
    );

    const approveBtn = screen.getByRole('button', { name: /Phê duyệt \(lần 2\)/i }) as HTMLButtonElement;
    expect(approveBtn).not.toBeNull();
    expect(approveBtn.disabled).toBe(false);
  });

  it('ẩn nút Phê duyệt và hiển thị badge Đã phê duyệt khi đã đủ 2 approvers', () => {
    const fullyApprovedProfile: BankProfile = {
      ...mockProfile,
      review: {
        marked_missing_documents: false,
        note: null,
        approved_by_1: 88,
        approved_by_2: 77,
      },
    };

    render(
      <StickyDecisionBar
        profile={fullyApprovedProfile}
        userId={99}
        onOpenApproveModal={onOpenApprove}
        onOpenRejectModal={onOpenReject}
        onOpenMissingModal={onOpenMissing}
      />
    );

    expect(screen.queryByRole('button', { name: /Phê duyệt/i })).toBeNull();
    expect(screen.getByText(/Đã phê duyệt/i)).not.toBeNull();
  });

  it('vô hiệu hóa nút Phê duyệt khi hồ sơ bị đánh dấu thiếu chứng từ', () => {
    const missingDocsProfile: BankProfile = {
      ...mockProfile,
      review: {
        marked_missing_documents: true,
        note: null,
        approved_by_1: null,
        approved_by_2: null,
      },
    };

    render(
      <StickyDecisionBar
        profile={missingDocsProfile}
        userId={99}
        onOpenApproveModal={onOpenApprove}
        onOpenRejectModal={onOpenReject}
        onOpenMissingModal={onOpenMissing}
      />
    );

    const approveBtn = screen.getByRole('button', { name: /Phê duyệt/i }) as HTMLButtonElement;
    expect(approveBtn).not.toBeNull();
    expect(approveBtn.disabled).toBe(true);
  });
});
