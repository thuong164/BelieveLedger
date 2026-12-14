"""Transaction ML Classifier with Confidence Thresholding & Evaluation Gate.

Module cung cấp bộ phân loại giao dịch tự động bằng Scikit-Learn với 2 lớp bảo vệ:
1. Confidence Gate: Gắn cờ HITL (needs_review = True) nếu xác suất < 0.80.
2. Evaluation Gate: Chỉ kích hoạt mô hình nếu F1_ML >= F1_Rule + 0.05 trên Benchmark.
"""

from __future__ import annotations

from dataclasses import dataclass, field
import logging
from typing import Any, Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import SGDClassifier
from sklearn.metrics import classification_report, f1_score
from sklearn.pipeline import Pipeline

from app.modules.ingestion.nlp import normalize_transaction_text
from app.modules.transactions.rules import CATEGORIES, RULE_KEYWORDS

logger = logging.getLogger(__name__)

# Ngưỡng tin cậy chấp nhận phân loại tự động
CONFIDENCE_THRESHOLD = 0.80

# Ngưỡng vượt trội F1-score tối thiểu so với Rule Engine để kích hoạt ML
EVALUATION_GATE_MARGIN = 0.05


# =============================================================================
# SEED DATASET (Cold-Start Bootstrap ~90 mẫu giao dịch tiếng Việt thực tế)
# =============================================================================
SEED_DATASET: list[tuple[str, str]] = [
    # --- REVENUE (Doanh thu, bán hàng, dịch vụ) ---
    ("Khach hang thanh toan tien mua ban ghe go", "revenue"),
    ("Thanh toan don hang #10294 cua hang tap hoa", "revenue"),
    ("Doanh thu ca sang quan ca phe", "revenue"),
    ("Khach ck tien mua 5 bao gao ST25", "revenue"),
    ("Tien ve tai khoan ban hang online Shopee", "revenue"),
    ("Thanh toan tien thuoc tay hoa don HD0921", "revenue"),
    ("Khach hang chuyen khoan tien sua xe may", "revenue"),
    ("Thu tien hoc phi lop tieng Anh thang 8", "revenue"),
    ("Doanh thu ban hang tai quay POS Vietinbank", "revenue"),
    ("CK thanh toan tien may do dong phuc cong so", "revenue"),
    ("Khach mua si quan ao chuyen tien dat coc", "revenue"),
    ("Thanh toan tien ship va tien com van phong", "revenue"),
    ("Doanh thu cat toc gội đầu cuoi tuan", "revenue"),
    ("Tien khach dat phong khach san homestay", "revenue"),
    ("Thu tien ban phu tung dien thoai di dong", "revenue"),
    ("Khach hang tra tien mua vat lieu xay dung", "revenue"),
    ("Nhan tien hoa hong ban hang dai ly cap 2", "revenue"),
    ("Doanh thu ban hoa tuoi ngay le 8 thang 3", "revenue"),

    # --- EXPENSE (Chi phí nhập hàng, điện nước, vận hành) ---
    ("Thanh toan tien dien sinh hoat thang 7 EVN HCMC", "expense"),
    ("Tien nuoc sach quan Tan Binh thang 6", "expense"),
    ("Nhap hang tap hoa tu dai ly phan phoi tong", "expense"),
    ("Chi mua van phong pham giay in A4 but bi", "expense"),
    ("Thanh toan tien thue mat bang kinh doanh thang 8", "expense"),
    ("Mua rau cu qua va thit ca cho nha hang", "expense"),
    ("Chi tien sua chua thay linh kien may lanh", "expense"),
    ("Thanh toan cuoc internet cap quang Viettel", "expense"),
    ("Mua vat tu xop boc hang va bang keo dong goi", "expense"),
    ("Chi tiep khach an trua ban cong viec doi tac", "expense"),
    ("Do xang xe may va dau xe tai giao hang", "expense"),
    ("Chi mua dung cu bao ho lao dong cong nhan", "expense"),
    ("Thanh toan phi phan mem quan ly ban hang KiotViet", "expense"),
    ("Nhap bot mi bơ sua lam banh sinh nhat", "expense"),
    ("Chi tien rac ve sinh moi truong to dan pho", "expense"),
    ("Thanh toan bao hiem chay no cua hang nam 2026", "expense"),
    ("Chi phi sua chua bien hieu quang cao cua hang", "expense"),
    ("Mua ca phe hat va ly nhua dung 1 lan", "expense"),

    # --- TAX (Thuế, phí, lệ phí nộp nhà nước) ---
    ("Nop thue GTGT quy 2 nam 2026 Chi cuc Thue", "tax"),
    ("Nop thue thu nhap ca nhan TNCN thang 7", "tax"),
    ("Thanh toan thue mon bai nam 2026 HKD Nguyen Van A", "tax"),
    ("Nop tien thue dat phi nong nghiep phuong 5", "tax"),
    ("Nop thue TNDN tam tinh quy 2 nam 2026", "tax"),
    ("Kho bac nha nuoc thu tien thue va phi truoc ba", "tax"),
    ("Nop phat cham nop ho so khai thue chi cuc thue", "tax"),
    ("Thanh toan to khai thue hai quan nhap khau", "tax"),
    ("Nop thue tieu thu dac biet ruou bia thang 6", "tax"),
    ("Thue nha dat va tien thue mat dat kinh doanh", "tax"),
    ("Nop thue bao ve moi truong xang dau", "tax"),
    ("Thanh toan le phi dang ky kinh doanh ho ca the", "tax"),
    ("Nop thue GTGT hang nhap khau tieu ngach", "tax"),
    ("Thue thu nhap doanh nghiep quy 1 nam 2026", "tax"),
    ("Nop thue GTGT phuong phap truc tiep tren doanh thu", "tax"),
    ("Nop le phi cong chung va chung thuc giay to", "tax"),
    ("Nop vao NSNN thue gia tri gia tang thang 5", "tax"),
    ("Nop thue GTGT va TNCN ho kinh doanh ca the", "tax"),

    # --- LOAN (Vay vốn, trả nợ gốc lãi ngân hàng) ---
    ("Tra no goc vay ngan hang Vietcombank thang 8", "loan"),
    ("Thanh toan lai vay hop dong tin dung so 88921", "loan"),
    ("Giai ngan khoan vay kinh doanh ngan hang Techcombank", "loan"),
    ("Tra no the tin dung VPBank toi han thanh toan", "loan"),
    ("Tat toan hop dong vay tieu dung FE Credit", "loan"),
    ("Trich no tu dong tien lai vay HD 7712 MBBank", "loan"),
    ("Tra gop tien mua xe tai kinh doanh thang 7", "loan"),
    ("Nhan tien vay mua nha xuong ngan hang BIDV", "loan"),
    ("Thanh toan goc va lai khoan vay ngan han Agribank", "loan"),
    ("Phi phat cham tra goc vay hop dong tin dung", "loan"),
    ("Tra no tien vay nguoi than mua nha kinh doanh", "loan"),
    ("Giai ngan von luu dong tai tro thuong mai VIB", "loan"),
    ("Tra no vay thau chi tai khoan thanh toan ACB", "loan"),
    ("Thanh toan lai vay mua trang thiet bi san xuat", "loan"),
    ("Tat toan khoan vay the chap so do tai Sacombank", "loan"),
    ("Dong tien tra gop may moc san xuat thang 8", "loan"),
    ("Ngan hang thu no goc dinh ky hop dong 5542", "loan"),
    ("Tra no khoan vay uu dai quy ho tro DNNVV", "loan"),

    # --- TRANSFER (Chuyển khoản nội bộ, rút/nạp tiền) ---
    ("Chuyen khoan noi bo sang TK Vietinbank ca nhan", "transfer"),
    ("Rut tien mat tai cay ATM Techcombank", "transfer"),
    ("Chuyen tien sang tai khoan tiet kiem online", "transfer"),
    ("Nap tien vao vi dien tu MoMo tu the ATM", "transfer"),
    ("Chuyen khoan giua hai tai khoan cung chu so huu", "transfer"),
    ("Trich chuyen tien sang tai khoan phu du phong", "transfer"),
    ("Hoan tien giao dich thanh toan bi loi he thong", "transfer"),
    ("Rut tien ve tai khoan ngan hang tu vi ZaloPay", "transfer"),
    ("Chuyen tien qua lai giua vo va chong quan ly", "transfer"),
    ("Nap tien tai khoan chung khoan VPS", "transfer"),
    ("Chuyen tien qua so the ATM 9704221882", "transfer"),
    ("Chuyen tien sang so tiet kiem ky han 6 thang", "transfer"),
    ("Rut tien tai quay giao dich BIDV Chi nhanh Ba Trieu", "transfer"),
    ("Chuyen khoan noi bo giua cac chi nhanh cong ty", "transfer"),
    ("Chuyen tien vao the tin dung de hoan han muc", "transfer"),
    ("Nap tien thu phi khong dung VETC cao toc", "transfer"),
    ("Chuyen tien sang tai khoan eKYC MBBank", "transfer"),
    ("Trich chuyen tien noi bo he thong ngan hang", "transfer"),
]


