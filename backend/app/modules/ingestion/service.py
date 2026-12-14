import base64
import csv
from datetime import datetime, timezone
import hashlib
from io import BytesIO, StringIO
import logging
from typing import Optional
import xml.etree.ElementTree as ET

from openpyxl import load_workbook
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    DataSource,
    Document,
    DocumentStatus,
    Transaction,
    TransactionCategory,
    User,
)
from app.modules.ingestion.classifier import get_transaction_classifier
from app.modules.ingestion.nlp import normalize_transaction_text
from app.modules.transactions.rules import RULE_KEYWORDS
from app.modules.transactions.service import (
    compute_robust_mad_anomaly_threshold,
    compute_transaction_trust_score,
    get_user_rules,
)

logger = logging.getLogger(__name__)

DATE_KEYS = {"date", "ngày", "transaction_date", "ngay"}
AMOUNT_KEYS = {"amount", "số tiền", "so_tien", "value"}
DESC_KEYS = {"description", "nội dung", "noi_dung", "memo"}


def _normalize_header(h: str) -> str:
    return h.lower().strip()


def _find_col(headers: list[str], candidates: set[str]) -> Optional[int]:
    for i, h in enumerate(headers):
        if _normalize_header(h) in candidates:
            return i
    return None


def _parse_date(value: str) -> datetime:
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            dt = datetime.strptime(value.strip(), fmt)
            return dt.replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    dt = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt


def verify_x509_signature(content: bytes, signature_value: str, xml_root: Optional[ET.Element] = None) -> bool | str:
    """Xác thực chữ ký số X.509 với chứng thư công khai.
    Trả về True (hợp lệ), 'expired' (chữ ký khớp nhưng cert hết hạn), hoặc False.
    """
    try:
        from cryptography.x509 import load_der_x509_certificate
        from cryptography.hazmat.primitives.asymmetric import padding, rsa, ec
        from cryptography.hazmat.primitives import hashes

        if not signature_value:
            return False

        if xml_root is None and content:
            try:
                xml_root = ET.fromstring(content)
            except Exception:
                pass

        if xml_root is None:
            return False

        cert_text: Optional[str] = None
        for elem in xml_root.iter():
            clean = elem.tag.split("}")[-1] if "}" in elem.tag else elem.tag
            if clean == "X509Certificate":
                cert_text = (elem.text or "").strip()
                if cert_text:
                    break

        if not cert_text:
            return False

        cert_der = base64.b64decode(cert_text)
        cert = load_der_x509_certificate(cert_der)

        now = datetime.now(timezone.utc)
        not_before = getattr(cert, "not_valid_before_utc", None) or cert.not_valid_before.replace(tzinfo=timezone.utc)
        not_after = getattr(cert, "not_valid_after_utc", None) or cert.not_valid_after.replace(tzinfo=timezone.utc)
        is_expired = bool(now < not_before or now > not_after)

        public_key = cert.public_key()
        sig_bytes = base64.b64decode(signature_value.strip())

        candidates: list[bytes] = []
        for elem in xml_root.iter():
            clean = elem.tag.split("}")[-1] if "}" in elem.tag else elem.tag
            if clean in ("SignedInfo", "DLHDon"):
                candidates.append(ET.tostring(elem, encoding="utf-8"))

        if content:
            candidates.append(content)

        success = False
        for data in candidates:
            if isinstance(public_key, rsa.RSAPublicKey):
                for hash_algo in (hashes.SHA256(), hashes.SHA1()):
                    try:
                        public_key.verify(sig_bytes, data, padding.PKCS1v15(), hash_algo)
                        success = True
                        break
                    except Exception:
                        pass
                if success:
                    break
            elif isinstance(public_key, ec.EllipticCurvePublicKey):
                for hash_algo in (hashes.SHA256(), hashes.SHA1()):
                    try:
                        public_key.verify(sig_bytes, data, ec.ECDSA(hash_algo))
                        success = True
                        break
                    except Exception:
                        pass
                if success:
                    break
            else:
                try:
                    public_key.verify(sig_bytes, data)
                    success = True
                    break
                except Exception:
                    pass

        if not success:
            return False

        return "expired" if is_expired else True
    except Exception:
        return False


