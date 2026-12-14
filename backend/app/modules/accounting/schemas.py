from typing import Optional
from pydantic import BaseModel


class S1aTransactionItem(BaseModel):
    date: str
    doc_no: Optional[str] = None
    description: str
    revenue: float
    taxable_group: Optional[str] = None


class S1aExportOut(BaseModel):
    form: str = "S1a-HKD"
    business_name: Optional[str] = None
    tax_code: Optional[str] = None
    period: str
    total_revenue: float
    total_expense: float
    net_income: float
    annual_revenue: float = 0.0
    exceeds_threshold: bool = False
    monthly_breakdown: dict[str, dict] = {}
    transactions: Optional[list[S1aTransactionItem]] = None
    generated_at: str


class S2aTransactionItem(BaseModel):
    date: str
    doc_no: Optional[str] = None
    description: str
    revenue: float
    industry_group_label: str
    gtgt_rate_pct: float
    tncn_rate_pct: float
    tax_gtgt: float
    tax_tncn: float


class S2aTaxEstimate(BaseModel):
    tax_gtgt: float
    tax_tncn: float
    total_tax: float


class S2aExportOut(BaseModel):
    form: str = "S2a-HKD"
    business_name: Optional[str] = None
    tax_code: Optional[str] = None
    period: str
    industry_group: str
    industry_group_label: str
    tax_rates: dict
    total_revenue: float
    total_expense: float
    period_revenue: Optional[float] = None
    period_expense: Optional[float] = None
    annual_revenue: Optional[float] = None
    exceeds_threshold: Optional[bool] = None
    threshold_warning: Optional[str] = None
    estimated_tax: S2aTaxEstimate
    annual_estimated_tax: Optional[S2aTaxEstimate] = None
    monthly_breakdown: dict[str, dict] = {}
    transactions: Optional[list[S2aTransactionItem]] = None
    generated_at: str
