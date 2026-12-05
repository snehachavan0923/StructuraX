from functools import lru_cache
from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT = Path(__file__).resolve().parents[3]
_BACKEND = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(_ROOT / ".env", _BACKEND / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    environment: str = "development"
    debug: bool = True
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    api_prefix: str = "/api/v1"

    postgres_user: str = "structurax"
    postgres_password: str = ""
    postgres_host: str = "127.0.0.1"
    postgres_port: int = 5432
    postgres_db: str = "structurax_dev"
    database_url: str = ""

    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:5174,http://127.0.0.1:5174,"
        "http://localhost:5175,http://127.0.0.1:5175,"
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:4173,http://127.0.0.1:4173"
    )

    jwt_secret: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    gemini_timeout_seconds: float = Field(default=30.0, gt=0, le=120)
    gemini_max_attempts: int = Field(default=3, ge=1, le=5)
    gemini_retry_base_seconds: float = Field(default=1.0, gt=0, le=10)
    gemini_retry_max_seconds: float = Field(default=30.0, gt=0, le=120)

    auth0_domain: str = ""
    auth0_audience: str = ""

    dsa_engine_library_path: str | None = None

    @model_validator(mode="after")
    def resolve_secrets_and_database_url(self) -> "Settings":
        if self.gemini_retry_max_seconds < self.gemini_retry_base_seconds:
            raise ValueError(
                "GEMINI_RETRY_MAX_SECONDS must be at least GEMINI_RETRY_BASE_SECONDS"
            )
        if not self.postgres_password:
            raise ValueError("POSTGRES_PASSWORD must be set in the environment")
        if not self.jwt_secret:
            raise ValueError("JWT_SECRET must be set in the environment")
        if self.auth0_domain:
            normalized = self.auth0_domain.strip()
            if normalized.startswith("https://"):
                normalized = normalized[len("https://") :]
            elif normalized.startswith("http://"):
                normalized = normalized[len("http://") :]
            self.auth0_domain = normalized.rstrip("/")
        self.auth0_audience = self.auth0_audience.strip()
        if not self.database_url:
            self.database_url = (
                f"postgresql+psycopg://{self.postgres_user}:{self.postgres_password}"
                f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
            )
        return self

    @property
    def auth0_issuer(self) -> str:
        if not self.auth0_domain:
            return ""
        return f"https://{self.auth0_domain}/"

    @property
    def auth0_jwks_url(self) -> str:
        if not self.auth0_domain:
            return ""
        return f"https://{self.auth0_domain}/.well-known/jwks.json"

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