def parse_electronic_invoice_xml(content: bytes, filename: str) -> dict:
    """Phân tích XML Hóa đơn điện tử theo Thông tư 78/2021/TT-BTC & NĐ 123/2020/NĐ-CP.
    Kiểm tra cấu trúc chữ ký số offline và tính toàn vẹn SHA-256.
    """
    if not content or not content.strip():
        raise ValueError("File XML rỗng")
    if b"<!DOCTYPE" in content or b"<!ENTITY" in content:
        raise ValueError("Tệp XML chứa khai báo DTD hoặc thực thể không hợp lệ vì lý do an toàn.")
    try:
        root = ET.fromstring(content)
    except Exception as exc:
        raise ValueError(f"Không thể parse XML: {exc}")

    tag_clean = root.tag.split("}")[-1] if "}" in root.tag else root.tag
    if tag_clean not in ("HDon", "Invoice", "HDonDTO", "inv:Invoice", "HDonDTu", "invoice"):
        raise ValueError(f"Cấu trúc XML không phải Hóa đơn điện tử hợp lệ (tag={tag_clean})")

    invoice_no = None
    invoice_date = None
    seller_tax_code = None
    seller_name = None
    buyer_tax_code = None
    buyer_name = None
    total_amount = 0.0
    tax_amount = 0.0
    total_payment = 0.0
    mccqt = None
    is_cancelled = False
    items: list[dict] = []

    for elem in root.iter():
        clean = elem.tag.split("}")[-1]
        if clean in ("NBan", "Seller"):
            for child in elem.iter():
                c_tag = child.tag.split("}")[-1]
                c_text = (child.text or "").strip()
                if c_tag in ("MST", "MaSoThue", "SellerTaxCode") and not seller_tax_code:
                    seller_tax_code = c_text
                elif c_tag in ("Ten", "TenNguoiBan", "SellerName") and not seller_name:
                    seller_name = c_text
        elif clean in ("NMua", "Buyer"):
            for child in elem.iter():
                c_tag = child.tag.split("}")[-1]
                c_text = (child.text or "").strip()
                if c_tag in ("MST", "MaSoThue", "BuyerTaxCode") and not buyer_tax_code:
                    buyer_tax_code = c_text
                elif c_tag in ("Ten", "TenNguoiMua", "BuyerName") and not buyer_name:
                    buyer_name = c_text

    for elem in root.iter():
        clean = elem.tag.split("}")[-1]
        text = (elem.text or "").strip()
        if not text:
            continue

        if clean in ("SHDon", "InvoiceNumber", "SoHoaDon") and not invoice_no:
            invoice_no = text
        elif clean in ("NLap", "InvoiceDate", "NgayLap", "NgayHoaDon") and not invoice_date:
            try:
                if "/" in text:
                    parts = text.split("/")
                    if len(parts) == 3:
                        dt = datetime(int(parts[2][:4]), int(parts[1]), int(parts[0]), tzinfo=timezone.utc)
                        invoice_date = dt.isoformat()
                else:
                    dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
                    if dt.tzinfo is None:
                        dt = dt.replace(tzinfo=timezone.utc)
                    invoice_date = dt.isoformat()
            except Exception:
                invoice_date = text
        elif clean in ("MCCQT", "TaxAuthorityCode", "MaCuaCoQuanThue") and not mccqt:
            mccqt = text
        elif clean in ("MST", "SellerTaxCode", "MaSoThue") and not seller_tax_code:
            seller_tax_code = text
        elif clean in ("Ten", "SellerName", "TenNguoiBan") and not seller_name:
            seller_name = text
        elif clean in ("NMua_MST", "BuyerTaxCode") and not buyer_tax_code:
            buyer_tax_code = text
        elif clean in ("NMua_Ten", "BuyerName") and not buyer_name:
            buyer_name = text
        elif clean in ("TgTCThue", "TotalAmountBeforeTax", "TongTienChuaThue"):
            try:
                total_amount = float(text.replace(",", "."))
            except Exception:
                pass
        elif clean in ("TgTThue", "TotalTaxAmount", "TienThue"):
            try:
                tax_amount = float(text.replace(",", "."))
            except Exception:
                pass
        elif clean in ("TgTTTBSo", "TotalPayment", "TongTienThanhToan", "TongTien"):
            try:
                total_payment = float(text.replace(",", "."))
            except Exception:
                pass
        elif clean in ("TTXLy", "TrangThai", "TThai", "Status", "HDonHuy"):
            val_lower = text.lower()
            if val_lower in ("2", "3", "huy", "cancelled", "da_huy", "bị hủy", "hủy"):
                is_cancelled = True

    for elem in root.iter():
        clean = elem.tag.split("}")[-1]
        if clean in ("HHDVu", "InvoiceItem", "Item"):
            item_desc = ""
            item_amount = 0.0
            item_qty = 1.0
            item_price = 0.0
            for child in elem:
                c_tag = child.tag.split("}")[-1]
                c_text = (child.text or "").strip()
                if c_tag in ("THHDVu", "ItemName", "TenHangHoa"):
                    item_desc = c_text
                elif c_tag in ("Tien", "Total", "ThanhTien"):
                    try:
                        item_amount = float(c_text.replace(",", "."))
                    except Exception:
                        pass
                elif c_tag in ("SLuong", "Quantity", "SoLuong"):
                    try:
                        item_qty = float(c_text.replace(",", "."))
                    except Exception:
                        pass
                elif c_tag in ("DGia", "Price", "DonGia"):
                    try:
                        item_price = float(c_text.replace(",", "."))
                    except Exception:
                        pass
            if item_desc or item_amount > 0:
                items.append({
                    "description": item_desc or f"Hàng hóa {len(items)+1}",
                    "amount": item_amount if item_amount > 0 else (item_qty * item_price),
                    "quantity": item_qty,
                    "unit_price": item_price,
                })

    if total_payment <= 0:
        if total_amount > 0:
            total_payment = total_amount + tax_amount
        elif items:
            total_payment = sum(it["amount"] for it in items)
            total_amount = total_payment

    if total_amount <= 0:
        total_amount = total_payment

    has_signature = False
    has_signature_value = False
    sig_text = ""
    flags: list[str] = []

    for elem in root.iter():
        clean = elem.tag.split("}")[-1]
        if clean == "Signature":
            has_signature = True
        elif clean == "SignatureValue":
            sig_text = (elem.text or "").strip()
            if len(sig_text) >= 32:
                try:
                    decoded = base64.b64decode(sig_text)
                    if len(decoded) >= 20:
                        has_signature_value = True
                except Exception:
                    pass

    is_signature_valid = bool(has_signature and has_signature_value)

    x509_verified_result: Optional[bool | str] = None
    if has_signature_value:
        x509_verified_result = verify_x509_signature(content, sig_text, root)
        if x509_verified_result is False:
            flags.append("X509_VERIFY_FAILED")
            is_signature_valid = False
        elif x509_verified_result == "expired":
            flags.append("X509_CERT_EXPIRED")

    if is_cancelled:
        flags.append("INVOICE_CANCELLED")
        trust_tier = "Tier 3"
        status = "cancelled"
    elif not has_signature or not is_signature_valid:
        if "INVALID_SIGNATURE_TAMPERED" not in flags:
            flags.append("INVALID_SIGNATURE_TAMPERED")
        trust_tier = "Tier 3"
        status = "tampered"
    elif mccqt:
        trust_tier = "Tier 1B"
        status = "verified_tax_authority"
    else:
        trust_tier = "Tier 2"
        status = "verified_seller_signed"

    sha256_hash = hashlib.sha256(content).hexdigest()

    return {
        "filename": filename,
        "invoice_no": invoice_no,
        "invoice_date": invoice_date,
        "seller_tax_code": seller_tax_code,
        "seller_name": seller_name,
        "buyer_tax_code": buyer_tax_code,
        "buyer_name": buyer_name,
        "total_amount": total_amount,
        "tax_amount": tax_amount,
        "total_payment": total_payment,
        "mccqt": mccqt,
        "has_signature": has_signature,
        "is_signature_valid": is_signature_valid,
        "is_cancelled": is_cancelled,
        "trust_tier": trust_tier,
        "status": status,
        "flags": flags,
        "data_hash": sha256_hash,
        "items": items,
        "verification_note": (
            "Xác thực mật mã X.509 thành công"
            if x509_verified_result is True
            else (
                "Chữ ký số hợp lệ nhưng chứng thư X.509 đã hết hạn"
                if x509_verified_result == "expired"
                else (
                    "Xác thực mật mã X.509 thất bại"
                    if x509_verified_result is False
                    else "Kiểm tra cấu trúc & MCCQT - không có chữ ký số"
                )
            )
        ),
        "x509_verified": True if (x509_verified_result is True or x509_verified_result == "expired") else (False if x509_verified_result is False else None),
    }


