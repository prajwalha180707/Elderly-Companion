"""Unit tests for password hashing and JWT helpers.

These tests use generated values only; they never assert on, or depend on, a
real secret.
"""

from datetime import timedelta
from uuid import uuid4

import jwt
import pytest

from app.core.config import DEV_JWT_SECRET, Settings, get_settings
from app.core.exceptions import AppError
from app.core.security import (
    ACCESS_TOKEN_TYPE,
    REFRESH_TOKEN_TYPE,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    token_subject,
    verify_password,
)


# --- Password hashing -------------------------------------------------------


def test_password_hash_is_one_way_and_verifiable() -> None:
    password = "Namaskara1"
    hashed = hash_password(password)

    assert hashed != password
    assert password not in hashed
    assert hashed.startswith("$argon2id$")
    assert verify_password(password, hashed) is True


def test_password_hash_verification_rejects_wrong_password() -> None:
    hashed = hash_password("Namaskara1")

    assert verify_password("namaskara1", hashed) is False
    assert verify_password("Namaskara2", hashed) is False


def test_password_hashes_are_salted() -> None:
    assert hash_password("Namaskara1") != hash_password("Namaskara1")


@pytest.mark.parametrize("malformed", ["", "not-a-hash", "$argon2id$broken"])
def test_verify_password_handles_malformed_hash_safely(malformed: str) -> None:
    assert verify_password("Namaskara1", malformed) is False


# --- Tokens -----------------------------------------------------------------


def test_access_token_contains_expected_claims() -> None:
    user_id = uuid4()
    settings = get_settings()

    token = create_access_token(user_id, settings=settings)
    payload = decode_token(token, ACCESS_TOKEN_TYPE, settings=settings)

    assert payload["sub"] == str(user_id)
    assert payload["type"] == "access"
    assert payload["iss"] == settings.jwt_issuer
    assert payload["iat"] and payload["exp"]
    assert payload["exp"] > payload["iat"]
    assert token_subject(payload) == user_id


def test_refresh_token_has_refresh_type() -> None:
    token = create_refresh_token(uuid4())

    payload = decode_token(token, REFRESH_TOKEN_TYPE)

    assert payload["type"] == "refresh"


def test_access_token_is_not_accepted_as_refresh_token() -> None:
    token = create_access_token(uuid4())

    with pytest.raises(AppError) as excinfo:
        decode_token(token, REFRESH_TOKEN_TYPE)

    assert excinfo.value.code == "invalid_token"
    assert excinfo.value.status_code == 401


def test_expired_token_raises_expired_token_error() -> None:
    token = create_access_token(uuid4(), expires_delta=timedelta(seconds=-10))

    with pytest.raises(AppError) as excinfo:
        decode_token(token, ACCESS_TOKEN_TYPE)

    assert excinfo.value.code == "expired_token"
    assert excinfo.value.status_code == 401
    assert "expired" in excinfo.value.message.lower()


def test_tampered_token_is_rejected() -> None:
    token = create_access_token(uuid4())
    header, payload, signature = token.split(".")
    tampered = ".".join([header, payload, signature[:-3] + "abc"])

    with pytest.raises(AppError) as excinfo:
        decode_token(tampered, ACCESS_TOKEN_TYPE)

    assert excinfo.value.code == "invalid_token"


def test_token_signed_with_another_secret_is_rejected() -> None:
    other_settings = Settings(jwt_secret_key="another-secret-used-only-in-this-test-1234")
    token = create_access_token(uuid4(), settings=other_settings)

    with pytest.raises(AppError) as excinfo:
        decode_token(token, ACCESS_TOKEN_TYPE)

    assert excinfo.value.code == "invalid_token"


def test_token_from_another_issuer_is_rejected() -> None:
    issuer_a = Settings(jwt_issuer="issuer-a")
    issuer_b = Settings(jwt_issuer="issuer-b")
    token = create_access_token(uuid4(), settings=issuer_a)

    with pytest.raises(AppError) as excinfo:
        decode_token(token, ACCESS_TOKEN_TYPE, settings=issuer_b)

    assert excinfo.value.code == "invalid_token"


def test_token_with_non_uuid_subject_is_rejected() -> None:
    settings = get_settings()
    token = jwt.encode(
        {
            "sub": "not-a-uuid",
            "iat": 0,
            "exp": 9999999999,
            "iss": settings.jwt_issuer,
            "type": "access",
        },
        settings.jwt_secret(),
        algorithm=settings.jwt_algorithm,
    )
    payload = decode_token(token, ACCESS_TOKEN_TYPE)

    with pytest.raises(AppError) as excinfo:
        token_subject(payload)

    assert excinfo.value.code == "invalid_token"


# --- Secret handling --------------------------------------------------------


def test_development_uses_labelled_placeholder_secret() -> None:
    settings = Settings(app_env="development", jwt_secret_key="")

    assert settings.jwt_secret() == DEV_JWT_SECRET
    assert "insecure" in DEV_JWT_SECRET


def test_test_environment_uses_placeholder_secret() -> None:
    assert Settings(app_env="test", jwt_secret_key="").jwt_secret() == DEV_JWT_SECRET


def test_configured_secret_is_used_when_present() -> None:
    settings = Settings(app_env="development", jwt_secret_key="configured-test-secret")

    assert settings.jwt_secret() == "configured-test-secret"


@pytest.mark.parametrize("app_env", ["staging", "production"])
def test_non_development_requires_a_real_secret(app_env: str) -> None:
    with pytest.raises(RuntimeError):
        Settings(app_env=app_env, jwt_secret_key="").jwt_secret()

    with pytest.raises(RuntimeError):
        Settings(app_env=app_env, jwt_secret_key=DEV_JWT_SECRET).jwt_secret()

    settings = Settings(app_env=app_env, jwt_secret_key="a-real-production-secret-value")
    assert settings.jwt_secret() == "a-real-production-secret-value"


# --- URL handling -----------------------------------------------------------


def test_sqlite_urls_pass_through_unchanged() -> None:
    settings = Settings(database_url="sqlite+pysqlite:///:memory:")

    assert settings.is_sqlite is True
    assert settings.sqlalchemy_database_url == "sqlite+pysqlite:///:memory:"


@pytest.mark.parametrize(
    ("configured", "expected"),
    [
        (
            "postgresql://localhost:5432/elderly_companion",
            "postgresql+psycopg://localhost:5432/elderly_companion",
        ),
        (
            "postgres://localhost:5432/elderly_companion",
            "postgresql+psycopg://localhost:5432/elderly_companion",
        ),
        (
            "postgresql+psycopg://localhost:5432/elderly_companion",
            "postgresql+psycopg://localhost:5432/elderly_companion",
        ),
    ],
)
def test_postgres_urls_are_normalised(configured: str, expected: str) -> None:
    settings = Settings(database_url=configured)

    assert settings.is_sqlite is False
    assert settings.sqlalchemy_database_url == expected
