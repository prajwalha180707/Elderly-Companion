"""Application configuration loaded from environment variables.

Values are read from the process environment and, when present, from
``backend/.env``. No real secrets are defined here: database credentials are
supplied through ``DATABASE_URL``, the JWT signing secret through
``JWT_SECRET_KEY`` and the AI provider key through ``AI_API_KEY``.

Development and test environments fall back to a clearly labelled placeholder
JWT secret so local work is never blocked. Staging and production refuse to
issue tokens without a real secret; see :meth:`Settings.jwt_secret`.
"""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolve paths relative to this file so the app can be started from any cwd.
BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"

DEFAULT_CORS_ORIGINS = (
    "http://localhost:5173",  # Vite web dev server
    "http://127.0.0.1:5173",
    "http://localhost:4173",  # Vite preview server
    "http://127.0.0.1:4173",
    "http://localhost:8081",  # Expo web dev server
    "http://127.0.0.1:8081",
)

#: Placeholder JWT secret used only by development and test environments.
#: It is deliberately long (PyJWT warns about short HMAC keys) and obviously
#: not production material. Never reuse this value outside local development.
DEV_JWT_SECRET = "insecure-development-only-jwt-secret-do-not-use-in-production"

DEFAULT_DATABASE_URL = "postgresql+psycopg://localhost:5432/elderly_companion"


class Settings(BaseSettings):
    """Typed application settings."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Elderly Companion API"
    app_version: str = "0.1.0"
    app_env: Literal["development", "staging", "production", "test"] = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    # Comma-separated list of browser origins allowed during local development.
    cors_origins: str = ",".join(DEFAULT_CORS_ORIGINS)

    # Database. The default carries no username or password; credentials, if
    # any, belong in the local ``.env`` file (never in source control).
    database_url: str = DEFAULT_DATABASE_URL
    database_echo: bool = False

    # Authentication. ``jwt_secret_key`` must be set outside development/test.
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    jwt_issuer: str = "elderly-companion"
    access_token_expire_minutes: int = Field(default=30, gt=0)
    refresh_token_expire_minutes: int = Field(default=10080, gt=0)
    auth_login_rate_limit_attempts: int = Field(default=10, gt=0, le=100)
    auth_login_rate_limit_window_seconds: int = Field(default=60, gt=0, le=86_400)

    # AI Companion. The provider key lives only in the backend environment and
    # is never returned by the API or shipped to web/mobile clients. When it is
    # missing, POST /ai/chat answers 503 instead of inventing a reply.
    ai_provider: str = "openai"
    ai_model: str = "gpt-4o-mini"
    ai_api_key: str = ""
    ai_base_url: str = "https://api.openai.com/v1"
    ai_timeout_seconds: float = Field(default=20.0, gt=0, le=120)
    ai_max_output_tokens: int = Field(default=600, gt=0, le=4096)
    ai_temperature: float = Field(default=0.4, ge=0, le=2)
    ai_max_message_chars: int = Field(default=1_000, ge=100, le=4_000)
    ai_max_history_messages: int = Field(default=12, ge=0, le=50)
    ai_rate_limit_requests: int = Field(default=20, gt=0, le=1_000)
    ai_rate_limit_window_seconds: int = Field(default=60, gt=0, le=86_400)

    @field_validator("database_url")
    @classmethod
    def _validate_database_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("database_url must not be empty")
        return cleaned

    @property
    def cors_origin_list(self) -> list[str]:
        """Return the configured CORS origins as a clean list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_development(self) -> bool:
        return self.app_env in {"development", "test"}

    @property
    def ai_configured(self) -> bool:
        """True when an AI provider API key has been supplied."""
        return bool(self.ai_api_key.strip())

    @property
    def ai_base_url_normalised(self) -> str:
        """Provider base URL without a trailing slash."""
        return self.ai_base_url.strip().rstrip("/")

    @property
    def sqlalchemy_database_url(self) -> str:
        """Return the URL exactly as SQLAlchemy's ``create_engine`` expects it.

        Accepts plain ``postgres://`` / ``postgresql://`` URLs (as commonly
        provided by hosting providers) and upgrades them to the psycopg 3
        driver. SQLite URLs, including ``sqlite+pysqlite:///:memory:``, are
        passed through unchanged so tests can run without PostgreSQL.
        """
        url = self.database_url
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    @property
    def is_sqlite(self) -> bool:
        """True when the configured database is SQLite (tests, local demos)."""
        return self.sqlalchemy_database_url.startswith("sqlite")

    def jwt_secret(self) -> str:
        """Return the secret used to sign JSON Web Tokens.

        - Development and test: the configured secret, or a clearly labelled
          development-only placeholder when none is configured.
        - Staging and production: the configured secret is mandatory. A
          missing value, or the development placeholder, raises
          ``RuntimeError`` so a misconfigured deployment cannot silently issue
          tokens signed with a public value.
        """
        secret = self.jwt_secret_key.strip()
        if self.is_development:
            return secret or DEV_JWT_SECRET
        if not secret or secret == DEV_JWT_SECRET:
            raise RuntimeError(
                "JWT_SECRET_KEY must be set to a strong, unique value "
                f"when APP_ENV={self.app_env!r}."
            )
        return secret


@lru_cache
def get_settings() -> Settings:
    """Return a cached settings instance for use as a FastAPI dependency."""
    return Settings()
