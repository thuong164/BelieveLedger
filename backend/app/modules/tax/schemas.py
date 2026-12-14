from typing import Any, Optional
from pydantic import BaseModel


class TaxComplianceReportOut(BaseModel):
    total_transactions: int
    anomaly_count: int
    by_region: dict[str, int]
    by_industry: dict[str, int]
    compliance_note: str


class TaxAnonymousReportOut(BaseModel):
    aggregate_transactions: int
    aggregate_anomalies: int
    by_region: dict[str, int]
    by_industry: dict[str, int]
    note: str


class TaxReportItemOut(BaseModel):
    owner_id: int
    business_name: Optional[str] = None
    tax_code: Optional[str] = None
    s1a: dict[str, Any]
    tax_readiness_score: float
    region: Optional[str] = None
    industry: Optional[str] = None
