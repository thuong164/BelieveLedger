import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useMerkleVerification } from '../useMerkleVerification';
import { api } from '../../api/client';
import type { MetricAuditTrailData } from '../../types';

vi.mock('../../api/client', () => ({
  api: {
    getMetricAuditTrail: vi.fn(),
    getMerkleProof: vi.fn(),
    verifyMerkleProof: vi.fn(),
  },
}));

const mockAuditTrail: MetricAuditTrailData = {
  metricKey: 'financial_health_score',
  metricName: 'Sức Khỏe Tài Chính (FHS)',
  formattedValue: '85.5 điểm',
  tier: '1A',
  trustScore: 85.5,
  sourcesBreakdown: [
    {
      sourceName: 'Sao kê Vietcombank',
      tier: '1A',
      amount: 150_000_000,
      percentage: 60,
      documentRef: 'VCB-2026-001',
      verifiedBy: 'Open Banking API',
    },
    {
      sourceName: 'Hóa đơn eTax',
      tier: '1B',
      amount: 100_000_000,
      percentage: 40,
      documentRef: 'ETAX-2026-002',
      verifiedBy: 'Tổng cục Thuế',
    },
  ],
  ingestionTimestamp: '2026-09-25T08:00:00.000Z',
  sessionId: 'SES-TEST-001',
  sha256Hash: 'a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890',
  merkleRootHash: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  treeSize: 24,
  merkleAlgorithm: 'RFC6962-SHA256',
  digitalSignatureStatus: 'valid',
  rulesExecuted: [
    {
      ruleId: 'RULE-ANC-01',
      ruleName: 'Mỏ neo ngân hàng',
      description: 'Dòng tiền khớp sao kê',
      status: 'passed',
      details: 'Khớp 100%',
      timestamp: '2026-09-25T08:00:00.000Z',
    },
  ],
  formula: {
    expression: 'FHS = 0.35 * Rev + 0.25 * Net + 0.20 * Repay + 0.20 * Trust',
    components: [
      { name: 'Doanh thu', weight: 0.35, score: 90 },
      { name: 'Dòng tiền ròng', weight: 0.25, score: 85 },
      { name: 'Khả năng trả nợ', weight: 0.2, score: 80 },
      { name: 'Độ tin cậy', weight: 0.2, score: 85 },
    ],
    penaltiesApplied: [],
    finalScore: 85.5,
  },
};

const mockProof = {
  metricId: 'financial_health_score',
  merkleRootHash: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  leafIndex: 0,
  leafHash: '11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff',
  transactionId: 101,
  proof: [
    { position: 'right' as const, hash: 'aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899' },
  ],
  treeSize: 24,
  proofLength: 1,
  algorithm: 'RFC6962-SHA256',
  verified: true,
};

const mockVerifyValid = {
  valid: true,
  computedRoot: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  expectedRoot: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  proofLength: 1,
  message: 'Bằng chứng Merkle Proof hợp lệ (RFC 6962)',
};

const mockVerifyInvalid = {
  valid: false,
  computedRoot: 'badbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadbadb',
  expectedRoot: 'f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789f0e1d2c3b4a56789',
  proofLength: 1,
  message: 'CẢNH BÁO: Mã băm lá không khớp với Merkle Root niêm phong!',
};

