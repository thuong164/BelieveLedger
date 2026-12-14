"""Domain Test Suite: XML E-Invoice Ingestion, Signature Integrity (TT 78/2021) & Tamper Detection."""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DataSource, Document, DocumentStatus, User
from app.modules.ingestion.service import parse_electronic_invoice_xml, process_document


VALID_XML_TEMPLATE = """<?xml version="1.0" encoding="UTF-8"?>
<HDon xmlns="http://laphoadon.gdt.gov.vn/2020/09/invoices/v1">
  <DLHDon Id="data">
    <TTChung>
      <PBan>2.0.0</PBan>
      <THDon>Hóa đơn giá trị gia tăng</THDon>
      <KHMSHDon>1</KHMSHDon>
      <KHHDon>C26TAA</KHHDon>
      <SHDon>0001234</SHDon>
      <NLap>2026-08-20</NLap>
      <DVTTe>VND</DVTTe>
      <MCCQT>0031234567826C26TAA0001234</MCCQT>
    </TTChung>
    <NDHDon>
      <NBan>
        <Ten>HỘ KINH DOAN AN PHÁT</Ten>
        <MST>0312345678</MST>
        <DChi>123 Nguyễn Huệ, Quận 1, TP.HCM</DChi>
      </NBan>
      <NMua>
        <Ten>CÔNG TY TNHH VIỆT NAM</Ten>
        <MST>0309876543</MST>
      </NMua>
      <DSHHang>
        <HHDVu>
          <STT>1</STT>
          <THHDVu>Cà phê Robusta Đăk Lăk hạt rang mộc</THHDVu>
          <SLuong>100</SLuong>
          <DGia>150000</DGia>
          <Tien>15000000</Tien>
        </HHDVu>
      </DSHHang>
      <TTTChung>
        <TgTCThue>15000000</TgTCThue>
        <TgTThue>1200000</TgTThue>
        <TgTTTBSo>16200000</TgTTTBSo>
      </TTTChung>
    </NDHDon>
  </DLHDon>
  <DSCKS>
    <NBan>
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <SignatureValue>XBhsaeF/WX1W9bP027hZ5vKKQUGSv3uR+ydjiOFPBDPUCKuoCeS+WxamknCctXZTEp8EW1Pua3TGnMhF7xS6N9h9QHsFWaIlhJp5sE2ToegPQ+fHgBPX9Df3t3fM+phfWBf8VETvoV7tb7pcod1wSawe8KuQihEZDmCEAwjMe56D/2jzVLyJAfteYGMhjsJIg0jqitXBLk3vTmPgQOYfHg/+cFUHEwqwi5v9F1QumLWxj53sFn/BQhqD1jUamY9Y1n0bCxehtT99w7p5sdTHQUQnOWe/PsueDfkr7k5ZloyHm+n2rSpFOS5uqWBPxhEfAZlmAb76krW3YoGFwE679A==</SignatureValue>
        <KeyInfo>
          <X509Data>
            <X509Certificate>MIIDMjCCAhqgAwIBAgIUJ7cz1UbZ6G6WK+JPeloG0WtG4KYwDQYJKoZIhvcNAQELBQAwUzELMAkGA1UEBhMCVk4xITAfBgNVBAoMGEjhu5kgS2luaCBEb2FuaCBBbiBQaMOhdDEhMB8GA1UEAwwYMDMxMjM0NTY3OCAtIEhLRCBBTiBQSEFUMB4XDTI1MDEwMTAwMDAwMFoXDTM1MDEwMTAwMDAwMFowUzELMAkGA1UEBhMCVk4xITAfBgNVBAoMGEjhu5kgS2luaCBEb2FuaCBBbiBQaMOhdDEhMB8GA1UEAwwYMDMxMjM0NTY3OCAtIEhLRCBBTiBQSEFUMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAv0rsfiVvMUgBdEKfIqryzol9i+CFgTmW01QLVwHGY9Pa5V6z2ZPKEJ3JSvVfhH5TCfNfi1bHjpPyVFnODkm/aRsTw38Q0sUkbTaPQGC0R9iOkj5ebCXqk9xCtAfVagASU3xstO5gzNxXb0gBAe8MuJ9SZuZIDhUf5iakmxog1Rbw9dUSfOUF6gEBMJT/HhWrAyznPZmPo2pH5BvNHOaSQ9gKnv+lavP6KgCziiL44AHbdW8XifAfHGKnoC716kYYo6DWJdkD2DedbZHGdFxeMO7VCOdbJKA5qlegThDjVtKxiB0EQg19IefwSidpV3e5eJmyR3XMmHlHM2agzzVzXwIDAQABMA0GCSqGSIb3DQEBCwUAA4IBAQA6cWSgNLUtSZNqP75J0zTS0dautojNj4ng3RENOBsP6UKzTwUrjGvSV6NJmyKLD4L6h65u3VKzZCBCRXjoNGXM0s4OdZHK1q4bhNY/hRuU3nUX5N+p6sajXCRd2sRqvDIrBfIoSfYpKRtYUyYVkOAcAYPo6Cam/TMxmnXROBY45s/A5BF+/hVGZaR3xbhhcWFTRs/Yhs6VRxBhP4CiiuVEF4OyqKNSle/QqqxElIv/KUIjwLQd6iCFJ/BnzG1Ru1Nmuzv4Hmmj9t06VrdvvMo6zN2wUxZPJ2/KvH74sFcXlsPqNh9bOsX8r1kwyNIWzbl0lBjQVH+9cgY6GjY1PqNb</X509Certificate>
          </X509Data>
        </KeyInfo>
      </Signature>
    </NBan>
  </DSCKS>
</HDon>
"""

