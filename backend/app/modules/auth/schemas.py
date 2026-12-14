from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str
    role: str = "hkd"
    business_name: Optional[str] = None
    tax_code: Optional[str] = None
    industry: Optional[str] = None
    industry_group: Optional[str] = None
    region: Optional[str] = None

    @field_validator("password")
    @classmethod
    def _check_password_strength(cls, v: str) -> str:
        if not any(c.isalpha() for c in v):
            raise ValueError("Mật khẩu phải chứa ít nhất một chữ cái")
        if not any(c.isdigit() for c in v):
            raise ValueError("Mật khẩu phải chứa ít nhất một chữ số")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    business_name: Optional[str] = None
    tax_code: Optional[str] = None
    industry: Optional[str] = None
    industry_group: Optional[str] = None
    region: Optional[str] = None

    model_config = {"from_attributes": True}
