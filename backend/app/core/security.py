from __future__ import annotations

import threading
from dataclasses import dataclass, field
from typing import Any

import jwt
from fastapi import HTTPException, status
from jwt import InvalidTokenError, PyJWKClient, PyJWKClientError

from app.core.config import settings


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


@dataclass(frozen=True, slots=True)
class AuthenticatedPrincipal:
    """Verified identity extracted from an Auth0 RS256 access token."""

    sub: str
    email: str | None = None
    email_verified: bool = False
    name: str | None = None
    picture: str | None = None
    scopes: list[str] = field(default_factory=list)
    permissions: list[str] = field(default_factory=list)


class Auth0JWTVerifier:
    """Verifies Auth0 RS256 JWT access tokens against the tenant JWKS endpoint."""

    def __init__(
        self,
        *,
        domain: str | None = None,
        audience: str | None = None,
        jwks_cache_ttl_seconds: int = 3600,
        leeway_seconds: int = 10,
    ) -> None:
        raw_domain = (domain if domain is not None else settings.auth0_domain).strip()
        if raw_domain.startswith("https://"):
            raw_domain = raw_domain[len("https://") :]
        elif raw_domain.startswith("http://"):
            raw_domain = raw_domain[len("http://") :]
        self.domain = raw_domain.rstrip("/")
        self.audience = (audience if audience is not None else settings.auth0_audience).strip()
        self.jwks_cache_ttl_seconds = jwks_cache_ttl_seconds
        self.leeway_seconds = leeway_seconds
        self._jwks_client: PyJWKClient | None = None
        self._lock = threading.Lock()

    @property
    def issuer(self) -> str:
        return f"https://{self.domain}/" if self.domain else ""

    @property
    def jwks_url(self) -> str:
        return f"https://{self.domain}/.well-known/jwks.json" if self.domain else ""

    def _get_jwks_client(self) -> PyJWKClient:
        with self._lock:
            if self._jwks_client is None:
                self._jwks_client = PyJWKClient(
                    self.jwks_url,
                    cache_jwk_set=True,
                    lifespan=self.jwks_cache_ttl_seconds,
                    timeout=5,
                )
            return self._jwks_client

    def verify_token(self, token: str) -> AuthenticatedPrincipal:
        if not self.domain or not self.audience:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Authentication service is not configured",
            )

        cleaned = token.strip()
        if not cleaned:
            raise _unauthorized("Missing bearer token")

        try:
            header = jwt.get_unverified_header(cleaned)
        except InvalidTokenError as exc:
            raise _unauthorized("Malformed access token header") from exc

        alg = header.get("alg")
        if alg != "RS256":
            raise _unauthorized("Unsupported token signing algorithm")

        kid = header.get("kid")
        if not isinstance(kid, str) or not kid.strip():
            raise _unauthorized("Token header missing key identifier")

        try:
            signing_key = self._get_jwks_client().get_signing_key_from_jwt(cleaned)
        except PyJWKClientError as exc:
            raise _unauthorized("Unable to verify token signing key") from exc

        try:
            payload: dict[str, Any] = jwt.decode(
                cleaned,
                signing_key.key,
                algorithms=["RS256"],
                audience=self.audience,
                issuer=self.issuer,
                leeway=self.leeway_seconds,
                options={
                    "require": ["exp", "iss", "aud", "sub"],
                    "verify_signature": True,
                    "verify_exp": True,
                    "verify_nbf": True,
                    "verify_iat": True,
                    "verify_aud": True,
                    "verify_iss": True,
                },
            )
        except jwt.ExpiredSignatureError as exc:
            raise _unauthorized("Access token has expired") from exc
        except jwt.InvalidAudienceError as exc:
            raise _unauthorized("Invalid token audience") from exc
        except jwt.InvalidIssuerError as exc:
            raise _unauthorized("Invalid token issuer") from exc
        except InvalidTokenError as exc:
            raise _unauthorized("Invalid access token") from exc

        sub = payload.get("sub")
        if not isinstance(sub, str) or not sub.strip():
            raise _unauthorized("Token subject is missing")

        email = _extract_str_claim(payload, "email", f"{self.audience}/email")
        name = _extract_str_claim(payload, "name", f"{self.audience}/name")
        picture = _extract_str_claim(payload, "picture", f"{self.audience}/picture")
        email_verified = _extract_bool_claim(
            payload, "email_verified", f"{self.audience}/email_verified"
        )

        raw_scope = payload.get("scope")
        scopes = (
            [part for part in raw_scope.split(" ") if part]
            if isinstance(raw_scope, str)
            else []
        )
        raw_permissions = payload.get("permissions")
        permissions = (
            [str(item) for item in raw_permissions if isinstance(item, str)]
            if isinstance(raw_permissions, list)
            else []
        )

        return AuthenticatedPrincipal(
            sub=sub.strip(),
            email=email,
            email_verified=email_verified,
            name=name,
            picture=picture,
            scopes=scopes,
            permissions=permissions,
        )


def _extract_str_claim(payload: dict[str, Any], *keys: str) -> str | None:
    for key in keys:
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return None


def _extract_bool_claim(payload: dict[str, Any], *keys: str) -> bool:
    for key in keys:
        value = payload.get(key)
        if isinstance(value, bool):
            return value
    return False


jwt_verifier = Auth0JWTVerifier()
