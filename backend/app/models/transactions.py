from __future__ import annotations

import enum
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, JSONType
from app.models.documents import DataSource

if TYPE_CHECKING:
    from app.models.auth import User


class TransactionCategory(str, enum.Enum):
    REVENUE = "revenue"
    EXPENSE = "expense"
    TRANSFER = "transfer"
    TAX = "tax"
    LOAN = "loan"
    OTHER = "other"

    @classmethod
    def from_str(cls, val: Optional[str]) -> "TransactionCategory":
        if not val:
            return cls.OTHER
        cleaned = val.strip().lower()
        alias_map = {
            "revenue": cls.REVENUE,
            "doanh thu": cls.REVENUE,
            "ban hang": cls.REVENUE,
            "bán hàng": cls.REVENUE,
            "expense": cls.EXPENSE,
            "chi phí": cls.EXPENSE,
            "chi phi": cls.EXPENSE,
            "mua hàng": cls.EXPENSE,
            "mua hang": cls.EXPENSE,
            "transfer": cls.TRANSFER,
            "personal_transfer": cls.TRANSFER,
            "personal": cls.TRANSFER,
            "tiền cá nhân": cls.TRANSFER,
            "tien ca nhan": cls.TRANSFER,
            "cá nhân": cls.TRANSFER,
            "ca nhan": cls.TRANSFER,
            "chuyển khoản": cls.TRANSFER,
            "chuyen khoan": cls.TRANSFER,
            "tax": cls.TAX,
            "thuế": cls.TAX,
            "thue": cls.TAX,
            "loan": cls.LOAN,
            "vay": cls.LOAN,
            "trả nợ": cls.LOAN,
            "tra no": cls.LOAN,
            "other": cls.OTHER,
            "khác": cls.OTHER,
            "khac": cls.OTHER,
            "unclassified": cls.OTHER,
        }
        if cleaned in alias_map:
            return alias_map[cleaned]
        for member in cls:
            if cleaned == member.value.lower() or cleaned == member.name.lower():
                return member
        raise ValueError(f"'{val}' is not a valid TransactionCategory")


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    document_id: Mapped[Optional[int]] = mapped_column(ForeignKey("documents.id"), nullable=True)
    transaction_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    amount: Mapped[float] = mapped_column(Float)
    description: Mapped[str] = mapped_column(Text)
    source: Mapped[DataSource] = mapped_column(Enum(DataSource))
    category: Mapped[TransactionCategory] = mapped_column(Enum(TransactionCategory), default=TransactionCategory.OTHER)
    auto_classified: Mapped[bool] = mapped_column(Boolean, default=True)
    trust_score: Mapped[float] = mapped_column(Float, default=0.5)
    is_anomaly: Mapped[bool] = mapped_column(Boolean, default=False)
    normalized_data: Mapped[Optional[dict]] = mapped_column(JSONType, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    owner: Mapped["User"] = relationship(back_populates="transactions")

    __table_args__ = (
        Index("ix_transactions_owner_date", "owner_id", "transaction_date"),
        Index("ix_transactions_owner_category", "owner_id", "category"),
        Index("ix_transactions_owner_anomaly", "owner_id", "is_anomaly"),
    )


class UserClassificationRule(Base):
    __tablename__ = "user_classification_rules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    pattern: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[TransactionCategory] = mapped_column(Enum(TransactionCategory), nullable=False)
    match_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="classification_rules")

    __table_args__ = (
        UniqueConstraint("user_id", "pattern", name="uq_user_classification_rule_user_pattern"),
    )


class MLFeedback(Base):
    """Quarantine buffer cho feedback HITL trước khi retrain model.
    Feedback chỉ được đưa vào training set sau khi admin/system xác nhận
    hoặc đạt ngưỡng match_count, chống model poisoning từ user đơn lẻ.
    """
    __tablename__ = "ml_feedback"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    corrected_category: Mapped[TransactionCategory] = mapped_column(
        Enum(TransactionCategory), nullable=False
    )
    confirmed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class CashAlert(Base):
    __tablename__ = "cash_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    alert_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    predicted_balance: Mapped[float] = mapped_column(Float)
    threshold: Mapped[float] = mapped_column(Float)
    message: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
