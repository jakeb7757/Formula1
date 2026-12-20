"""F1DB downloader, SQLite reader, and PostgreSQL loader."""

from __future__ import annotations

import json
import sqlite3
import tarfile
import urllib.request
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import psycopg
from psycopg import sql

from f1_etl.analytics.lineage import build_constructor_lineages
from f1_etl.db import copy_rows

GITHUB_RELEASES_API = "https://api.github.com/repos/f1db/f1db/releases"


@dataclass(frozen=True)
class F1DBRelease:
    """Resolved F1DB release metadata."""

    tag_name: str
    asset_name: str
    download_url: str


def _as_bool(val: Any) -> bool | None:
    if val is None:
        return None
    return bool(val)


def fetch_release_info(version: str = "latest") -> F1DBRelease:
    """Fetch F1DB release metadata from GitHub Releases API."""
    url = (
        f"{GITHUB_RELEASES_API}/latest"
        if version == "latest"
        else f"{GITHUB_RELEASES_API}/tags/{version}"
    )
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "f1-etl/0.1",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.loads(resp.read().decode("utf-8"))

    tag_name = payload["tag_name"]
    assets = payload.get("assets", [])
    # Prefer f1db-sqlite.tgz, then f1db-sqlite.zip
    for preferred in ("f1db-sqlite.tgz", "f1db-sqlite.zip"):
        for asset in assets:
            if asset.get("name") == preferred:
                return F1DBRelease(
                    tag_name=tag_name,
                    asset_name=preferred,
                    download_url=asset["browser_download_url"],
                )
    raise RuntimeError(f"No f1db-sqlite archive found in release {tag_name}")


def extract_f1db_archive(archive_path: Path, dest_db_path: Path) -> Path:
    """Extract f1db.db from a .tgz or .zip archive into dest_db_path."""
    dest_db_path.parent.mkdir(parents=True, exist_ok=True)
    suffix = archive_path.suffix.lower()

    if suffix in (".tgz", ".gz"):
        with tarfile.open(archive_path, "r:gz") as tf:
            member = next(
                (
                    m
                    for m in tf.getmembers()
                    if m.isfile() and Path(m.name).name == "f1db.db"
                ),
                None,
            )
            if member is None:
                raise FileNotFoundError(
                    f"f1db.db not found inside tar archive {archive_path}"
                )
            extracted = tf.extractfile(member)
            if extracted is None:
                raise RuntimeError(f"Could not read {member.name} from {archive_path}")
            dest_db_path.write_bytes(extracted.read())
        return dest_db_path

    if suffix == ".zip":
        with zipfile.ZipFile(archive_path, "r") as zf:
            name = next(
                (n for n in zf.namelist() if Path(n).name == "f1db.db"),
                None,
            )
            if name is None:
                raise FileNotFoundError(
                    f"f1db.db not found inside zip archive {archive_path}"
                )
            dest_db_path.write_bytes(zf.read(name))
        return dest_db_path

    raise ValueError(f"Unsupported F1DB archive extension: {archive_path.suffix}")


