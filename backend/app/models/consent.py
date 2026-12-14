from __future__ import annotations

import enum
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, JSONType

if TYPE_CHECKING:
    from app.models.auth import User
    from app.models.banking import BankOrganization


class ConsentStatus(str, enum.Enum):
    ACTIVE = "active"
    REVOKED = "revoked"
    EXPIRED = "expired"


class ConsentShare(Base):
    __tablename__ = "consent_shares"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    recipient_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    bank_org_id: Mapped[Optional[int]] = mapped_column(ForeignKey("bank_organizations.id"), nullable=True, index=True)
    shared_fields: Mapped[dict] = mapped_column(JSONType)
    status: Mapped[ConsentStatus] = mapped_column(Enum(ConsentStatus), default=ConsentStatus.ACTIVE)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    audit_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    owner: Mapped["User"] = relationship(back_populates="consents", foreign_keys=[owner_id])
    bank_org: Mapped[Optional["BankOrganization"]] = relationship(back_populates="consents")

    __table_args__ = (
        Index("ix_consent_shares_recipient_status_expires", "recipient_id", "status", "expires_at"),
        Index("ix_consent_shares_bank_org_status_expires", "bank_org_id", "status", "expires_at"),
        Index("ix_consent_shares_owner_status", "owner_id", "status"),
    )


class DataRequest(Base):
    __tablename__ = "data_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    bank_user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    bank_org_id: Mapped[Optional[int]] = mapped_column(ForeignKey("bank_organizations.id"), nullable=True, index=True)
    consent_id: Mapped[Optional[int]] = mapped_column(ForeignKey("consent_shares.id"), nullable=True, index=True)
    hkd_user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    request_type: Mapped[str] = mapped_column(String(100))
    message: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(50), default="pending")
    response_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    responded_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
