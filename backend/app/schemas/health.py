"""Health-check response schemas."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class HealthResponse(BaseModel):
    """Public health information returned by the health endpoints."""

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "status": "ok",
                "service": "Elderly Companion API",
                "version": "0.1.0",
                "environment": "development",
            }
        }
    )

    status: Literal["ok"] = Field(default="ok", description="Service liveness state.")
    service: str = Field(description="Human-readable service name.")
    version: str = Field(description="Application version.")
    environment: str = Field(description="Current deployment environment.")
