"""Integration-style tests for the authentication endpoints.

The application runs against an isolated in-memory SQLite database provided by
``tests/conftest.py``. These are not PostgreSQL integration tests.
"""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.rate_limit import InMemoryRateLimiter
from app.core.security import create_access_token
from app.models import AuthSession, User

AUTH_PREFIX = "/api/v1/auth"

VALID_REGISTRATION = {
    "full_name": "Kamala Devi",
    "email": "kamala@example.com",
    "password": "Namaskara1",
    "preferred_language": "en",
}

USER_RESPONSE_FIELDS = {
    "id",
    "full_name",
    "email",
    "preferred_language",
    "is_active",
    "created_at",
    "updated_at",
}


def register(client: TestClient, **overrides):
    return client.post(
        f"{AUTH_PREFIX}/register",
        json={**VALID_REGISTRATION, **overrides},
    )


def login(client: TestClient, email: str, password: str):
    return client.post(
        f"{AUTH_PREFIX}/login",
        json={"email": email, "password": password},
    )


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register_and_login(client: TestClient) -> dict:
    assert register(client).status_code == 201
    response = login(client, VALID_REGISTRATION["email"], VALID_REGISTRATION["password"])
    assert response.status_code == 200
    return response.json()


def assert_error_envelope(response, expected_status: int, expected_code: str) -> dict:
    assert response.status_code == expected_status
    body = response.json()
    assert set(body) == {"error"}
    assert set(body["error"]) == {"code", "message", "details"}
    assert body["error"]["code"] == expected_code
    assert isinstance(body["error"]["message"], str)
    assert body["error"]["message"]
    return body


# --- Registration -----------------------------------------------------------


def test_register_returns_public_user_without_credentials(client: TestClient) -> None:
    response = register(client)

    assert response.status_code == 201
    body = response.json()
    assert set(body) == USER_RESPONSE_FIELDS
    assert body["full_name"] == "Kamala Devi"
    assert body["email"] == "kamala@example.com"
    assert body["preferred_language"] == "en"
    assert body["is_active"] is True
    assert body["created_at"] and body["updated_at"]
    assert "password" not in body
    assert "hashed_password" not in body


def test_register_stores_only_a_password_hash(
    client: TestClient, db_session: Session
) -> None:
    assert register(client).status_code == 201

    user = db_session.scalar(select(User).where(User.email == "kamala@example.com"))
    assert user is not None
    assert user.hashed_password != VALID_REGISTRATION["password"]
    assert user.hashed_password.startswith("$argon2")


def test_register_normalises_email_to_lowercase(
    client: TestClient, db_session: Session
) -> None:
    response = register(client, email="Kamala.Devi@Example.COM")

    assert response.status_code == 201
    assert response.json()["email"] == "kamala.devi@example.com"
    stored = db_session.scalar(select(User).where(User.email == "kamala.devi@example.com"))
    assert stored is not None


def test_register_duplicate_email_returns_409(client: TestClient) -> None:
    assert register(client).status_code == 201

    body = assert_error_envelope(register(client), 409, "email_already_registered")
    assert body["error"]["message"]


def test_register_duplicate_email_is_case_insensitive(client: TestClient) -> None:
    assert register(client).status_code == 201

    assert_error_envelope(
        register(client, email="KAMALA@EXAMPLE.COM"), 409, "email_already_registered"
    )


def test_register_preferred_language_is_persisted(client: TestClient) -> None:
    response = register(client, preferred_language="kn")

    assert response.status_code == 201
    assert response.json()["preferred_language"] == "kn"


@pytest.mark.parametrize("email", ["not-an-email", "missing-at-sign.example.com", ""])
def test_register_rejects_invalid_email(client: TestClient, email: str) -> None:
    assert_error_envelope(register(client, email=email), 422, "validation_error")


@pytest.mark.parametrize(
    "password",
    [
        "short1",  # too short
        "onlyletters",  # no digit
        "12345678",  # no letter
    ],
)
def test_register_rejects_weak_password(client: TestClient, password: str) -> None:
    assert_error_envelope(register(client, password=password), 422, "validation_error")


@pytest.mark.parametrize("full_name", [" ", "A"])
def test_register_rejects_invalid_full_name(client: TestClient, full_name: str) -> None:
    assert_error_envelope(register(client, full_name=full_name), 422, "validation_error")


def test_register_rejects_unsupported_language(client: TestClient) -> None:
    assert_error_envelope(
        register(client, preferred_language="fr"), 422, "validation_error"
    )


# --- Login ------------------------------------------------------------------


