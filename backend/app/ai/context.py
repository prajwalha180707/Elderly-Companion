"""Conversation context assembly.

Clients send a bounded slice of previous turns with each request. The backend
does not persist conversation content: it trims the supplied history to the
configured limits and adds the system prompt plus the new user message. Keeping
context client-side avoids storing personal conversations unnecessarily while
still letting the assistant follow a session naturally.
"""

from typing import Sequence

from app.ai.prompts import build_system_prompt
from app.ai.provider import ChatMessage

#: Absolute ceiling on history characters sent to a provider, independent of
#: the per-message and per-item limits that Pydantic already enforces.
MAX_CONTEXT_CHARS = 8_000


def build_messages(
    *,
    language: str,
    message: str,
    history: Sequence[ChatMessage],
    max_history_messages: int,
) -> list[ChatMessage]:
    """Build the provider message list from validated request data.

    Oldest turns are dropped first when either the message-count or the
    character budget would be exceeded.
    """
    messages: list[ChatMessage] = [
        ChatMessage(role="system", content=build_system_prompt(language))
    ]

    if max_history_messages > 0:
        recent = list(history)[-max_history_messages:]
    else:
        recent = []

    kept: list[ChatMessage] = []
    used = 0
    for item in reversed(recent):
        if used + len(item.content) > MAX_CONTEXT_CHARS:
            break
        kept.append(item)
        used += len(item.content)
    kept.reverse()

    messages.extend(kept)
    messages.append(ChatMessage(role="user", content=message))
    return messages
