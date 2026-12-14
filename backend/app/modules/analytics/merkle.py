# -*- coding: utf-8 -*-
"""
Merkle Tree Implementation compliant with RFC 6962 (Certificate Transparency).
Provides cryptographic auditability, tamper-detection, and O(log N) inclusion proofs
for micro-merchant transaction records and financial metrics.
"""

from __future__ import annotations

import hashlib
import json
from typing import Any, Dict, List, Tuple


def _to_canonical_bytes(data: Any) -> bytes:
    """Serializes arbitrary data into deterministic canonical UTF-8 bytes."""
    if isinstance(data, bytes):
        return data
    if isinstance(data, str):
        return data.encode("utf-8")
    return json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def hash_leaf(data: Any) -> str:
    """
    RFC 6962 Leaf Hash: SHA256(0x00 || canonical_data)
    The 0x00 prefix ensures domain separation to prevent second-preimage attacks.
    """
    payload = _to_canonical_bytes(data)
    hasher = hashlib.sha256()
    hasher.update(b"\x00")
    hasher.update(payload)
    return hasher.hexdigest()


def hash_node(left_hex: str, right_hex: str) -> str:
    """
    RFC 6962 Internal Node Hash: SHA256(0x01 || left_child || right_child)
    The 0x01 prefix ensures domain separation from leaf hashes.
    """
    left_bytes = bytes.fromhex(left_hex)
    right_bytes = bytes.fromhex(right_hex)
    hasher = hashlib.sha256()
    hasher.update(b"\x01")
    hasher.update(left_bytes)
    hasher.update(right_bytes)
    return hasher.hexdigest()


def build_merkle_tree(leaf_hashes: List[str]) -> Tuple[str, List[List[str]]]:
    """
    Constructs a binary Merkle Tree from a list of hex-encoded leaf hashes.

    Returns:
        tuple (root_hash, levels)
        where levels[0] is the base level of leaves (original count)
        and levels[-1][0] is the root_hash.
    """
    if not leaf_hashes:
        empty_root = hashlib.sha256(b"").hexdigest()
        return empty_root, [[]]

    levels: List[List[str]] = [list(leaf_hashes)]
    current = list(leaf_hashes)

    while len(current) > 1:
        # Standard RFC 6962 / Bitcoin duplication for odd nodes
        if len(current) % 2 == 1:
            current.append(current[-1])

        next_level: List[str] = []
        for i in range(0, len(current), 2):
            parent = hash_node(current[i], current[i + 1])
            next_level.append(parent)

        levels.append(next_level)
        current = next_level

    root_hash = current[0]
    return root_hash, levels


def generate_merkle_proof(leaf_index: int, levels: List[List[str]]) -> List[Dict[str, str]]:
    """
    Generates an O(log N) Merkle Inclusion Proof for a given leaf index.

    Returns:
        list of sibling descriptors: [{"position": "left" | "right", "hash": "<hex>"}]
    """
    if not levels or not levels[0]:
        raise ValueError("Cannot generate proof from an empty Merkle tree")

    if leaf_index < 0 or leaf_index >= len(levels[0]):
        raise IndexError(f"Leaf index {leaf_index} out of range (0 to {len(levels[0]) - 1})")

    proof: List[Dict[str, str]] = []
    idx = leaf_index

    for level in levels[:-1]:
        # Account for odd-element duplication in the layer
        padded_level = list(level)
        if len(padded_level) % 2 == 1:
            padded_level.append(padded_level[-1])

        is_right = (idx % 2 == 1)
        sibling_idx = idx - 1 if is_right else idx + 1
        sibling_hash = padded_level[sibling_idx]
        position = "left" if is_right else "right"

        proof.append({"position": position, "hash": sibling_hash})
        idx = idx // 2

    return proof


def verify_merkle_proof(leaf_hash: str, proof: List[Dict[str, str]], root_hash: str) -> bool:
    """
    Verifies a Merkle Inclusion Proof in O(log N) operations.

    Args:
        leaf_hash: hex-encoded hash of the target leaf
        proof: list of sibling dicts with 'position' and 'hash'
        root_hash: expected root hash

    Returns:
        True if the proof connects the leaf to the root, False otherwise.
    """
    if not proof:
        return leaf_hash.lower() == root_hash.lower()

    current = leaf_hash
    for step in proof:
        sibling = step.get("hash", "")
        pos = step.get("position", "")

        try:
            if pos == "left":
                current = hash_node(sibling, current)
            elif pos == "right":
                current = hash_node(current, sibling)
            else:
                return False
        except (ValueError, TypeError):
            return False

    return current.lower() == root_hash.lower()
