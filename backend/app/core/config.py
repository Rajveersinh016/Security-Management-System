import os
import shutil
from pydantic_settings import BaseSettings

IS_VERCEL = os.getenv("VERCEL") == "1" or os.getenv("VERCEL_ENV") is not None

def get_default_db_url() -> str:
    env_db = os.getenv("DATABASE_URL")
    if env_db:
        return env_db
    if IS_VERCEL:
        tmp_db = "/tmp/securegate.db"
        if not os.path.exists(tmp_db):
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            source_db = os.path.join(base_dir, "securegate.db")
            if os.path.exists(source_db):
                try:
                    shutil.copyfile(source_db, tmp_db)
                except Exception:
                    pass
        return f"sqlite:///{tmp_db}"
    return "sqlite:///./securegate.db"

def get_default_upload_dir() -> str:
    env_dir = os.getenv("UPLOAD_DIR")
    if env_dir:
        return env_dir
    if IS_VERCEL:
        return "/tmp/uploads"
    return "uploads"

class Settings(BaseSettings):
    PROJECT_NAME: str = "SecureGate - Security Gate Pass Management System"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "securegate_super_secret_jwt_key_2026_change_in_production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day

    # Database
    DATABASE_URL: str = get_default_db_url()

    # Static uploads folder
    UPLOAD_DIR: str = get_default_upload_dir()
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = ["*"]

    class Config:
        case_sensitive = True

settings = Settings()

