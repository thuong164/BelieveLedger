import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../api/client';
import type { MetricAuditTrailData } from '../types';
import { LEGAL_REFS } from '../constants/legal';

export interface MerkleProofStep {
  position: 'left' | 'right';
  hash: string;
}

export interface MerkleProofData {
  metricId: string;
  merkleRootHash: string;
  leafIndex: number;
  leafHash: string;
  transactionId?: number;
  proof: MerkleProofStep[];
  treeSize: number;
  proofLength: number;
  algorithm: string;
  verified: boolean;
}

export interface MerkleVerifyResult {
  valid: boolean;
  computedRoot: string;
  expectedRoot: string;
  proofLength: number;
  message: string;
  elapsedMs: number;
}

export interface UseMerkleVerificationOptions {
  metricKey?: string;
  autoFetch?: boolean;
  enabled?: boolean;
  initialData?: MetricAuditTrailData | null;
}

export interface UseMerkleVerificationReturn {
  auditTrail: MetricAuditTrailData | null;
  proof: MerkleProofData | null;
  loading: boolean;
  verifying: boolean;
  verifyResult: MerkleVerifyResult | null;
  error: string | null;
  verifyProof: (customLeafHash?: string) => Promise<boolean>;
  exportAuditJson: () => void;
  reload: () => Promise<void>;
  loadProof: (leafIndex?: number, txId?: number) => Promise<void>;
  clearError: () => void;
}

export function useMerkleVerification(
  ownerId?: number,
  options?: UseMerkleVerificationOptions
): UseMerkleVerificationReturn {
  const metricKey = options?.metricKey || 'financial_health_score';
  const enabled = options?.enabled ?? true;
  const autoFetch = options?.autoFetch ?? true;

  const [auditTrail, setAuditTrail] = useState<MetricAuditTrailData | null>(
    options?.initialData || null
  );
  const [proof, setProof] = useState<MerkleProofData | null>(null);
  const [loadingTrail, setLoadingTrail] = useState(false);
  const [loadingProofState, setLoadingProofState] = useState(false);
  const loading = loadingTrail || loadingProofState;
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<MerkleVerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const auditTrailReqRef = useRef(0);
  const proofReqRef = useRef(0);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const loadProof = useCallback(
    async (leafIndex = 0, txId?: number) => {
      if (!enabled) return;
      const reqId = ++proofReqRef.current;
      setLoadingProofState(true);
      setError(null);
      try {
        const res = await api.getMerkleProof(metricKey, leafIndex, txId, ownerId);
        if (reqId !== proofReqRef.current) return;
        setProof(res);

        // Auto-verify on initial proof load
        const startTime = performance.now();
        const verification = await api.verifyMerkleProof(
          res.leafHash,
          res.proof,
          res.merkleRootHash
        );
        const endTime = performance.now();
        if (reqId !== proofReqRef.current) return;

        setVerifyResult({
          valid: verification.valid,
          computedRoot: verification.computedRoot,
          expectedRoot: verification.expectedRoot,
          proofLength: verification.proofLength,
          message: verification.message,
          elapsedMs: Math.round((endTime - startTime) * 10) / 10,
        });
      } catch (err: unknown) {
        if (reqId !== proofReqRef.current) return;
        const msg = err instanceof Error ? err.message : 'Không thể tải Bằng chứng Merkle';
        setError(msg);
      } finally {
        if (reqId === proofReqRef.current) {
          setLoadingProofState(false);
        }
      }
    },
    [enabled, metricKey, ownerId]
  );

  const loadAuditTrail = useCallback(async () => {
    if (!enabled) return;
    const reqId = ++auditTrailReqRef.current;
    setLoadingTrail(true);
    setError(null);
    try {
      const data = await api.getMetricAuditTrail(metricKey, ownerId);
      if (reqId !== auditTrailReqRef.current) return;
      setAuditTrail(data);
    } catch (err: unknown) {
      if (reqId !== auditTrailReqRef.current) return;
      const msg = err instanceof Error ? err.message : 'Không thể tải dữ liệu kiểm toán';
      setError(msg);
    } finally {
      if (reqId === auditTrailReqRef.current) {
        setLoadingTrail(false);
      }
    }
  }, [enabled, metricKey, ownerId]);

  const reload = useCallback(async () => {
    if (!enabled) return;
    await loadAuditTrail();
    await loadProof();
  }, [enabled, loadAuditTrail, loadProof]);

  const verifyProof = useCallback(
    async (customLeafHash?: string): Promise<boolean> => {
      if (!proof) {
        setError('Chưa tải bằng chứng Merkle để thẩm tra');
        return false;
      }
      setVerifying(true);
      setError(null);
      const startTime = performance.now();
      try {
        const leafToVerify = customLeafHash ?? proof.leafHash;
        const res = await api.verifyMerkleProof(
          leafToVerify,
          proof.proof,
          proof.merkleRootHash
        );
        const endTime = performance.now();
        const elapsed = Math.round((endTime - startTime) * 10) / 10;

        setVerifyResult({
          valid: res.valid,
          computedRoot: res.computedRoot,
          expectedRoot: res.expectedRoot,
          proofLength: res.proofLength,
          message: res.message,
          elapsedMs: elapsed,
        });
        return res.valid;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Lỗi thẩm tra tính toàn vẹn';
        setError(msg);
        return false;
      } finally {
        setVerifying(false);
      }
    },
    [proof]
  );

  const exportAuditJson = useCallback(() => {
    const payload = {
      schema_version: 'believeledger.v2.4.provenance',
      attestation_type: 'BANK_GRADE_AUDIT_TRAIL',
      generated_at: new Date().toISOString(),
      subject_owner_id: ownerId ?? 'CURRENT_USER',
      merkle_audit: {
        algorithm: auditTrail?.merkleAlgorithm || proof?.algorithm || 'RFC6962-SHA256',
        merkle_root_hash: proof?.merkleRootHash || auditTrail?.merkleRootHash || '',
        tree_size: proof?.treeSize || auditTrail?.treeSize || 0,
        inclusion_proof: proof?.proof || [],
        verification_status: verifyResult?.valid ? 'PASSED' : 'UNVERIFIED',
      },
      regulatory_compliance: {
        personal_data_protection: LEGAL_REFS.DATA_PROTECTION,
        accounting_standard: LEGAL_REFS.TAX_ACCOUNTING,
        credit_and_open_banking: `${LEGAL_REFS.BANKING_CREDIT_LAW} & ${LEGAL_REFS.OPEN_API_TECHNICAL}`,
      },
      provenance: auditTrail,
    };

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `BelieveLedger_AuditTrail_${metricKey}_${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }, [ownerId, auditTrail, proof, verifyResult, metricKey]);

  useEffect(() => {
    if (!enabled) {
      auditTrailReqRef.current++;
      proofReqRef.current++;
      setAuditTrail(null);
      setProof(null);
      setLoadingTrail(false);
      setLoadingProofState(false);
      setVerifying(false);
      setVerifyResult(null);
      setError(null);
      return;
    }

    if (options?.initialData) {
      setAuditTrail(options.initialData);
    }

    if (autoFetch) {
      if (!options?.initialData) {
        loadAuditTrail();
      }
      loadProof();
    }

    return () => {
      auditTrailReqRef.current++;
      proofReqRef.current++;
    };
  }, [enabled, metricKey, ownerId, autoFetch, options?.initialData, loadAuditTrail, loadProof]);

  return {
    auditTrail,
    proof,
    loading,
    verifying,
    verifyResult,
    error,
    verifyProof,
    exportAuditJson,
    reload,
    loadProof,
    clearError,
  };
}
