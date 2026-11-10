"""Minimal in-process rate limiter.

Good enough for a single node and for tests. In production put this at the
edge (nginx `limit_req`) or back it with Redis so limits hold across workers.
The dependency is keyed by tenant + route so one noisy tenant cannot starve
another.
"""

from __future__ import annotations

import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

from app.core.config import settings
from app.core.security import Principal

_windows: dict[str, deque[float]] = defaultdict(deque)


def rate_limit(request: Request, principal: Principal) -> None:
    key = f"{principal.tenant_id}:{request.url.path}"
    now = time.monotonic()
    window = _windows[key]
    while window and now - window[0] > 60:
        window.popleft()
    if len(window) >= settings.rate_limit_per_minute:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Slow down and retry shortly.",
            headers={"Retry-After": "30"},
        )
    window.append(now)


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"
