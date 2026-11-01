import os
import json
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "COCID AI Services"
    app_env: str = "development"
    port: int = 8000
    host: str = "0.0.0.0"
    cors_origins: Union[List[str], str] = [
        "http://localhost:3000",
        "http://localhost:5000",
    ]
    model_storage_path: str = "./models_storage"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @field_validator("cors_origins", mode="after")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            clean = v.strip()
            # Si tiene formato de lista JSON: ["http://..."]
            if clean.startswith("[") and clean.endswith("]"):
                try:
                    parsed = json.loads(clean)
                    if isinstance(parsed, list):
                        return [str(item).strip() for item in parsed if str(item).strip()]
                except Exception:
                    pass
            # Si tiene formato separado por comas: http://...,http://...
            if "," in clean:
                return [item.strip() for item in clean.split(",") if item.strip()]
            if clean:
                return [clean]
            return ["*"]
        elif isinstance(v, (list, tuple)):
            return [str(item).strip() for item in v if str(item).strip()]
        return ["*"]

settings = Settings()
