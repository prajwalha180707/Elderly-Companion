"""API v1 route aggregation."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    ai,
    admin,
    auth,
    care,
    conversations,
    family,
    health,
    learning,
    profile,
    services,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(profile.router)
api_router.include_router(ai.router)
api_router.include_router(admin.router)
api_router.include_router(conversations.router)
api_router.include_router(learning.router)
api_router.include_router(care.router)
api_router.include_router(services.router)
api_router.include_router(family.router)