# =============================================================================
# BENCHMARK DATASET (Tập kiểm thử độc lập 25 mẫu dùng cho Evaluation Gate)
# =============================================================================
BENCHMARK_DATASET: list[tuple[str, str]] = [
    ("Thanh toan hoa don ban 10 hop sua Bot", "revenue"),
    ("Khach hang ck mua hang qua ma QR VNPAY", "revenue"),
    ("Doanh thu dich vu spa cham soc da buoi chieu", "revenue"),
    ("Tien ve tu don hang GrabFood buoi trua", "revenue"),
    ("Khach thanh toan don hang online giao COD", "revenue"),

    ("Tien dien chieu sang thang 7 cong ty dien luc", "expense"),
    ("Mua 20 thung nuoc ngot Coca Cola ve ban", "expense"),
    ("Chi tien sua chua may in bill thu ngan", "expense"),
    ("Thanh toan tien thue phong tro cho nhan vien", "expense"),
    ("Phi bao tri may POS ca thang 6", "expense"),

    ("Nop thue GTGT quy 3 nam 2026 Kho bac", "tax"),
    ("Thanh toan thue TNCN cua chu ho kinh doanh", "tax"),
    ("Nop tien le phi truoc ba xe may cua hang", "tax"),
    ("Nop thue mon bai bac 1 nam 2026", "tax"),
    ("Thanh toan bien lai thu thue chi cuc", "tax"),

    ("Tra no goc vay tin dung tai TPBank", "loan"),
    ("Trich no lai vay thang 8 so hop dong 9912", "loan"),
    ("Nhan tien giai ngan khoan vay kinh doanh VCB", "loan"),
    ("Tra gop tien mua dien thoai cua hang FE", "loan"),
    ("Tat toan toan bo hop dong vay the chap", "loan"),

    ("Chuyen khoan noi bo sang tai khoan tiet kiem ACB", "transfer"),
    ("Rut tien mat tai ATM cay xang so 12", "transfer"),
    ("Nap tien vao vi ShopeePay mua hang", "transfer"),
    ("Chuyen tien cho tai khoan thanh toan phu", "transfer"),
    ("Trich tien chuyen noi bo giua 2 tai khoan", "transfer"),
]


