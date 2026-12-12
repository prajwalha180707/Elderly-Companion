"""AI Companion conversation storage.

Conversation content is opt-in: the chat endpoint remains stateless unless a
client explicitly creates and saves turns through these authenticated
resources. Deletion is permanent and cascades to messages.
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, String, Text, Uuid, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.mixins import TimestampMixin, UserOwnedMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:  # pragma: no cover - typing only
    from app.models.user import User

MESSAGE_ROLES = ("user", "assistant")


class Conversation(UUIDPrimaryKeyMixin, TimestampMixin, UserOwnedMixin, Base):
    """Metadata for one saved conversation owned by a single account."""

    __tablename__ = "conversations"
    __table_args__ = (
        CheckConstraint("language IN ('en', 'hi', 'kn')", name="language_valid"),
        Index("ix_conversations_user_id_updated_at", "user_id", "updated_at"),
    )

    title: Mapped[str | None] = mapped_column(String(120), nullable=True)
    language: Mapped[str] = mapped_column(
        String(5), nullable=False, default="en", server_default=text("'en'")
    )
    is_archived: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    last_message_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    user: Mapped[User] = relationship(back_populates="conversations")
    messages: Mapped[list[ConversationMessage]] = relationship(
        back_populates="conversation",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="ConversationMessage.created_at",
    )

    def __repr__(self) -> str:  # pragma: no cover - debugging aid only
        return f"Conversation(id={self.id!r}, user_id={self.user_id!r})"


class ConversationMessage(UUIDPrimaryKeyMixin, Base):
    """One saved turn in a conversation.

    Messages must not contain OTPs, UPI PINs, bank passwords or other secrets;
    the service layer screens obvious secrets before persisting. Only the
    owning account can read or delete a message.
    """

    __tablename__ = "conversation_messages"
    __table_args__ = (
        CheckConstraint("role IN ('user', 'assistant')", name="role_valid"),
        Index("ix_conversation_messages_conversation_id_created_at", "conversation_id", "created_at"),
    )

    conversation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[str] = mapped_column(String(10), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP")
    )

    conversation: Mapped[Conversation] = relationship(back_populates="messages")

    def __repr__(self) -> str:  # pragma: no cover - debugging aid only
        return f"ConversationMessage(id={self.id!r}, role={self.role!r})"


class AIUsageEvent(UUIDPrimaryKeyMixin, Base):
    """Minimal authenticated AI request accounting shared across API workers."""

    __tablename__ = "ai_usage_events"
    __table_args__ = (Index("ix_ai_usage_events_user_id_requested_at", "user_id", "requested_at"),)

    user_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    requested_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))


__all__ = ["AIUsageEvent", "Conversation", "ConversationMessage", "MESSAGE_ROLES"]