def _rows_from_xml(content: bytes, filename: str) -> tuple[list[str], list[list[str]]]:
    inv = parse_electronic_invoice_xml(content, filename)
    headers = ["date", "description", "amount", "doc_no"]
    date_str = inv["invoice_date"] or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    doc_no = inv["invoice_no"] or filename
    body: list[list[str]] = []
    if inv["items"]:
        for item in inv["items"]:
            body.append([date_str, item["description"], str(item["amount"]), doc_no])
    else:
        body.append([date_str, f"Hóa đơn {doc_no}", str(inv["total_payment"] or inv["total_amount"]), doc_no])
    return headers, body


def _rows_from_csv(content: bytes) -> tuple[list[str], list[list[str]]]:
    text = content.decode("utf-8-sig")
    reader = csv.reader(StringIO(text))
    rows = list(reader)
    if not rows:
        raise ValueError("File CSV trống")
    return rows[0], rows[1:]


def _rows_from_xlsx(content: bytes) -> tuple[list[str], list[list[str]]]:
    wb = load_workbook(BytesIO(content), read_only=True, data_only=True)
    ws = wb.active
    data = [[cell.value for cell in row] for row in ws.iter_rows()]
    wb.close()
    if not data:
        raise ValueError("File XLSX trống")
    headers = [str(h) if h is not None else "" for h in data[0]]
    body = [[str(c) if c is not None else "" for c in row] for row in data[1:] if any(row)]
    return headers, body


