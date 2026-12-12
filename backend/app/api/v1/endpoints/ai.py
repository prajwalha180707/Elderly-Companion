"""AI Companion chat endpoint.

The endpoint is public so the web and mobile previews can use it before accounts
are connected, and it is protected by request validation, per-client rate
limiting and a strict response limit. Provider credentials never leave the
server. Conversation content is not stored; clients return a bounded history
with each request.
"""

from uuid import UUID
from fastapi import APIRouter, Depends, Request
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.ai.provider import ChatProvider
from app.ai.rate_limit import InMemoryRateLimiter
from app.api.deps import get_chat_provider, get_rate_limiter, get_optional_user
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.schemas.ai import ChatRequest, ChatResponse
from app.services.ai import AIChatService
from app.db.session import get_db
from app.models.conversations import AIUsageEvent, Conversation, ConversationMessage
from app.models.user import User
from app.schemas.conversations import contains_secret
from datetime import datetime, timedelta, timezone

router = APIRouter(prefix="/ai", tags=["ai"])

RATE_LIMITED_MESSAGE = (
    "You have sent several messages in a short time. "
    "Please wait a moment and try again."
)


@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Ask the AI Companion",
    description=(
        "Sends one message to the configured LLM provider and returns the "
        "assistant reply. The provider API key is held only by the backend. "
        "Supply the previous turns in `history` and reuse the returned "
        "`conversation_id` to continue the session."
    ),
    responses={
        422: {"description": "Invalid or empty message, language or history"},
        429: {"description": "Too many requests from this client"},
        502: {"description": "The AI provider is unavailable"},
        503: {"description": "The AI provider is not configured"},
        504: {"description": "The AI provider timed out"},
    },
)
async def chat(
    payload: ChatRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
    provider: ChatProvider = Depends(get_chat_provider),
    limiter: InMemoryRateLimiter = Depends(get_rate_limiter),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> ChatResponse:
    client_key = request.client.host if request.client else "unknown"
    retry_after = None
    if current_user is None:
        retry_after = limiter.check(client_key)
    else:
        now = datetime.now(timezone.utc)
        window_start = now - timedelta(seconds=settings.ai_rate_limit_window_seconds)
        # Locking the user row makes the count-and-insert atomic across backend
        # workers on PostgreSQL, without storing message content.
        db.scalar(select(User.id).where(User.id == current_user.id).with_for_update())
        db.execute(delete(AIUsageEvent).where(AIUsageEvent.user_id == current_user.id, AIUsageEvent.requested_at < window_start))
        recent = db.scalar(select(func.count()).select_from(AIUsageEvent).where(AIUsageEvent.user_id == current_user.id, AIUsageEvent.requested_at >= window_start)) or 0
        if recent >= settings.ai_rate_limit_requests:
            retry_after = settings.ai_rate_limit_window_seconds
        else:
            db.add(AIUsageEvent(user_id=current_user.id, requested_at=now))
            db.commit()
    if retry_after is not None:
        raise AppError(
            RATE_LIMITED_MESSAGE,
            code="rate_limited",
            status_code=429,
            details={"retry_after_seconds": retry_after},
            headers={"Retry-After": str(retry_after)},
        )

    result = await AIChatService(settings, provider).chat(payload)
    if current_user is None or contains_secret(payload.message) or contains_secret(result.reply):
        return result

    if payload.conversation_id:
        try:
            conversation_uuid = UUID(hex=payload.conversation_id)
        except ValueError as exc:
            raise AppError("Conversation was not found.", code="not_found", status_code=404) from exc
        conversation = db.scalar(select(Conversation).where(Conversation.id == conversation_uuid, Conversation.user_id == current_user.id))
        if conversation is None:
            raise AppError("Conversation was not found.", code="not_found", status_code=404)
    else:
        conversation = Conversation(user_id=current_user.id, language=payload.language, title=payload.message[:120])
        db.add(conversation)
        db.flush()
    now = datetime.now(timezone.utc)
    db.add_all([
        ConversationMessage(conversation_id=conversation.id, role="user", content=payload.message),
        ConversationMessage(conversation_id=conversation.id, role="assistant", content=result.reply),
    ])
    conversation.language = payload.language
    conversation.last_message_at = now
    db.commit()
    result.conversation_id = conversation.id.hex
    result.persisted = True
    return result
