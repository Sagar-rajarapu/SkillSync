from pydantic_settings import BaseSettings
from pydantic import EmailStr, AnyHttpUrl, field_validator
from typing import List, Optional, Union
from functools import lru_cache
import os
from pathlib import Path

class Settings(BaseSettings):
    model_config = {
        'extra': 'ignore',  # Ignore extra fields from .env file
        'env_file': '.env',  # Load from .env file
        'env_file_encoding': 'utf-8',
        'case_sensitive': True,
        'env_ignore_empty': True  # Ignore empty values
    }
    
    # Environment and Application Settings
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    FRONTEND_URL: str = os.getenv("FRONTEND_URL", "http://localhost:3000")  # Using standard Next.js port
    BACKEND_URL: str = os.getenv("BACKEND_URL", "http://localhost:8000")

    # API Settings
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "ATS API"
    VERSION: str = "1.0.0"
    DEBUG: bool = os.getenv("DEBUG", "false").lower() == "true"

    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "ats-default-secret-key-development-only-change-in-production")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    ALGORITHM: str = "HS256"

    # Supabase Configuration
    SUPABASE_URL: Optional[str] = os.getenv("SUPABASE_URL")
    SUPABASE_ANON_KEY: Optional[str] = os.getenv("SUPABASE_ANON_KEY")
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    SUPABASE_DB_PASSWORD: Optional[str] = os.getenv("SUPABASE_DB_PASSWORD")
    
    # Redis Configuration
    REDIS_ENABLED: bool = os.getenv("REDIS_ENABLED", "false").lower() == "true"
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    REDIS_HOST: str = os.getenv("REDIS_HOST", "localhost")
    REDIS_PORT: int = int(os.getenv("REDIS_PORT", "6379"))
    REDIS_DB: int = int(os.getenv("REDIS_DB", "0"))
    REDIS_PASSWORD: Optional[str] = os.getenv("REDIS_PASSWORD")
    
    # Token Configuration
    TOKEN_BLACKLIST_ENABLED: bool = True
    TOKEN_BLACKLIST_KEY_PREFIX: str = "blacklist"
    TOKEN_REFRESH_GRACE_PERIOD: int = 30  # seconds
    
    # CORS Configuration - parse from string if provided, otherwise use defaults
    _CORS_ORIGINS: Optional[str] = None
    
    @property
    def CORS_ORIGINS(self) -> List[str]:
        """Parse CORS origins from comma-separated string"""
        cors_env = self._CORS_ORIGINS or os.getenv("CORS_ORIGINS", "")
        if cors_env and cors_env.strip():
            return [origin.strip() for origin in cors_env.split(",") if origin.strip()]
        return [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:8000",
            "http://127.0.0.1:8000"
        ]    # Database Configuration
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./ats.db"  # Default SQLite connection for development
    )
    DB_POOL_SIZE: int = int(os.getenv("DB_POOL_SIZE", "20"))  # Increased pool size for production
    DB_MAX_OVERFLOW: int = int(os.getenv("DB_MAX_OVERFLOW", "10"))
    DB_POOL_TIMEOUT: int = int(os.getenv("DB_POOL_TIMEOUT", "30"))
    DB_POOL_RECYCLE: int = int(os.getenv("DB_POOL_RECYCLE", "1800"))  # 30 minutes
    DB_ECHO: bool = os.getenv("DB_ECHO", "False").lower() == "true"
    DB_CONNECT_TIMEOUT: int = int(os.getenv("DB_CONNECT_TIMEOUT", "10"))  # Connection timeout in seconds
    DB_COMMAND_TIMEOUT: int = int(os.getenv("DB_COMMAND_TIMEOUT", "30"))  # Command timeout in seconds
    DB_POOL_PRE_PING: bool = os.getenv("DB_POOL_PRE_PING", "true").lower() == "true"
    DB_SSL_MODE: Optional[str] = os.getenv("DB_SSL_MODE")  # None, 'disable', 'allow', 'prefer', 'require', 'verify-ca', 'verify-full'

    # Local ML Model Settings
    BERT_MODEL_PATH: str = "all-MiniLM-L6-v2"  # Local BERT model
    SPACY_MODEL: str = "en_core_web_sm"        # Local Spacy model
    MODEL_STORAGE_PATH: Path = Path("app/models/trained")

    # Local File Storage Settings
    UPLOAD_DIR: Path = Path("uploads")
    RESUME_STORAGE: Path = Path("data/resumes")
    JOB_STORAGE: Path = Path("data/jobs")
    
    # Removed external API keys and services
    USE_LOCAL_AUTH: bool = True
    USE_LOCAL_STORAGE: bool = True
    USE_LOCAL_SEARCH: bool = True
    
    # Training Settings
    TRAIN_DATA_PATH: Path = Path("data/training")
    MIN_TRAINING_SAMPLES: int = 100
    TRAINING_EPOCHS: int = 10
    BATCH_SIZE: int = 32

    # Elasticsearch
    ELASTICSEARCH_URL: str = os.getenv("ELASTICSEARCH_URL", "http://localhost:9200")
    ELASTICSEARCH_USERNAME: Optional[str] = os.getenv("ELASTICSEARCH_USERNAME")
    ELASTICSEARCH_PASSWORD: Optional[str] = os.getenv("ELASTICSEARCH_PASSWORD")

    # Redis
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # Skills mapping file path
    SKILLS_MAPPING_PATH: Path = Path("app/config/skills_mapping.py")

    # Model weights for scoring
    WEIGHTS: dict = {
        "overall_similarity": 0.4,
        "skills_match": 0.4,
        "experience_match": 0.2
    }

    # OpenAI Settings
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY")
    
    # File Upload Settings
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10MB
    ALLOWED_EXTENSIONS: List[str] = [".pdf", ".doc", ".docx"]

    # Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = 60
    RATE_LIMIT_DEFAULT_RATE: int = int(os.getenv("RATE_LIMIT_DEFAULT_RATE", "60"))
    RATE_LIMIT_DEFAULT_BURST: int = int(os.getenv("RATE_LIMIT_DEFAULT_BURST", "30"))
    RATE_LIMIT_WHITELIST: List[str] = os.getenv("RATE_LIMIT_WHITELIST", "127.0.0.1,localhost").split(",")
    RATE_LIMIT_WINDOW: int = int(os.getenv("RATE_LIMIT_WINDOW", "60"))  # Window size in seconds
    RATE_LIMIT_MAX: int = int(os.getenv("RATE_LIMIT_MAX", "100"))  # Maximum requests allowed

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"

    # Email Settings
    SMTP_TLS: bool = True
    SMTP_PORT: Optional[int] = None
    SMTP_HOST: Optional[str] = None
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    EMAILS_FROM_EMAIL: Optional[EmailStr] = None
    EMAILS_FROM_NAME: Optional[str] = None

    # JWT Settings
    VERIFY_EMAIL: bool = False
    RESET_TOKEN_EXPIRE_HOURS: int = 48

    # Configuration moved to model_config at the top of the class

@lru_cache()
def get_settings() -> Settings:
    """Get cached settings"""
    return Settings()

settings = get_settings()
