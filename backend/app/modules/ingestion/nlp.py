"""backend/app/modules/ingestion/nlp.py
Module: BankingSlangNormalizer (Phase 2 Transaction Intelligence)
BelieveLedger - Hỗ trợ chuẩn hóa nội dung sao kê ngân hàng & trích xuất keyword cho HITL
"""

from __future__ import annotations

import re
import unicodedata
from typing import Final


# =============================================================================
# 1. BẢNG ÁNH XẠ KHỬ DẤU TIẾNG VIỆT (DETERMINISTIC ACCENT STRIPPER)
# =============================================================================
VIETNAMESE_ACCENT_MAP: Final[dict[int, str]] = {
    ord("à"): "a", ord("á"): "a", ord("ả"): "a", ord("ã"): "a", ord("ạ"): "a",
    ord("ă"): "a", ord("ằ"): "a", ord("ắ"): "a", ord("ẳ"): "a", ord("ẵ"): "a", ord("ặ"): "a",
    ord("â"): "a", ord("ầ"): "a", ord("ấ"): "a", ord("ẩ"): "a", ord("ẫ"): "a", ord("ậ"): "a",
    ord("è"): "e", ord("é"): "e", ord("ẻ"): "e", ord("ẽ"): "e", ord("ẹ"): "e",
    ord("ê"): "e", ord("ề"): "e", ord("ế"): "e", ord("ể"): "e", ord("ễ"): "e", ord("ệ"): "e",
    ord("ì"): "i", ord("í"): "i", ord("ỉ"): "i", ord("ĩ"): "i", ord("ị"): "i",
    ord("ò"): "o", ord("ó"): "o", ord("ỏ"): "o", ord("õ"): "o", ord("ọ"): "o",
    ord("ô"): "o", ord("ồ"): "o", ord("ố"): "o", ord("ổ"): "o", ord("ỗ"): "o", ord("ộ"): "o",
    ord("ơ"): "o", ord("ờ"): "o", ord("ớ"): "o", ord("ở"): "o", ord("ỡ"): "o", ord("ợ"): "o",
    ord("ù"): "u", ord("ú"): "u", ord("ủ"): "u", ord("ũ"): "u", ord("ụ"): "u",
    ord("ư"): "u", ord("ừ"): "u", ord("ứ"): "u", ord("ử"): "u", ord("ữ"): "u", ord("ự"): "u",
    ord("ỳ"): "y", ord("ý"): "y", ord("ỷ"): "y", ord("ỹ"): "y", ord("ỵ"): "y",
    ord("đ"): "d", ord("Đ"): "d",
    ord("À"): "a", ord("Á"): "a", ord("Ả"): "a", ord("Ã"): "a", ord("Ạ"): "a",
    ord("Ă"): "a", ord("Ằ"): "a", ord("Ắ"): "a", ord("Ẳ"): "a", ord("Ẵ"): "a", ord("Ặ"): "a",
    ord("Â"): "a", ord("Ầ"): "a", ord("Ấ"): "a", ord("Ẩ"): "a", ord("Ẫ"): "a", ord("Ậ"): "a",
    ord("È"): "e", ord("É"): "e", ord("Ẻ"): "e", ord("Ẽ"): "e", ord("Ẹ"): "e",
    ord("Ê"): "e", ord("Ề"): "e", ord("Ế"): "e", ord("Ể"): "e", ord("Ễ"): "e", ord("Ệ"): "e",
    ord("Ì"): "i", ord("Í"): "i", ord("Ỉ"): "i", ord("Ĩ"): "i", ord("Ị"): "i",
    ord("Ò"): "o", ord("Ó"): "o", ord("Ỏ"): "o", ord("Õ"): "o", ord("Ọ"): "o",
    ord("Ô"): "o", ord("Ồ"): "o", ord("Ố"): "o", ord("Ổ"): "o", ord("Ỗ"): "o", ord("Ộ"): "o",
    ord("Ơ"): "o", ord("Ờ"): "o", ord("Ớ"): "o", ord("Ở"): "o", ord("Ỡ"): "o", ord("Ợ"): "o",
    ord("Ù"): "u", ord("Ú"): "u", ord("Ủ"): "u", ord("Ũ"): "u", ord("Ụ"): "u",
    ord("Ư"): "u", ord("Ừ"): "u", ord("Ứ"): "u", ord("Ử"): "u", ord("Ữ"): "u", ord("Ự"): "u",
    ord("Ỳ"): "y", ord("Ý"): "y", ord("Ỷ"): "y", ord("Ỹ"): "y", ord("Ỵ"): "y",
}


