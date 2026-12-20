"""CLI entry point for f1-etl."""

from __future__ import annotations

import sys
from pathlib import Path

import click

from f1_etl.analytics.rollups import build_all_rollups
from f1_etl.config import load_settings
from f1_etl.db import get_connection, run_migrations
from f1_etl.sources.f1db import download_and_extract_f1db, sync_f1db_to_postgres
from f1_etl.verify import verify_database


@click.group()
def main() -> None:
    """F1 Reference & Telemetry ETL CLI."""


@main.command()
def migrate() -> None:
    """Apply pending SQL migrations to PostgreSQL."""
    settings = load_settings()
    with get_connection(settings.database_url) as conn:
        applied = run_migrations(conn, settings.migrations_dir)
    if applied:
        click.echo(f"Applied migrations: {', '.join(applied)}")
    else:
        click.echo("All migrations are already up to date.")


@main.command("download-f1db")
@click.option("--version", default=None, help="F1DB release tag (default: latest).")
def download_f1db_cmd(version: str | None) -> None:
    """Download and extract the F1DB SQLite database."""
    settings = load_settings()
    target_version = version or settings.f1db_version
    db_path, tag = download_and_extract_f1db(settings.data_dir, target_version)
    click.echo(f"Downloaded F1DB {tag} to {db_path}")


@main.command("sync-f1db")
@click.option("--sqlite-path", type=click.Path(path_type=Path), default=None)
def sync_f1db_cmd(sqlite_path: Path | None) -> None:
    """Load F1DB SQLite data into PostgreSQL."""
    settings = load_settings()
    db_path = sqlite_path or (settings.data_dir / "f1db" / "f1db.db")
    if not db_path.exists():
        raise click.ClickException(
            f"F1DB SQLite file not found at {db_path}. Run 'f1-etl download-f1db' first."
        )
    version_file = db_path.parent / "version.txt"
    source_version = (
        version_file.read_text(encoding="utf-8").strip()
        if version_file.exists()
        else None
    )
    with get_connection(settings.database_url) as conn:
        counts = sync_f1db_to_postgres(conn, db_path, source_version)
    click.echo(f"Synced F1DB tables: {counts}")


@main.command("build-rollups")
def build_rollups_cmd() -> None:
    """Recompute all precomputed Reference rollup tables."""
    settings = load_settings()
    with get_connection(settings.database_url) as conn:
        counts = build_all_rollups(conn)
    click.echo(f"Rebuilt rollups: {counts}")


@main.command("sync-all")
@click.option("--version", default=None, help="F1DB release tag (default: latest).")
@click.option("--skip-download", is_flag=True, help="Reuse existing local f1db.db.")
def sync_all_cmd(version: str | None, skip_download: bool) -> None:
    """Run migrate -> download-f1db -> sync-f1db -> build-rollups."""
    settings = load_settings()
    db_path = settings.data_dir / "f1db" / "f1db.db"
    source_version: str | None = None

    if not skip_download or not db_path.exists():
        target_version = version or settings.f1db_version
        db_path, source_version = download_and_extract_f1db(
            settings.data_dir, target_version
        )
        click.echo(f"Downloaded F1DB {source_version} to {db_path}")
    else:
        version_file = db_path.parent / "version.txt"
        if version_file.exists():
            source_version = version_file.read_text(encoding="utf-8").strip()

    with get_connection(settings.database_url) as conn:
        applied = run_migrations(conn, settings.migrations_dir)
        click.echo(f"Migrations applied: {applied or 'none (up to date)'}")
        sync_counts = sync_f1db_to_postgres(conn, db_path, source_version)
        click.echo(f"F1DB synced: {len(sync_counts)} tables")
        rollup_counts = build_all_rollups(conn)
        click.echo(f"Rollups built: {rollup_counts}")


@main.command()
def verify() -> None:
    """Verify PostgreSQL data completeness and historical benchmarks."""
    settings = load_settings()
    with get_connection(settings.database_url) as conn:
        results = verify_database(conn)

    failed = 0
    for res in results:
        status = "PASS" if res.passed else "FAIL"
        click.echo(f"[{status}] {res.name}: {res.detail}")
        if not res.passed:
            failed += 1

    if failed:
        click.echo(f"{failed} verification check(s) failed.", err=True)
        sys.exit(1)
    click.echo(f"All {len(results)} verification checks passed.")
