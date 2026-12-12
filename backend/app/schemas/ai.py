"""Request and response schemas for the AI chat endpoint."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ChatLanguage = Literal["en", "hi", "kn"]

#: Absolute request limits. The service additionally applies the configurable
#: ``AI_MAX_MESSAGE_CHARS`` and ``AI_MAX_HISTORY_MESSAGES`` settings.
ABSOLUTE_MAX_MESSAGE_CHARS = 4_000
ABSOLUTE_MAX_HISTORY_ITEMS = 50
MAX_HISTORY_ITEM_CHARS = 1_000


class ChatHistoryItem(BaseModel):
    """One previous turn supplied by the client for context."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=MAX_HISTORY_ITEM_CHARS)

    @field_validator("content")
    @classmethod
    def _clean_content(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("history content must not be blank")
        return cleaned


class ChatRequest(BaseModel):
    """Payload for ``POST /api/v1/ai/chat``."""

    model_config = ConfigDict(extra="forbid")

    message: str = Field(
        min_length=1,
        max_length=ABSOLUTE_MAX_MESSAGE_CHARS,
        description="The person's question or request.",
    )
    conversation_id: str | None = Field(
        default=None,
        pattern=r"^[A-Za-z0-9_-]{8,64}$",
        description=(
            "Opaque identifier for the active conversation. Reuse the value "
            "returned by a previous response to keep continuity."
        ),
    )
    language: ChatLanguage = Field(
        default="en",
        description="Language for the answer: en, hi or kn.",
    )
    history: list[ChatHistoryItem] = Field(
        default_factory=list,
        max_length=ABSOLUTE_MAX_HISTORY_ITEMS,
        description="Previous turns in this session, oldest first.",
    )

    @field_validator("message")
    @classmethod
    def _clean_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("message must not be blank")
        return cleaned


class TokenUsage(BaseModel):
    """Provider token counts, when the provider reports them."""

    prompt_tokens: int | None = None
    completion_tokens: int | None = None


class ChatResponse(BaseModel):
    """Assistant reply plus the metadata clients need for continuity."""

    reply: str
    conversation_id: str
    language: ChatLanguage
    provider: str
    model: str
    created_at: datetime
    safety_notice: str | None = Field(
        default=None,
        description=(
            "Reason code when a generated answer was replaced for safety, "
            "for example 'completion_claim'."
        ),
    )
    usage: TokenUsage | None = None
    persisted: bool = Field(default=False, description="True when this turn was saved to the signed-in account.")
