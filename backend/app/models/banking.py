from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, CheckConstraint, DateTime, Float, ForeignKey, Index, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, JSONType

if TYPE_CHECKING:
    from app.models.auth import User, UserBankAccess
    from app.models.consent import ConsentShare


class BankOrganization(Base):
    __tablename__ = "bank_organizations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(255))
    contact_email: Mapped[str] = mapped_column(String(255), index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    consents: Mapped[list["ConsentShare"]] = relationship(back_populates="bank_org")
    user_access: Mapped[list["UserBankAccess"]] = relationship(back_populates="bank_org")


class BankProfileReview(Base):
    """Bank-owned workflow state for one consented household profile."""
    __tablename__ = "bank_profile_reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    bank_org_id: Mapped[int] = mapped_column(ForeignKey("bank_organizations.id", ondelete="CASCADE"), index=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    marked_missing_documents: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    updated_by_user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    approved_by_1: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    approved_by_2: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        UniqueConstraint("bank_org_id", "owner_id", name="uq_bank_profile_review_org_owner"),
        CheckConstraint("approved_by_1 IS NULL OR approved_by_2 IS NULL OR approved_by_1 != approved_by_2", name="ck_4eyes_distinct_approvers"),
    )


class BankExtraction(Base):
    """A billable, idempotent profile extraction for an internal bank workflow."""
    __tablename__ = "bank_extractions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    bank_org_id: Mapped[int] = mapped_column(ForeignKey("bank_organizations.id", ondelete="CASCADE"), index=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    consent_id: Mapped[int] = mapped_column(ForeignKey("consent_shares.id", ondelete="CASCADE"), index=True)
    bank_user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    fee_vnd: Mapped[int] = mapped_column(Integer, default=200_000, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    idempotency_key: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("bank_org_id", "consent_id", name="uq_bank_extraction_org_consent"),
        UniqueConstraint("bank_org_id", "idempotency_key", name="uq_bank_extraction_org_idempotency"),
    )


class CreditPassport(Base):
    __tablename__ = "credit_passports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    passport_code: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    financial_health_score: Mapped[float] = mapped_column(Float, default=0)
    trust_score: Mapped[float] = mapped_column(Float, default=0)
    repayment_capacity: Mapped[float] = mapped_column(Float, default=0)
    safe_credit_limit: Mapped[float] = mapped_column(Float, default=0)
    risk_indicators: Mapped[dict] = mapped_column(JSONType, default=dict)
    cash_flow_summary: Mapped[dict] = mapped_column(JSONType, default=dict)
    tax_readiness_score: Mapped[float] = mapped_column(Float, default=0)
    data: Mapped[dict] = mapped_column(JSONType, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    owner: Mapped["User"] = relationship(back_populates="passports")

    __table_args__ = (
        Index("ix_credit_passports_owner_created", "owner_id", "created_at"),
    )