# =============================================================================
# 2. BẢNG TỪ ĐIỂN BANKING SLANG & VIẾT TẮT NGHIỆP VỤ HKD
# Sắp xếp ưu tiên: Cụm từ dài trước, từ viết tắt ngắn sau (Longest Match First)
# =============================================================================
BANKING_SLANG_MAPPING: Final[list[tuple[str, str]]] = [
    # Cụm từ nhiều từ / Tiện ích / Nền tảng
    (r"\bpos[- ]?kiotviet\b", "pos kiotviet"),
    (r"\bshopee[- ]?food\b", "shopeefood"),
    (r"\bshopee[- ]?pay\b", "shopeepay"),
    (r"\btik[- ]?tok[- ]?shop\b", "tiktokshop"),
    (r"\btik[- ]?tok\b", "tiktok"),
    (r"\bgrab[- ]?food\b", "grabfood"),
    (r"\bbe[- ]?food\b", "befood"),
    (r"\bevnhcmc\b", "dien luc"),
    (r"\bevn\b", "dien luc"),
    (r"\bcap nuoc sawaco\b", "tien nuoc"),
    (r"\bsawaco\b", "tien nuoc"),

    # Nhân sự / Lương
    (r"\btam ung luong\b", "tam ung"),
    (r"\bung luong\b", "tam ung"),
    (r"\btam ung\b", "tam ung"),
    (r"\btl\s+thuong\b", "tien thuong"),
    (r"\btien thuong\b", "tien thuong"),
    (r"\bthuong tet\b", "tien thuong"),
    (r"\bthuong kpi\b", "tien thuong"),
    (r"\btra luong\b", "tra luong"),
    (r"\bluong thang\b", "tra luong"),
    (r"\btien luong\b", "tra luong"),
    (r"\bphu cap\b", "phu cap"),
    (r"\bcong nhat\b", "tien cong"),
    (r"\bck luong\b", "tra luong"),
    (r"\blh\s+thang\b", "tra luong"),
    (r"\blh\b", "tra luong"),
    (r"\btl\b", "tra luong"),

    # Thuế & Nhà nước
    (r"\bthue gtgt\b", "thue gtgt"),
    (r"\bthue tncn\b", "thue tncn"),
    (r"\bthue tndn\b", "thue tndn"),
    (r"\bthue mon bai\b", "thue mon bai"),
    (r"\bgtgt\b", "thue gtgt"),
    (r"\btncn\b", "thue tncn"),
    (r"\btndn\b", "thue tndn"),
    (r"\bmon bai\b", "thue mon bai"),
    (r"\bnop thue\b", "thue"),
    (r"\bkbnn\b", "kho bac"),
    (r"\bbhxh\b", "bao hiem xa hoi"),
    (r"\bbhyt\b", "bao hiem y te"),

    # Tín dụng & Nghĩa vụ Nợ
    (r"\btat toan khoan vay\b", "tat toan"),
    (r"\btat toan hd\b", "tat toan"),
    (r"\btat toan\b", "tat toan"),
    (r"\blai vay\b", "lai vay"),
    (r"\btra lai\b", "lai vay"),
    (r"\btra no\b", "tra no"),
    (r"\bgoc vay\b", "tra no"),
    (r"\btra goc\b", "tra no"),
    (r"\bphi sms\b", "phi ngan hang"),
    (r"\bphi duy tri\b", "phi ngan hang"),
    (r"\brut tien atm\b", "rut tien atm"),
    (r"\bnap tien\b", "nap tien"),

    # Vận hành / Cơ sở vật chất / Dịch vụ
    (r"\bchi phi mat bang\b", "mat bang"),
    (r"\btien mat bang\b", "mat bang"),
    (r"\btien nha\b", "tien nha"),
    (r"\bmbang\b", "mat bang"),
    (r"\btien dien\b", "tien dien"),
    (r"\btien nuoc\b", "tien nuoc"),
    (r"\bcuoc internet\b", "tien internet"),
    (r"\bnhap hang\b", "nhap hang"),
    (r"\bmua hang\b", "mua hang"),
    (r"\btien hang\b", "tien hang"),
    (r"\bnguyen lieu\b", "nhap hang"),
    (r"\bvat tu\b", "vat tu"),
    (r"\bghn\b", "van chuyen ghn"),
    (r"\bghtk\b", "van chuyen ghtk"),
    (r"\bvtp\b", "van chuyen viettelpost"),
    (r"\bviettelpost\b", "van chuyen viettelpost"),

    # Chủ thể & Đối tác
    (r"\bnha cung cap\b", "nha cung cap"),
    (r"\bkhach hang\b", "khach hang"),
    (r"\bnhan vien\b", "nhan vien"),
    (r"\bho kinh doanh\b", "ho kinh doanh"),
    (r"\bcong ty\b", "cong ty"),
    (r"\bchi nhanh\b", "chi nhanh"),
    (r"\bdoi tac\b", "doi tac"),
    (r"\bncc\b", "nha cung cap"),
    (r"\bkh\b", "khach hang"),
    (r"\bnv\b", "nhan vien"),
    (r"\bcty\b", "cong ty"),
    (r"\bcn\b", "chi nhanh"),
    (r"\bhkd\b", "ho kinh doanh"),

    # Giao dịch & Chuyển khoản
    (r"\bchuyen khoan noi bo\b", "chuyen khoan noi bo"),
    (r"\bck noi bo\b", "chuyen khoan noi bo"),
    (r"\bchuyen khoan\b", "chuyen khoan"),
    (r"\bchuyen tien\b", "chuyen khoan"),
    (r"\bthanh toan don hang\b", "thanh toan don hang"),
    (r"\bthanh toan don\b", "thanh toan don hang"),
    (r"\bthanh toan\b", "thanh toan"),
    (r"\bth toan\b", "thanh toan"),
    (r"\bt toan\b", "thanh toan"),
    (r"\bck\b", "chuyen khoan"),
    (r"\btt\b", "thanh toan"),
    (r"\bdat coc\b", "dat coc"),
    (r"\btien coc\b", "dat coc"),
]


