from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import Auth0JWTVerifier, AuthenticatedPrincipal, jwt_verifier
from app.models.student import Student
from app.repositories.student_repository import upsert_student_from_principal

_bearer_scheme = HTTPBearer(auto_error=False)


def get_jwt_verifier() -> Auth0JWTVerifier:
    return jwt_verifier


def get_optional_principal(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)],
    verifier: Annotated[Auth0JWTVerifier, Depends(get_jwt_verifier)],
) -> AuthenticatedPrincipal | None:
    auth_header = request.headers.get("Authorization")
    if auth_header is None:
        return None

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization scheme",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return verifier.verify_token(credentials.credentials)


def require_authenticated_principal(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)],
    verifier: Annotated[Auth0JWTVerifier, Depends(get_jwt_verifier)],
) -> AuthenticatedPrincipal:
    auth_header = request.headers.get("Authorization")
    if auth_header is None or credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return verifier.verify_token(credentials.credentials)


def get_current_student(
    principal: Annotated[AuthenticatedPrincipal, Depends(require_authenticated_principal)],
    session: Annotated[Session, Depends(get_session)],
) -> Student:
    student = upsert_student_from_principal(session, principal)
    if student.account_status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student account is not active",
        )
    if student.role != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student role is required",
        )
    return student


def get_optional_student(
    principal: Annotated[AuthenticatedPrincipal | None, Depends(get_optional_principal)],
    session: Annotated[Session, Depends(get_session)],
) -> Student | None:
    if principal is None:
        return None
    student = upsert_student_from_principal(session, principal)
    if student.account_status != "active" or student.role != "student":
        return None
    return student
