from typing import Any, Optional
from pydantic import BaseModel, Field, model_validator


class BankAppraisalFeedbackCreate(BaseModel):
    hkd_user_id: int
    consent_id: int
    message: str = Field(min_length=1, max_length=5000)
    subject: Optional[str] = None


class BankProfileReviewUpdate(BaseModel):
    marked_missing_documents: Optional[bool] = None
    note: Optional[str] = Field(default=None, max_length=2000)
    approve: Optional[bool] = None


class BankExtractionCreate(BaseModel):
    owner_id: int
    idempotency_key: Optional[str] = Field(default=None, min_length=8, max_length=128)


class BankOrgOut(BaseModel):
    id: int
    code: str
    name: str
    contact_email: str

    model_config = {"from_attributes": True}


class IndicatorProvenance(BaseModel):
    tier: Optional[str] = None
    sources: Optional[list[str]] = None
    coverage_pct: Optional[float] = None


class ReasonCodeItem(BaseModel):
    code: str
    title: str
    advice: Optional[str] = None
    severity: int = 5
    type: str = "positive"  # "positive" | "adverse"


class PassportIndicatorDetail(BaseModel):
    score: float
    reason_codes: Optional[list[str]] = None
    reason_details: Optional[list[ReasonCodeItem]] = None
    provenance: Optional[IndicatorProvenance] = None


class PassportIndicators(BaseModel):
    revenue_stability: Optional[PassportIndicatorDetail] = None
    liquidity: Optional[PassportIndicatorDetail] = None
    business_efficiency: Optional[PassportIndicatorDetail] = None
    financial_discipline: Optional[PassportIndicatorDetail] = None
    data_quality: Optional[PassportIndicatorDetail] = None


class PassportOut(BaseModel):
    id: int
    passport_code: str
    financial_health_score: float
    trust_score: float
    repayment_capacity: float
    safe_credit_limit: float
    risk_indicators: dict
    cash_flow_summary: dict
    tax_readiness_score: float
    indicators: Optional[PassportIndicators] = None
    fcfds: Optional[float] = None
    net_cash_flow_monthly: Optional[float] = None
    family_living_allowance: Optional[float] = None
    economic_region: Optional[int] = 1
    seasonal_haircut: Optional[float] = None
    circuit_breaker_triggered: Optional[bool] = False
    circuit_breaker_reason: Optional[str] = None
    created_at: str

    @model_validator(mode="before")
    @classmethod
    def _extract_fcfds_from_data(cls, data: Any) -> Any:
        if hasattr(data, "data") and isinstance(data.data, dict):
            fcfds_meta = data.data.get("fcfds_details", {})
            if isinstance(fcfds_meta, dict):
                for field in (
                    "fcfds",
                    "net_cash_flow_monthly",
                    "family_living_allowance",
                    "economic_region",
                    "seasonal_haircut",
                    "circuit_breaker_triggered",
                    "circuit_breaker_reason",
                ):
                    if not hasattr(data, field) or getattr(data, field) is None:
                        setattr(data, field, fcfds_meta.get(field))
        return data

    model_config = {"from_attributes": True}
