import datetime
import uuid

from pydantic import BaseModel, ConfigDict, Field


class StudentProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_uuid: uuid.UUID
    role: str = "student"
    account_status: str = "active"
    auth0_sub: str
    email: str | None = None
    email_verified: bool = False
    name: str | None = None
    picture: str | None = None
    last_login_at: datetime.datetime
    created_at: datetime.datetime
    updated_at: datetime.datetime


class StudentProfileSyncRequest(BaseModel):
    """Display profile metadata synced from the authenticated session.

    Identity (`auth0_sub`) is never accepted from request bodies and is derived
    strictly from the verified Auth0 RS256 access token.
    """

    model_config = ConfigDict(extra="forbid")

    email: str | None = Field(default=None, max_length=320)
    email_verified: bool | None = None
    name: str | None = Field(default=None, max_length=255)
    picture: str | None = Field(default=None, max_length=2048)