# =============================================================================
# 3. DANH SÁCH STOPWORDS GIAO DỊCH PHỤC VỤ TRÍCH XUẤT KEYWORD HITL
# =============================================================================
TRANSACTION_STOPWORDS: Final[set[str]] = {
    "chuyen", "khoan", "chuyen khoan", "thanh", "toan", "thanh toan", "tien",
    "den", "tu", "toi", "gui", "nhan", "tai", "vao", "cho", "so", "ngay",
    "thang", "nam", "quy", "gd", "ma", "nd", "ref", "sohd", "bs", "trace",
    "stk", "tk", "acc", "bank", "ibft", "napas", "citad", "vcb", "tcb", "bidv",
    "mbb", "mbbank", "ctg", "acb", "vpb", "tpb", "la", "va", "cac", "nhung",
    "cua", "theo", "ve", "de", "don", "hang", "don hang"
}

GENERIC_PREFIXES: Final[set[str]] = {
    "thanh", "toan", "chuyen", "khoan", "cho", "den", "tu", "toi", "gui", "nhan",
    "tai", "vao", "theo", "ve", "de", "qua", "so", "ma", "nd", "ref"
}


class BankingSlangNormalizer:
    """Module chuẩn hóa văn bản giao dịch ngân hàng & trích xuất keyword HITL."""

    _TRACE_PATTERNS: Final[list[re.Pattern]] = [
        re.compile(r"\bMBVCB(?:\.[0-9]+)+\b", re.IGNORECASE),
        re.compile(r"\bFT[0-9A-Z]{4,}\b", re.IGNORECASE),
        re.compile(r"\bEBK[0-9A-Z]{4,}\b", re.IGNORECASE),
        re.compile(r"\bNAPAS[0-9A-Z]*\b", re.IGNORECASE),
        re.compile(r"\bCITAD[0-9A-Z]*\b", re.IGNORECASE),
        re.compile(r"\bIBFT[0-9A-Z]*\b", re.IGNORECASE),
        re.compile(r"\bVNPT[0-9A-Z]{4,}\b", re.IGNORECASE),
        re.compile(r"\bMOMO[0-9A-Z]{4,}\b", re.IGNORECASE),
        re.compile(r"\bZALOPAY[0-9A-Z]{4,}\b", re.IGNORECASE),
        re.compile(r"\bVNPAY[0-9A-Z]{4,}\b", re.IGNORECASE),
        re.compile(r"\bTRACE\s*[:.\s]*[0-9A-Z]+\b", re.IGNORECASE),
        re.compile(r"\bREF\s*[:.\s]*[0-9A-Z]+\b", re.IGNORECASE),
        re.compile(r"\bBS\s*[:.\s]*[0-9A-Z]+\b", re.IGNORECASE),
        re.compile(r"\bSOHD\s*[:.\s]*[0-9A-Z]+\b", re.IGNORECASE),
        re.compile(r"\bGD\s*[:.\s]*[0-9A-Z]+(?:[-/][0-9A-Z]+)?\b", re.IGNORECASE),
        re.compile(r"\bMB\d{6,}\b", re.IGNORECASE),
        re.compile(r"\bIB\d{6,}\b", re.IGNORECASE),
        re.compile(r"\b(?:VCB|TCB|ACB|BIDV|CTG|VPB|TPB)\s*[;:\-]\s*", re.IGNORECASE),
    ]

    _LONG_NUMBERS_PATTERN: Final[re.Pattern] = re.compile(
        r"\b\d{8,}\b|\b\d{3,4}\.\d{3,4}\.\d{3,4,}\b|\b\d{3,}[xX*]+\d{2,}\b|\b[xX*]{4,}\d{2,}\b"
    )

    _DATETIME_PATTERNS: Final[re.Pattern] = re.compile(
        r"\b\d{1,2}:\d{2}(?::\d{2})?\b|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|\b(?:ngay|tg|time|luc)\s*[:.]?\s*\d+",
        re.IGNORECASE,
    )

    _JUNK_CHARS_PATTERN: Final[re.Pattern] = re.compile(
        r"[\*\-\/\=\#\|\_~^&%$@!`+?><,;:()\[\]{}\"'\\]+"
    )

    _MULTI_WHITESPACE_PATTERN: Final[re.Pattern] = re.compile(r"\s+")

    _COMPILED_SLANG: Final[list[tuple[re.Pattern, str]]] = [
        (re.compile(pattern, re.IGNORECASE), replacement)
        for pattern, replacement in BANKING_SLANG_MAPPING
    ]

    @classmethod
    def remove_accents(cls, text: str) -> str:
        """Chuyển đổi Unicode tiếng Việt có dấu về ASCII không dấu chuẩn (NFC/NFD/NFKD + đ/Đ)."""
        if not text:
            return ""
        normalized = unicodedata.normalize("NFC", text)
        trans = normalized.translate(VIETNAMESE_ACCENT_MAP)
        decomposed = unicodedata.normalize("NFKD", trans)
        cleaned = "".join(c for c in decomposed if not unicodedata.combining(c))
        return cleaned

    @classmethod
    def clean_noise(cls, text: str) -> str:
        """Làm sạch toàn bộ mã trace, số tài khoản, ngày giờ và ký tự đặc biệt rác."""
        if not text:
            return ""

        for pattern in cls._TRACE_PATTERNS:
            text = pattern.sub(" ", text)

        text = cls._LONG_NUMBERS_PATTERN.sub(" ", text)
        text = cls._DATETIME_PATTERNS.sub(" ", text)
        text = cls._JUNK_CHARS_PATTERN.sub(" ", text)
        text = cls._MULTI_WHITESPACE_PATTERN.sub(" ", text).strip()
        return text

    @classmethod
    def expand_slang(cls, text: str) -> str:
        """Mở rộng từ viết tắt và slang ngân hàng dựa trên từ điển chuẩn."""
        if not text:
            return ""
        for pattern, replacement in cls._COMPILED_SLANG:
            text = pattern.sub(replacement, text)
        return cls._MULTI_WHITESPACE_PATTERN.sub(" ", text).strip()

    @classmethod
    def normalize_transaction_text(cls, description: str) -> str:
        """Pipeline chuẩn hóa toàn diện nội dung sao kê ngân hàng:
        1. Khử dấu tiếng Việt -> ASCII lowercase
        2. Làm sạch mã rác, trace code, STK, ngày giờ, ký tự đặc biệt
        3. Mở rộng banking slang & viết tắt
        4. Loại bỏ từ lặp liên tiếp & chuẩn hóa khoảng trắng
        """
        if not description:
            return ""

        ascii_text = cls.remove_accents(description).lower()
        cleaned = cls.clean_noise(ascii_text)
        expanded = cls.expand_slang(cleaned)

        words = expanded.split()
        deduped_words: list[str] = []
        for w in words:
            if not deduped_words or w != deduped_words[-1]:
                deduped_words.append(w)

        return " ".join(deduped_words).strip()

    @classmethod
    def extract_keywords(cls, description: str, max_keywords: int = 5) -> list[str]:
        """Trích xuất danh sách từ khóa đặc trưng phục vụ tạo pattern cho Active Learning HITL.
        - Trích xuất các cụm 2 từ (Bigram) và từ đơn (Unigram) có giá trị phân loại.
        - Bỏ qua các cụm hoàn toàn là stopword hoặc chứa số.
        """
        normalized = cls.normalize_transaction_text(description)
        if not normalized:
            return []

        words = [w for w in normalized.split() if not w.isdigit()]

        meaningful_bigrams: list[str] = []
        for i in range(len(words) - 1):
            w1, w2 = words[i], words[i + 1]
            if len(w1) > 1 and len(w2) > 1:
                if w1 in TRANSACTION_STOPWORDS and w2 in TRANSACTION_STOPWORDS:
                    continue
                if w1 in GENERIC_PREFIXES:
                    continue
                if w1 == "tien" and w2 not in {"dien", "nuoc", "nha", "mat bang", "hang", "luong", "thuong", "coc", "vat tu"}:
                    continue
                if f"{w1} {w2}" in TRANSACTION_STOPWORDS:
                    continue
                meaningful_bigrams.append(f"{w1} {w2}")

        meaningful_unigrams = [w for w in words if w not in TRANSACTION_STOPWORDS and len(w) > 1]

        candidates: list[str] = []
        seen: set[str] = set()

        for term in meaningful_bigrams + meaningful_unigrams:
            if term not in seen:
                seen.add(term)
                candidates.append(term)
                if len(candidates) >= max_keywords:
                    break

        return candidates

    @classmethod
    def extract_metadata(cls, description: str) -> dict[str, str | list[str]]:
        """Trích xuất siêu dữ liệu cấu trúc phục vụ Data Provenance & Audit Trail."""
        if not description:
            return {"trace_codes": [], "accounts_or_phones": [], "raw_description": ""}

        trace_matches: list[str] = []
        for pattern in cls._TRACE_PATTERNS:
            found = pattern.findall(description)
            for item in found:
                trace_matches.append(item.strip(";: -"))

        number_matches = cls._LONG_NUMBERS_PATTERN.findall(description)

        return {
            "trace_codes": list(dict.fromkeys(trace_matches)),
            "accounts_or_phones": list(dict.fromkeys(number_matches)),
            "raw_description": description,
        }


def normalize_transaction_text(description: str) -> str:
    """Helper độc lập chuẩn hóa văn bản giao dịch."""
    return BankingSlangNormalizer.normalize_transaction_text(description)


def extract_keywords(description: str, max_keywords: int = 5) -> list[str]:
    """Helper độc lập trích xuất keyword cho Active Learning HITL."""
    return BankingSlangNormalizer.extract_keywords(description, max_keywords=max_keywords)
