"""Saved AI conversation endpoints.

These routes are separate from ``POST /ai/chat``. The chat endpoint stays
stateless; saving a conversation is an explicit, authenticated action.
"""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.v1.endpoints.crud import AUTH_RESPONSES, NOT_FOUND_RESPONSE
from app.db.session import get_db
from app.models.user import User
from app.schemas.conversations import (
    ConversationCreate,
    ConversationRead,
    ConversationUpdate,
    MessageCreate,
    MessageRead,
)
from app.services.conversations import ConversationService

router = APIRouter(prefix="/conversations", tags=["ai"])


@router.get(
    "",
    response_model=list[ConversationRead],
    summary="List my saved conversations",
    responses=AUTH_RESPONSES,
)
def list_conversations(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    include_archived: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConversationService(db).list(
        current_user.id, limit=limit, offset=offset, include_archived=include_archived
    )


@router.post(
    "",
    response_model=ConversationRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a saved conversation",
    responses=AUTH_RESPONSES,
)
def create_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConversationService(db).create(current_user.id, payload)


@router.get(
    "/{conversation_id}",
    response_model=ConversationRead,
    summary="Read one saved conversation",
    responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE},
)
def read_conversation(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConversationService(db).get(current_user.id, conversation_id)


@router.patch(
    "/{conversation_id}",
    response_model=ConversationRead,
    summary="Update a saved conversation",
    responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE},
)
def update_conversation(
    conversation_id: UUID,
    payload: ConversationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConversationService(db).update(current_user.id, conversation_id, payload)


@router.delete(
    "/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a saved conversation",
    description="Permanently deletes the conversation and every saved message.",
    responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE},
)
def delete_conversation(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    ConversationService(db).delete(current_user.id, conversation_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/{conversation_id}/messages",
    response_model=list[MessageRead],
    summary="List saved messages",
    responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE},
)
def list_messages(
    conversation_id: UUID,
    limit: int = Query(default=200, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConversationService(db).messages(current_user.id, conversation_id, limit=limit)


@router.post(
    "/{conversation_id}/messages",
    response_model=MessageRead,
    status_code=status.HTTP_201_CREATED,
    summary="Save one message",
    description=(
        "Stores a single turn. Text that looks like a real OTP, UPI PIN or "
        "password is rejected and never saved."
    ),
    responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE, 422: {"description": "Invalid message"}},
)
def create_message(
    conversation_id: UUID,
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ConversationService(db).add_message(current_user.id, conversation_id, payload)


@router.delete(
    "/{conversation_id}/messages/{message_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete one saved message",
    responses={**AUTH_RESPONSES, **NOT_FOUND_RESPONSE},
)
def delete_message(
    conversation_id: UUID,
    message_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    ConversationService(db).delete_message(current_user.id, conversation_id, message_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


__all__ = ["router"]
