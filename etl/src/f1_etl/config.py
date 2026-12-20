"""Configuration loading for f1-etl."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parents[3]


@dataclass(frozen=True)
class Settings:
    """Resolved runtime settings for the ETL pipeline."""

    database_url: str
    data_dir: Path
    migrations_dir: Path
    f1db_version: str
    fastf1_cache_dir: Path
    telemetry_dir: Path


def load_settings(env_file: Path | None = None) -> Settings:
    """Load environment variables and return resolved ETL settings."""
    target_env = env_file or (REPO_ROOT / ".env")
    if target_env.exists():
        load_dotenv(target_env)

    database_url = os.getenv(
        "DATABASE_URL", "postgresql://f1:f1@localhost:5432/f1ref"
    )
    raw_data_dir = Path(os.getenv("DATA_DIR", "data"))
    data_dir = (
        raw_data_dir if raw_data_dir.is_absolute() else (REPO_ROOT / raw_data_dir)
    )
    migrations_dir = REPO_ROOT / "db" / "migrations"
    f1db_version = os.getenv("F1DB_VERSION", "latest")

    return Settings(
        database_url=database_url,
        data_dir=data_dir,
        migrations_dir=migrations_dir,
        f1db_version=f1db_version,
        fastf1_cache_dir=data_dir / "fastf1_cache",
        telemetry_dir=data_dir / "telemetry",
    )