@dataclass
class ClassificationResult:
    """Kết quả phân loại chuẩn của giao dịch."""
    category: str
    confidence: float
    auto_classified: bool
    needs_review: bool
    method: str
    probabilities: dict[str, float] = field(default_factory=dict)


@dataclass
class GateEvaluationResult:
    """Kết quả thẩm định của Evaluation Gate."""
    f1_ml: float
    f1_rule: float
    delta_f1: float
    gate_passed: bool
    is_ml_active: bool
    benchmark_size: int
    details: dict[str, Any] = field(default_factory=dict)


def classify_by_rules(description: str, amount: float = 0.0) -> tuple[str, float]:
    """Phân loại dựa trên tập quy tắc từ khóa (Rule Engine Baseline).

    Returns:
        (category, confidence): tuple category và độ tin cậy ước lượng.
    """
    normalized = normalize_transaction_text(description)
    for keywords, cat in RULE_KEYWORDS:
        if any(k in normalized for k in keywords):
            return cat, 0.85

    return ("revenue" if amount > 0 else "expense"), 0.50


def _build_pipeline() -> Pipeline:
    return Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    analyzer="char_wb",
                    ngram_range=(2, 5),
                    min_df=1,
                    max_features=5000,
                    sublinear_tf=True,
                ),
            ),
            (
                "clf",
                SGDClassifier(
                    loss="log_loss",
                    penalty="l2",
                    alpha=1e-4,
                    max_iter=1000,
                    random_state=42,
                ),
            ),
        ]
    )


