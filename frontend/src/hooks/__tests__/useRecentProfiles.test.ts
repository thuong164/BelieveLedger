import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useRecentProfiles } from '../useRecentProfiles';

describe('useRecentProfiles', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('lưu và lấy hồ sơ theo đúng tenant isolation (activeOrgId)', () => {
    const { result: org1 } = renderHook(() => useRecentProfiles('org-vietinbank'));
    const { result: org2 } = renderHook(() => useRecentProfiles('org-bidv'));

    act(() => {
      org1.current.addRecentProfile({
        id: 101,
        name: 'Nguyễn Văn A',
        business: 'Tiệm Tạp Hóa A',
        taxCode: '0312345678',
        hasRiskAlert: false,
      });
    });

    expect(org1.current.recentProfiles).toHaveLength(1);
    expect(org1.current.recentProfiles[0].id).toBe(101);
    // org2 must be isolated and have 0 profiles
    expect(org2.current.recentProfiles).toHaveLength(0);
  });

  it('giới hạn tối đa 6 hồ sơ và giữ thứ tự gần nhất lên đầu', () => {
    const { result } = renderHook(() => useRecentProfiles('org-test'));

    act(() => {
      for (let i = 1; i <= 8; i++) {
        result.current.addRecentProfile({
          id: i,
          name: `Hộ kinh doanh ${i}`,
        });
      }
    });

    expect(result.current.recentProfiles).toHaveLength(6);
    // Profile 8 is newest, profile 3 is oldest kept (1 and 2 dropped)
    expect(result.current.recentProfiles[0].id).toBe(8);
    expect(result.current.recentProfiles[5].id).toBe(3);
  });

  it('deduplicate hồ sơ khi xem lại và đưa lên đầu danh sách', () => {
    const { result } = renderHook(() => useRecentProfiles('org-test'));

    act(() => {
      result.current.addRecentProfile({ id: 1, name: 'Hộ 1', hasRiskAlert: false });
      result.current.addRecentProfile({ id: 2, name: 'Hộ 2', hasRiskAlert: false });
      result.current.addRecentProfile({ id: 1, name: 'Hộ 1 Cập nhật', hasRiskAlert: true });
    });

    expect(result.current.recentProfiles).toHaveLength(2);
    expect(result.current.recentProfiles[0].id).toBe(1);
    expect(result.current.recentProfiles[0].hasRiskAlert).toBe(true);
  });

  it('xóa toàn bộ lịch sử khi gọi clearRecentProfiles', () => {
    const { result } = renderHook(() => useRecentProfiles('org-test'));

    act(() => {
      result.current.addRecentProfile({ id: 1, name: 'Hộ 1' });
    });
    expect(result.current.recentProfiles).toHaveLength(1);

    act(() => {
      result.current.clearRecentProfiles();
    });
    expect(result.current.recentProfiles).toHaveLength(0);
  });
});
