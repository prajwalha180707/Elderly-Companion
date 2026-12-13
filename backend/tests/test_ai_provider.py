"""Unit tests for the OpenAI-compatible provider adapter.

The HTTP client is replaced with a small fake, so no network request is made.
This verifies the mapping from transport outcomes to the provider error types
that the API turns into 502/504 responses.
"""

import asyncio
from typing import Any

import pytest

from app.ai import openai_compatible
from app.ai.openai_compatible import OpenAICompatibleProvider
from app.ai.provider import (
    ChatMessage,
    ProviderResponseError,
    ProviderTimeout,
    ProviderUnavailable,
)

try:
    import httpx2 as httpx
except ModuleNotFoundError:  # pragma: no cover
    import httpx  # type: ignore[no-redef]

MESSAGES = [ChatMessage(role="user", content="How do I send a photo?")]


class FakeResponse:
    def __init__(self, status_code: int = 200, body: Any = None) -> None:
        self.status_code = status_code
        self._body = body

    def json(self) -> Any:
        if isinstance(self._body, Exception):
            raise self._body
        return self._body


class FakeAsyncClient:
    """Context-manager stand-in for ``httpx.AsyncClient``."""

    response: FakeResponse = FakeResponse()
    responses: list[FakeResponse] = []
    error: Exception | None = None
    last_request: dict[str, Any] = {}
    calls: int = 0

    def __init__(self, **kwargs: Any) -> None:
        self.kwargs = kwargs

    async def __aenter__(self) -> "FakeAsyncClient":
        return self

    async def __aexit__(self, *_: Any) -> bool:
        return False

    async def post(self, url: str, json: dict[str, Any], headers: dict[str, str]):
        FakeAsyncClient.last_request = {"url": url, "json": json, "headers": headers}
        FakeAsyncClient.calls += 1
        if FakeAsyncClient.error is not None:
            raise FakeAsyncClient.error
        if FakeAsyncClient.responses:
            return FakeAsyncClient.responses.pop(0)
        return FakeAsyncClient.response


@pytest.fixture(autouse=True)
def fake_http(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(openai_compatible.httpx, "AsyncClient", FakeAsyncClient)
    monkeypatch.setattr(openai_compatible, "RETRY_DELAY_SECONDS", 0)
    FakeAsyncClient.error = None
    FakeAsyncClient.response = FakeResponse()
    FakeAsyncClient.responses = []
    FakeAsyncClient.last_request = {}
    FakeAsyncClient.calls = 0


def make_provider() -> OpenAICompatibleProvider:
    return OpenAICompatibleProvider(
        name="openai",
        api_key="sk-unit-test",
        base_url="https://example.test/v1/",
        model="test-model",
        timeout_seconds=5,
    )


def complete() -> Any:
    return asyncio.run(
        make_provider().complete(MESSAGES, max_output_tokens=100, temperature=0.2)
    )


def test_successful_completion_is_parsed() -> None:
    FakeAsyncClient.response = FakeResponse(
        body={
            "model": "test-model-2026",
            "choices": [{"message": {"content": "  Tap the green icon.  "}}],
            "usage": {"prompt_tokens": 12, "completion_tokens": 8},
        }
    )

    reply = complete()

    assert reply.text == "Tap the green icon."
    assert reply.model == "test-model-2026"
    assert reply.prompt_tokens == 12
    assert reply.completion_tokens == 8

    request = FakeAsyncClient.last_request
    assert request["url"] == "https://example.test/v1/chat/completions"
    assert request["headers"]["Authorization"] == "Bearer sk-unit-test"
    assert request["json"]["model"] == "test-model"
    assert request["json"]["max_tokens"] == 100
    assert request["json"]["messages"] == [
        {"role": "user", "content": "How do I send a photo?"}
    ]


def test_timeout_maps_to_provider_timeout() -> None:
    FakeAsyncClient.error = httpx.TimeoutException("slow provider")

    with pytest.raises(ProviderTimeout):
        complete()


def test_transport_error_maps_to_unavailable() -> None:
    FakeAsyncClient.error = httpx.ConnectError("cannot connect")

    with pytest.raises(ProviderUnavailable):
        complete()


def test_http_error_status_maps_to_unavailable() -> None:
    FakeAsyncClient.response = FakeResponse(status_code=429, body={"error": "busy"})

    with pytest.raises(ProviderUnavailable):
        complete()


def test_transient_provider_error_is_retried_once() -> None:
    FakeAsyncClient.responses = [
        FakeResponse(status_code=503, body={"error": "overloaded"}),
        FakeResponse(body={"choices": [{"message": {"content": "Tap the icon."}}]}),
    ]

    reply = complete()

    assert reply.text == "Tap the icon."
    assert FakeAsyncClient.calls == 2


def test_persistent_provider_error_surfaces_after_one_retry() -> None:
    FakeAsyncClient.responses = [
        FakeResponse(status_code=503, body={"error": "overloaded"}),
        FakeResponse(status_code=503, body={"error": "overloaded"}),
    ]

    with pytest.raises(ProviderUnavailable):
        complete()

    assert FakeAsyncClient.calls == 2


def test_client_errors_are_not_retried() -> None:
    FakeAsyncClient.response = FakeResponse(status_code=400, body={"error": "bad request"})

    with pytest.raises(ProviderUnavailable):
        complete()

    assert FakeAsyncClient.calls == 1


def test_non_json_body_maps_to_response_error() -> None:
    FakeAsyncClient.response = FakeResponse(body=ValueError("not json"))

    with pytest.raises(ProviderResponseError):
        complete()


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"choices": []},
        {"choices": [{"message": {"content": "   "}}]},
        {"choices": [{"message": None}]},
    ],
)
def test_unusable_payload_maps_to_response_error(body: Any) -> None:
    FakeAsyncClient.response = FakeResponse(body=body)

    with pytest.raises(ProviderResponseError):
        complete()


def test_api_key_is_sent_only_in_the_authorization_header() -> None:
    FakeAsyncClient.response = FakeResponse(
        body={"choices": [{"message": {"content": "Hello."}}]}
    )

    reply = complete()

    assert reply.text == "Hello."
    assert "sk-unit-test" in FakeAsyncClient.last_request["headers"]["Authorization"]
    assert "sk-unit-test" not in str(FakeAsyncClient.last_request["json"])
