"""Authentication and cryptographic primitives.

Deliberately dependency-free: scrypt (memory-hard, in the standard library)
for password verification and a small, well-audited HS256 JWT implementation.
Swap `sign_jwt`/`verify_jwt` for PyJWT or python-jose if you prefer a library,
but do not weaken the parameters below.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
from datetime import timedelta
from typing import Any, Literal

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings

_SCRYPT_N = 2**15
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_DKLEN = 32
# scrypt needs 128 * N * r bytes. OpenSSL's default ceiling is ~32 MiB, which
# this configuration just exceeds, so the limit is set explicitly. Without it
# `hashlib.scrypt` raises "memory limit exceeded" on many system OpenSSL builds.
_SCRYPT_MAXMEM = 128 * _SCRYPT_N * _SCRYPT_R + (1 << 20)

bearer = HTTPBearer(auto_error=False)


# --------------------------------------------------------------- passwords
def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode(),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=_SCRYPT_DKLEN,
        maxmem=_SCRYPT_MAXMEM,
    )
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, n, r, p, salt_hex, digest_hex = stored.split("$")
        if scheme != "scrypt":
            return False
        digest = hashlib.scrypt(
            password.encode(),
            salt=bytes.fromhex(salt_hex),
            n=int(n),
            r=int(r),
            p=int(p),
            dklen=len(bytes.fromhex(digest_hex)),
            maxmem=_SCRYPT_MAXMEM,
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except (ValueError, TypeError):
        return False


# -------------------------------------------------------------------- JWT
def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def _unb64(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def sign_jwt(payload: dict[str, Any], ttl: timedelta) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    claims = {**payload, "iat": int(time.time()), "exp": int(time.time() + ttl.total_seconds())}
    signing_input = f"{_b64(json.dumps(header, separators=(',', ':')).encode())}." \
                    f"{_b64(json.dumps(claims, separators=(',', ':')).encode())}"
    signature = hmac.new(
        settings.secret_key.encode(), signing_input.encode(), hashlib.sha256
    ).digest()
    return f"{signing_input}.{_b64(signature)}"


def verify_jwt(token: str) -> dict[str, Any]:
    try:
        header_b64, claims_b64, signature_b64 = token.split(".")
        expected = hmac.new(
            settings.secret_key.encode(),
            f"{header_b64}.{claims_b64}".encode(),
            hashlib.sha256,
        ).digest()
        if not hmac.compare_digest(expected, _unb64(signature_b64)):
            raise ValueError("bad signature")
        header = json.loads(_unb64(header_b64))
        if header.get("alg") != "HS256":
            raise ValueError("unexpected algorithm")
        claims = json.loads(_unb64(claims_b64))
        if int(claims.get("exp", 0)) < int(time.time()):
            raise ValueError("expired")
        return claims
    except Exception as exc:  # noqa: BLE001 - normalised into 401 below
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


# --------------------------------------------------------------- RBAC
Role = Literal["owner", "manager", "agent", "viewer", "oqvian_admin"]

ROLE_SCOPES: dict[str, set[str]] = {
    "owner": {"*"},
    "manager": {
        "agents:read", "agents:write", "content:read", "content:write",
        "crm:read", "crm:write", "ads:read", "ads:write", "inbox:read",
        "inbox:write", "voice:read", "approvals:read", "approvals:write",
        "analytics:read", "automation:read", "automation:write", "team:read",
    },
    "agent": {"agents:read", "content:read", "crm:read", "inbox:read", "analytics:read"},
    "viewer": {"analytics:read", "agents:read", "crm:read", "content:read"},
    "oqvian_admin": {"*"},
}


def scopes_for(role: str) -> set[str]:
    return ROLE_SCOPES.get(role, set())


def has_scope(role: str, scope: str) -> bool:
    granted = scopes_for(role)
    return "*" in granted or scope in granted


class Principal:
    """The authenticated caller, scoped to exactly one tenant."""

    def __init__(self, user_id: str, tenant_id: str, role: str, email: str):
        self.user_id = user_id
        self.tenant_id = tenant_id
        self.role = role
        self.email = email

    def require(self, scope: str) -> None:
        if not has_scope(self.role, scope):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{self.role}' cannot perform '{scope}'",
            )


def current_principal(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> Principal:
    token = credentials.credentials if credentials else request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required")
    claims = verify_jwt(token)
    return Principal(
        user_id=claims["sub"],
        tenant_id=claims["tid"],
        role=claims.get("role", "viewer"),
        email=claims.get("email", ""),
    )


def require_scope(scope: str):
    def _guard(principal: Principal = Depends(current_principal)) -> Principal:
        principal.require(scope)
        return principal

    return _guard
