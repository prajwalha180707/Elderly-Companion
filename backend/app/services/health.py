"""Health-check business logic, kept independent of HTTP handlers."""

from dataclasses import dataclass
from typing import Literal

from app.core.config import Settings


@dataclass(frozen=True, slots=True)
class HealthStatus:
    """Domain representation of the service health state."""

    status: Literal["ok"]
    service: str
    version: str
    environment: str


def get_health_status(settings: Settings) -> HealthStatus:
    """Build the current health status from application settings."""
    return HealthStatus(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
    )
