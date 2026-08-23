from pydantic_settings import BaseSettings
from pydantic import field_validator
from typing import List, Optional


class Settings(BaseSettings):
    # App
    APP_NAME: str = "NexusAI"
    DEBUG: str = "false"
    SECRET_KEY: str = "change-me-in-production-super-secret-key"
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000"]

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/nexusai"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # OpenAI
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_EMBEDDING_MODEL: str = "text-embedding-3-small"

    # Anthropic (optional fallback)
    ANTHROPIC_API_KEY: str = ""

    # Tavily (web search)
    TAVILY_API_KEY: str = ""

    # ChromaDB
    CHROMA_PERSIST_DIR: str = "./chroma_data"
    CHROMA_COLLECTION: str = "nexusai_memory"

    # Rate limiting
    RATE_LIMIT_REQUESTS: int = 500
    RATE_LIMIT_WINDOW: int = 3600  # seconds

    @field_validator("DEBUG", mode="before")
    @classmethod
    def parse_debug(cls, v):
        if isinstance(v, bool):
            return "true" if v else "false"
        return str(v).lower()

    @property
    def debug_bool(self) -> bool:
        return self.DEBUG in ("true", "1", "yes", "on")

    class Config:
        env_file = ".env"


settings = Settings()
