"""backend/tests/test_nlp_normalizer.py
Test Suite kiểm thử toàn diện module BankingSlangNormalizer.
Bao phủ sao kê thực tế: VCB, TCB, MBB, BIDV, CTG, ACB, Sàn TMĐT, Thuế, Lương.
"""

from app.modules.ingestion.nlp import (
    BankingSlangNormalizer,
    extract_keywords,
    normalize_transaction_text,
)


class TestBankingSlangNormalizer:

    # -------------------------------------------------------------------------
    # 1. Test Khử Dấu Tiếng Việt & Unicode Diacritics
    # -------------------------------------------------------------------------
    def test_remove_accents_and_unicode_handling(self):
        text_with_tones = "Thanh toán tiền điện Đống Đa và nộp thuế GTGT hộ kinh doanh"
        cleaned = BankingSlangNormalizer.remove_accents(text_with_tones)
        assert "thanh toan tien dien dong da" in cleaned.lower()
        assert "d" in cleaned.lower()
        assert "đ" not in cleaned.lower()

    # -------------------------------------------------------------------------
    # 2. Test Làm Sạch Trace Code & Số Tài Khoản Cho Từng Ngân Hàng
    # -------------------------------------------------------------------------
    def test_vietcombank_statement_cleaning(self):
        vcb_raw = "MBVCB.7981234567.098765.NGUYEN VAN A chuyen tien mua hang quan ao"
        norm = normalize_transaction_text(vcb_raw)
        assert "mbvcb" not in norm
        assert "7981234567" not in norm
        assert "nguyen van a chuyen khoan mua hang quan ao" in norm

    def test_techcombank_statement_cleaning(self):
        tcb_raw = "FT23235987123456 CT tu 19031234567890 toi 19029876543210 ND: KH Nguyen Van B ck tien hang thang 8"
        norm = normalize_transaction_text(tcb_raw)
        assert "ft23235987123456" not in norm
        assert "19031234567890" not in norm
        assert "khach hang nguyen van b chuyen khoan tien hang" in norm

    def test_bidv_statement_cleaning(self):
        bidv_raw = "BS:9876543210 SOHD: 123456 TT tien dien EVNHCMC T8/2026"
        norm = normalize_transaction_text(bidv_raw)
        assert "9876543210" not in norm
        assert "thanh toan tien dien" in norm or "dien luc" in norm

    def test_mbbank_statement_cleaning(self):
        mbb_raw = "MB1234567890 GD 887654-081626 14:30:00 Tam ung luong NV Thao Nguyen"
        norm = normalize_transaction_text(mbb_raw)
        assert "mb1234567890" not in norm
        assert "14:30:00" not in norm
        assert "tam ung nhan vien thao nguyen" in norm

    def test_vietinbank_and_napas_cleaning(self):
        ctg_raw = "TRACE 654321 NAPAS012345678 Chi phi mat bang MB thang 8/2026"
        norm = normalize_transaction_text(ctg_raw)
        assert "trace" not in norm
        assert "napas" not in norm
        assert "mat bang" in norm

    def test_acb_statement_cleaning(self):
        acb_raw = "ACB;0123456789;TRA NO VAY LAI THANG 8/2026;FT001234"
        norm = normalize_transaction_text(acb_raw)
        assert "tra no" in norm and ("lai" in norm or "vay" in norm)

    # -------------------------------------------------------------------------
    # 3. Test Nhóm Slang Đặc Thù: POS, TMĐT, Thuế, Lương
    # -------------------------------------------------------------------------
    def test_pos_and_ecommerce_slang(self):
        pos_raw = "POS-KIOTVIET DH10293847 shopee pay thanh toan don hang #9988"
        norm = normalize_transaction_text(pos_raw)
        assert "pos kiotviet" in norm
        assert "shopeepay" in norm
        assert "thanh toan don hang" in norm

    def test_tax_and_treasury_slang(self):
        tax_raw = "Nop thue GTGT + TNCN quy 2 KBNN quan 1 TP.HCM"
        norm = normalize_transaction_text(tax_raw)
        assert "thue gtgt" in norm
        assert "thue tncn" in norm
        assert "kho bac" in norm

    def test_salary_and_advance_slang(self):
        salary_raw = "LH thang 8 cho NV Nguyen Van C + TL thuong KPI"
        norm = normalize_transaction_text(salary_raw)
        assert "tra luong" in norm
        assert "nhan vien" in norm
        assert "tien thuong" in norm

    # -------------------------------------------------------------------------
    # 4. Test Ký Tự Rác & Biên (Edge Cases)
    # -------------------------------------------------------------------------
    def test_junk_special_characters_and_whitespace(self):
        messy_raw = "***---/// CK TIEN NHA + TIEN DIEN NUOC T8 ... 0912345678 ///***"
        norm = normalize_transaction_text(messy_raw)
        assert "chuyen khoan" in norm
        assert "tien nha" in norm
        assert "tien dien" in norm
        assert "0912345678" not in norm

    def test_word_boundary_safety(self):
        # Đảm bảo không replace nhầm 'ck' trong 'check' hoặc 'tt' trong 'attack'
        edge_raw = "Check invoice attack attract khach nhanvien"
        norm = normalize_transaction_text(edge_raw)
        assert "check" in norm
        assert "attack" in norm
        assert "attract" in norm

    # -------------------------------------------------------------------------
    # 5. Test Trích Xuất Keyword Cho Active Learning HITL
    # -------------------------------------------------------------------------
    def test_extract_keywords_for_hitl(self):
        desc = "Thanh toan tien dien EVNHCMC thang 8 nha xuong"
        keywords = extract_keywords(desc, max_keywords=5)
        assert any("dien" in k or "luc" in k for k in keywords)
        assert "nha xuong" in keywords
        # Không được chứa các stopwords vô nghĩa đứng độc lập
        assert "thanh toan" not in keywords

    # -------------------------------------------------------------------------
    # 6. Test Trích Xuất Metadata Cho Data Provenance
    # -------------------------------------------------------------------------
    def test_extract_structured_metadata(self):
        desc = "FT23235987123456 CT tu 19031234567890 toi 19029876543210 ND: KH ck tien hang"
        meta = BankingSlangNormalizer.extract_metadata(desc)
        assert len(meta["trace_codes"]) >= 1
        assert "FT23235987123456" in meta["trace_codes"]
        assert "19031234567890" in meta["accounts_or_phones"]
