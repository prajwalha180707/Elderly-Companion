"""Provider selection.

``AI_PROVIDER`` chooses the integration and ``AI_BASE_URL`` points at any
OpenAI-compatible ``/chat/completions`` service. Google Gemini is supported
through its OpenAI-compatible endpoint
(``https://generativelanguage.googleapis.com/v1beta/openai``), so it needs no
separate SDK; ``gemini`` is accepted as an alias for that integration. A missing
key raises a 503 ``ai_not_configured`` error at request time (never a fabricated
answer), so the health endpoints and the rest of the API keep working while the
assistant is unconfigured.
"""

from app.ai.openai_compatible import OpenAICompatibleProvider
from app.ai.provider import ChatProvider
from app.core.config import Settings
from app.core.exceptions import AppError

SUPPORTED_PROVIDERS = frozenset({"openai", "openai_compatible", "gemini"})

NOT_CONFIGURED_MESSAGE = (
    "The AI assistant is not configured on this server yet. "
    "Please try again later."
)
UNSUPPORTED_PROVIDER_MESSAGE = (
    "The configured AI provider is not supported by this server."
)


def build_provider(settings: Settings) -> ChatProvider:
    """Return the configured provider or raise a safe ``AppError``."""
    if not settings.ai_configured:
        raise AppError(
            NOT_CONFIGURED_MESSAGE,
            code="ai_not_configured",
            status_code=503,
        )

    provider_name = settings.ai_provider.strip().lower()
    if provider_name not in SUPPORTED_PROVIDERS:
        raise AppError(
            UNSUPPORTED_PROVIDER_MESSAGE,
            code="ai_provider_unsupported",
            status_code=503,
        )

    return OpenAICompatibleProvider(
        name=provider_name,
        api_key=settings.ai_api_key.strip(),
        base_url=settings.ai_base_url_normalised,
        model=settings.ai_model,
        timeout_seconds=settings.ai_timeout_seconds,
    )
