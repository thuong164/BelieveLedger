/**
 * Merkle Tree Implementation compliant with RFC 6962 (Certificate Transparency).
 * Provides cryptographic auditability, tamper detection, and O(log N) inclusion proofs
 * using the standard Web Cryptography API (crypto.subtle).
 */

export interface MerkleProofStep {
  position: 'left' | 'right';
  hash: string;
}

export interface MerkleVerificationResult {
  valid: boolean;
  computedRoot: string;
  expectedRoot: string;
  proofLength: number;
  message: string;
}

export type MerkleVerifyResult = MerkleVerificationResult;

export interface MerkleTreeBuildResult {
  root: string;
  levels: string[][];
  tree: string[][];
}

/**
 * Converts a hex string into a Uint8Array of bytes.
 * Throws an error on non-hex characters or odd length.
 */
export function hexToBytes(hex: string): Uint8Array {
  if (typeof hex !== 'string') {
    throw new TypeError('Hex value must be a string');
  }
  const cleanHex = hex.trim();
  if (cleanHex.length === 0 || cleanHex.length % 2 !== 0) {
    throw new Error(`Invalid hex length: ${cleanHex.length}. Hex string must have an even, non-zero length.`);
  }
  if (!/^[0-9a-fA-F]+$/.test(cleanHex)) {
    throw new Error('Invalid characters in hex string. Only 0-9, a-f, A-F are permitted.');
  }
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(cleanHex.substring(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Converts a Uint8Array of bytes into a lowercase hex string.
 */
export function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Computes SHA-256 hash using the Web Cryptography API.
 */
export async function sha256(data: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle || (typeof window !== 'undefined' ? window.crypto?.subtle : undefined);
  if (!subtle?.digest) {
    throw new Error('Web Crypto API (crypto.subtle.digest) is not available in current environment');
  }
  const digestBuffer = await subtle.digest('SHA-256', data as unknown as BufferSource);
  return bytesToHex(new Uint8Array(digestBuffer));
}

/**
 * Computes RFC 6962 Leaf Hash: SHA-256(0x00 || canonical_data)
 * The 0x00 prefix provides domain separation to prevent second-preimage attacks.
 */
export async function hashLeaf(data: unknown): Promise<string> {
  let payloadBytes: Uint8Array;
  if (data instanceof Uint8Array) {
    payloadBytes = data;
  } else if (typeof data === 'string') {
    payloadBytes = new TextEncoder().encode(data);
  } else {
    // Canonical JSON serialization with deterministic sorted keys
    const canonicalJson = JSON.stringify(data, Object.keys(data as object).sort());
    payloadBytes = new TextEncoder().encode(canonicalJson);
  }
  const buffer = new Uint8Array(1 + payloadBytes.length);
  buffer[0] = 0x00; // RFC 6962 leaf domain separator
  buffer.set(payloadBytes, 1);
  return await sha256(buffer);
}

/**
 * Computes RFC 6962 Internal Node Hash: SHA-256(0x01 || left_child_bytes || right_child_bytes)
 * The 0x01 prefix provides domain separation from leaf hashes.
 */
export async function hashNode(leftHex: string, rightHex: string): Promise<string> {
  const leftBytes = hexToBytes(leftHex);
  const rightBytes = hexToBytes(rightHex);
  const buffer = new Uint8Array(1 + leftBytes.length + rightBytes.length);
  buffer[0] = 0x01; // RFC 6962 internal node domain separator
  buffer.set(leftBytes, 1);
  buffer.set(rightBytes, 1 + leftBytes.length);
  return await sha256(buffer);
}

/**
 * Constructs a binary Merkle Tree from a list of hex-encoded leaf hashes
 * compliant with RFC 6962.
 */
export async function buildMerkleTree(leafHashes: string[]): Promise<MerkleTreeBuildResult> {
  if (!leafHashes || leafHashes.length === 0) {
    const emptyRoot = await sha256(new Uint8Array(0));
    return { root: emptyRoot, levels: [[]], tree: [[]] };
  }
  const levels: string[][] = [[...leafHashes]];
  let current = [...leafHashes];

  while (current.length > 1) {
    if (current.length % 2 === 1) {
      current.push(current[current.length - 1]);
    }
    const nextLevel: string[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const parent = await hashNode(current[i], current[i + 1]);
      nextLevel.push(parent);
    }
    levels.push(nextLevel);
    current = nextLevel;
  }

  return { root: current[0], levels, tree: levels };
}

/**
 * Generates an O(log N) inclusion proof path for a leaf index.
 * Supports both signatures:
 * - (leafIndex: number, levels: string[][]) => MerkleProofStep[]
 * - (leafHashes: string[], leafIndex: number) => Promise<MerkleProofStep[]>
 */
export function generateMerkleProof(leafIndex: number, levels: string[][]): MerkleProofStep[];
export function generateMerkleProof(leafHashes: string[], leafIndex: number): Promise<MerkleProofStep[]>;
export function generateMerkleProof(
  leafIndexOrHashes: number | string[],
  levelsOrIndex: string[][] | number
): MerkleProofStep[] | Promise<MerkleProofStep[]> {
  if (typeof leafIndexOrHashes === 'number' && Array.isArray(levelsOrIndex)) {
    const leafIndex = leafIndexOrHashes;
    const levels = levelsOrIndex as string[][];

    if (!levels || !levels[0] || levels[0].length === 0) {
      throw new Error('Cannot generate proof from an empty Merkle tree');
    }
    if (leafIndex < 0 || leafIndex >= levels[0].length) {
      throw new RangeError(`Leaf index ${leafIndex} out of range (0 to ${levels[0].length - 1})`);
    }

    const proof: MerkleProofStep[] = [];
    let idx = leafIndex;

    for (let l = 0; l < levels.length - 1; l++) {
      const padded = [...levels[l]];
      if (padded.length % 2 === 1) {
        padded.push(padded[padded.length - 1]);
      }
      const isRight = idx % 2 === 1;
      const siblingIdx = isRight ? idx - 1 : idx + 1;
      const position: 'left' | 'right' = isRight ? 'left' : 'right';
      proof.push({ position, hash: padded[siblingIdx] });
      idx = Math.floor(idx / 2);
    }

    return proof;
  } else if (Array.isArray(leafIndexOrHashes) && typeof levelsOrIndex === 'number') {
    const leafHashes = leafIndexOrHashes;
    const leafIndex = levelsOrIndex;
    return (async () => {
      const tree = await buildMerkleTree(leafHashes);
      return generateMerkleProof(leafIndex, tree.levels);
    })();
  }

  throw new TypeError('Invalid arguments to generateMerkleProof');
}

/**
 * Verifies a Merkle Inclusion Proof in O(log N) operations mathematically
 * using RFC 6962 node hashing without calling network endpoints.
 */
export async function verifyMerkleProofClientSide(
  leafHash: string,
  proof: MerkleProofStep[],
  expectedRoot: string
): Promise<MerkleVerificationResult> {
  const proofLength = Array.isArray(proof) ? proof.length : 0;

  if (!leafHash || typeof leafHash !== 'string') {
    return {
      valid: false,
      computedRoot: '',
      expectedRoot: expectedRoot ?? '',
      proofLength,
      message: 'Lỗi định dạng dữ liệu mã băm: leafHash không được để trống',
    };
  }

  const cleanLeaf = leafHash.trim();
  if (cleanLeaf.length === 0 || cleanLeaf.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleanLeaf)) {
    return {
      valid: false,
      computedRoot: '',
      expectedRoot: expectedRoot ?? '',
      proofLength,
      message: 'Lỗi định dạng dữ liệu mã băm: leafHash không phải chuỗi hex hợp lệ',
    };
  }

  if (!expectedRoot || typeof expectedRoot !== 'string') {
    return {
      valid: false,
      computedRoot: '',
      expectedRoot: '',
      proofLength,
      message: 'Lỗi định dạng dữ liệu mã băm: expectedRoot không được để trống',
    };
  }

  const cleanExpectedRoot = expectedRoot.trim();
  if (cleanExpectedRoot.length === 0 || cleanExpectedRoot.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleanExpectedRoot)) {
    return {
      valid: false,
      computedRoot: '',
      expectedRoot: cleanExpectedRoot,
      proofLength,
      message: 'Lỗi định dạng dữ liệu mã băm: expectedRoot không phải chuỗi hex hợp lệ',
    };
  }

  if (!Array.isArray(proof)) {
    return {
      valid: false,
      computedRoot: '',
      expectedRoot: cleanExpectedRoot,
      proofLength: 0,
      message: 'Lỗi cấu trúc bằng chứng: proof phải là một mảng',
    };
  }

  try {
    let current = cleanLeaf.toLowerCase();

    for (let i = 0; i < proof.length; i++) {
      const step = proof[i];
      if (!step || typeof step !== 'object') {
        return {
          valid: false,
          computedRoot: current,
          expectedRoot: cleanExpectedRoot,
          proofLength,
          message: `Lỗi bước thẩm tra ${i}: cấu trúc bước không hợp lệ`,
        };
      }

      const sibling = step.hash?.trim?.();
      const pos = step.position;

      if (!sibling || sibling.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(sibling)) {
        return {
          valid: false,
          computedRoot: current,
          expectedRoot: cleanExpectedRoot,
          proofLength,
          message: `Lỗi định dạng dữ liệu mã băm: sibling hash tại bước ${i} không phải chuỗi hex hợp lệ`,
        };
      }

      if (pos === 'left') {
        current = await hashNode(sibling, current);
      } else if (pos === 'right') {
        current = await hashNode(current, sibling);
      } else {
        return {
          valid: false,
          computedRoot: current,
          expectedRoot: cleanExpectedRoot,
          proofLength,
          message: `Vị trí sibling không hợp lệ tại bước ${i}: ${String(pos)}`,
        };
      }
    }

    const isValid = current.toLowerCase() === cleanExpectedRoot.toLowerCase();
    return {
      valid: isValid,
      computedRoot: current,
      expectedRoot: cleanExpectedRoot,
      proofLength,
      message: isValid
        ? 'Bằng chứng Merkle Proof hợp lệ (RFC 6962)'
        : 'Mã băm nút lá hoặc đường dẫn Merkle Proof không khớp với Root Hash!',
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return {
      valid: false,
      computedRoot: '',
      expectedRoot: cleanExpectedRoot,
      proofLength,
      message: `Lỗi tính toán mật mã: ${errorMsg}`,
    };
  }
}
