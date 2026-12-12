"""Authentication endpoints: register, login, session revocation and refresh."""

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_auth_login_rate_limiter, get_current_user
from app.ai.rate_limit import InMemoryRateLimiter
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.services.auth import AuthService, TokenPair

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_response(tokens: TokenPair) -> TokenResponse:
    return TokenResponse(
        access_token=tokens.access_token,
        refresh_token=tokens.refresh_token,
        expires_in=tokens.expires_in,
    )


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create an account",
    description=(
        "Creates an elderly-user account. Tokens are not returned here; the "
        "client signs in with POST /auth/login so credentials and token "
        "issuance stay in one place."
    ),
    responses={409: {"description": "Email already registered"}},
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserResponse:
    return AuthService(db, settings).register(payload)


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Sign in",
    description="Exchanges email and password for an access and refresh token pair.",
    responses={401: {"description": "Invalid credentials"}, 403: {"description": "Inactive account"}},
)
def login(
    request: Request,
    payload: LoginRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    limiter: InMemoryRateLimiter = Depends(get_auth_login_rate_limiter),
) -> TokenResponse:
    host = request.client.host if request.client else "unknown"
    key = f"{host}:{str(payload.email).strip().lower()}"
    retry_after = limiter.check(key)
    if retry_after is not None:
        from app.core.exceptions import AppError
        raise AppError("Too many sign-in attempts. Please wait and try again.", code="auth_rate_limited", status_code=429, details={"retry_after": retry_after}, headers={"Retry-After": str(retry_after)})
    tokens = AuthService(db, settings).login(payload.email, payload.password)
    limiter.clear(key)
    return _token_response(tokens)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Current user",
    description="Returns the profile of the user identified by the bearer access token.",
    responses={401: {"description": "Missing, invalid or expired token"}},
)
def read_current_user(current_user: User = Depends(get_current_user)) -> UserResponse:
    return current_user


@router.post(
    "/refresh",
    response_model=TokenResponse,
    summary="Refresh tokens",
    description="Exchanges a refresh token for a new access and refresh token pair.",
    responses={401: {"description": "Invalid, expired or wrong-type token"}},
)
def refresh_tokens(
    payload: RefreshRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> TokenResponse:
    return _token_response(AuthService(db, settings).refresh(payload.refresh_token))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, summary="Revoke the current refresh session")
def logout(payload: RefreshRequest, db: Session = Depends(get_db)) -> Response:
    AuthService(db).logout(payload.refresh_token)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