def _read_upload_table(content: bytes, filename: str) -> tuple[list[str], list[list[str]]]:
    lower = filename.lower()
    if lower.endswith(".csv"):
        return _rows_from_csv(content)
    if lower.endswith((".xlsx", ".xls")):
        return _rows_from_xlsx(content)
    if lower.endswith(".xml") or content.strip().startswith((b"<?xml", b"<HDon", b"<Invoice", b"<HDonDTO")):
        return _rows_from_xml(content, filename)
    raise ValueError("Định dạng file không hỗ trợ. Dùng CSV, XLSX hoặc XML.")


def _normalize_amount_str(raw_amount: str) -> tuple[float | None, str | None]:
    cleaned = raw_amount.strip().replace(" ", "")
    if not cleaned:
        return None, "Số tiền trống"

    for unit in ("vnd", "vnđ", "đ", "usd", "$"):
        if cleaned.lower().endswith(unit):
            cleaned = cleaned[: -len(unit)].strip()
            break

    is_negative = False
    if cleaned.startswith("(") and cleaned.endswith(")"):
        is_negative = True
        cleaned = cleaned[1:-1].strip()
    elif cleaned.startswith("-"):
        is_negative = True
        cleaned = cleaned[1:].strip()

    if not cleaned:
        return None, "Số tiền không hợp lệ"

    has_dot = "." in cleaned
    has_comma = "," in cleaned

    if has_dot and has_comma:
        last_dot = cleaned.rfind(".")
        last_comma = cleaned.rfind(",")
        if last_dot > last_comma:
            cleaned = cleaned.replace(",", "")
        else:
            cleaned = cleaned.replace(".", "").replace(",", ".")
    elif has_dot:
        if cleaned.count(".") > 1:
            cleaned = cleaned.replace(".", "")
        else:
            parts = cleaned.split(".")
            if len(parts[1]) == 3 and parts[1].isdigit():
                cleaned = cleaned.replace(".", "")
    elif has_comma:
        if cleaned.count(",") > 1:
            cleaned = cleaned.replace(",", "")
        else:
            parts = cleaned.split(",")
            if len(parts[1]) == 3 and parts[1].isdigit():
                cleaned = cleaned.replace(",", "")
            else:
                cleaned = cleaned.replace(",", ".")

    try:
        val = float(cleaned)
        if is_negative:
            val = -val
        return val, None
    except ValueError:
        return None, f"Không parse được số tiền: {raw_amount!r}"


