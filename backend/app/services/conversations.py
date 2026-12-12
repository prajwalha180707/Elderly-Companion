"""Saved AI conversation services."""

from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel

from app.models.conversations import Conversation
from app.repositories.conversations import ConversationRepository
from app.services.owned import OwnedService


class ConversationService(OwnedService[Conversation]):
    model = Conversation
    order_by = "updated_at"

    def __init__(self, session) -> None:
        super().__init__(session)
        self.conversations = ConversationRepository(session)

    def list(
        self,
        user_id: UUID,
        *,
        limit: int = 50,
        offset: int = 0,
        include_archived: bool = False,
    ):
        return self.conversations.list_for_user(
            user_id,
            include_archived=include_archived,
            limit=limit,
            offset=offset,
        )

    def add_message(self, user_id: UUID, conversation_id: UUID, payload: BaseModel):
        values = payload.model_dump()
        return self.conversations.add_message(
            user_id,
            conversation_id,
            role=values["role"],
            content=values["content"],
        )

    def messages(self, user_id: UUID, conversation_id: UUID, *, limit: int = 200):
        return self.conversations.list_messages(user_id, conversation_id, limit=limit)

    def delete_message(self, user_id: UUID, conversation_id: UUID, message_id: UUID) -> None:
        self.conversations.delete_message(user_id, conversation_id, message_id)


__all__ = ["ConversationService"]
