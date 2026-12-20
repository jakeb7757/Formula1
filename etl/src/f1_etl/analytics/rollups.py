"""Build precomputed Basketball-Reference-style rollup tables in PostgreSQL."""

from __future__ import annotations

from decimal import Decimal

import psycopg

from f1_etl.analytics.teammate_h2h import (
    QualifyingResultRow,
    RaceResultRow,
    compute_teammate_h2h,
)
from f1_etl.db import copy_rows

DRIVER_CAREER_SQL = """
TRUNCATE TABLE driver_career_stats;
INSERT INTO driver_career_stats (
    driver_id,
    first_year,
    last_year,
    seasons_count,
    championships,
    race_entries,
    race_starts,
    wins,
    podiums,
    poles,
    fastest_laps,
    points,
    front_row_starts,
    dnfs,
    grand_slams,
    sprint_wins,
    sprint_podiums,
    best_finish,
    best_grid,
    avg_finish,
    avg_grid,
    win_pct,
    podium_pct,
    points_per_start,
    dnf_pct
)
WITH race_agg AS (
    SELECT
        rr.driver_id,
        MIN(r.year) AS first_year,
        MAX(r.year) AS last_year,
        COUNT(DISTINCT r.year) AS seasons_count,
        COUNT(*) AS race_entries,
        COUNT(*) FILTER (WHERE rr.position_text NOT IN ('DNS', 'DNQ', 'DNPQ', 'EX', 'WD')) AS race_starts,
        COUNT(*) FILTER (WHERE rr.position_number = 1) AS wins,
        COUNT(*) FILTER (WHERE rr.position_number IN (1, 2, 3)) AS podiums,
        COUNT(*) FILTER (WHERE rr.pole_position IS TRUE) AS poles,
        COUNT(*) FILTER (WHERE rr.fastest_lap IS TRUE) AS fastest_laps,
        COALESCE(SUM(rr.points), 0) AS points,
        COUNT(*) FILTER (WHERE rr.grid_position_number IN (1, 2)) AS front_row_starts,
        COUNT(*) FILTER (
            WHERE rr.reason_retired IS NOT NULL
              AND rr.position_text NOT IN ('DNS', 'DNQ', 'DNPQ', 'EX', 'WD')
        ) AS dnfs,
        COUNT(*) FILTER (WHERE rr.grand_slam IS TRUE) AS grand_slams,
        MIN(rr.position_number) AS best_finish,
        MIN(rr.grid_position_number) AS best_grid,
        ROUND(AVG(rr.position_number)::numeric, 2) AS avg_finish,
        ROUND(AVG(rr.grid_position_number)::numeric, 2) AS avg_grid
    FROM race_results rr
    JOIN races r ON r.id = rr.race_id
    GROUP BY rr.driver_id
),
champ_agg AS (
    SELECT
        driver_id,
        COUNT(*) FILTER (WHERE championship_won IS TRUE) AS championships
    FROM season_driver_standings
    GROUP BY driver_id
),
sprint_agg AS (
    SELECT
        driver_id,
        COUNT(*) FILTER (WHERE position_number = 1) AS sprint_wins,
        COUNT(*) FILTER (WHERE position_number IN (1, 2, 3)) AS sprint_podiums,
        COALESCE(SUM(points), 0) AS sprint_points
    FROM sprint_results
    GROUP BY driver_id
)
SELECT
    d.id AS driver_id,
    ra.first_year,
    ra.last_year,
    COALESCE(ra.seasons_count, 0),
    COALESCE(ca.championships, 0),
    COALESCE(ra.race_entries, 0),
    COALESCE(ra.race_starts, 0),
    COALESCE(ra.wins, 0),
    COALESCE(ra.podiums, 0),
    COALESCE(ra.poles, 0),
    COALESCE(ra.fastest_laps, 0),
    COALESCE(ra.points, 0) + COALESCE(sa.sprint_points, 0),
    COALESCE(ra.front_row_starts, 0),
    COALESCE(ra.dnfs, 0),
    COALESCE(ra.grand_slams, 0),
    COALESCE(sa.sprint_wins, 0),
    COALESCE(sa.sprint_podiums, 0),
    ra.best_finish,
    ra.best_grid,
    ra.avg_finish,
    ra.avg_grid,
    CASE WHEN COALESCE(ra.race_starts, 0) > 0
         THEN ROUND((ra.wins::numeric / ra.race_starts) * 100, 2)
         ELSE NULL END,
    CASE WHEN COALESCE(ra.race_starts, 0) > 0
         THEN ROUND((ra.podiums::numeric / ra.race_starts) * 100, 2)
         ELSE NULL END,
    CASE WHEN COALESCE(ra.race_starts, 0) > 0
         THEN ROUND(((COALESCE(ra.points, 0) + COALESCE(sa.sprint_points, 0)) / ra.race_starts)::numeric, 2)
         ELSE NULL END,
    CASE WHEN COALESCE(ra.race_starts, 0) > 0
         THEN ROUND((ra.dnfs::numeric / ra.race_starts) * 100, 2)
         ELSE NULL END
FROM drivers d
LEFT JOIN race_agg ra ON ra.driver_id = d.id
LEFT JOIN champ_agg ca ON ca.driver_id = d.id
LEFT JOIN sprint_agg sa ON sa.driver_id = d.id;
"""

