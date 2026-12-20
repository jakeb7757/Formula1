"""PostgreSQL connection, migration runner, and bulk COPY helpers."""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from pathlib import Path
from typing import Any

import psycopg
from psycopg import sql


def get_connection(database_url: str) -> psycopg.Connection:
    """Open a PostgreSQL connection."""
    return psycopg.connect(database_url)


def run_migrations(conn: psycopg.Connection, migrations_dir: Path) -> list[str]:
    """Apply unapplied SQL migrations in lexicographical order.

    Returns the list of migration filenames applied in this run.
    """
    migration_files = sorted(migrations_dir.glob("*.sql"))
    if not migration_files:
        return []

    with conn.cursor() as cur:
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
        cur.execute("SELECT version FROM schema_migrations")
        applied = {row[0] for row in cur.fetchall()}
    conn.commit()

    newly_applied: list[str] = []
    for path in migration_files:
        version = path.name
        if version in applied:
            continue
        sql_text = path.read_text(encoding="utf-8")
        with conn.transaction():
            with conn.cursor() as cur:
                cur.execute(sql_text)
                cur.execute(
                    "INSERT INTO schema_migrations (version) VALUES (%s) ON CONFLICT (version) DO NOTHING",
                    (version,),
                )
        newly_applied.append(version)

    return newly_applied


def copy_rows(
    conn: psycopg.Connection,
    table: str,
    columns: Sequence[str],
    rows: Iterable[Sequence[Any]],
) -> int:
    """Bulk-load rows into a PostgreSQL table using COPY FROM STDIN."""
    row_list = list(rows)
    if not row_list:
        return 0

    query = sql.SQL("COPY {table} ({cols}) FROM STDIN").format(
        table=sql.Identifier(table),
        cols=sql.SQL(", ").join(sql.Identifier(c) for c in columns),
    )
    with conn.cursor() as cur:
        with cur.copy(query) as copy:
            for row in row_list:
                copy.write_row(row)
    return len(row_list)