TAMPERED_XML_TEMPLATE = """<?xml version="1.0" encoding="UTF-8"?>
<HDon xmlns="http://laphoadon.gdt.gov.vn/2020/09/invoices/v1">
  <DLHDon Id="data">
    <TTChung>
      <SHDon>0009999</SHDon>
      <NLap>2026-08-21</NLap>
      <MCCQT>0031234567826C26TAA0009999</MCCQT>
    </TTChung>
    <NDHDon>
      <TTTChung>
        <TgTTTBSo>50000000</TgTTTBSo>
      </TTTChung>
    </NDHDon>
  </DLHDon>
  <DSCKS>
    <NBan>
      <!-- TAMPERED: Signature value is corrupted -->
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <SignatureValue>CORRUPTED_SHORT</SignatureValue>
      </Signature>
    </NBan>
  </DSCKS>
</HDon>
"""

CANCELLED_XML_TEMPLATE = """<?xml version="1.0" encoding="UTF-8"?>
<HDon xmlns="http://laphoadon.gdt.gov.vn/2020/09/invoices/v1">
  <DLHDon Id="data">
    <TTChung>
      <SHDon>0008888</SHDon>
      <NLap>2026-08-22</NLap>
      <MCCQT>0031234567826C26TAA0008888</MCCQT>
      <TTXLy>2</TTXLy>
    </TTChung>
    <NDHDon>
      <TTTChung>
        <TgTTTBSo>20000000</TgTTTBSo>
      </TTTChung>
    </NDHDon>
  </DLHDon>
  <DSCKS>
    <NBan>
      <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
        <SignatureValue>MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz8qF2gR678901234567890123456789012345678901234567890</SignatureValue>
      </Signature>
    </NBan>
  </DSCKS>
</HDon>
"""


def test_parse_valid_electronic_invoice_xml():
    """Bóc tách hóa đơn XML chuẩn: kiểm tra mã CQT, tính tiền, phân cấp người bán và digest băm."""
    xml_bytes = VALID_XML_TEMPLATE.encode("utf-8")
    result = parse_electronic_invoice_xml(xml_bytes, "valid_invoice.xml")

    assert result["invoice_no"] == "0001234"
    assert result["mccqt"] == "0031234567826C26TAA0001234"
    assert result["total_payment"] == 16200000.0
    assert result["has_signature"] is True
    assert result["is_signature_valid"] is True
    assert result["is_cancelled"] is False
    assert result["trust_tier"] == "Tier 1B"
    assert result["status"] == "verified_tax_authority"
    assert len(result["flags"]) == 0
    assert len(result["data_hash"]) == 64
    assert len(result["items"]) == 1
    assert result["items"][0]["amount"] == 15000000.0
    assert result["x509_verified"] is True
    assert result["verification_note"] == "Xác thực mật mã X.509 thành công"


def test_parse_x509_verification_failed():
    """Hóa đơn có chữ ký base64 hợp lệ nhưng xác thực chữ ký X.509 thất bại -> gắn cờ X509_VERIFY_FAILED."""
    # Thay đổi dữ liệu trong DLHDon để chữ ký không khớp với nội dung
    tampered_data = VALID_XML_TEMPLATE.replace("0001234", "0009999")
    result = parse_electronic_invoice_xml(tampered_data.encode("utf-8"), "tampered_dlhdon.xml")
    assert result["has_signature"] is True
    assert result["is_signature_valid"] is False
    assert result["x509_verified"] is False
    assert "X509_VERIFY_FAILED" in result["flags"]
    assert "INVALID_SIGNATURE_TAMPERED" in result["flags"]
    assert result["trust_tier"] == "Tier 3"
    assert result["status"] == "tampered"
    assert result["verification_note"] == "Xác thực mật mã X.509 thất bại"