def _normalize_description(raw_desc: str) -> tuple[str, list[dict]]:
    desc = raw_desc or ""
    changes: list[dict] = []
    if desc and desc[0] in "=+@-\t\r":
        changes.append({"field": "description", "from": desc, "to": "'" + desc, "rule": "csv_injection_guard"})
        desc = "'" + desc

    normalized = normalize_transaction_text(desc)
    if normalized != desc.lower().strip():
        changes.append({"field": "description", "from": desc, "to": normalized, "rule": "text_normalization"})
    return desc, changes


def _normalize_upload_row(
    row: list[str],
    row_index: int,
    date_idx: int,
    amount_idx: int,
    desc_idx: int | None,
    headers: list[str],
) -> dict:
    original = {
        "date": row[date_idx] if date_idx < len(row) else "",
        "amount": row[amount_idx] if amount_idx < len(row) else "",
        "description": row[desc_idx] if desc_idx is not None and desc_idx < len(row) else "",
    }
    changes: list[dict] = []
    errors: list[str] = []

    if len(row) <= max(date_idx, amount_idx):
        errors.append("Dòng thiếu cột bắt buộc (ngày hoặc số tiền)")
        return {
            "row_index": row_index,
            "status": "error",
            "original": original,
            "normalized": None,
            "changes": changes,
            "errors": errors,
        }

    desc, desc_changes = _normalize_description(original["description"])
    changes.extend(desc_changes)

    amount, amount_err = _normalize_amount_str(str(original["amount"]))
    if amount_err:
        errors.append(amount_err)
    elif str(original["amount"]).strip() != str(amount):
        changes.append({"field": "amount", "from": original["amount"], "to": amount, "rule": "numeric_parse"})

    tx_date = None
    try:
        tx_date = _parse_date(str(original["date"]))
        iso_date = tx_date.date().isoformat()
        if str(original["date"]).strip() not in (iso_date, tx_date.strftime("%d/%m/%Y"), tx_date.strftime("%d-%m-%Y")):
            changes.append({"field": "date", "from": original["date"], "to": iso_date, "rule": "date_parse"})
    except (ValueError, TypeError):
        errors.append(f"Không parse được ngày: {original['date']!r}")

    if errors or amount is None or tx_date is None:
        return {
            "row_index": row_index,
            "status": "error",
            "original": original,
            "normalized": None,
            "changes": changes,
            "errors": errors,
        }

    return {
        "row_index": row_index,
        "status": "ok",
        "original": original,
        "normalized": {
            "date": tx_date.date().isoformat(),
            "amount": amount,
            "description": desc,
        },
        "changes": changes,
        "errors": [],
    }


