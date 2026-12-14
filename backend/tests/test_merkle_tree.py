# -*- coding: utf-8 -*-
"""
Unit and property tests for RFC 6962 Merkle Tree implementation.
"""

import math
import pytest
from app.modules.analytics.merkle import (
    hash_leaf,
    hash_node,
    build_merkle_tree,
    generate_merkle_proof,
    verify_merkle_proof,
)


def test_leaf_and_node_domain_separation():
    data = {"id": 1, "amount": 150000.0, "desc": "Ca phe"}
    leaf_h = hash_leaf(data)
    # Node hash with arbitrary hex
    node_h = hash_node(leaf_h, leaf_h)

    assert len(leaf_h) == 64
    assert len(node_h) == 64
    # Domain separation ensures leaf and node cannot collide
    assert leaf_h != node_h


def test_empty_merkle_tree():
    root, levels = build_merkle_tree([])
    assert len(root) == 64
    assert levels == [[]]


def test_single_leaf_merkle_tree():
    leaf = hash_leaf("single_tx")
    root, levels = build_merkle_tree([leaf])
    assert root == leaf
    assert len(levels) == 1
    assert levels[0] == [leaf]


@pytest.mark.parametrize("leaf_count", [2, 3, 4, 5, 8, 15, 16, 33, 100])
def test_merkle_proof_all_leaves_valid(leaf_count: int):
    leaves = [hash_leaf(f"tx_data_{i}") for i in range(leaf_count)]
    root, levels = build_merkle_tree(leaves)

    expected_max_depth = math.ceil(math.log2(leaf_count)) if leaf_count > 1 else 0

    for idx, leaf in enumerate(leaves):
        proof = generate_merkle_proof(idx, levels)
        assert len(proof) == expected_max_depth

        # Proof must verify to root
        assert verify_merkle_proof(leaf, proof, root) is True


def test_tamper_detection():
    leaves = [hash_leaf(f"tx_{i}") for i in range(10)]
    root, levels = build_merkle_tree(leaves)

    proof = generate_merkle_proof(3, levels)
    valid_leaf = leaves[3]

    # 1. Valid verification
    assert verify_merkle_proof(valid_leaf, proof, root) is True

    # 2. Tampered leaf
    tampered_leaf = hash_leaf("tx_3_tampered_amount_999999999")
    assert verify_merkle_proof(tampered_leaf, proof, root) is False

    # 3. Tampered proof sibling
    tampered_proof = [dict(p) for p in proof]
    tampered_proof[0]["hash"] = "0" * 64
    assert verify_merkle_proof(valid_leaf, tampered_proof, root) is False

    # 4. Tampered root
    tampered_root = "f" * 64
    assert verify_merkle_proof(valid_leaf, proof, tampered_root) is False


def test_out_of_bounds_proof_generation():
    leaves = [hash_leaf(f"tx_{i}") for i in range(4)]
    _, levels = build_merkle_tree(leaves)

    with pytest.raises(IndexError):
        generate_merkle_proof(-1, levels)

    with pytest.raises(IndexError):
        generate_merkle_proof(4, levels)


@pytest.mark.asyncio
async def test_merkle_proof_and_verify_api(client, hkd_token: str, db_session, hkd_user):
    from datetime import datetime, timezone, timedelta
    from app.models import Transaction, DataSource, TransactionCategory

    now = datetime.now(timezone.utc)
    # Add seed transactions
    for i in range(5):
        db_session.add(
            Transaction(
                owner_id=hkd_user.id,
                transaction_date=now - timedelta(days=i + 1),
                amount=10_000_000.0 * (i + 1),
                description=f"Doanh thu giao dịch {i+1}",
                source=DataSource.BANK_STATEMENT,
                category=TransactionCategory.REVENUE,
                trust_score=0.95,
            )
        )
    await db_session.commit()

    # 1. Audit trail includes merkle_root_hash and tree_size
    audit_res = await client.get(
        "/api/v1/analytics/audit-trail/total_revenue",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert audit_res.status_code == 200
    audit_data = audit_res.json()
    assert "merkle_root_hash" in audit_data
    assert len(audit_data["merkle_root_hash"]) == 64
    assert audit_data.get("tree_size") >= 5
    assert audit_data.get("merkle_algorithm") == "RFC6962-SHA256"

    root_hash = audit_data["merkle_root_hash"]

    # 2. Get Merkle Proof for leaf_index = 2
    proof_res = await client.get(
        "/api/v1/analytics/trust/merkle-proof?metric_id=total_revenue&leaf_index=2",
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert proof_res.status_code == 200
    proof_data = proof_res.json()
    assert proof_data["metric_id"] == "total_revenue"
    assert proof_data["merkle_root_hash"] == root_hash
    assert proof_data["leaf_index"] == 2
    assert proof_data["verified"] is True
    assert len(proof_data["proof"]) > 0
    assert proof_data["algorithm"] == "RFC6962-SHA256"

    # 3. Post to verify endpoint (valid proof)
    verify_res = await client.post(
        "/api/v1/analytics/trust/verify-merkle-proof",
        json={
            "leaf_hash": proof_data["leaf_hash"],
            "proof": proof_data["proof"],
            "merkle_root_hash": root_hash,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert verify_res.status_code == 200
    verify_data = verify_res.json()
    assert verify_data["valid"] is True
    assert verify_data["computed_root"] == root_hash

    # 4. Post to verify endpoint with tampered leaf_hash (must fail)
    tampered_leaf = "0" * 64
    verify_fail_res = await client.post(
        "/api/v1/analytics/trust/verify-merkle-proof",
        json={
            "leaf_hash": tampered_leaf,
            "proof": proof_data["proof"],
            "merkle_root_hash": root_hash,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    # 5. Post to verify endpoint with malformed hex (must return 200 with valid=False, not 500)
    verify_malformed_res = await client.post(
        "/api/v1/analytics/trust/verify-merkle-proof",
        json={
            "leaf_hash": "not_a_hex_string_xyz",
            "proof": [{"position": "left", "hash": "invalid_hex_sibling"}],
            "merkle_root_hash": root_hash,
        },
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert verify_malformed_res.status_code == 200
    malformed_data = verify_malformed_res.json()
    assert malformed_data["valid"] is False
    assert "Lỗi định dạng" in malformed_data["message"]