def test_login_returns_token_pair(client: TestClient) -> None:
    assert register(client).status_code == 201

    response = login(client, VALID_REGISTRATION["email"], VALID_REGISTRATION["password"])

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"access_token", "refresh_token", "token_type", "expires_in"}
    assert body["token_type"] == "bearer"
    assert body["expires_in"] > 0
    assert body["access_token"] != body["refresh_token"]


def test_login_is_case_insensitive_on_email(client: TestClient) -> None:
    assert register(client, email="Kamala.Devi@Example.COM").status_code == 201

    response = login(client, "kamala.devi@example.com", VALID_REGISTRATION["password"])

    assert response.status_code == 200


def test_login_wrong_password_is_generic_401(client: TestClient) -> None:
    assert register(client).status_code == 201

    body = assert_error_envelope(
        login(client, VALID_REGISTRATION["email"], "WrongPass1"), 401, "invalid_credentials"
    )
    assert body["error"]["message"] == "Incorrect email or password."


def test_login_unknown_email_matches_wrong_password_response(client: TestClient) -> None:
    assert register(client).status_code == 201

    wrong_password = login(client, VALID_REGISTRATION["email"], "WrongPass1")
    unknown_email = login(client, "nobody@example.com", VALID_REGISTRATION["password"])

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()
    assert wrong_password.json()["error"]["code"] == "invalid_credentials"


def test_login_inactive_account_returns_403(
    client: TestClient, db_session: Session
) -> None:
    assert register(client).status_code == 201
    _deactivate(db_session, VALID_REGISTRATION["email"])

    assert_error_envelope(
        login(client, VALID_REGISTRATION["email"], VALID_REGISTRATION["password"]),
        403,
        "inactive_account",
    )


# --- Current user -----------------------------------------------------------


def test_me_returns_authenticated_user(client: TestClient) -> None:
    tokens = register_and_login(client)

    response = client.get(f"{AUTH_PREFIX}/me", headers=bearer(tokens["access_token"]))

    assert response.status_code == 200
    body = response.json()
    assert set(body) == USER_RESPONSE_FIELDS
    assert body["email"] == VALID_REGISTRATION["email"]


def test_me_without_token_returns_401(client: TestClient) -> None:
    assert_error_envelope(client.get(f"{AUTH_PREFIX}/me"), 401, "missing_token")


def test_me_with_malformed_token_returns_401(client: TestClient) -> None:
    assert_error_envelope(
        client.get(f"{AUTH_PREFIX}/me", headers=bearer("not-a-token")),
        401,
        "invalid_token",
    )


def test_me_with_expired_token_returns_401(client: TestClient) -> None:
    tokens = register_and_login(client)

    expired = create_access_token(
        _user_id_from_token(tokens["access_token"]),
        expires_delta=timedelta(minutes=-5),
    )

    assert_error_envelope(
        client.get(f"{AUTH_PREFIX}/me", headers=bearer(expired)),
        401,
        "expired_token",
    )


def test_me_rejects_refresh_token(client: TestClient) -> None:
    tokens = register_and_login(client)

    assert_error_envelope(
        client.get(f"{AUTH_PREFIX}/me", headers=bearer(tokens["refresh_token"])),
        401,
        "invalid_token",
    )


def test_me_for_inactive_account_returns_403(
    client: TestClient, db_session: Session
) -> None:
    tokens = register_and_login(client)
    _deactivate(db_session, VALID_REGISTRATION["email"])

    assert_error_envelope(
        client.get(f"{AUTH_PREFIX}/me", headers=bearer(tokens["access_token"])),
        403,
        "inactive_account",
    )


def test_me_rejects_token_for_deleted_user(
    client: TestClient, db_session: Session
) -> None:
    tokens = register_and_login(client)
    user = db_session.scalar(select(User).where(User.email == VALID_REGISTRATION["email"]))
    db_session.delete(user)
    db_session.commit()

    assert_error_envelope(
        client.get(f"{AUTH_PREFIX}/me", headers=bearer(tokens["access_token"])),
        401,
        "invalid_token",
    )


# --- Refresh ----------------------------------------------------------------


def test_refresh_returns_new_token_pair(client: TestClient) -> None:
    tokens = register_and_login(client)

    response = client.post(
        f"{AUTH_PREFIX}/refresh", json={"refresh_token": tokens["refresh_token"]}
    )

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"access_token", "refresh_token", "token_type", "expires_in"}
    me = client.get(f"{AUTH_PREFIX}/me", headers=bearer(body["access_token"]))
    assert me.status_code == 200
    assert me.json()["email"] == VALID_REGISTRATION["email"]


