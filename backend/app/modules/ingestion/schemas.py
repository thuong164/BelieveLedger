from typing import Optional
from pydantic import BaseModel


class DocumentOut(BaseModel):
    id: int
    filename: str
    source_type: str
    status: str
    created_at: str
    meta: Optional[dict] = None

    model_config = {"from_attributes": True}


class XmlInvoiceVerifyOut(BaseModel):
    filename: str
    invoice_no: Optional[str] = None
    invoice_date: Optional[str] = None
    seller_tax_code: Optional[str] = None
    seller_name: Optional[str] = None
    buyer_tax_code: Optional[str] = None
    buyer_name: Optional[str] = None
    total_amount: float = 0.0
    tax_amount: Optional[float] = None
    total_payment: Optional[float] = None
    mccqt: Optional[str] = None
    has_signature: bool = False
    is_signature_valid: bool = False
    is_cancelled: bool = False
    trust_tier: str = "Tier 3"
    status: str = "unverified"
    flags: list[str] = []
    data_hash: str
    verification_note: Optional[str] = None
