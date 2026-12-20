"""Database verification checks for Milestone 1."""

from __future__ import annotations

from dataclasses import dataclass

import psycopg


@dataclass(frozen=True)
class VerificationResult:
    """Result of a single database verification check."""

    name: str
    passed: bool
    detail: str


REQUIRED_NON_EMPTY_TABLES = (
    "countries",
    "drivers",
    "constructors",
    "constructor_chronology",
    "constructor_lineages",
    "constructor_lineage_members",
    "circuits",
    "seasons",
    "grand_prix",
    "races",
    "race_results",
    "qualifying_results",
    "sprint_results",
    "pit_stops",
    "fastest_laps",
    "season_driver_standings",
    "season_constructor_standings",
    "driver_career_stats",
    "driver_season_stats",
    "constructor_career_stats",
    "teammate_h2h",
    "circuit_records",
)


def verify_database(conn: psycopg.Connection) -> list[VerificationResult]:
    """Run row-count and historical sanity checks against PostgreSQL."""
    results: list[VerificationResult] = []

    with conn.cursor() as cur:
        for table in REQUIRED_NON_EMPTY_TABLES:
            cur.execute(f"SELECT COUNT(*) FROM {table}")
            count = int(cur.fetchone()[0])
            results.append(
                VerificationResult(
                    name=f"table_non_empty:{table}",
                    passed=count > 0,
                    detail=f"{count} rows",
                )
            )

        cur.execute("SELECT MIN(year), MAX(year), COUNT(*) FROM races")
        min_y, max_y, race_count = cur.fetchone()
        results.append(
            VerificationResult(
                name="historical_race_span",
                passed=(min_y == 1950 and max_y >= 2025 and race_count > 1100),
                detail=f"{min_y}-{max_y} ({race_count} races)",
            )
        )

        cur.execute(
            """
            SELECT driver_id, championships, wins
            FROM driver_career_stats
            WHERE driver_id IN ('lewis-hamilton', 'michael-schumacher', 'max-verstappen')
            ORDER BY driver_id
            """
        )
        stats = {r[0]: (int(r[1]), int(r[2])) for r in cur.fetchall()}
        ham_ok = stats.get("lewis-hamilton", (0, 0))[0] == 7
        msc_ok = stats.get("michael-schumacher", (0, 0))[0] == 7
        ver_ok = stats.get("max-verstappen", (0, 0))[1] >= 60
        results.append(
            VerificationResult(
                name="driver_career_benchmarks",
                passed=ham_ok and msc_ok and ver_ok,
                detail=f"hamilton={stats.get('lewis-hamilton')}, schumacher={stats.get('michael-schumacher')}, verstappen={stats.get('max-verstappen')}",
            )
        )

        cur.execute(
            "SELECT constructors_championships FROM constructor_career_stats WHERE constructor_id = 'ferrari'"
        )
        row = cur.fetchone()
        ferrari_titles = int(row[0]) if row else 0
        results.append(
            VerificationResult(
                name="ferrari_constructors_titles",
                passed=ferrari_titles >= 16,
                detail=f"{ferrari_titles} titles",
            )
        )

        cur.execute(
            """
            SELECT COUNT(*)
            FROM teammate_h2h
            WHERE quali_sessions > 0 AND median_quali_gap_pct IS NOT NULL
            """
        )
        h2h_quali_cnt = int(cur.fetchone()[0])
        results.append(
            VerificationResult(
                name="teammate_h2h_quali_populated",
                passed=h2h_quali_cnt > 100,
                detail=f"{h2h_quali_cnt} teammate-season pairs with quali gap %",
            )
        )

    return results
