"""Business logic for the AI Companion chat endpoint.

The service validates configured limits, assembles bounded conversation
context, calls the provider asynchronously, maps provider failures to safe HTTP
errors and screens the answer for unsafe claims. It never invents a reply.
"""

import logging
from datetime import datetime, timezone
from uuid import uuid4

from app.ai.context import build_messages
from app.ai.provider import ChatMessage, ChatProvider, ProviderError, ProviderTimeout
from app.ai.safety import review_reply
from app.core.config import Settings
from app.core.exceptions import AppError
from app.schemas.ai import ChatRequest, ChatResponse, TokenUsage

logger = logging.getLogger(__name__)

PROVIDER_UNAVAILABLE_MESSAGE = (
    "The AI assistant is not available right now. Please try again in a moment."
)
PROVIDER_TIMEOUT_MESSAGE = (
    "The AI assistant took too long to answer. Please try again."
)


class AIChatService:
    """Coordinates one AI conversation turn."""

    def __init__(self, settings: Settings, provider: ChatProvider) -> None:
        self._settings = settings
        self._provider = provider

    async def chat(self, payload: ChatRequest) -> ChatResponse:
        message = payload.message.strip()
        if not message:
            raise AppError(
                "Please type a question before sending.",
                code="empty_message",
                status_code=422,
            )

        max_chars = self._settings.ai_max_message_chars
        if len(message) > max_chars:
            raise AppError(
                f"Please keep your question under {max_chars} characters.",
                code="message_too_long",
                status_code=422,
                details={"max_characters": max_chars},
            )

        history = [
            ChatMessage(role=item.role, content=item.content)
            for item in payload.history
        ]
        messages = build_messages(
            language=payload.language,
            message=message,
            history=history,
            max_history_messages=self._settings.ai_max_history_messages,
        )

        try:
            provider_reply = await self._provider.complete(
                messages,
                max_output_tokens=self._settings.ai_max_output_tokens,
                temperature=self._settings.ai_temperature,
            )
        except ProviderTimeout as exc:
            logger.warning(
                "AI chat timed out (provider=%s, language=%s)",
                self._provider.name,
                payload.language,
            )
            raise AppError(
                PROVIDER_TIMEOUT_MESSAGE,
                code="ai_timeout",
                status_code=504,
            ) from exc
        except ProviderError as exc:
            logger.warning(
                "AI chat failed (provider=%s, language=%s, code=%s)",
                self._provider.name,
                payload.language,
                exc.code,
            )
            raise AppError(
                PROVIDER_UNAVAILABLE_MESSAGE,
                code="ai_provider_error",
                status_code=502,
            ) from exc

        review = review_reply(provider_reply.text, payload.language)
        if review.flagged:
            logger.warning(
                "AI reply replaced by safety review (reason=%s, provider=%s)",
                review.reason,
                self._provider.name,
            )

        conversation_id = payload.conversation_id or uuid4().hex

        logger.info(
            "AI chat answered (provider=%s, model=%s, language=%s, "
            "history=%d, flagged=%s)",
            self._provider.name,
            provider_reply.model,
            payload.language,
            len(payload.history),
            review.flagged,
        )

        usage = None
        if (
            provider_reply.prompt_tokens is not None
            or provider_reply.completion_tokens is not None
        ):
            usage = TokenUsage(
                prompt_tokens=provider_reply.prompt_tokens,
                completion_tokens=provider_reply.completion_tokens,
            )

        return ChatResponse(
            reply=review.text,
            conversation_id=conversation_id,
            language=payload.language,
            provider=self._provider.name,
            model=provider_reply.model,
            created_at=datetime.now(timezone.utc),
            safety_notice=review.reason if review.flagged else None,
            usage=usage,
        )
