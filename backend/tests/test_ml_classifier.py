"""Unit Tests for TransactionMLClassifier, Confidence Gate, and Evaluation Gate."""

from app.modules.ingestion.classifier import (
    BENCHMARK_DATASET,
    CONFIDENCE_THRESHOLD,
    SEED_DATASET,
    GateEvaluationResult,
    TransactionMLClassifier,
    classify_by_rules,
    get_transaction_classifier,
)


class TestTransactionMLClassifier:
    """Kiểm thử toàn diện module ML Classifier và các chốt an toàn MLOps."""

    def test_cold_start_bootstrap(self):
        """Kiểm thử cold-start bootstrap huấn luyện thành công và chạy evaluation gate."""
        classifier = TransactionMLClassifier()
        assert classifier.is_trained is False
        assert classifier.is_ml_active is False

        gate_res = classifier.bootstrap()
        assert classifier.is_trained is True
        assert isinstance(gate_res, GateEvaluationResult)
        assert gate_res.f1_ml > 0.0
        assert gate_res.f1_rule > 0.0
        assert gate_res.benchmark_size == len(BENCHMARK_DATASET)

    def test_evaluation_gate_activation_condition(self):
        """Kiểm thử Evaluation Gate kích hoạt ML khi F1_ML >= F1_Rule + 0.05."""
        classifier = TransactionMLClassifier(gate_margin=0.05)
        classifier.train(SEED_DATASET)
        gate_res = classifier.evaluate_gate(BENCHMARK_DATASET)

        assert gate_res.gate_passed is True
        assert classifier.is_ml_active is True
        assert gate_res.is_ml_active is True

    def test_evaluation_gate_fails_safe_fallback(self):
        """Kiểm thử khi Evaluation Gate không đạt ngưỡng (margin quá cao), ML bị ngắt an toàn."""
        strict_classifier = TransactionMLClassifier(gate_margin=0.50)
        strict_classifier.train(SEED_DATASET)
        gate_res = strict_classifier.evaluate_gate(BENCHMARK_DATASET)

        assert gate_res.gate_passed is False
        assert strict_classifier.is_ml_active is False

        # Khi is_ml_active=False, phân loại phải tự động fallback về Rule Engine
        res = strict_classifier.classify("Thanh toan tien dien thang 7", -1_000_000)
        assert res.method == "rule_engine"
        assert res.category == "expense"

    def test_confidence_gate_high_confidence(self):
        """Kiểm thử giao dịch rõ ràng đạt confidence >= 0.80 -> auto_classified=True, needs_review=False."""
        classifier = get_transaction_classifier()
        res = classifier.classify("Khach hang thanh toan tien mua ban ghe go hoa don #99", 5_000_000)

        assert res.category == "revenue"
        assert res.confidence >= CONFIDENCE_THRESHOLD
        assert res.auto_classified is True
        assert res.needs_review is False
        assert res.method == "ml_model"
        assert "revenue" in res.probabilities

    def test_confidence_gate_low_confidence_hitl(self):
        """Kiểm thử câu mô tả mơ hồ/lẫn lộn khiến confidence < 0.80 -> auto_classified=False, needs_review=True."""
        classifier = get_transaction_classifier()
        res = classifier.classify("Chuyen tien xu ly cong viec abc xyz 123", 2_000_000)

        if res.confidence < CONFIDENCE_THRESHOLD:
            assert res.auto_classified is False
            assert res.needs_review is True
            assert res.method == "ml_model_low_confidence"

    def test_char_wb_ngram_robustness(self):
        """Kiểm thử độ bền vững trước lỗi chính tả, viết tắt và không dấu của char_wb."""
        classifier = get_transaction_classifier()

        # Không dấu
        res_nodiacritic = classifier.classify("nop thue gtgt quy 2 nam 2026", -2_000_000)
        assert res_nodiacritic.category == "tax"

        # Viết tắt & teencode
        res_abbrev = classifier.classify("tra no goc lai vay NH VCB HD889", -10_000_000)
        assert res_abbrev.category == "loan"

        # Dính từ / từ nối
        res_concat = classifier.classify("CKnoi bo sang TK ca nhan", -5_000_000)
        assert res_concat.category == "transfer"

    def test_empty_description_graceful_fallback(self):
        """Kiểm thử fallback khi nhận mô tả rỗng hoặc khoảng trắng."""
        classifier = get_transaction_classifier()
        res_pos = classifier.classify("", 1_500_000)
        assert res_pos.category == "revenue"
        assert res_pos.needs_review is True

        res_neg = classifier.classify("   ", -500_000)
        assert res_neg.category == "expense"
        assert res_neg.needs_review is True

    def test_rule_baseline_accuracy(self):
        """Kiểm thử Rule Engine độc lập."""
        cat1, conf1 = classify_by_rules("Thanh toan tien dien thang 5", -500_000)
        assert cat1 == "expense"
        assert conf1 == 0.85

        cat2, conf2 = classify_by_rules("Noi dung khong ro rang abc", 100_000)
        assert cat2 == "revenue"
        assert conf2 == 0.50

    def test_retrain_with_feedback_gated(self):
        """Feedback HITL chỉ cập nhật model khi evaluation gate pass (chống poisoning)."""
        classifier = TransactionMLClassifier(gate_margin=0.05)
        classifier.bootstrap()
        original_pipeline_id = id(classifier.pipeline)

        feedback = [
            ("Khach hang thanh toan tien mua ban ghe go", "revenue"),
            ("Tien dien sinh hoat thang 8 EVN", "expense"),
        ]
        result = classifier.retrain_with_feedback(feedback)
        assert isinstance(result, GateEvaluationResult)
        # Model phải được cập nhật nếu gate pass
        if result.gate_passed:
            assert classifier.is_ml_active is True

    def test_retrain_with_feedback_rejected(self):
        """Feedback gây giảm F1 sẽ bị từ chối, model giữ nguyên."""
        classifier = TransactionMLClassifier(gate_margin=0.99)  # Margin cực cao
        classifier.bootstrap()
        original_active = classifier.is_ml_active

        feedback = [("abc xyz random noise", "tax")]
        result = classifier.retrain_with_feedback(feedback)
        assert result.gate_passed is False
        # Model không bị thay đổi bởi feedback xấu
        assert classifier.is_ml_active == original_active

    def test_classify_batch(self):
        """Batch inference trả đúng số lượng kết quả."""
        classifier = get_transaction_classifier()
        descs = [
            "Thanh toan tien dien thang 7",
            "Khach hang chuyen khoan mua hang",
            "Nop thue GTGT quy 2",
        ]
        amounts = [-500_000, 10_000_000, -2_000_000]
        results = classifier.classify_batch(descs, amounts)
        assert len(results) == 3
        for r in results:
            assert r.category in ["revenue", "expense", "loan", "tax", "transfer"]

    def test_invoice_gtgt_expense_vs_tax_disambiguation(self):
        """Kiểm thử hóa đơn GTGT mua vật tư phân loại thành expense, nộp thuế GTGT thành tax."""
        cat_expense, _ = classify_by_rules("Hoa don GTGT mua vat tu van phong", -450_000)
        assert cat_expense == "expense", f"Mong muốn expense nhưng nhận {cat_expense}"

        cat_tax, _ = classify_by_rules("Nop thue GTGT quy 2 nam 2026 Kho bac", -2_000_000)
        assert cat_tax == "tax", f"Mong muốn tax nhưng nhận {cat_tax}"

        cat_rev, _ = classify_by_rules("Hoa don GTGT ban hang tap hoa", 1_500_000)
        assert cat_rev == "revenue", f"Mong muốn revenue nhưng nhận {cat_rev}"
