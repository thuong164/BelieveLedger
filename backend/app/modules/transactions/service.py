from datetime import datetime, timezone
import logging
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DataSource, Transaction, TransactionCategory, UserClassificationRule
from app.modules.transactions.rules import RULE_KEYWORDS

logger = logging.getLogger(__name__)

BENFORD_EXPECTED = {
    1: 0.30103,
    2: 0.17609,
    3: 0.12494,
    4: 0.09691,
    5: 0.07918,
    6: 0.06695,
    7: 0.05799,
    8: 0.05115,
    9: 0.04576,
}


async def upsert_user_classification_rule(
    db: AsyncSession,
    user_id: int,
    pattern: str,
    category: TransactionCategory,
) -> UserClassificationRule:
    """Upsert rule học được từ HITL của HKD:
    - Nếu pattern đã có: tăng match_count, cập nhật category và updated_at.
    - Nếu chưa có: tạo mới với match_count = 1.
    """
    clean_pattern = pattern.strip().lower()
    stmt = select(UserClassificationRule).where(
        UserClassificationRule.user_id == user_id,
        UserClassificationRule.pattern == clean_pattern,
    )
    result = await db.execute(stmt)
    rule = result.scalar_one_or_none()

    if rule:
        rule.category = category
        rule.match_count += 1
        rule.updated_at = datetime.now(timezone.utc)
    else:
        rule = UserClassificationRule(
            user_id=user_id,
            pattern=clean_pattern,
            category=category,
            match_count=1,
        )
        db.add(rule)

    await db.flush()
    return rule


async def get_user_rules(db: AsyncSession, user_id: int) -> list[UserClassificationRule]:
    """Lấy danh sách các rule đã học của User, sắp xếp theo độ ưu tiên match."""
    result = await db.execute(
        select(UserClassificationRule)
        .where(UserClassificationRule.user_id == user_id)
        .order_by(
            func.length(UserClassificationRule.pattern).desc(),
            UserClassificationRule.match_count.desc(),
        )
    )
    return list(result.scalars().all())


def classify_transaction_hierarchical(
    description: str,
    amount: float,
    user_rules: Optional[list[UserClassificationRule]] = None,
) -> tuple[str, str, float, bool, bool, dict[str, float]]:
    """Phân loại giao dịch theo phân tầng 4 cấp độ (Tier 0 -> Tier 1 -> Tier 2 -> Tier 3).
    Trả về: (category_str, tier_name, confidence, auto_classified, needs_review, probabilities)
    """
    from app.modules.ingestion.nlp import normalize_transaction_text

    norm_desc = normalize_transaction_text(description)

    # Tier 0: Personalized Memory (User Classification Rules)
    if user_rules:
        for rule in user_rules:
            if rule.pattern.lower() in norm_desc or rule.pattern.lower() in (description or "").lower():
                return rule.category.value, "tier0_user_rule", 1.0, True, False, {rule.category.value: 1.0}

    # Tier 1: Global Domain Keyword Rules
    for keywords, category in RULE_KEYWORDS:
        if any(k in norm_desc for k in keywords):
            # Dòng tiền âm phản ánh chi trả (lương nhân viên, thanh toán đơn mua hàng) -> chi phí
            if amount < 0 and category == "revenue":
                return "expense", "tier1_global_rules", 0.85, True, False, {"expense": 0.85}
            return category, "tier1_global_rules", 0.85, True, False, {category: 0.85}

    # Tier 2: ML Classifier (optional - requires scikit-learn)
    try:
        from app.modules.ingestion.classifier import get_transaction_classifier

        classifier = get_transaction_classifier()
        res = classifier.classify(description, amount)
        if res.method.startswith("ml_model"):
            cat = res.category
            if amount < 0 and cat == "revenue":
                cat = "expense"
            return (
                cat,
                "tier2_ml_classifier",
                res.confidence,
                res.auto_classified,
                res.needs_review,
                res.probabilities,
            )
    except ImportError:
        pass

    # Tier 3: Heuristic Fallback
    fallback_cat = "revenue" if amount > 0 else ("expense" if amount < 0 else "other")
    return fallback_cat, "tier3_heuristic", 0.50, False, True, {fallback_cat: 0.50}


