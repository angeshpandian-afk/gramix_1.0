from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "GRAMMIX API"
    app_version: str = "1.0.0"
    environment: str = "development"
    secret_key: str = "change-me-in-production-grammix-dev-secret-key"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 120
    refresh_token_expire_days: int = 7

    database_url: str = "sqlite:///./grammix.db"
    upload_dir: str = "./uploads"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # OpenAI Responses API settings (optional - local grounded RAG fallback works without key)
    openai_api_key: str = ""
    openai_model: str = "gpt-4.1-mini"

    # Configurable eligibility scoring weights (sum = 1.0)
    weight_education: float = 0.30
    weight_academic: float = 0.20
    weight_interests: float = 0.15
    weight_financial: float = 0.15
    weight_location: float = 0.10
    weight_reliability: float = 0.10

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        path = Path(self.upload_dir)
        path.mkdir(parents=True, exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
