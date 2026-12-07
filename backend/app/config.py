import os

class Settings:
    PROJECT_NAME: str = "Real-Time Interactive Quiz & Examination Platform"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super-secret-exam-key-change-in-production-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # SQLite async default for instant local execution, or PostgreSQL if DATABASE_URL provided
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./exam_platform.db")
    
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", os.path.abspath("uploads"))
    SAMPLE_PAPERS_DIR: str = os.getenv("SAMPLE_PAPERS_DIR", os.path.abspath("sample_papers"))
    
    ADMIN_DEFAULT_USER: str = os.getenv("ADMIN_DEFAULT_USER", "admin")
    ADMIN_DEFAULT_PASSWORD: str = os.getenv("ADMIN_DEFAULT_PASSWORD", "AdminPass@2026")
    
    # 4 Default Aspirants
    PARTICIPANTS = [
        {"id": "IAS001", "name": "JYOSHNA", "default_pw": "Pass@IAS001"},
        {"id": "IAS002", "name": "AKASH", "default_pw": "Pass@IAS002"},
        {"id": "IAS003", "name": "ISHAA", "default_pw": "Pass@IAS003"},
        {"id": "IAS004", "name": "SAMYUKTHA", "default_pw": "Pass@IAS004"},
    ]

settings = Settings()