DRIVER_SEASON_SQL = """
TRUNCATE TABLE driver_season_stats;
INSERT INTO driver_season_stats (
    year,
    driver_id,
    constructor_ids,
    championship_position,
    race_starts,
    wins,
    podiums,
    poles,
    fastest_laps,
    points,
    dnfs,
    avg_finish,
    avg_grid,
    best_finish
)
WITH season_race AS (
    SELECT
        r.year,
        rr.driver_id,
        ARRAY_AGG(DISTINCT rr.constructor_id ORDER BY rr.constructor_id) AS constructor_ids,
        COUNT(*) FILTER (WHERE rr.position_text NOT IN ('DNS', 'DNQ', 'DNPQ', 'EX', 'WD')) AS race_starts,
        COUNT(*) FILTER (WHERE rr.position_number = 1) AS wins,
        COUNT(*) FILTER (WHERE rr.position_number IN (1, 2, 3)) AS podiums,
        COUNT(*) FILTER (WHERE rr.pole_position IS TRUE) AS poles,
        COUNT(*) FILTER (WHERE rr.fastest_lap IS TRUE) AS fastest_laps,
        COALESCE(SUM(rr.points), 0) AS race_points,
        COUNT(*) FILTER (
            WHERE rr.reason_retired IS NOT NULL
              AND rr.position_text NOT IN ('DNS', 'DNQ', 'DNPQ', 'EX', 'WD')
        ) AS dnfs,
        ROUND(AVG(rr.position_number)::numeric, 2) AS avg_finish,
        ROUND(AVG(rr.grid_position_number)::numeric, 2) AS avg_grid,
        MIN(rr.position_number) AS best_finish
    FROM race_results rr
    JOIN races r ON r.id = rr.race_id
    GROUP BY r.year, rr.driver_id
),
season_sprint AS (
    SELECT
        r.year,
        sr.driver_id,
        COALESCE(SUM(sr.points), 0) AS sprint_points
    FROM sprint_results sr
    JOIN races r ON r.id = sr.race_id
    GROUP BY r.year, sr.driver_id
)
SELECT
    sr.year,
    sr.driver_id,
    sr.constructor_ids,
    sds.position_number AS championship_position,
    sr.race_starts,
    sr.wins,
    sr.podiums,
    sr.poles,
    sr.fastest_laps,
    COALESCE(sds.points, sr.race_points + COALESCE(ss.sprint_points, 0)) AS points,
    sr.dnfs,
    sr.avg_finish,
    sr.avg_grid,
    sr.best_finish
FROM season_race sr
LEFT JOIN season_sprint ss ON ss.year = sr.year AND ss.driver_id = sr.driver_id
LEFT JOIN season_driver_standings sds ON sds.year = sr.year AND sds.driver_id = sr.driver_id;
"""

