from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[1] / '.env', extra='ignore')

    database_url: str
    jwt_secret: str = Field(min_length=32)
    llm_api_key: str
    llm_base_url: str
    default_model: str = 'qwen2.5:0.5b'
    jwt_expire_minutes: int = Field(default=60, ge=5, le=10080)
    allowed_origins: str = 'https://thinkbro-ai-by-jazib.hatchable.site'

    @field_validator('jwt_secret')
    @classmethod
    def reject_example_secret(cls, value: str) -> str:
        if value.startswith('replace_'):
            raise ValueError('Set a private JWT_SECRET before starting the API')
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