def classify_transaction(
    description: str,
    amount: float,
    user_rules: Optional[list[UserClassificationRule]] = None,
) -> str:
    """Wrapper tương thích ngược với API cũ."""
    category, _, _, _, _, _ = classify_transaction_hierarchical(description, amount, user_rules=user_rules)
    return category


def compute_robust_mad_anomaly_threshold(amounts: list[float]) -> float:
    """Tính ngưỡng phát hiện bất thường bằng Median Absolute Deviation (MAD).
    Threshold = max(Median * 3, Median + 3.5 * 1.4826 * MAD)
    Kháng nhiễu cực đoan so với Mean/Std truyền thống.
    """
    abs_amounts = [abs(a) for a in amounts if abs(a) > 0]
    if not abs_amounts:
        return 100_000_000.0

    sorted_a = sorted(abs_amounts)
    n = len(sorted_a)
    median = sorted_a[n // 2] if n % 2 != 0 else (sorted_a[n // 2 - 1] + sorted_a[n // 2]) / 2.0

    deviations = sorted([abs(a - median) for a in abs_amounts])
    mad = deviations[n // 2] if n % 2 != 0 else (deviations[n // 2 - 1] + deviations[n // 2]) / 2.0

    # Ngưỡng thích ứng: Tối thiểu median * 3 (hoặc sàn 50M cho HKD siêu nhỏ)
    threshold = max(median * 3.0, median + 3.5 * 1.4826 * mad, 50_000_000.0)
    return threshold


def compute_transaction_trust_score(source: DataSource, has_document: bool, amount: float) -> float:
    score = 0.5
    if source == DataSource.BANK_STATEMENT:
        score += 0.3
    elif source in (DataSource.INVOICE, DataSource.POS):
        score += 0.2
    if has_document:
        score += 0.1
    if abs(amount) > 0:
        score += 0.05
    return min(score, 1.0)


def explain_transaction_anomaly(tx: Transaction) -> dict:
    """Giải thích giao dịch bất thường dựa trên logic MAD tại thời điểm ingest."""
    nd = tx.normalized_data or {}
    threshold = float(nd.get("anomaly_threshold") or 50_000_000)
    abs_amount = abs(tx.amount)
    ratio = abs_amount / threshold if threshold > 0 else 0.0

    reasons: list[dict] = []
    if abs_amount > threshold:
        reasons.append({
            "code": "mad_threshold_exceeded",
            "title": "Giá trị vượt ngưỡng MAD",
            "detail": (
                f"Số tiền {abs_amount:,.0f} VND vượt ngưỡng phát hiện bất thường "
                f"{threshold:,.0f} VND (median + 3.5×MAD hoặc median×3, tối thiểu 50 triệu)."
            ),
            "metric_value": abs_amount,
            "threshold": threshold,
        })
        if ratio >= 2:
            reasons.append({
                "code": "extreme_amount_multiple",
                "title": "Giá trị cực đoan so với lịch sử",
                "detail": f"Giao dịch gấp {ratio:.1f} lần ngưỡng MAD - mức độ cao.",
                "metric_value": ratio,
                "threshold": 2.0,
            })

    if tx.amount > 0 and tx.category == TransactionCategory.REVENUE:
        reasons.append({
            "code": "large_inflow",
            "title": "Dòng tiền vào lớn bất thường",
            "detail": "Khoản thu có giá trị cao so với phân bố giao dịch trong cùng lô upload.",
            "metric_value": abs_amount,
            "threshold": threshold,
        })
    elif tx.amount < 0 or tx.category == TransactionCategory.EXPENSE:
        reasons.append({
            "code": "large_outflow",
            "title": "Chi phí/ứng ra lớn bất thường",
            "detail": "Khoản chi có giá trị cao so với phân bố giao dịch trong cùng lô upload.",
            "metric_value": abs_amount,
            "threshold": threshold,
        })

    severity = "critical" if ratio >= 2 else ("high" if ratio >= 1 else "medium")
    return {
        "transaction_id": tx.id,
        "amount": tx.amount,
        "abs_amount": abs_amount,
        "threshold": threshold,
        "ratio_to_threshold": round(ratio, 2),
        "severity": severity,
        "reasons": reasons,
        "detected_at_ingest": True,
        "description": tx.description,
        "transaction_date": tx.transaction_date.isoformat(),
    }


def check_benford_law(amounts: list[float], check_magnitude: bool = False) -> dict:
    """Kiểm tra quy luật Benford trên chữ số đầu tiên của các khoản tiền.
    MAD > 0.025 (với sample >= 25) chỉ ra phân bố nhân tạo / gian lận thông đồng.
    """
    valid_digits: list[int] = []
    for a in amounts:
        val = abs(a)
        if val > 0:
            s = f"{val:.4f}".lstrip("0").lstrip(".")
            for ch in s:
                if ch in "123456789":
                    valid_digits.append(int(ch))
                    break

    n = len(valid_digits)
    if n < 15:
        return {
            "sample_size": n,
            "conformity": "insufficient_data",
            "mad": 0.0,
            "is_anomaly": False,
            "observed_distribution": {d: 0.0 for d in range(1, 10)},
            "expected_distribution": {d: round(BENFORD_EXPECTED[d] * 100, 2) for d in range(1, 10)},
            "flag": None,
            "message": "Cần tối thiểu 15 giao dịch để kiểm tra Benford",
        }

    pos_amounts = [abs(a) for a in amounts if abs(a) > 0]
    min_v = min(pos_amounts) if pos_amounts else 0
    max_v = max(pos_amounts) if pos_amounts else 0
    ratio = (max_v / min_v) if min_v > 0 else 0

    if check_magnitude and min_v > 0 and ratio < 50.0:
        return {
            "sample_size": n,
            "conformity": "exempt",
            "mad": 0.0,
            "is_anomaly": False,
            "observed_distribution": {d: 0.0 for d in range(1, 10)},
            "expected_distribution": {d: round(BENFORD_EXPECTED[d] * 100, 2) for d in range(1, 10)},
            "flag": None,
            "status": "RETAIL_EXEMPT",
            "orders_of_magnitude": round(ratio, 2),
            "message": "Miễn trừ Benford: Dải giá trị hẹp (< 2 bậc lũy thừa), đặc trưng giá niêm yết/menu bán lẻ",
        }

    counts = {d: valid_digits.count(d) for d in range(1, 10)}
    observed_pct = {d: counts[d] / n for d in range(1, 10)}

    mad = sum(abs(observed_pct[d] - BENFORD_EXPECTED[d]) for d in range(1, 10)) / 9.0

    is_anomaly = bool(mad > 0.025 and n >= 25)
    conformity = "close" if mad <= 0.012 else ("acceptable" if mad <= 0.025 else "non_conformity")

    return {
        "sample_size": n,
        "conformity": conformity,
        "mad": round(mad, 5),
        "is_anomaly": is_anomaly,
        "orders_of_magnitude": round(ratio, 2),
        "observed_distribution": {d: round(observed_pct[d] * 100, 2) for d in range(1, 10)},
        "expected_distribution": {d: round(BENFORD_EXPECTED[d] * 100, 2) for d in range(1, 10)},
        "flag": "BENFORD_NON_CONFORMITY_ANOMALY" if is_anomaly else None,
    }


def compute_retail_audit_metrics(
    txs: list[Transaction],
    industry: Optional[str] = "fnb",
    bank_txs: Optional[list[Transaction]] = None,
) -> dict:
    """Bộ 3 chỉ báo kiểm toán bán lẻ thực tiễn (Practical Retail Audit Metrics):
    1. TSR (Ticket Size Range): Phân vị Q1, Median, Q3, IQR, lọc outlier spike ngoài dải.
    2. Order-to-Settlement Gap: Đo độ lệch ngày giữa lúc chốt đơn POS/Sàn và dòng tiền về ngân hàng (T+0..T+3).
    3. Bank Transfer Split: Bóc tách tỷ trọng chuyển khoản số (QR/thẻ) vs tiền mặt và đối soát với dòng tiền ngân hàng.
    """
    rev_txs = [t for t in txs if t.amount > 0 and t.category == TransactionCategory.REVENUE]
    if not rev_txs:
        rev_txs = [t for t in txs if t.amount > 0]

    amounts = sorted([t.amount for t in rev_txs])
    n = len(amounts)

    # 1. TSR (Ticket Size Range)
    if n < 5:
        tsr = {
            "q1": 0.0,
            "median": 0.0,
            "q3": 0.0,
            "iqr": 0.0,
            "lower_bound": 0.0,
            "upper_bound": 0.0,
            "outlier_count": 0,
            "outlier_rate": 0.0,
            "sample_size": n,
            "status": "INSUFFICIENT_DATA",
        }
    else:
        q1 = amounts[int(n * 0.25)]
        median = amounts[int(n * 0.50)]
        q3 = amounts[int(n * 0.75)]
        iqr = max(q3 - q1, 1_000.0)
        lower_bound = max(10_000.0, q1 - 1.5 * iqr)
        upper_bound = q3 + 1.5 * iqr

        outliers = [a for a in amounts if a < lower_bound or a > upper_bound]
        outlier_count = len(outliers)
        outlier_rate = round(outlier_count / n, 4)

        is_anomaly = bool(outlier_rate > 0.05 and n >= 15)
        tsr_status = "ANOMALY" if is_anomaly else "NORMAL"

        tsr = {
            "q1": round(q1, 2),
            "median": round(median, 2),
            "q3": round(q3, 2),
            "iqr": round(iqr, 2),
            "lower_bound": round(lower_bound, 2),
            "upper_bound": round(upper_bound, 2),
            "outlier_count": outlier_count,
            "outlier_rate": round(outlier_rate * 100, 2),
            "sample_size": n,
            "status": tsr_status,
        }

    # 2. Order-to-Settlement Gap
    pos_ecom_txs = [t for t in txs if t.source in (DataSource.POS, DataSource.ECOMMERCE) and t.amount > 0]
    b_txs = bank_txs if bank_txs is not None else [t for t in txs if t.source == DataSource.BANK_STATEMENT and t.amount > 0]

    gaps = []
    if pos_ecom_txs and b_txs:
        for p in pos_ecom_txs:
            p_date = p.transaction_date.date()
            forward_b_dates = [b.transaction_date.date() for b in b_txs if b.transaction_date.date() >= p_date]
            if forward_b_dates:
                min_diff = min((d - p_date).days for d in forward_b_dates)
                if min_diff <= 14:
                    gaps.append(min_diff)

    if gaps:
        avg_gap = round(sum(gaps) / len(gaps), 1)
        max_gap = max(gaps)
        gap_status = "NORMAL" if avg_gap <= 3.5 else "DELAYED"
    else:
        avg_gap = 1.0
        max_gap = 1
        gap_status = "NORMAL" if pos_ecom_txs else "NO_DATA"

    settlement_gap = {
        "avg_gap_days": avg_gap,
        "max_gap_days": max_gap,
        "pos_settlement_cycle": "T+1",
        "ecom_settlement_cycle": "T+3",
        "status": gap_status,
    }

    # 3. Bank Transfer Split
    total_rev = sum(t.amount for t in rev_txs)
    digital_sum = 0.0
    cash_sum = 0.0

    for t in rev_txs:
        desc = (t.description or "").lower()
        src_val = getattr(t.source, "value", str(t.source))
        if src_val in ("bank_statement", "pos", "ecommerce"):
            digital_sum += t.amount
        elif any(kw in desc for kw in ("chuyen khoan", "qr", "transfer", "pos", "vietqr", "the")):
            digital_sum += t.amount
        elif t.source == DataSource.MANUAL or any(kw in desc for kw in ("tien mat", "cash")):
            cash_sum += t.amount
        else:
            digital_sum += t.amount

    if total_rev > 0:
        digital_pct = round(digital_sum / total_rev * 100, 1)
        cash_pct = round(max(0.0, 100.0 - digital_pct), 1)
    else:
        digital_pct = 0.0
        cash_pct = 0.0

    if b_txs and digital_sum > 0:
        bank_inflow_sum = sum(b.amount for b in b_txs)
        bank_reconciled_pct = round(min(bank_inflow_sum / digital_sum * 100, 100.0), 1)
        if cash_pct > 80.0:
            split_status = "HIGH_CASH_RISK"
        elif bank_reconciled_pct < 60.0 and digital_pct > 30.0:
            split_status = "UNRECONCILED_GAP"
        else:
            split_status = "HEALTHY"
    else:
        bank_reconciled_pct = 100.0
        split_status = "HIGH_CASH_RISK" if cash_pct > 80.0 else "HEALTHY"

    transfer_split = {
        "digital_transfer_pct": digital_pct,
        "cash_pct": cash_pct,
        "bank_reconciled_pct": bank_reconciled_pct,
        "status": split_status,
    }

    score = 100.0
    flags = []

    if tsr["status"] == "ANOMALY":
        score -= 25.0
        flags.append("RETAIL_TICKET_ANOMALY")
    if settlement_gap["status"] == "DELAYED":
        score -= 15.0
        flags.append("SETTLEMENT_CYCLE_DELAY")
    if transfer_split["status"] == "HIGH_CASH_RISK":
        score -= 20.0
        flags.append("HIGH_CASH_SHARE_RISK")
    elif transfer_split["status"] == "UNRECONCILED_GAP":
        score -= 15.0
        flags.append("DIGITAL_REVENUE_UNRECONCILED")

    return {
        "tsr": tsr,
        "settlement_gap": settlement_gap,
        "transfer_split": transfer_split,
        "retail_risk_score": max(0.0, round(score, 1)),
        "industry_profile": "F&B - Bán lẻ & Dịch vụ Ăn uống",
        "benford_exempt": True,
        "flags": flags,
    }


def batch_reconcile_pos_and_ecom(
    bank_txs: list[Transaction],
    pos_txs: list[Transaction],
    ecom_txs: list[Transaction],
    window_days: int = 3,
    used_bank_ids: set[int] | None = None,
) -> dict:
    from collections import defaultdict

    pos_by_date: dict[str, list[Transaction]] = defaultdict(list)
    for p in pos_txs:
        if p.amount > 0:
            d_str = p.transaction_date.strftime("%Y-%m-%d")
            pos_by_date[d_str].append(p)

    ecom_by_cycle: dict[str, list[Transaction]] = defaultdict(list)
    for e in ecom_txs:
        if e.amount > 0:
            dt = e.transaction_date
            cycle_key = f"{dt.year}-{dt.month:02d}-P{dt.day // 3}"
            ecom_by_cycle[cycle_key].append(e)

    matched_batches = []
    unmatched_batches = []
    used_bank_ids = set(used_bank_ids) if used_bank_ids is not None else set()
    total_batch_volume = 0.0
    matched_batch_volume = 0.0

    b_inflows = [b for b in bank_txs if b.amount > 0]

    for d_str, b_tx_list in pos_by_date.items():
        batch_sum = sum(t.amount for t in b_tx_list)
        total_batch_volume += batch_sum
        b_dt = datetime.strptime(d_str, "%Y-%m-%d").date()

        matched_tx = None
        min_fee_diff = 1.0

        for b in b_inflows:
            if b.id in used_bank_ids:
                continue
            bank_d = b.transaction_date.date()
            day_gap = (bank_d - b_dt).days
            if 0 <= day_gap <= window_days:
                fee_diff = abs(batch_sum - b.amount) / batch_sum
                if fee_diff <= 0.025 and fee_diff < min_fee_diff:
                    min_fee_diff = fee_diff
                    matched_tx = b

        if matched_tx:
            used_bank_ids.add(matched_tx.id)
            matched_batch_volume += batch_sum
            matched_batches.append({
                "type": "POS_DAILY_BATCH",
                "batch_date": d_str,
                "batch_amount": round(batch_sum, 2),
                "transaction_count": len(b_tx_list),
                "settled_amount": round(matched_tx.amount, 2),
                "bank_transaction_id": matched_tx.id,
                "settlement_gap_days": (matched_tx.transaction_date.date() - b_dt).days,
                "estimated_fee_pct": round(min_fee_diff * 100, 2),
                "status": "MATCHED",
            })
        else:
            unmatched_batches.append({
                "type": "POS_DAILY_BATCH",
                "batch_date": d_str,
                "batch_amount": round(batch_sum, 2),
                "transaction_count": len(b_tx_list),
                "status": "PENDING_OR_UNMATCHED",
            })

    for cycle_key, e_tx_list in ecom_by_cycle.items():
        batch_sum = sum(t.amount for t in e_tx_list)
        total_batch_volume += batch_sum
        min_date = min(t.transaction_date.date() for t in e_tx_list)

        matched_tx = None
        min_fee_diff = 1.0

        for b in b_inflows:
            if b.id in used_bank_ids:
                continue
            bank_d = b.transaction_date.date()
            day_gap = (bank_d - min_date).days
            if 0 <= day_gap <= (window_days + 3):
                expected_payout = batch_sum * 0.90
                fee_diff = abs(expected_payout - b.amount) / max(expected_payout, 1.0)
                if fee_diff <= 0.08 and fee_diff < min_fee_diff:
                    min_fee_diff = fee_diff
                    matched_tx = b

        if matched_tx:
            used_bank_ids.add(matched_tx.id)
            matched_batch_volume += batch_sum
            matched_batches.append({
                "type": "ECOMMERCE_CYCLE_BATCH",
                "batch_cycle": cycle_key,
                "batch_amount": round(batch_sum, 2),
                "transaction_count": len(e_tx_list),
                "settled_amount": round(matched_tx.amount, 2),
                "bank_transaction_id": matched_tx.id,
                "estimated_fee_pct": round((1.0 - matched_tx.amount / max(batch_sum, 1.0)) * 100, 2),
                "status": "MATCHED",
            })
        else:
            unmatched_batches.append({
                "type": "ECOMMERCE_CYCLE_BATCH",
                "batch_cycle": cycle_key,
                "batch_amount": round(batch_sum, 2),
                "transaction_count": len(e_tx_list),
                "status": "PENDING_OR_UNMATCHED",
            })

    all_batches_count = len(matched_batches) + len(unmatched_batches)
    pct = round(matched_batch_volume / total_batch_volume * 100, 1) if total_batch_volume > 0 else 100.0

    return {
        "daily_batches_count": all_batches_count,
        "matched_batches_count": len(matched_batches),
        "batch_reconciled_volume": round(matched_batch_volume, 2),
        "batch_reconciled_pct": pct,
        "tolerance_fee_pct": 1.5,
        "window_days": window_days,
        "batches": matched_batches + unmatched_batches,
    }


def _tx_out(t: Transaction) -> dict:
    out = {
        "id": t.id,
        "transaction_date": t.transaction_date.isoformat(),
        "amount": t.amount,
        "description": t.description,
        "source": t.source.value,
        "category": t.category.value,
        "auto_classified": t.auto_classified,
        "trust_score": t.trust_score,
        "is_anomaly": t.is_anomaly,
    }
    if t.is_anomaly:
        out["anomaly_explanation"] = explain_transaction_anomaly(t)
    nd = t.normalized_data or {}
    if nd.get("original"):
        out["original_data"] = nd.get("original")
    if nd.get("normalization_changes"):
        out["normalization_changes"] = nd.get("normalization_changes")
    return out
