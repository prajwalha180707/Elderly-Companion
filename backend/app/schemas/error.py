"""Shared error response schemas."""

from typing import Any

from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    """Machine-readable error information."""

    code: str = Field(description="Stable machine-readable error code.")
    message: str = Field(description="Human-readable error message.")
    details: Any | None = Field(
        default=None,
        description="Optional structured details, such as validation errors.",
    )


class ErrorResponse(BaseModel):
    """Standard error envelope used by all endpoints."""

    error: ErrorDetail