def test_refresh_accepts_short_token_alias(client: TestClient) -> None:
    tokens = register_and_login(client)

    response = client.post(f"{AUTH_PREFIX}/refresh", json={"token": tokens["refresh_token"]})

    assert response.status_code == 200


def test_refresh_rotates_and_rejects_reuse(client: TestClient) -> None:
    tokens = register_and_login(client)

    first = client.post(
        f"{AUTH_PREFIX}/refresh", json={"refresh_token": tokens["refresh_token"]}
    )
    assert first.status_code == 200

    # The rotated token has been revoked and must no longer be usable.
    assert_error_envelope(
        client.post(
            f"{AUTH_PREFIX}/refresh", json={"refresh_token": tokens["refresh_token"]}
        ),
        401,
        "invalid_token",
    )

    # The newest refresh token keeps working.
    second = client.post(
        f"{AUTH_PREFIX}/refresh",
        json={"refresh_token": first.json()["refresh_token"]},
    )
    assert second.status_code == 200


def test_logout_revokes_access_and_refresh_session(client: TestClient) -> None:
    tokens = register_and_login(client)
    logout = client.post(f"{AUTH_PREFIX}/logout", json={"refresh_token": tokens["refresh_token"]})
    assert logout.status_code == 204
    assert_error_envelope(client.get(f"{AUTH_PREFIX}/me", headers=bearer(tokens["access_token"])), 401, "invalid_token")
    assert_error_envelope(client.post(f"{AUTH_PREFIX}/refresh", json={"refresh_token": tokens["refresh_token"]}), 401, "invalid_token")


def test_registration_does_not_create_an_unreturned_session(client: TestClient, db_session: Session) -> None:
    response = register(client)
    assert response.status_code == 201
    assert db_session.query(AuthSession).count() == 0


def test_access_token_remains_in_same_active_session_after_refresh(client: TestClient) -> None:
    tokens = register_and_login(client)
    rotated = client.post(f"{AUTH_PREFIX}/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert rotated.status_code == 200
    assert client.get(f"{AUTH_PREFIX}/me", headers=bearer(tokens["access_token"])).status_code == 200


def test_refresh_rejects_access_token(client: TestClient) -> None:
    tokens = register_and_login(client)

    assert_error_envelope(
        client.post(
            f"{AUTH_PREFIX}/refresh", json={"refresh_token": tokens["access_token"]}
        ),
        401,
        "invalid_token",
    )


def test_refresh_rejects_invalid_token(client: TestClient) -> None:
    assert_error_envelope(
        client.post(f"{AUTH_PREFIX}/refresh", json={"refresh_token": "garbage"}),
        401,
        "invalid_token",
    )


def test_refresh_requires_a_token(client: TestClient) -> None:
    assert_error_envelope(
        client.post(f"{AUTH_PREFIX}/refresh", json={}), 422, "validation_error"
    )


def test_validation_errors_use_envelope_with_details(client: TestClient) -> None:
    body = assert_error_envelope(register(client, email="bad"), 422, "validation_error")

    assert isinstance(body["error"]["details"], list)
    assert body["error"]["details"]
    assert {"type", "loc", "msg"} <= set(body["error"]["details"][0])


def test_login_throttles_repeated_failures(client: TestClient, app) -> None:
    app.state.auth_login_rate_limiter = InMemoryRateLimiter(limit=1, window_seconds=60)
    payload = {"email": "unknown@example.com", "password": "WrongPassword1"}
    assert client.post(f"{AUTH_PREFIX}/login", json=payload).status_code == 401
    blocked = client.post(f"{AUTH_PREFIX}/login", json=payload)
    assert blocked.status_code == 429
    assert blocked.headers["retry-after"] == "60"
    assert blocked.json()["error"]["code"] == "auth_rate_limited"


def test_openapi_exposes_auth_routes(client: TestClient) -> None:
    schema = client.get("/openapi.json").json()

    assert "/api/v1/auth/register" in schema["paths"]
    assert "/api/v1/auth/login" in schema["paths"]
    assert "/api/v1/auth/me" in schema["paths"]
    assert "/api/v1/auth/refresh" in schema["paths"]
    assert "/api/v1/auth/logout" in schema["paths"]
    assert any(tag["name"] == "auth" for tag in schema["tags"])


def _deactivate(db_session: Session, email: str) -> None:
    user = db_session.scalar(select(User).where(User.email == email))
    assert user is not None
    user.is_active = False
    db_session.commit()


def _user_id_from_token(token: str) -> str:
    from app.core.security import ACCESS_TOKEN_TYPE, decode_token, token_subject

    payload = decode_token(token, ACCESS_TOKEN_TYPE)
    return str(token_subject(payload))