class TransactionMLClassifier:
    """Bộ phân loại giao dịch Machine Learning tích hợp Confidence & Evaluation Gate.

    - Vectorizer: TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5))
    - Classifier: SGDClassifier(loss="log_loss", penalty="l2", alpha=1e-4)
    - Threshold: confidence >= 0.80 -> auto_classified=True, needs_review=False
    - Safeguard: Evaluation Gate yêu cầu F1_ML >= F1_Rule + 0.05 trước khi kích hoạt.
    - Feedback HITL KHÔNG cập nhật trực tiếp vào model (chống model poisoning);
      chỉ retrain toàn bộ qua evaluation gate.
    """

    def __init__(
        self,
        confidence_threshold: float = CONFIDENCE_THRESHOLD,
        gate_margin: float = EVALUATION_GATE_MARGIN,
    ) -> None:
        self.confidence_threshold = confidence_threshold
        self.gate_margin = gate_margin
        self.is_ml_active: bool = False
        self.is_trained: bool = False
        self.last_gate_result: Optional[GateEvaluationResult] = None
        self.pipeline: Pipeline = _build_pipeline()

    def train(self, dataset: list[tuple[str, str]]) -> None:
        """Huấn luyện mô hình trên tập dữ liệu gắn nhãn (đã chuẩn hóa qua BankingSlangNormalizer)."""
        if not dataset:
            raise ValueError("Dataset cannot be empty")

        texts = [normalize_transaction_text(x[0]) for x in dataset]
        labels = [x[1] for x in dataset]

        self.pipeline.fit(texts, labels)
        self.is_trained = True
        logger.info("TransactionMLClassifier successfully trained on %d samples.", len(dataset))

    def retrain_with_feedback(
        self,
        feedback_samples: list[tuple[str, str]],
        benchmark_dataset: Optional[list[tuple[str, str]]] = None,
    ) -> GateEvaluationResult:
        """Retrain model từ scratch trên seed + feedback HITL đã được xác nhận.
        Feedback KHÔNG cập nhật trực tiếp vào model đang phục vụ (chống poisoning).
        Chỉ khi evaluation gate pass thì model mới được kích hoạt.
        """
        if not feedback_samples:
            raise ValueError("Feedback samples cannot be empty")

        bench_data = benchmark_dataset or BENCHMARK_DATASET
        combined = list(SEED_DATASET) + list(feedback_samples)

        new_pipeline = _build_pipeline()
        texts = [normalize_transaction_text(x[0]) for x in combined]
        labels = [x[1] for x in combined]
        new_pipeline.fit(texts, labels)

        # Evaluate candidate trên benchmark độc lập
        norm_bench = [normalize_transaction_text(t) for t, _ in bench_data]
        y_true = [c for _, c in bench_data]
        y_pred_rule = [classify_by_rules(t)[0] for t, _ in bench_data]
        f1_rule = float(f1_score(y_true, y_pred_rule, average="weighted", zero_division=0))
        y_pred_ml = new_pipeline.predict(norm_bench)
        f1_ml = float(f1_score(y_true, y_pred_ml, average="weighted", zero_division=0))
        delta_f1 = f1_ml - f1_rule
        gate_passed = delta_f1 >= self.gate_margin

        result = GateEvaluationResult(
            f1_ml=round(f1_ml, 4),
            f1_rule=round(f1_rule, 4),
            delta_f1=round(delta_f1, 4),
            gate_passed=gate_passed,
            is_ml_active=gate_passed,
            benchmark_size=len(bench_data),
            details={"feedback_count": len(feedback_samples)},
        )

        if gate_passed:
            self.pipeline = new_pipeline
            self.is_trained = True
            self.is_ml_active = True
            logger.info(
                "Retrain with %d feedback samples PASSED gate (F1_ML=%.4f vs F1_Rule=%.4f). Model updated.",
                len(feedback_samples), f1_ml, f1_rule,
            )
        else:
            logger.warning(
                "Retrain with %d feedback samples FAILED gate (delta=%.4f < %.2f). Keeping current model.",
                len(feedback_samples), delta_f1, self.gate_margin,
            )

        self.last_gate_result = result
        return result

    def evaluate_gate(
        self,
        benchmark_dataset: list[tuple[str, str]],
        activate_if_passed: bool = True,
    ) -> GateEvaluationResult:
        """Thẩm định mô hình trên Benchmark độc lập và cập nhật cờ kích hoạt is_ml_active.

        Điều kiện kích hoạt:
            F1_ML >= F1_Rule + gate_margin (mặc định +0.05 hay +5%).
        """
        if not benchmark_dataset:
            raise ValueError("Benchmark dataset cannot be empty")
        if not self.is_trained:
            raise RuntimeError("Model must be trained before running evaluation gate")

        bench_texts = [x[0] for x in benchmark_dataset]
        y_true = [x[1] for x in benchmark_dataset]

        # 1. Đánh giá Rule Engine Baseline
        y_pred_rule = [classify_by_rules(t)[0] for t in bench_texts]
        f1_rule = float(f1_score(y_true, y_pred_rule, average="weighted", zero_division=0))

        # 2. Đánh giá ML Model (trên normalized text)
        norm_bench_texts = [normalize_transaction_text(t) for t in bench_texts]
        y_pred_ml = self.pipeline.predict(norm_bench_texts)
        f1_ml = float(f1_score(y_true, y_pred_ml, average="weighted", zero_division=0))

        delta_f1 = f1_ml - f1_rule
        gate_passed = delta_f1 >= self.gate_margin

        if activate_if_passed:
            self.is_ml_active = gate_passed

        report_ml = classification_report(y_true, y_pred_ml, output_dict=True, zero_division=0)

        result = GateEvaluationResult(
            f1_ml=round(f1_ml, 4),
            f1_rule=round(f1_rule, 4),
            delta_f1=round(delta_f1, 4),
            gate_passed=gate_passed,
            is_ml_active=self.is_ml_active,
            benchmark_size=len(benchmark_dataset),
            details={
                "margin_required": self.gate_margin,
                "per_class_report": report_ml,
            },
        )
        self.last_gate_result = result

        logger.info(
            "Evaluation Gate Result: F1_ML=%.4f, F1_Rule=%.4f, Delta=%.4f (Req >= %.2f) -> GatePassed=%s, Active=%s",
            f1_ml,
            f1_rule,
            delta_f1,
            self.gate_margin,
            gate_passed,
            self.is_ml_active,
        )
        return result

    def bootstrap(
        self,
        seed_dataset: Optional[list[tuple[str, str]]] = None,
        benchmark_dataset: Optional[list[tuple[str, str]]] = None,
    ) -> GateEvaluationResult:
        """Cold-Start Bootstrap: Huấn luyện trên Seed Data và tự chạy Evaluation Gate."""
        train_data = seed_dataset or SEED_DATASET
        bench_data = benchmark_dataset or BENCHMARK_DATASET

        self.train(train_data)
        return self.evaluate_gate(bench_data, activate_if_passed=True)

    def predict_proba(self, description: str) -> dict[str, float]:
        """Tính xác suất tin cậy trên từng danh mục."""
        if not self.is_trained:
            raise RuntimeError("Model is not trained yet")

        text = normalize_transaction_text(description)
        if not text:
            classes = self.pipeline.classes_
            return {c: 1.0 / len(classes) for c in classes}

        probabilities = self.pipeline.predict_proba([text])[0]
        classes = self.pipeline.classes_
        return {str(cls_name): round(float(prob), 4) for cls_name, prob in zip(classes, probabilities)}

    def classify_batch(
        self, descriptions: list[str], amounts: Optional[list[float]] = None
    ) -> list[ClassificationResult]:
        """Phân loại hàng loạt giao dịch (batch inference) để tránh block event loop."""
        if not self.is_ml_active or not self.is_trained:
            results = []
            for i, desc in enumerate(descriptions):
                amt = amounts[i] if amounts else 0.0
                rule_cat, rule_conf = classify_by_rules(desc, amt)
                is_kw = rule_conf >= 0.80
                results.append(ClassificationResult(
                    category=rule_cat, confidence=rule_conf,
                    auto_classified=is_kw, needs_review=not is_kw,
                    method="rule_engine" if is_kw else "amount_sign_fallback",
                    probabilities={rule_cat: rule_conf},
                ))
            return results

        norm_texts = [normalize_transaction_text(d) for d in descriptions]
        try:
            proba_matrix = self.pipeline.predict_proba(norm_texts)
            classes = self.pipeline.classes_
            results = []
            for i, probs in enumerate(proba_matrix):
                proba_dict = {str(c): round(float(p), 4) for c, p in zip(classes, probs)}
                best_cat = max(proba_dict, key=proba_dict.get)
                best_conf = proba_dict[best_cat]
                if best_conf >= self.confidence_threshold:
                    results.append(ClassificationResult(
                        category=best_cat, confidence=best_conf,
                        auto_classified=True, needs_review=False,
                        method="ml_model", probabilities=proba_dict,
                    ))
                else:
                    results.append(ClassificationResult(
                        category=best_cat, confidence=best_conf,
                        auto_classified=False, needs_review=True,
                        method="ml_model_low_confidence", probabilities=proba_dict,
                    ))
            return results
        except Exception as exc:
            logger.warning("Batch ML inference failed: %s. Falling back to rules.", exc)
            return [self.classify(d, amounts[i] if amounts else 0.0) for i, d in enumerate(descriptions)]

    def classify(self, description: str, amount: float = 0.0) -> ClassificationResult:
        """Phân loại giao dịch kết hợp Evaluation Gate, ML Predict Proba, và Confidence Gate."""
        text = (description or "").strip()

        if not self.is_ml_active or not self.is_trained or not text:
            rule_cat, rule_conf = classify_by_rules(text, amount)
            is_keyword_match = rule_conf >= 0.80
            return ClassificationResult(
                category=rule_cat,
                confidence=rule_conf,
                auto_classified=is_keyword_match,
                needs_review=not is_keyword_match,
                method="rule_engine" if is_keyword_match else "amount_sign_fallback",
                probabilities={rule_cat: rule_conf},
            )

        try:
            proba_dict = self.predict_proba(text)
            best_category = max(proba_dict, key=proba_dict.get)
            best_confidence = proba_dict[best_category]

            if best_confidence >= self.confidence_threshold:
                return ClassificationResult(
                    category=best_category,
                    confidence=best_confidence,
                    auto_classified=True,
                    needs_review=False,
                    method="ml_model",
                    probabilities=proba_dict,
                )
            else:
                return ClassificationResult(
                    category=best_category,
                    confidence=best_confidence,
                    auto_classified=False,
                    needs_review=True,
                    method="ml_model_low_confidence",
                    probabilities=proba_dict,
                )
        except Exception as exc:
            logger.warning("ML inference failed for description '%s': %s. Falling back to rules.", text, exc)
            rule_cat, rule_conf = classify_by_rules(text, amount)
            return ClassificationResult(
                category=rule_cat,
                confidence=rule_conf,
                auto_classified=False,
                needs_review=True,
                method="rule_engine_fallback",
                probabilities={rule_cat: rule_conf},
            )


# Singleton Instance phục vụ Ingestion Pipeline
_global_classifier: Optional[TransactionMLClassifier] = None


def get_transaction_classifier() -> TransactionMLClassifier:
    """Lấy hoặc khởi tạo singleton TransactionMLClassifier với Cold-Start Bootstrap."""
    global _global_classifier
    if _global_classifier is None:
        classifier = TransactionMLClassifier()
        try:
            classifier.bootstrap()
            logger.info("TransactionMLClassifier initialized and bootstrapped.")
        except Exception as exc:
            logger.error("Failed to bootstrap TransactionMLClassifier: %s. Rule engine active.", exc)
        _global_classifier = classifier
    return _global_classifier
