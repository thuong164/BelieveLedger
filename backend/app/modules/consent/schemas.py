from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class ConsentCreate(BaseModel):
    recipient_email: Optional[EmailStr] = None
    bank_org_id: Optional[int] = None
    shared_fields: dict
    expires_days: Optional[int] = Field(default=90, ge=1, le=180)

    @model_validator(mode="after")
    def _require_recipient(self) -> "ConsentCreate":
        if not self.recipient_email and not self.bank_org_id:
            raise ValueError("Phải chọn đối tác (email hoặc bank_org_id)")
        return self

    @field_validator("expires_days")
    @classmethod
    def _validate_expires_days(cls, v: Optional[int]) -> Optional[int]:
        if v is not None and (v < 1 or v > 180):
            raise ValueError("Thời hạn chia sẻ dữ liệu (consent) tối đa 180 ngày theo Thông tư 64/2024/TT-NHNN")
        return v


class ConsentOut(BaseModel):
    id: int
    recipient_id: int
    shared_fields: dict
    status: str
    expires_at: Optional[str] = None
    created_at: str
    audit_hash: Optional[str] = None

    model_config = {"from_attributes": True}


class DataRequestCreate(BaseModel):
    hkd_user_id: int
    request_type: str
    message: str


class DataRequestRespond(BaseModel):
    response_message: str = Field(min_length=1, max_length=5000)