CONSTRUCTOR_CAREER_SQL = """
TRUNCATE TABLE constructor_career_stats;
INSERT INTO constructor_career_stats (
    constructor_id,
    first_year,
    last_year,
    seasons_count,
    constructors_championships,
    drivers_championships,
    race_starts,
    wins,
    podiums,
    poles,
    fastest_laps,
    one_two_finishes,
    points,
    win_pct
)
WITH race_agg AS (
    SELECT
        rr.constructor_id,
        MIN(r.year) AS first_year,
        MAX(r.year) AS last_year,
        COUNT(DISTINCT r.year) AS seasons_count,
        COUNT(DISTINCT rr.race_id) FILTER (WHERE rr.position_text NOT IN ('DNS', 'DNQ', 'DNPQ', 'EX', 'WD')) AS race_starts,
        COUNT(*) FILTER (WHERE rr.position_number = 1) AS wins,
        COUNT(*) FILTER (WHERE rr.position_number IN (1, 2, 3)) AS podiums,
        COUNT(*) FILTER (WHERE rr.pole_position IS TRUE) AS poles,
        COUNT(*) FILTER (WHERE rr.fastest_lap IS TRUE) AS fastest_laps,
        COALESCE(SUM(rr.points), 0) AS points
    FROM race_results rr
    JOIN races r ON r.id = rr.race_id
    GROUP BY rr.constructor_id
),
one_two AS (
    SELECT
        constructor_id,
        COUNT(*) AS one_two_finishes
    FROM (
        SELECT
            race_id,
            constructor_id
        FROM race_results
        WHERE position_number IN (1, 2)
        GROUP BY race_id, constructor_id
        HAVING COUNT(DISTINCT position_number) = 2
    ) t
    GROUP BY constructor_id
),
const_champ AS (
    SELECT
        constructor_id,
        COUNT(*) FILTER (WHERE championship_won IS TRUE) AS constructors_championships
    FROM season_constructor_standings
    GROUP BY constructor_id
),
driver_champ AS (
    -- Attribute a season's driver championship to the constructor the champion raced most for that year
    SELECT
        top_team.constructor_id,
        COUNT(*) AS drivers_championships
    FROM season_driver_standings sds
    CROSS JOIN LATERAL (
        SELECT rr.constructor_id
        FROM race_results rr
        JOIN races r ON r.id = rr.race_id
        WHERE r.year = sds.year AND rr.driver_id = sds.driver_id
        GROUP BY rr.constructor_id
        ORDER BY COUNT(*) DESC, rr.constructor_id ASC
        LIMIT 1
    ) top_team
    WHERE sds.championship_won IS TRUE
    GROUP BY top_team.constructor_id
)
SELECT
    c.id AS constructor_id,
    ra.first_year,
    ra.last_year,
    COALESCE(ra.seasons_count, 0),
    COALESCE(cc.constructors_championships, 0),
    COALESCE(dc.drivers_championships, 0),
    COALESCE(ra.race_starts, 0),
    COALESCE(ra.wins, 0),
    COALESCE(ra.podiums, 0),
    COALESCE(ra.poles, 0),
    COALESCE(ra.fastest_laps, 0),
    COALESCE(ot.one_two_finishes, 0),
    COALESCE(ra.points, 0),
    CASE WHEN COALESCE(ra.race_starts, 0) > 0
         THEN ROUND((ra.wins::numeric / ra.race_starts) * 100, 2)
         ELSE NULL END
FROM constructors c
LEFT JOIN race_agg ra ON ra.constructor_id = c.id
LEFT JOIN one_two ot ON ot.constructor_id = c.id
LEFT JOIN const_champ cc ON cc.constructor_id = c.id
LEFT JOIN driver_champ dc ON dc.constructor_id = c.id;
"""

CIRCUIT_RECORDS_SQL = """
TRUNCATE TABLE circuit_records;
INSERT INTO circuit_records (
    circuit_id,
    races_held,
    first_year,
    last_year,
    most_wins_driver_id,
    most_wins_count,
    most_poles_driver_id,
    most_poles_count,
    most_wins_constructor_id,
    most_wins_constructor_count,
    lap_record_driver_id,
    lap_record_millis,
    lap_record_text,
    lap_record_year
)
WITH circuit_races AS (
    SELECT
        circuit_id,
        COUNT(*) AS races_held,
        MIN(year) AS first_year,
        MAX(year) AS last_year
    FROM races
    GROUP BY circuit_id
)
SELECT
    c.id AS circuit_id,
    COALESCE(cr.races_held, 0),
    cr.first_year,
    cr.last_year,
    mw_d.driver_id,
    COALESCE(mw_d.cnt, 0),
    mp_d.driver_id,
    COALESCE(mp_d.cnt, 0),
    mw_c.constructor_id,
    COALESCE(mw_c.cnt, 0),
    lr.driver_id,
    lr.time_millis,
    lr.time_text,
    lr.year
FROM circuits c
LEFT JOIN circuit_races cr ON cr.circuit_id = c.id
LEFT JOIN LATERAL (
    SELECT rr.driver_id, COUNT(*) AS cnt
    FROM race_results rr
    JOIN races r ON r.id = rr.race_id
    WHERE r.circuit_id = c.id AND rr.position_number = 1
    GROUP BY rr.driver_id
    ORDER BY cnt DESC, rr.driver_id ASC
    LIMIT 1
) mw_d ON TRUE
LEFT JOIN LATERAL (
    SELECT rr.driver_id, COUNT(*) AS cnt
    FROM race_results rr
    JOIN races r ON r.id = rr.race_id
    WHERE r.circuit_id = c.id AND rr.pole_position IS TRUE
    GROUP BY rr.driver_id
    ORDER BY cnt DESC, rr.driver_id ASC
    LIMIT 1
) mp_d ON TRUE
LEFT JOIN LATERAL (
    SELECT rr.constructor_id, COUNT(*) AS cnt
    FROM race_results rr
    JOIN races r ON r.id = rr.race_id
    WHERE r.circuit_id = c.id AND rr.position_number = 1
    GROUP BY rr.constructor_id
    ORDER BY cnt DESC, rr.constructor_id ASC
    LIMIT 1
) mw_c ON TRUE
LEFT JOIN LATERAL (
    SELECT fl.driver_id, fl.time_millis, fl.time_text, r.year
    FROM fastest_laps fl
    JOIN races r ON r.id = fl.race_id
    WHERE r.circuit_id = c.id AND fl.time_millis IS NOT NULL
    ORDER BY fl.time_millis ASC, r.year DESC
    LIMIT 1
) lr ON TRUE;
"""


