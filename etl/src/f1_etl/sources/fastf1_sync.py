"""FastF1 session ingestion: laps, stints, weather, and 10m resampled telemetry."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import fastf1
import pandas as pd
import psycopg

from f1_etl.analytics.stints import LapInput, compute_stint_summaries
from f1_etl.analytics.telemetry import (
    build_track_map,
    resample_lap_telemetry,
    write_gzip_json,
)
from f1_etl.db import copy_rows

VALID_SESSIONS = ("R", "Q", "S", "SQ")


def _td_to_millis(val: Any) -> int | None:
    if val is None or pd.isna(val):
        return None
    return int(round(val.total_seconds() * 1000))


def _safe_int(val: Any) -> int | None:
    if val is None or pd.isna(val):
        return None
    return int(round(float(val)))


def _safe_str(val: Any) -> str | None:
    if val is None or pd.isna(val):
        return None
    s = str(val).strip()
    return s if s else None


def resolve_driver_map(
    conn: psycopg.Connection, race_id: int
) -> tuple[dict[str, str], dict[str, str], dict[str, str]]:
    """Build lookup maps (number -> driver_id, abbr -> driver_id, name -> driver_id)."""
    number_map: dict[str, str] = {}
    abbr_map: dict[str, str] = {}
    name_map: dict[str, str] = {}

    with conn.cursor() as cur:
        # Race-specific participants first (most accurate)
        cur.execute(
            """
            SELECT DISTINCT rr.driver_number, d.abbreviation, d.name, d.id
            FROM race_results rr
            JOIN drivers d ON d.id = rr.driver_id
            WHERE rr.race_id = %s
            UNION
            SELECT DISTINCT qr.driver_number, d.abbreviation, d.name, d.id
            FROM qualifying_results qr
            JOIN drivers d ON d.id = qr.driver_id
            WHERE qr.race_id = %s
            UNION
            SELECT DISTINCT sr.driver_number, d.abbreviation, d.name, d.id
            FROM sprint_results sr
            JOIN drivers d ON d.id = sr.driver_id
            WHERE sr.race_id = %s
            """,
            (race_id, race_id, race_id),
        )
        for num, abbr, name, did in cur.fetchall():
            if num:
                number_map[str(num).strip()] = did
            if abbr:
                abbr_map[str(abbr).strip().upper()] = did
            if name:
                name_map[str(name).strip().lower()] = did

        # Global fallback
        cur.execute("SELECT id, abbreviation, name FROM drivers")
        for did, abbr, name in cur.fetchall():
            if abbr and str(abbr).strip().upper() not in abbr_map:
                abbr_map[str(abbr).strip().upper()] = did
            if name and str(name).strip().lower() not in name_map:
                name_map[str(name).strip().lower()] = did

    return number_map, abbr_map, name_map


def _match_driver(
    driver_number: Any,
    abbreviation: Any,
    full_name: Any,
    number_map: dict[str, str],
    abbr_map: dict[str, str],
    name_map: dict[str, str],
) -> str | None:
    num = _safe_str(driver_number)
    if num and num in number_map:
        return number_map[num]
    abbr = _safe_str(abbreviation)
    if abbr and abbr.upper() in abbr_map:
        return abbr_map[abbr.upper()]
    name = _safe_str(full_name)
    if name and name.lower() in name_map:
        return name_map[name.lower()]
    return None


def sync_fastf1_session(
    conn: psycopg.Connection,
    year: int,
    round_num: int,
    session_type: str,
    cache_dir: Path,
    data_dir: Path,
) -> dict[str, int]:
    """Load a FastF1 session and persist laps, stints, weather, and telemetry assets."""
    session_type = session_type.upper()
    if session_type not in VALID_SESSIONS:
        raise ValueError(f"Unsupported session_type {session_type!r}; expected {VALID_SESSIONS}")
    if year < 2018:
        raise ValueError(f"FastF1 telemetry is only supported for 2018+, got {year}")

    with conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM races WHERE year = %s AND round = %s",
            (year, round_num),
        )
        race_row = cur.fetchone()
        if race_row is None:
            raise ValueError(f"Race not found in DB for year={year}, round={round_num}")
        race_id = int(race_row[0])

    cache_dir.mkdir(parents=True, exist_ok=True)
    fastf1.Cache.enable_cache(str(cache_dir))

    session = fastf1.get_session(year, round_num, session_type)
    session.load(laps=True, telemetry=True, weather=True, messages=False)

    number_map, abbr_map, name_map = resolve_driver_map(conn, race_id)

    # Map FastF1 DriverNumber -> DB driver_id using session.results
    ff1_driver_to_id: dict[str, str] = {}
    ff1_driver_meta: dict[str, dict[str, str]] = {}
    if session.results is not None and not session.results.empty:
        for _, r in session.results.iterrows():
            dnum = _safe_str(r.get("DriverNumber"))
            abbr = _safe_str(r.get("Abbreviation"))
            fname = _safe_str(r.get("FullName"))
            team = _safe_str(r.get("TeamName")) or ""
            did = _match_driver(dnum, abbr, fname, number_map, abbr_map, name_map)
            if did and dnum:
                ff1_driver_to_id[dnum] = did
                ff1_driver_meta[did] = {
                    "driverId": did,
                    "abbreviation": abbr or did[:3].upper(),
                    "fullName": fname or did,
                    "team": team,
                }

    laps_df = session.laps
    quick_index: set[Any] = set()
    try:
        quick_df = laps_df.pick_quicklaps()
        quick_index = set(quick_df.index)
    except Exception:
        quick_index = set()

    lap_rows: list[tuple[Any, ...]] = []
    lap_inputs: list[LapInput] = []
    seen_lap_keys: set[tuple[str, int]] = set()

    for idx, row in laps_df.iterrows():
        dnum = _safe_str(row.get("DriverNumber"))
        abbr = _safe_str(row.get("Driver"))
        did = (dnum and ff1_driver_to_id.get(dnum)) or _match_driver(
            dnum, abbr, None, number_map, abbr_map, name_map
        )
        lap_num = _safe_int(row.get("LapNumber"))
        if not did or lap_num is None:
            continue
        if (did, lap_num) in seen_lap_keys:
            continue
        seen_lap_keys.add((did, lap_num))

        lap_time_ms = _td_to_millis(row.get("LapTime"))
        s1_ms = _td_to_millis(row.get("Sector1Time"))
        s2_ms = _td_to_millis(row.get("Sector2Time"))
        s3_ms = _td_to_millis(row.get("Sector3Time"))
        compound = _safe_str(row.get("Compound"))
        tyre_life = _safe_int(row.get("TyreLife"))
        stint_num = _safe_int(row.get("Stint"))
        track_status = _safe_str(row.get("TrackStatus"))
        is_pit_in = not pd.isna(row.get("PitInTime"))
        is_pit_out = not pd.isna(row.get("PitOutTime"))
        is_quick = idx in quick_index
        pos_at_lap = _safe_int(row.get("Position"))

        lap_rows.append(
            (
                race_id,
                session_type,
                did,
                lap_num,
                lap_time_ms,
                s1_ms,
                s2_ms,
                s3_ms,
                compound.upper() if compound else None,
                tyre_life,
                stint_num,
                track_status,
                is_pit_in,
                is_pit_out,
                is_quick,
                pos_at_lap,
            )
        )
        lap_inputs.append(
            LapInput(
                driver_id=did,
                lap_number=lap_num,
                lap_time_millis=lap_time_ms,
                compound=compound,
                tyre_life=tyre_life,
                stint_number=stint_num,
                track_status=track_status,
                is_pit_in_lap=is_pit_in,
                is_pit_out_lap=is_pit_out,
                is_quick_lap=is_quick,
            )
        )

    stint_rows: list[tuple[Any, ...]] = []
    if session_type in ("R", "S"):
        for s in compute_stint_summaries(lap_inputs):
            stint_rows.append(
                (
                    race_id,
                    session_type,
                    s.driver_id,
                    s.stint_number,
                    s.compound,
                    s.start_lap,
                    s.end_lap,
                    s.laps_count,
                    s.tyre_age_at_start,
                    s.clean_air_avg_millis,
                    s.deg_slope_millis_per_lap,
                )
            )

    # Weather summary
    weather_row: tuple[Any, ...] | None = None
    weather_df = session.weather_data
    if weather_df is not None and not weather_df.empty:
        air_t = float(weather_df["AirTemp"].mean()) if "AirTemp" in weather_df else None
        trk_t = float(weather_df["TrackTemp"].mean()) if "TrackTemp" in weather_df else None
        hum = float(weather_df["Humidity"].mean()) if "Humidity" in weather_df else None
        wind = float(weather_df["WindSpeed"].mean()) if "WindSpeed" in weather_df else None
        rain = bool(weather_df["Rainfall"].any()) if "Rainfall" in weather_df else False
        weather_row = (
            race_id,
            session_type,
            round(air_t, 2) if air_t is not None and not pd.isna(air_t) else None,
            round(trk_t, 2) if trk_t is not None and not pd.isna(trk_t) else None,
            round(hum, 2) if hum is not None and not pd.isna(hum) else None,
            round(wind, 2) if wind is not None and not pd.isna(wind) else None,
            rain,
        )

    # Export 10m resampled telemetry for each driver's fastest lap
    asset_rows: list[tuple[Any, ...]] = []
    round_slug = f"r{round_num:02d}"
    for dnum, did in ff1_driver_to_id.items():
        try:
            d_laps = laps_df.pick_drivers(dnum)
            fastest = d_laps.pick_fastest()
            if fastest is None or pd.isna(fastest.get("LapTime")):
                continue
            lap_num = _safe_int(fastest.get("LapNumber"))
            if lap_num is None:
                continue
            tel = fastest.get_car_data().add_distance()
            if tel is None or len(tel) < 20:
                continue

            resampled = resample_lap_telemetry(
                distance=tel["Distance"].to_numpy(),
                time_sec=tel["Time"].dt.total_seconds().to_numpy(),
                speed=tel["Speed"].to_numpy(),
                throttle=tel["Throttle"].to_numpy(),
                brake=tel["Brake"].to_numpy(),
                gear=tel["nGear"].to_numpy(),
                rpm=tel["RPM"].to_numpy(),
                drs=tel["DRS"].to_numpy(),
                step_m=10.0,
            )
            meta = ff1_driver_meta.get(did, {"driverId": did, "abbreviation": did[:3].upper()})
            payload = {
                "meta": {
                    "year": year,
                    "round": round_num,
                    "sessionType": session_type,
                    "driverId": did,
                    "abbreviation": meta.get("abbreviation", did[:3].upper()),
                    "fullName": meta.get("fullName", did),
                    "team": meta.get("team", ""),
                    "lapNumber": lap_num,
                    "lapTimeMillis": _td_to_millis(fastest.get("LapTime")),
                    "compound": _safe_str(fastest.get("Compound")),
                },
                **resampled,
            }
            storage_key = f"telemetry/{year}/{round_slug}/{session_type}/{did}_lap{lap_num}.json.gz"
            byte_size = write_gzip_json(data_dir / storage_key, payload)
            asset_rows.append(
                (race_id, session_type, did, lap_num, "lap_trace", storage_key, byte_size)
            )
        except Exception:
            continue

    # Export circuit track map once per race from overall fastest lap
    try:
        overall_fastest = laps_df.pick_fastest()
        if overall_fastest is not None:
            pos_tel = overall_fastest.get_pos_data()
            car_tel = overall_fastest.get_car_data().add_distance()
            merged = overall_fastest.get_telemetry()
            if merged is not None and len(merged) >= 50:
                corners_list: list[dict[str, Any]] = []
                rotation_deg = 0.0
                try:
                    cinfo = session.get_circuit_info()
                    rotation_deg = float(cinfo.rotation or 0.0)
                    for _, c in cinfo.corners.iterrows():
                        corners_list.append(
                            {
                                "number": int(c["Number"]),
                                "letter": str(c["Letter"] or ""),
                                "x": round(float(c["X"]), 1),
                                "y": round(float(c["Y"]), 1),
                                "distance": round(float(c["Distance"]), 1),
                            }
                        )
                except Exception:
                    pass
                track_payload = build_track_map(
                    x=merged["X"].to_numpy(),
                    y=merged["Y"].to_numpy(),
                    distance=merged["Distance"].to_numpy(),
                    corners=corners_list,
                    rotation_deg=rotation_deg,
                )
                track_key = f"telemetry/{year}/{round_slug}/track_map.json.gz"
                track_bytes = write_gzip_json(data_dir / track_key, track_payload)
                asset_rows.append(
                    (race_id, "TRACK_MAP", None, None, "track_map", track_key, track_bytes)
                )
    except Exception:
        pass

    counts: dict[str, int] = {
        "laps": len(lap_rows),
        "stints": len(stint_rows),
        "telemetry_assets": len(asset_rows),
        "weather": 1 if weather_row else 0,
    }

    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO etl_runs (source, source_version, status)
                VALUES ('fastf1', %s, 'running')
                RETURNING id
                """,
                (f"{year}-r{round_num:02d}-{session_type}",),
            )
            run_id = cur.fetchone()[0]

            cur.execute(
                "DELETE FROM laps WHERE race_id = %s AND session_type = %s",
                (race_id, session_type),
            )
            if session_type in ("R", "S"):
                cur.execute(
                    "DELETE FROM stints WHERE race_id = %s AND session_type = %s",
                    (race_id, session_type),
                )
            cur.execute(
                "DELETE FROM session_weather WHERE race_id = %s AND session_type = %s",
                (race_id, session_type),
            )
            cur.execute(
                "DELETE FROM telemetry_assets WHERE race_id = %s AND session_type = %s",
                (race_id, session_type),
            )

        copy_rows(
            conn,
            "laps",
            [
                "race_id", "session_type", "driver_id", "lap_number",
                "lap_time_millis", "sector1_millis", "sector2_millis", "sector3_millis",
                "compound", "tyre_life", "stint_number", "track_status",
                "is_pit_in_lap", "is_pit_out_lap", "is_quick_lap", "position_at_lap",
            ],
            lap_rows,
        )
        if stint_rows:
            copy_rows(
                conn,
                "stints",
                [
                    "race_id", "session_type", "driver_id", "stint_number",
                    "compound", "start_lap", "end_lap", "laps_count",
                    "tyre_age_at_start", "clean_air_avg_millis",
                    "deg_slope_millis_per_lap",
                ],
                stint_rows,
            )
        if weather_row:
            copy_rows(
                conn,
                "session_weather",
                [
                    "race_id", "session_type", "air_temp_avg", "track_temp_avg",
                    "humidity_avg", "wind_speed_avg", "rainfall",
                ],
                [weather_row],
            )
        if asset_rows:
            with conn.cursor() as cur:
                for row in asset_rows:
                    cur.execute(
                        """
                        INSERT INTO telemetry_assets (
                            race_id, session_type, driver_id, lap_number,
                            asset_type, storage_key, byte_size
                        )
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (storage_key) DO UPDATE SET
                            byte_size = EXCLUDED.byte_size,
                            created_at = NOW()
                        """,
                        row,
                    )

        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE etl_runs
                SET finished_at = NOW(), status = 'success', row_counts = %s::jsonb
                WHERE id = %s
                """,
                (json.dumps(counts), run_id),
            )

    return counts
