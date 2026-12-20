"""Tests for SQL migration ordering and runner behavior."""

import re
from pathlib import Path
from unittest.mock import MagicMock

from f1_etl.db import run_migrations

MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "db" / "migrations"


def test_migration_files_valid_and_unique_tables() -> None:
    files = sorted(MIGRATIONS_DIR.glob("*.sql"))
    assert [f.name for f in files] == [
        "001_core_schema.sql",
        "002_modern_analytics_schema.sql",
        "003_rollups_schema.sql",
    ]

    created_tables: list[str] = []
    for f in files:
        content = f.read_text(encoding="utf-8")
        assert len(content.strip()) > 0
        created_tables.extend(
            re.findall(r"CREATE TABLE IF NOT EXISTS\s+([a-zA-Z0-9_]+)", content)
        )

    assert len(created_tables) == len(set(created_tables))


def test_run_migrations_skips_applied(tmp_path: Path) -> None:
    (tmp_path / "001_init.sql").write_text("SELECT 1;", encoding="utf-8")
    (tmp_path / "002_next.sql").write_text("SELECT 2;", encoding="utf-8")

    mock_cur = MagicMock()
    mock_cur.fetchall.return_value = [("001_init.sql",)]

    mock_conn = MagicMock()
    mock_conn.cursor.return_value.__enter__.return_value = mock_cur
    mock_conn.transaction.return_value.__enter__.return_value = None

    applied = run_migrations(mock_conn, tmp_path)
    assert applied == ["002_next.sql"]