describe('useMerkleVerification hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getMetricAuditTrail).mockResolvedValue(mockAuditTrail);
    vi.mocked(api.getMerkleProof).mockResolvedValue(mockProof);
    vi.mocked(api.verifyMerkleProof).mockResolvedValue(mockVerifyValid);
  });

  it('ngắt toàn bộ lệnh gọi API mạng khi options.enabled === false (Short-Circuit Consent Gate)', async () => {
    const { result } = renderHook(() =>
      useMerkleVerification(101, {
        enabled: false,
        metricKey: 'financial_health_score',
      })
    );

    expect(result.current.auditTrail).toBeNull();
    expect(result.current.proof).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.verifying).toBe(false);
    expect(result.current.verifyResult).toBeNull();
    expect(result.current.error).toBeNull();

    expect(api.getMetricAuditTrail).not.toHaveBeenCalled();
    expect(api.getMerkleProof).not.toHaveBeenCalled();
    expect(api.verifyMerkleProof).not.toHaveBeenCalled();
  });

  it('tự động nạp audit trail và proof khi options.enabled === true', async () => {
    const { result } = renderHook(() =>
      useMerkleVerification(101, {
        enabled: true,
        metricKey: 'financial_health_score',
      })
    );

    await waitFor(() => {
      expect(result.current.auditTrail).toEqual(mockAuditTrail);
      expect(result.current.proof).toEqual(mockProof);
    });

    expect(api.getMetricAuditTrail).toHaveBeenCalledWith('financial_health_score', 101);
    expect(api.getMerkleProof).toHaveBeenCalledWith('financial_health_score', 0, undefined, 101);
    expect(api.verifyMerkleProof).toHaveBeenCalledWith(
      mockProof.leafHash,
      mockProof.proof,
      mockProof.merkleRootHash
    );

    expect(result.current.verifyResult?.valid).toBe(true);
    expect(result.current.verifyResult?.elapsedMs).toBeGreaterThanOrEqual(0);
  });

  it('thẩm tra độc lập qua verifyProof() và cập nhật verifyResult', async () => {
    const { result } = renderHook(() =>
      useMerkleVerification(101, {
        enabled: true,
        metricKey: 'financial_health_score',
      })
    );

    await waitFor(() => {
      expect(result.current.proof).not.toBeNull();
    });

    let success = false;
    await act(async () => {
      success = await result.current.verifyProof();
    });

    expect(success).toBe(true);
    expect(result.current.verifyResult?.valid).toBe(true);
    expect(result.current.verifyResult?.computedRoot).toBe(mockVerifyValid.computedRoot);
  });

  it('hỗ trợ thẩm tra mã băm lá tùy biến và phát hiện gian lận khi băm bị can thiệp', async () => {
    const { result } = renderHook(() =>
      useMerkleVerification(101, {
        enabled: true,
        metricKey: 'financial_health_score',
      })
    );

    await waitFor(() => {
      expect(result.current.proof).not.toBeNull();
    });

    vi.mocked(api.verifyMerkleProof).mockResolvedValueOnce(mockVerifyInvalid);

    const tamperedLeafHash = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
    let valid = true;
    await act(async () => {
      valid = await result.current.verifyProof(tamperedLeafHash);
    });

    expect(valid).toBe(false);
    expect(api.verifyMerkleProof).toHaveBeenCalledWith(
      tamperedLeafHash,
      mockProof.proof,
      mockProof.merkleRootHash
    );
    expect(result.current.verifyResult?.valid).toBe(false);
    expect(result.current.verifyResult?.message).toContain('CẢNH BÁO');
  });

  it('thực thi reload() để làm mới toàn bộ dữ liệu kiểm toán và proof', async () => {
    const { result } = renderHook(() =>
      useMerkleVerification(101, {
        enabled: true,
        metricKey: 'financial_health_score',
      })
    );

    await waitFor(() => {
      expect(result.current.auditTrail).not.toBeNull();
    });

    await act(async () => {
      await result.current.reload();
    });

    expect(api.getMetricAuditTrail).toHaveBeenCalledTimes(2);
    expect(api.getMerkleProof).toHaveBeenCalledTimes(2);
  });

  it('xử lý lỗi tải dữ liệu và hỗ trợ clearError()', async () => {
    vi.mocked(api.getMetricAuditTrail).mockRejectedValueOnce(new Error('Network connection error'));

    const { result } = renderHook(() =>
      useMerkleVerification(101, {
        enabled: true,
        metricKey: 'financial_health_score',
      })
    );

    await waitFor(() => {
      expect(result.current.error).toBe('Network connection error');
    });

    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });

  it('kích hoạt tải xuống JSON qua exportAuditJson() với cấu trúc schema chuẩn NHNN', async () => {
    const createObjectURLSpy = vi.fn().mockReturnValue('blob:mock-url');
    const revokeObjectURLSpy = vi.fn();
    window.URL.createObjectURL = createObjectURLSpy;
    window.URL.revokeObjectURL = revokeObjectURLSpy;
    const originalCreateElement = document.createElement.bind(document);
    const a = originalCreateElement('a');
    const clickSpy = vi.spyOn(a, 'click').mockImplementation(() => {});
    const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName, options) => {
      if (tagName === 'a') {
        return a;
      }
      return originalCreateElement(tagName, options);
    });

    const { result } = renderHook(() =>
      useMerkleVerification(101, {
        enabled: true,
        autoFetch: false,
        metricKey: 'financial_health_score',
        initialData: mockAuditTrail,
      })
    );

    act(() => {
      result.current.exportAuditJson();
    });

    expect(createObjectURLSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');

    createElementSpy.mockRestore();
  });
});
