"""Versioned health endpoint."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse
from app.services.health import get_health_status

router = APIRouter(tags=["health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service health (API v1)",
    description="Versioned liveness probe for API clients.",
)
async def read_v1_health(
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    health = get_health_status(settings)
    return HealthResponse(
        status=health.status,
        service=health.service,
        version=health.version,
        environment=health.environment,
    )
