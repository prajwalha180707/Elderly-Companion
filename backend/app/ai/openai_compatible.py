"""OpenAI-compatible chat completion provider.

The same class works with any service that implements the OpenAI
``POST /chat/completions`` contract (OpenAI, Groq, OpenRouter, a local model
server, ...). The endpoint is selected with ``AI_BASE_URL`` and the model with
``AI_MODEL``; the API key is supplied only through the backend environment.

Sensitive values are never logged: failures log the provider name, the HTTP
status or the exception class only. Response bodies are not written to logs
because they may echo conversation content.
"""

import logging
import time
from typing import Any, Sequence

from app.ai.provider import (
    ChatMessage,
    ProviderReply,
    ProviderResponseError,
    ProviderTimeout,
    ProviderUnavailable,
)

try:  # The project pins ``httpx2``; plain ``httpx`` installs also work.
    import httpx2 as httpx
except ModuleNotFoundError:  # pragma: no cover - standard httpx deployments
    import httpx  # type: ignore[no-redef]

logger = logging.getLogger(__name__)

DEFAULT_CONNECT_TIMEOUT_SECONDS = 5.0
MIN_TIMEOUT_SECONDS = 1.0


class OpenAICompatibleProvider:
    """Chat provider for OpenAI-compatible ``/chat/completions`` APIs."""

    def __init__(
        self,
        *,
        name: str,
        api_key: str,
        base_url: str,
        model: str,
        timeout_seconds: float,
    ) -> None:
        self.name = name
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self.model = model
        self._timeout_seconds = timeout_seconds

    async def complete(
        self,
        messages: Sequence[ChatMessage],
        *,
        max_output_tokens: int,
        temperature: float,
    ) -> ProviderReply:
        payload = {
            "model": self.model,
            "messages": [
                {"role": message.role, "content": message.content}
                for message in messages
            ],
            "max_tokens": max_output_tokens,
            "temperature": temperature,
        }
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        timeout = httpx.Timeout(
            max(MIN_TIMEOUT_SECONDS, self._timeout_seconds),
            connect=min(DEFAULT_CONNECT_TIMEOUT_SECONDS, self._timeout_seconds),
        )

        started = time.monotonic()
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(
                    f"{self._base_url}/chat/completions",
                    json=payload,
                    headers=headers,
                )
        except httpx.TimeoutException as exc:
            logger.warning(
                "AI provider %r timed out after %.1fs",
                self.name,
                time.monotonic() - started,
            )
            raise ProviderTimeout(
                "The AI service took too long to answer."
            ) from exc
        except httpx.RequestError as exc:
            logger.warning(
                "AI provider %r request failed with %s",
                self.name,
                type(exc).__name__,
            )
            raise ProviderUnavailable("The AI service could not be reached.") from exc

        if response.status_code >= 400:
            logger.warning(
                "AI provider %r returned HTTP %s",
                self.name,
                response.status_code,
            )
            raise ProviderUnavailable("The AI service returned an error.")

        try:
            data: Any = response.json()
        except ValueError as exc:
            logger.warning("AI provider %r returned non-JSON content", self.name)
            raise ProviderResponseError(
                "The AI service returned an unexpected response."
            ) from exc

        text = _extract_text(data)
        if not text:
            logger.warning("AI provider %r returned an empty reply", self.name)
            raise ProviderResponseError(
                "The AI service returned an unexpected response."
            )

        model = data.get("model") if isinstance(data, dict) else None
        usage = data.get("usage") if isinstance(data, dict) else None
        return ProviderReply(
            text=text,
            model=model if isinstance(model, str) and model else self.model,
            prompt_tokens=_token_count(usage, "prompt_tokens"),
            completion_tokens=_token_count(usage, "completion_tokens"),
        )


def _extract_text(data: Any) -> str:
    """Pull the assistant text out of an OpenAI-compatible response."""
    if not isinstance(data, dict):
        return ""
    choices = data.get("choices")
    if not isinstance(choices, list) or not choices:
        return ""
    first = choices[0]
    if not isinstance(first, dict):
        return ""
    message = first.get("message")
    if not isinstance(message, dict):
        return ""
    content = message.get("content")
    return content.strip() if isinstance(content, str) else ""


def _token_count(usage: Any, key: str) -> int | None:
    if not isinstance(usage, dict):
        return None
    value = usage.get(key)
    return value if isinstance(value, int) and value >= 0 else None