def test_parse_x509_cert_expired():
    """Hóa đơn có chữ ký số hợp lệ nhưng chứng thư X.509 đã hết hạn -> gắn cờ X509_CERT_EXPIRED, x509_verified=True."""
    import base64
    import datetime
    import re
    import xml.etree.ElementTree as ET
    from cryptography import x509
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa, padding

    root = ET.fromstring(VALID_XML_TEMPLATE)
    dlhdon_elem = next(el for el in root.iter() if el.tag.split("}")[-1] == "DLHDon")
    dlhdon_bytes = ET.tostring(dlhdon_elem, encoding="utf-8")

    key = rsa.generate_private_key(65537, 2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "EXPIRED HKD")])
    cert = (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(name)
        .public_key(key.public_key())
        .serial_number(99999)
        .not_valid_before(datetime.datetime(2023, 1, 1, tzinfo=datetime.timezone.utc))
        .not_valid_after(datetime.datetime(2024, 1, 1, tzinfo=datetime.timezone.utc))
        .sign(key, hashes.SHA256())
    )
    cert_b64 = base64.b64encode(cert.public_bytes(serialization.Encoding.DER)).decode("ascii")
    sig_b64 = base64.b64encode(key.sign(dlhdon_bytes, padding.PKCS1v15(), hashes.SHA256())).decode("ascii")

    xml_with_expired = re.sub(r"<SignatureValue>.*?</SignatureValue>", f"<SignatureValue>{sig_b64}</SignatureValue>", VALID_XML_TEMPLATE, flags=re.DOTALL)
    xml_with_expired = re.sub(r"<X509Certificate>.*?</X509Certificate>", f"<X509Certificate>{cert_b64}</X509Certificate>", xml_with_expired, flags=re.DOTALL)

    result = parse_electronic_invoice_xml(xml_with_expired.encode("utf-8"), "expired_cert.xml")
    assert result["has_signature"] is True
    assert result["is_signature_valid"] is True
    assert result["x509_verified"] is True
    assert "X509_CERT_EXPIRED" in result["flags"]
    assert "X509_VERIFY_FAILED" not in result["flags"]
    assert "hết hạn" in result["verification_note"]


def test_parse_tampered_electronic_invoice_xml():
    """Hóa đơn bị giả mạo chữ ký -> Lập tức cảnh báo TAMPERED và hạ phân tầng xuống Tier 3."""
    xml_bytes = TAMPERED_XML_TEMPLATE.encode("utf-8")
    result = parse_electronic_invoice_xml(xml_bytes, "tampered_invoice.xml")

    assert result["is_signature_valid"] is False
    assert result["trust_tier"] == "Tier 3"
    assert result["status"] == "tampered"
    assert "INVALID_SIGNATURE_TAMPERED" in result["flags"]
    assert len(result["data_hash"]) == 64


def test_parse_cancelled_electronic_invoice_xml():
    """Hóa đơn đã bị cơ quan thuế/doanh nghiệp hủy bỏ -> Đánh dấu CANCELLED."""
    xml_bytes = CANCELLED_XML_TEMPLATE.encode("utf-8")
    result = parse_electronic_invoice_xml(xml_bytes, "cancelled_invoice.xml")

    assert result["is_cancelled"] is True
    assert result["trust_tier"] == "Tier 3"
    assert result["status"] == "cancelled"
    assert "INVOICE_CANCELLED" in result["flags"]


@pytest.mark.asyncio
async def test_process_document_xml_ingestion(db_session: AsyncSession, hkd_user: User):
    """Quy trình nạp tài liệu XML: Lưu trữ, xác thực và tạo giao dịch với điểm tin cậy cao."""
    doc = Document(
        owner_id=hkd_user.id,
        filename="invoice_tt78.xml",
        source_type=DataSource.INVOICE,
        minio_path="test/invoice_tt78.xml",
        status=DocumentStatus.UPLOADED,
    )
    db_session.add(doc)
    await db_session.flush()

    xml_bytes = VALID_XML_TEMPLATE.encode("utf-8")
    txs = await process_document(db_session, doc, xml_bytes, hkd_user)

    assert len(txs) >= 1
    assert doc.status == DocumentStatus.PROCESSED
    assert doc.meta["xml_verification"]["trust_tier"] == "Tier 1B"
    assert txs[0].trust_score >= 0.90


@pytest.mark.asyncio
async def test_verify_xml_endpoint(client: AsyncClient, hkd_token: str):
    """Kiểm tra endpoint thẩm định nhanh hóa đơn XML POST /api/v1/ingestion/verify-xml."""
    files = {"file": ("invoice.xml", VALID_XML_TEMPLATE.encode("utf-8"), "application/xml")}
    res = await client.post(
        "/api/v1/ingestion/verify-xml",
        files=files,
        headers={"Authorization": f"Bearer {hkd_token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["trust_tier"] == "Tier 1B"
    assert data["status"] == "verified_tax_authority"
    assert data["has_signature"] is True
    assert data["invoice_no"] == "0001234"
