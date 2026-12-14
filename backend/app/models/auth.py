from __future__ import annotations

import enum
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base

if TYPE_CHECKING:
    from app.models.audit import AuditLog
    from app.models.banking import BankOrganization, CreditPassport
    from app.models.consent import ConsentShare
    from app.models.documents import Document
    from app.models.transactions import Transaction, UserClassificationRule


class UserRole(str, enum.Enum):
    HKD = "hkd"
    BANK = "bank"
    TAX = "tax"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.HKD)
    business_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    tax_code: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    industry: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    industry_group: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    region: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    # Phiên bản dữ liệu - nguồn sự thật cho cache invalidation đa replica
    data_version: Mapped[int] = mapped_column(Integer, default=1, server_default="1", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    documents: Mapped[list["Document"]] = relationship(back_populates="owner")
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="owner")
    consents: Mapped[list["ConsentShare"]] = relationship(
        back_populates="owner", foreign_keys="ConsentShare.owner_id"
    )
    passports: Mapped[list["CreditPassport"]] = relationship(back_populates="owner")
    audit_logs: Mapped[list["AuditLog"]] = relationship(back_populates="user")
    classification_rules: Mapped[list["UserClassificationRule"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    bank_access: Mapped[list["UserBankAccess"]] = relationship(back_populates="user")


class UserBankAccess(Base):
    __tablename__ = "user_bank_access"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    bank_org_id: Mapped[int] = mapped_column(ForeignKey("bank_organizations.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="bank_access")
    bank_org: Mapped["BankOrganization"] = relationship(back_populates="user_access")

    __table_args__ = (
        UniqueConstraint("user_id", "bank_org_id", name="uq_user_bank_access_user_org"),
    )
