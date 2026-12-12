"""Provider-neutral AI interfaces.

The web and mobile applications never call an LLM provider directly. The
FastAPI backend owns the provider credentials and turns provider failures into
the API's shared error envelope, so clients only ever see safe messages.
"""

from dataclasses import dataclass
from typing import Literal, Protocol, Sequence

MessageRole = Literal["system", "user", "assistant"]


@dataclass(frozen=True, slots=True)
class ChatMessage:
    """One message in the conversation sent to a provider."""

    role: MessageRole
    content: str


@dataclass(frozen=True, slots=True)
class ProviderReply:
    """A successful completion returned by a provider."""

    text: str
    model: str
    prompt_tokens: int | None = None
    completion_tokens: int | None = None


class ProviderError(Exception):
    """Base class for provider failures that map to a safe API error."""

    code = "ai_provider_error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class ProviderTimeout(ProviderError):
    """The provider did not answer within the configured timeout."""

    code = "ai_timeout"


class ProviderUnavailable(ProviderError):
    """The provider could not be reached or rejected the request."""

    code = "ai_provider_error"


class ProviderResponseError(ProviderError):
    """The provider answered but the payload was unusable."""

    code = "ai_provider_error"


class ChatProvider(Protocol):
    """Minimal completion interface so providers stay replaceable."""

    name: str
    model: str

    async def complete(
        self,
        messages: Sequence[ChatMessage],
        *,
        max_output_tokens: int,
        temperature: float,
    ) -> ProviderReply:
        """Return one assistant reply for the supplied messages."""
        ...
