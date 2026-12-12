"""FastAPI application entry point for Elderly Companion.

The application factory wires environment-based settings, CORS, versioned
routing and centralized error handling. Database connections are opened lazily
per request, so the service starts (and health checks pass) even when no
database is reachable.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.ai.rate_limit import InMemoryRateLimiter
from app.api.health import router as root_health_router
from app.api.v1.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers

OPENAPI_TAGS = [
    {"name": "health", "description": "Service liveness endpoints."},
    {
        "name": "auth",
        "description": "Account registration, login, token refresh and current-user lookup.",
    },
    {
        "name": "ai",
        "description": (
            "AI Companion chat. Requests are proxied to the configured LLM "
            "provider; the provider key stays on the server."
        ),
    },
]


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build and configure the FastAPI application."""
    app_settings = settings or get_settings()

    application = FastAPI(
        title=app_settings.app_name,
        version=app_settings.app_version,
        description="Backend API for the Elderly Companion platform.",
        debug=app_settings.debug,
        openapi_tags=OPENAPI_TAGS,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)

    # One in-process limiter per application instance. Tests build a fresh app
    # per case, so limits never leak between cases.
    application.state.ai_rate_limiter = InMemoryRateLimiter(
        limit=app_settings.ai_rate_limit_requests,
        window_seconds=app_settings.ai_rate_limit_window_seconds,
    )
    application.state.auth_login_rate_limiter = InMemoryRateLimiter(
        limit=app_settings.auth_login_rate_limit_attempts,
        window_seconds=app_settings.auth_login_rate_limit_window_seconds,
    )

    application.include_router(root_health_router)
    application.include_router(api_router, prefix=app_settings.api_v1_prefix)

    return application


app = create_app()