def preview_upload_normalization(content: bytes, filename: str, max_rows: int = 100) -> dict:
    """Xem trước chuẩn hóa - không ghi DB, giữ nguyên dữ liệu gốc trong preview."""
    headers, body = _read_upload_table(content, filename)
    date_idx = _find_col(headers, DATE_KEYS)
    amount_idx = _find_col(headers, AMOUNT_KEYS)
    desc_idx = _find_col(headers, DESC_KEYS)

    if date_idx is None or amount_idx is None:
        raise ValueError("File cần có cột ngày và số tiền (date/ngày, amount/số tiền)")

    preview_rows: list[dict] = []
    valid_amounts: list[float] = []
    for i, row in enumerate(body[:max_rows], start=1):
        item = _normalize_upload_row(row, i, date_idx, amount_idx, desc_idx, headers)
        preview_rows.append(item)
        if item["status"] == "ok" and item["normalized"]:
            valid_amounts.append(item["normalized"]["amount"])

    truncated = len(body) > max_rows
    all_valid_amounts = valid_amounts
    if truncated:
        for i, row in enumerate(body[max_rows:], start=max_rows + 1):
            item = _normalize_upload_row(row, i, date_idx, amount_idx, desc_idx, headers)
            if item["status"] == "ok" and item["normalized"]:
                all_valid_amounts.append(item["normalized"]["amount"])

    threshold = compute_robust_mad_anomaly_threshold(all_valid_amounts) if all_valid_amounts else None

    ok_rows = [r for r in preview_rows if r["status"] == "ok"]
    error_rows = [r for r in preview_rows if r["status"] == "error"]
    changed_rows = [r for r in ok_rows if r["changes"]]

    return {
        "filename": filename,
        "detected_columns": {
            "date": headers[date_idx] if date_idx is not None else None,
            "amount": headers[amount_idx] if amount_idx is not None else None,
            "description": headers[desc_idx] if desc_idx is not None else None,
        },
        "summary": {
            "total_rows": len(body),
            "preview_rows": len(preview_rows),
            "valid_rows": len(ok_rows),
            "error_rows": len(error_rows),
            "changed_rows": len(changed_rows),
            "truncated": truncated,
        },
        "anomaly_threshold_preview": threshold,
        "rows": preview_rows,
    }


def parse_upload(content: bytes, filename: str) -> list[dict]:
    headers, body = _read_upload_table(content, filename)
    date_idx = _find_col(headers, DATE_KEYS)
    amount_idx = _find_col(headers, AMOUNT_KEYS)
    desc_idx = _find_col(headers, DESC_KEYS)

    if date_idx is None or amount_idx is None:
        raise ValueError("File cần có cột ngày và số tiền (date/ngày, amount/số tiền)")

    rows: list[dict] = []
    for i, row in enumerate(body, start=1):
        item = _normalize_upload_row(row, i, date_idx, amount_idx, desc_idx, headers)
        if item["status"] != "ok" or not item["normalized"]:
            continue
        norm = item["normalized"]
        tx_date = _parse_date(norm["date"])
        rows.append({
            "date": tx_date,
            "amount": norm["amount"],
            "description": norm["description"],
            "original": item["original"],
            "normalization_changes": item["changes"],
        })
    return rows


