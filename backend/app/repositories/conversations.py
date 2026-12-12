"""Conversation and message persistence with strict ownership checks."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.conversations import Conversation, ConversationMessage
from app.repositories.owned import NOT_FOUND_MESSAGE, OwnedRepository


class ConversationRepository(OwnedRepository[Conversation]):
    """Conversations belong to one account; messages inherit that ownership."""

    def __init__(self, session: Session) -> None:
        super().__init__(session, Conversation)

    def list_for_user(
        self,
        user_id: UUID,
        *,
        include_archived: bool = False,
        limit: int = 50,
        offset: int = 0,
    ):
        query = select(Conversation).where(Conversation.user_id == user_id)
        if not include_archived:
            query = query.where(Conversation.is_archived.is_(False))
        query = query.order_by(Conversation.updated_at.desc()).limit(limit).offset(offset)
        return self.session.scalars(query).all()

    def add_message(
        self,
        user_id: UUID,
        conversation_id: UUID,
        *,
        role: str,
        content: str,
    ) -> ConversationMessage:
        conversation = self.require_for_user(user_id, conversation_id)
        message = ConversationMessage(
            conversation_id=conversation.id,
            role=role,
            content=content,
        )
        self.session.add(message)
        conversation.last_message_at = datetime.now(tz=timezone.utc)
        try:
            self.session.commit()
        except Exception:
            self.session.rollback()
            raise
        self.session.refresh(message)
        return message

    def list_messages(
        self,
        user_id: UUID,
        conversation_id: UUID,
        *,
        limit: int = 200,
        offset: int = 0,
    ) -> list[ConversationMessage]:
        self.require_for_user(user_id, conversation_id)
        query = (
            select(ConversationMessage)
            .where(ConversationMessage.conversation_id == conversation_id)
            .order_by(ConversationMessage.created_at.asc())
            .limit(limit)
            .offset(offset)
        )
        return list(self.session.scalars(query).all())

    def delete_message(self, user_id: UUID, conversation_id: UUID, message_id: UUID) -> None:
        self.require_for_user(user_id, conversation_id)
        message = self.session.scalar(
            select(ConversationMessage).where(
                ConversationMessage.id == message_id,
                ConversationMessage.conversation_id == conversation_id,
            )
        )
        if message is None:
            raise AppError(NOT_FOUND_MESSAGE, code="not_found", status_code=404)
        self.session.delete(message)
        self.session.commit()


__all__ = ["ConversationRepository"]
