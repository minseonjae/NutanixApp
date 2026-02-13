from pathlib import Path
from pydantic_settings import BaseSettings
from typing import List

import os
import sys

if getattr(sys, 'frozen', False):
    BASE_DIR = Path(sys.executable).parent
else:
    BASE_DIR = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
    APP_NAME: str = "Nutanix Dashboard"
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]
    DATA_DIR: str = str(BASE_DIR / "data")
    PRISM_ELEMENTS_FILE: str = "prism_elements.json"
    
    class Config:
        env_file = ".env"


settings = Settings()
os.makedirs(settings.DATA_DIR, exist_ok=True)
