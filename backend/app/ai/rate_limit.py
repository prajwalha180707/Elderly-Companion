"""Small in-process rate limiter for the AI endpoint.

The limiter uses a sliding window per client key. It is intentionally simple:
one process, one dictionary, no external service. That is enough to stop a
single client hammering the AI provider during development. A multi-worker or
multi-instance deployment must use a shared store (for example Redis) so the
limit applies across processes; see ``backend/README.md``.
"""

import math
import threading
import time
from collections import deque
from collections.abc import Callable

MAX_TRACKED_CLIENTS = 5_000


class InMemoryRateLimiter:
    """Sliding-window limiter keyed by client identifier."""

    def __init__(
        self,
        *,
        limit: int,
        window_seconds: float,
        max_clients: int = MAX_TRACKED_CLIENTS,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        if limit <= 0:
            raise ValueError("limit must be positive")
        if window_seconds <= 0:
            raise ValueError("window_seconds must be positive")
        self._limit = limit
        self._window = float(window_seconds)
        self._max_clients = max_clients
        self._clock = clock
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def check(self, key: str) -> int | None:
        """Record one request.

        Returns ``None`` when the request is allowed, or the number of seconds
        to wait when the client has exceeded the limit.
        """
        now = self._clock()
        cutoff = now - self._window
        with self._lock:
            hits = self._hits.get(key)
            if hits is None:
                hits = deque()
                self._hits[key] = hits
                self._trim_clients()

            while hits and hits[0] <= cutoff:
                hits.popleft()

            if len(hits) >= self._limit:
                retry_after = hits[0] + self._window - now
                return max(1, math.ceil(retry_after))

            hits.append(now)
            return None

    def reset(self) -> None:
        """Clear all recorded requests (used by tests)."""
        with self._lock:
            self._hits.clear()

    def clear(self, key: str) -> None:
        """Forget one key after a successful authenticated operation."""
        with self._lock:
            self._hits.pop(key, None)

    def _trim_clients(self) -> None:
        """Keep the dictionary bounded when many clients appear."""
        if len(self._hits) <= self._max_clients:
            return
        empty = [key for key, hits in self._hits.items() if not hits]
        for key in empty:
            del self._hits[key]
        while len(self._hits) > self._max_clients:
            oldest = next(iter(self._hits))
            del self._hits[oldest]