async def process_document(
    db: AsyncSession, document: Document, content: bytes, user: User
) -> list[Transaction]:
    document.status = DocumentStatus.PROCESSING
    await db.flush()

    try:
        rows = parse_upload(content, document.filename)
    except ValueError as exc:
        document.status = DocumentStatus.FAILED
        document.meta = {"error": str(exc)}
        await db.flush()
        raise

    batch_amounts = [r["amount"] for r in rows]
    anomaly_threshold = compute_robust_mad_anomaly_threshold(batch_amounts)
    user_rules = await get_user_rules(db, user.id)

    classifier = get_transaction_classifier()
    descriptions = [r["description"] for r in rows]
    amounts_list = [r["amount"] for r in rows]

    norm_descs = [normalize_transaction_text(d) for d in descriptions]
    tier_results: list[tuple[str, str, float, bool, bool, dict[str, float]] | None] = [None] * len(rows)
    ml_indices: list[int] = []

    for i, (norm_desc, desc, amount) in enumerate(zip(norm_descs, descriptions, amounts_list)):
        matched_tier0 = False
        if user_rules:
            for rule in user_rules:
                pat = rule.pattern.lower()
                if pat in norm_desc or pat in (desc or "").lower():
                    tier_results[i] = (rule.category.value, "tier0_user_rule", 1.0, True, False, {rule.category.value: 1.0})
                    matched_tier0 = True
                    break
        if matched_tier0:
            continue

        matched_tier1 = False
        for keywords, category in RULE_KEYWORDS:
            if any(k in norm_desc for k in keywords):
                tier_results[i] = (category, "tier1_global_rules", 0.85, True, False, {category: 0.85})
                matched_tier1 = True
                break
        if matched_tier1:
            continue

        ml_indices.append(i)

    if ml_indices:
        ml_descs = [descriptions[i] for i in ml_indices]
        ml_amounts = [amounts_list[i] for i in ml_indices]
        ml_results = classifier.classify_batch(ml_descs, ml_amounts)
        for j, idx in enumerate(ml_indices):
            res = ml_results[j]
            if res.method.startswith("ml_model"):
                tier_results[idx] = (res.category, "tier2_ml_classifier", res.confidence, res.auto_classified, res.needs_review, res.probabilities)
            else:
                fallback_cat = "revenue" if amounts_list[idx] > 0 else ("expense" if amounts_list[idx] < 0 else "other")
                tier_results[idx] = (fallback_cat, "tier3_heuristic", 0.50, False, True, {fallback_cat: 0.50})

    xml_meta = None
    if document.filename.lower().endswith(".xml") or content.strip().startswith((b"<?xml", b"<HDon", b"<Invoice", b"<HDonDTO")):
        try:
            xml_meta = parse_electronic_invoice_xml(content, document.filename)
        except Exception as exc:
            logger.warning("XML invoice parse error in process_document: %s", exc)

    transactions: list[Transaction] = []
    for i, row in enumerate(rows):
        cat_str, tier, conf, auto_cls, needs_rev, probas = tier_results[i]
        trust = compute_transaction_trust_score(document.source_type, True, row["amount"])
        is_ano = abs(row["amount"]) > anomaly_threshold

        if xml_meta:
            if xml_meta.get("is_cancelled") or not xml_meta.get("is_signature_valid", True):
                trust = 0.35
                is_ano = True
            elif xml_meta.get("mccqt"):
                trust = 0.95
            else:
                trust = 0.85

        tx = Transaction(
            owner_id=user.id,
            document_id=document.id,
            transaction_date=row["date"],
            amount=row["amount"],
            description=row["description"],
            source=document.source_type,
            category=TransactionCategory.from_str(cat_str),
            auto_classified=auto_cls,
            trust_score=trust,
            is_anomaly=is_ano,
            normalized_data={
                "original": row.get("original"),
                "normalization_changes": row.get("normalization_changes", []),
                "original_description": row["description"],
                "normalized_description": norm_descs[i],
                "anomaly_threshold": anomaly_threshold,
                "classification_tier": tier,
                "classification_confidence": conf,
                "needs_review": needs_rev,
                "probabilities": probas,
                "xml_flags": xml_meta.get("flags", []) if xml_meta else [],
            },
        )
        db.add(tx)
        transactions.append(tx)

    document.status = DocumentStatus.PROCESSED
    doc_meta = {"row_count": len(rows), "anomaly_threshold": anomaly_threshold}
    if xml_meta:
        doc_meta["xml_verification"] = xml_meta
        doc_meta["flags"] = xml_meta.get("flags", [])
    document.meta = doc_meta
    await db.flush()
    return transactions


def _doc_out(d: Document) -> dict:
    row_count = 0
    if isinstance(d.meta, dict):
        row_count = d.meta.get("row_count") or d.meta.get("rows") or d.meta.get("transaction_count") or 0
    return {
        "id": d.id,
        "filename": d.filename,
        "source": d.source_type.value if hasattr(d.source_type, "value") else str(d.source_type),
        "source_type": d.source_type.value if hasattr(d.source_type, "value") else str(d.source_type),
        "status": d.status.value if hasattr(d.status, "value") else str(d.status),
        "created_at": d.created_at.isoformat() if hasattr(d.created_at, "isoformat") else str(d.created_at),
        "transaction_count": row_count,
        "meta": d.meta,
    }