def download_and_extract_f1db(data_dir: Path, version: str = "latest") -> tuple[Path, str]:
    """Download and extract F1DB SQLite database into data_dir/f1db/f1db.db."""
    f1db_dir = data_dir / "f1db"
    f1db_dir.mkdir(parents=True, exist_ok=True)

    release = fetch_release_info(version)
    archive_path = f1db_dir / release.asset_name
    req = urllib.request.Request(
        release.download_url,
        headers={"User-Agent": "f1-etl/0.1"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        archive_path.write_bytes(resp.read())

    db_path = extract_f1db_archive(archive_path, f1db_dir / "f1db.db")
    (f1db_dir / "version.txt").write_text(release.tag_name + "\n", encoding="utf-8")
    return db_path, release.tag_name


def read_f1db_tables(sqlite_path: Path) -> dict[str, list[tuple[Any, ...]]]:
    """Read all required tables and views from an F1DB SQLite database."""
    conn = sqlite3.connect(sqlite_path)
    try:
        data: dict[str, list[tuple[Any, ...]]] = {}

        data["countries"] = conn.execute(
            """
            SELECT id, alpha2_code, alpha3_code, name, demonym, continent_id
            FROM country
            """
        ).fetchall()

        data["drivers"] = conn.execute(
            """
            SELECT
                id, id AS slug, name, first_name, last_name, full_name,
                abbreviation, permanent_number, gender, date_of_birth,
                date_of_death, place_of_birth, country_of_birth_country_id,
                nationality_country_id
            FROM driver
            """
        ).fetchall()

        data["constructors"] = conn.execute(
            """
            SELECT id, id AS slug, name, full_name, country_id
            FROM constructor
            """
        ).fetchall()

        data["constructor_chronology"] = conn.execute(
            """
            SELECT constructor_id, position_display_order, other_constructor_id,
                   year_from, year_to
            FROM constructor_chronology
            """
        ).fetchall()

        data["circuits"] = conn.execute(
            """
            SELECT
                id, id AS slug, name, full_name, previous_names, type,
                direction, place_name, country_id, latitude, longitude,
                length, turns
            FROM circuit
            """
        ).fetchall()

        data["seasons"] = conn.execute("SELECT year FROM season").fetchall()

        data["grand_prix"] = conn.execute(
            """
            SELECT id, name, full_name, short_name, abbreviation, country_id
            FROM grand_prix
            """
        ).fetchall()

        data["races"] = conn.execute(
            """
            SELECT
                id, year, round, date, time, grand_prix_id, official_name,
                qualifying_format, sprint_qualifying_format, circuit_id,
                circuit_type, direction, course_length, turns, laps, distance,
                scheduled_laps, scheduled_distance
            FROM race
            """
        ).fetchall()

        raw_race_results = conn.execute(
            """
            SELECT
                race_id, position_display_order, position_number, position_text,
                driver_number, driver_id, constructor_id, shared_car, laps,
                time, time_millis, gap, gap_millis, reason_retired, points,
                pole_position, qualification_position_number,
                grid_position_number, positions_gained, pit_stops,
                fastest_lap, driver_of_the_day, grand_slam
            FROM race_result
            """
        ).fetchall()
        data["race_results"] = [
            (
                r[0], r[1], r[2], r[3], r[4], r[5], r[6],
                bool(r[7]) if r[7] is not None else False,
                r[8], r[9], r[10], r[11], r[12], r[13], r[14],
                _as_bool(r[15]), r[16], r[17], r[18], r[19],
                _as_bool(r[20]), _as_bool(r[21]), _as_bool(r[22]),
            )
            for r in raw_race_results
        ]

        quali_main = conn.execute(
            """
            SELECT
                race_id, 'qualifying' AS session_type, position_display_order,
                position_number, position_text, driver_number, driver_id,
                constructor_id, time, time_millis, q1, q1_millis, q2, q2_millis,
                q3, q3_millis, gap_millis, laps
            FROM qualifying_result
            """
        ).fetchall()
        quali_sprint = conn.execute(
            """
            SELECT
                race_id, 'sprint_qualifying' AS session_type, position_display_order,
                position_number, position_text, driver_number, driver_id,
                constructor_id, time, time_millis, q1, q1_millis, q2, q2_millis,
                q3, q3_millis, gap_millis, laps
            FROM sprint_qualifying_result
            """
        ).fetchall()
        data["qualifying_results"] = quali_main + quali_sprint

        data["sprint_results"] = conn.execute(
            """
            SELECT
                race_id, position_display_order, position_number, position_text,
                driver_number, driver_id, constructor_id, laps, time, time_millis,
                reason_retired, points, qualification_position_number,
                grid_position_number, positions_gained
            FROM sprint_race_result
            """
        ).fetchall()

        data["pit_stops"] = conn.execute(
            """
            SELECT
                race_id, position_display_order, driver_id, constructor_id,
                stop, lap, time, time_millis
            FROM pit_stop
            """
        ).fetchall()

        data["fastest_laps"] = conn.execute(
            """
            SELECT
                race_id, position_display_order, position_number, driver_id,
                constructor_id, lap, time, time_millis, gap_millis
            FROM fastest_lap
            """
        ).fetchall()

        raw_sds = conn.execute(
            """
            SELECT year, position_display_order, position_number, position_text,
                   driver_id, points, championship_won
            FROM season_driver_standing
            """
        ).fetchall()
        data["season_driver_standings"] = [
            (r[0], r[1], r[2], r[3], r[4], r[5], bool(r[6])) for r in raw_sds
        ]

        raw_scs = conn.execute(
            """
            SELECT year, position_display_order, position_number, position_text,
                   constructor_id, points, championship_won
            FROM season_constructor_standing
            """
        ).fetchall()
        data["season_constructor_standings"] = [
            (r[0], r[1], r[2], r[3], r[4], r[5], bool(r[6])) for r in raw_scs
        ]

        return data
    finally:
        conn.close()


def _upsert_via_staging(
    conn: psycopg.Connection,
    table: str,
    columns: list[str],
    pk_columns: list[str],
    rows: list[tuple[Any, ...]],
) -> int:
    """Upsert rows into a core entity table via a TEMP staging table."""
    if not rows:
        return 0

    stage_name = f"_stage_{table}"
    update_cols = [c for c in columns if c not in pk_columns]

    with conn.cursor() as cur:
        cur.execute(
            sql.SQL(
                "CREATE TEMP TABLE {stage} (LIKE {target} INCLUDING DEFAULTS) ON COMMIT DROP"
            ).format(
                stage=sql.Identifier(stage_name),
                target=sql.Identifier(table),
            )
        )

    copy_rows(conn, stage_name, columns, rows)

    with conn.cursor() as cur:
        if update_cols:
            set_clause = sql.SQL(", ").join(
                sql.SQL("{c} = EXCLUDED.{c}").format(c=sql.Identifier(c))
                for c in update_cols
            )
            conflict_action = sql.SQL("DO UPDATE SET {set_clause}").format(
                set_clause=set_clause
            )
        else:
            conflict_action = sql.SQL("DO NOTHING")

        cur.execute(
            sql.SQL(
                "INSERT INTO {target} ({cols}) SELECT {cols} FROM {stage} "
                "ON CONFLICT ({pks}) {action}"
            ).format(
                target=sql.Identifier(table),
                stage=sql.Identifier(stage_name),
                cols=sql.SQL(", ").join(sql.Identifier(c) for c in columns),
                pks=sql.SQL(", ").join(sql.Identifier(c) for c in pk_columns),
                action=conflict_action,
            )
        )

    return len(rows)


def sync_f1db_to_postgres(
    conn: psycopg.Connection,
    sqlite_path: Path,
    source_version: str | None = None,
) -> dict[str, int]:
    """Load F1DB SQLite data into PostgreSQL non-destructively."""
    tables = read_f1db_tables(sqlite_path)

    constructors_for_lineage = [(r[0], r[2]) for r in tables["constructors"]]
    chronology_edges = [(r[0], r[2], r[3], r[4]) for r in tables["constructor_chronology"]]
    lineages, lineage_members = build_constructor_lineages(
        constructors_for_lineage, chronology_edges
    )

    row_counts: dict[str, int] = {}

    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO etl_runs (source, source_version, status)
                VALUES ('f1db', %s, 'running')
                RETURNING id
                """,
                (source_version,),
            )
            run_id = cur.fetchone()[0]

        # Upsert core entities so Milestone 3 FKs on races/drivers are never cascaded away
        row_counts["countries"] = _upsert_via_staging(
            conn,
            "countries",
            ["id", "alpha2_code", "alpha3_code", "name", "demonym", "continent_id"],
            ["id"],
            tables["countries"],
        )
        row_counts["drivers"] = _upsert_via_staging(
            conn,
            "drivers",
            [
                "id", "slug", "name", "first_name", "last_name", "full_name",
                "abbreviation", "permanent_number", "gender", "date_of_birth",
                "date_of_death", "place_of_birth", "country_of_birth_id",
                "nationality_country_id",
            ],
            ["id"],
            tables["drivers"],
        )
        row_counts["constructors"] = _upsert_via_staging(
            conn,
            "constructors",
            ["id", "slug", "name", "full_name", "country_id"],
            ["id"],
            tables["constructors"],
        )
        row_counts["circuits"] = _upsert_via_staging(
            conn,
            "circuits",
            [
                "id", "slug", "name", "full_name", "previous_names", "type",
                "direction", "place_name", "country_id", "latitude", "longitude",
                "length_km", "turns",
            ],
            ["id"],
            tables["circuits"],
        )
        row_counts["seasons"] = _upsert_via_staging(
            conn, "seasons", ["year"], ["year"], tables["seasons"]
        )
        row_counts["grand_prix"] = _upsert_via_staging(
            conn,
            "grand_prix",
            ["id", "name", "full_name", "short_name", "abbreviation", "country_id"],
            ["id"],
            tables["grand_prix"],
        )
        row_counts["races"] = _upsert_via_staging(
            conn,
            "races",
            [
                "id", "year", "round", "date", "time", "grand_prix_id",
                "official_name", "qualifying_format", "sprint_qualifying_format",
                "circuit_id", "circuit_type", "direction", "course_length_km",
                "turns", "laps", "distance_km", "scheduled_laps",
                "scheduled_distance_km",
            ],
            ["id"],
            tables["races"],
        )

        # Refresh F1DB-owned child tables cleanly
        with conn.cursor() as cur:
            cur.execute(
                """
                TRUNCATE TABLE
                    constructor_lineage_members,
                    constructor_lineages,
                    constructor_chronology,
                    race_results,
                    qualifying_results,
                    sprint_results,
                    pit_stops,
                    fastest_laps,
                    season_driver_standings,
                    season_constructor_standings
                RESTART IDENTITY
                """
            )

        row_counts["constructor_chronology"] = copy_rows(
            conn,
            "constructor_chronology",
            [
                "constructor_id", "position_display_order", "other_constructor_id",
                "year_from", "year_to",
            ],
            tables["constructor_chronology"],
        )
        row_counts["constructor_lineages"] = copy_rows(
            conn,
            "constructor_lineages",
            ["id", "display_name", "first_year", "last_year"],
            [(l.id, l.display_name, l.first_year, l.last_year) for l in lineages],
        )
        row_counts["constructor_lineage_members"] = copy_rows(
            conn,
            "constructor_lineage_members",
            ["lineage_id", "constructor_id", "year_from", "year_to"],
            [
                (m.lineage_id, m.constructor_id, m.year_from, m.year_to)
                for m in lineage_members
            ],
        )
        row_counts["race_results"] = copy_rows(
            conn,
            "race_results",
            [
                "race_id", "position_display_order", "position_number", "position_text",
                "driver_number", "driver_id", "constructor_id", "shared_car", "laps",
                "time_text", "time_millis", "gap_text", "gap_millis", "reason_retired",
                "points", "pole_position", "qualification_position_number",
                "grid_position_number", "positions_gained", "pit_stops",
                "fastest_lap", "driver_of_the_day", "grand_slam",
            ],
            tables["race_results"],
        )
        row_counts["qualifying_results"] = copy_rows(
            conn,
            "qualifying_results",
            [
                "race_id", "session_type", "position_display_order", "position_number",
                "position_text", "driver_number", "driver_id", "constructor_id",
                "time_text", "time_millis", "q1_text", "q1_millis", "q2_text",
                "q2_millis", "q3_text", "q3_millis", "gap_millis", "laps",
            ],
            tables["qualifying_results"],
        )
        row_counts["sprint_results"] = copy_rows(
            conn,
            "sprint_results",
            [
                "race_id", "position_display_order", "position_number", "position_text",
                "driver_number", "driver_id", "constructor_id", "laps", "time_text",
                "time_millis", "reason_retired", "points",
                "qualification_position_number", "grid_position_number",
                "positions_gained",
            ],
            tables["sprint_results"],
        )
        row_counts["pit_stops"] = copy_rows(
            conn,
            "pit_stops",
            [
                "race_id", "position_display_order", "driver_id", "constructor_id",
                "stop", "lap", "time_text", "time_millis",
            ],
            tables["pit_stops"],
        )
        row_counts["fastest_laps"] = copy_rows(
            conn,
            "fastest_laps",
            [
                "race_id", "position_display_order", "position_number", "driver_id",
                "constructor_id", "lap", "time_text", "time_millis", "gap_millis",
            ],
            tables["fastest_laps"],
        )
        row_counts["season_driver_standings"] = copy_rows(
            conn,
            "season_driver_standings",
            [
                "year", "position_display_order", "position_number", "position_text",
                "driver_id", "points", "championship_won",
            ],
            tables["season_driver_standings"],
        )
        row_counts["season_constructor_standings"] = copy_rows(
            conn,
            "season_constructor_standings",
            [
                "year", "position_display_order", "position_number", "position_text",
                "constructor_id", "points", "championship_won",
            ],
            tables["season_constructor_standings"],
        )

        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE etl_runs
                SET finished_at = NOW(), status = 'success', row_counts = %s::jsonb
                WHERE id = %s
                """,
                (json.dumps(row_counts), run_id),
            )

    return row_counts
