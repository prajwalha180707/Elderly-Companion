"""Unversioned root health endpoint.

Kept stable for load balancers and uptime probes that expect ``/health``.
"""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse
from app.services.health import get_health_status

router = APIRouter(tags=["health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Service health",
    description="Liveness probe for load balancers and uptime checks.",
)
async def read_root_health(
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    health = get_health_status(settings)
    return HealthResponse(
        status=health.status,
        service=health.service,
        version=health.version,
        environment=health.environment,
    )