def build_all_rollups(conn: psycopg.Connection) -> dict[str, int]:
    """Recompute all precomputed Reference rollup tables inside a transaction."""
    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute(DRIVER_CAREER_SQL)
            cur.execute(DRIVER_SEASON_SQL)
            cur.execute(CONSTRUCTOR_CAREER_SQL)
            cur.execute(CIRCUIT_RECORDS_SQL)

            cur.execute(
                """
                SELECT
                    r.year,
                    rr.race_id,
                    rr.constructor_id,
                    rr.driver_id,
                    rr.position_display_order,
                    rr.position_number,
                    rr.reason_retired,
                    COALESCE(rr.points, 0)
                FROM race_results rr
                JOIN races r ON r.id = rr.race_id
                """
            )
            race_rows = [
                RaceResultRow(
                    year=row[0],
                    race_id=row[1],
                    constructor_id=row[2],
                    driver_id=row[3],
                    position_display_order=row[4],
                    position_number=row[5],
                    reason_retired=row[6],
                    points=Decimal(row[7]),
                )
                for row in cur.fetchall()
            ]

            cur.execute(
                """
                SELECT
                    r.year,
                    qr.race_id,
                    qr.constructor_id,
                    qr.driver_id,
                    qr.position_display_order,
                    qr.position_number,
                    qr.time_millis,
                    qr.q1_millis,
                    qr.q2_millis,
                    qr.q3_millis
                FROM qualifying_results qr
                JOIN races r ON r.id = qr.race_id
                WHERE qr.session_type = 'qualifying'
                """
            )
            quali_rows = [
                QualifyingResultRow(
                    year=row[0],
                    race_id=row[1],
                    constructor_id=row[2],
                    driver_id=row[3],
                    position_display_order=row[4],
                    position_number=row[5],
                    time_millis=row[6],
                    q1_millis=row[7],
                    q2_millis=row[8],
                    q3_millis=row[9],
                )
                for row in cur.fetchall()
            ]

            h2h_rows = compute_teammate_h2h(race_rows, quali_rows)
            cur.execute("TRUNCATE TABLE teammate_h2h")
            copy_rows(
                conn,
                "teammate_h2h",
                [
                    "year",
                    "constructor_id",
                    "driver_a_id",
                    "driver_b_id",
                    "shared_races",
                    "race_wins_a",
                    "race_wins_b",
                    "race_both_finished",
                    "quali_sessions",
                    "quali_wins_a",
                    "quali_wins_b",
                    "median_quali_gap_pct",
                    "points_a",
                    "points_b",
                ],
                [
                    (
                        r.year,
                        r.constructor_id,
                        r.driver_a_id,
                        r.driver_b_id,
                        r.shared_races,
                        r.race_wins_a,
                        r.race_wins_b,
                        r.race_both_finished,
                        r.quali_sessions,
                        r.quali_wins_a,
                        r.quali_wins_b,
                        r.median_quali_gap_pct,
                        r.points_a,
                        r.points_b,
                    )
                    for r in h2h_rows
                ],
            )

            counts: dict[str, int] = {}
            for tbl in (
                "driver_career_stats",
                "driver_season_stats",
                "constructor_career_stats",
                "teammate_h2h",
                "circuit_records",
            ):
                cur.execute(f"SELECT COUNT(*) FROM {tbl}")
                counts[tbl] = int(cur.fetchone()[0])

    return counts
