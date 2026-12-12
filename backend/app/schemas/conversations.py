"""Saved AI conversation schemas.

No message is saved unless the client explicitly posts it here. Message
content that looks like a one-time code, PIN or password is rejected so real
secrets are never written to the database.
"""

from __future__ import annotations

import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.auth import PreferredLanguage
from app.schemas.common import ORMModel, reject_explicit_null

MessageRole = Literal["user", "assistant"]

_SECRET_PATTERNS = (
    re.compile(r"\botp\b[^\n]{0,20}\b\d{4,8}\b", re.IGNORECASE),
    re.compile(r"\bupi\s*pin\b[^\n]{0,20}\b\d{4,6}\b", re.IGNORECASE),
    re.compile(r"\bpassword\b\s*[:=-]\s*\S+", re.IGNORECASE),
)


def contains_secret(value: str) -> bool:
    """True when text appears to contain a real one-time code or password."""
    return any(pattern.search(value) for pattern in _SECRET_PATTERNS)


class ConversationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, max_length=120)
    language: PreferredLanguage = "en"


class ConversationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(default=None, max_length=120)
    language: PreferredLanguage | None = None
    is_archived: bool | None = None

    @field_validator("language")
    @classmethod
    def _language(cls, value: str | None) -> str | None:
        return reject_explicit_null(value)

    @field_validator("is_archived")
    @classmethod
    def _archived(cls, value: bool | None) -> bool | None:
        if value is None:
            raise ValueError("This field cannot be empty.")
        return value


class ConversationRead(ORMModel):
    id: UUID
    title: str | None
    language: str
    is_archived: bool
    last_message_at: datetime | None
    created_at: datetime
    updated_at: datetime


class MessageCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: MessageRole
    content: str = Field(min_length=1, max_length=4000)

    @field_validator("content")
    @classmethod
    def _content(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty.")
        if contains_secret(cleaned):
            raise ValueError(
                "Do not save OTPs, UPI PINs or passwords in a conversation. "
                "Elderly Companion never needs them."
            )
        return cleaned


class MessageRead(ORMModel):
    id: UUID
    conversation_id: UUID
    role: str
    content: str
    created_at: datetime


__all__ = [
    "ConversationCreate",
    "ConversationRead",
    "ConversationUpdate",
    "MessageCreate",
    "MessageRead",
    "MessageRole",
    "contains_secret",
]
