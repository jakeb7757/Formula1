"""Tests for F1DB archive extraction and SQLite reading."""

import io
import sqlite3
import tarfile
import zipfile
from pathlib import Path

from f1_etl.sources.f1db import extract_f1db_archive, read_f1db_tables


def _create_mini_f1db(db_path: Path) -> None:
    conn = sqlite3.connect(db_path)
    conn.executescript(
        """
        CREATE TABLE country (
            id TEXT PRIMARY KEY, alpha2_code TEXT, alpha3_code TEXT,
            name TEXT, demonym TEXT, continent_id TEXT
        );
        CREATE TABLE driver (
            id TEXT PRIMARY KEY, name TEXT, first_name TEXT, last_name TEXT,
            full_name TEXT, abbreviation TEXT, permanent_number TEXT,
            gender TEXT, date_of_birth TEXT, date_of_death TEXT,
            place_of_birth TEXT, country_of_birth_country_id TEXT,
            nationality_country_id TEXT
        );
        CREATE TABLE constructor (
            id TEXT PRIMARY KEY, name TEXT, full_name TEXT, country_id TEXT
        );
        CREATE TABLE constructor_chronology (
            constructor_id TEXT, position_display_order INT,
            other_constructor_id TEXT, year_from INT, year_to INT
        );
        CREATE TABLE circuit (
            id TEXT PRIMARY KEY, name TEXT, full_name TEXT, previous_names TEXT,
            type TEXT, direction TEXT, place_name TEXT, country_id TEXT,
            latitude REAL, longitude REAL, length REAL, turns INT
        );
        CREATE TABLE season (year INT PRIMARY KEY);
        CREATE TABLE grand_prix (
            id TEXT PRIMARY KEY, name TEXT, full_name TEXT,
            short_name TEXT, abbreviation TEXT, country_id TEXT
        );
        CREATE TABLE race (
            id INT PRIMARY KEY, year INT, round INT, date TEXT, time TEXT,
            grand_prix_id TEXT, official_name TEXT, qualifying_format TEXT,
            sprint_qualifying_format TEXT, circuit_id TEXT, circuit_type TEXT,
            direction TEXT, course_length REAL, turns INT, laps INT,
            distance REAL, scheduled_laps INT, scheduled_distance REAL
        );
        CREATE TABLE race_result (
            race_id INT, position_display_order INT, position_number INT,
            position_text TEXT, driver_number TEXT, driver_id TEXT,
            constructor_id TEXT, shared_car INT, laps INT, time TEXT,
            time_millis INT, gap TEXT, gap_millis INT, reason_retired TEXT,
            points REAL, pole_position INT, qualification_position_number INT,
            grid_position_number INT, positions_gained INT, pit_stops INT,
            fastest_lap INT, driver_of_the_day INT, grand_slam INT
        );
        CREATE TABLE qualifying_result (
            race_id INT, position_display_order INT, position_number INT,
            position_text TEXT, driver_number TEXT, driver_id TEXT,
            constructor_id TEXT, time TEXT, time_millis INT, q1 TEXT,
            q1_millis INT, q2 TEXT, q2_millis INT, q3 TEXT, q3_millis INT,
            gap_millis INT, laps INT
        );
        CREATE TABLE sprint_qualifying_result (
            race_id INT, position_display_order INT, position_number INT,
            position_text TEXT, driver_number TEXT, driver_id TEXT,
            constructor_id TEXT, time TEXT, time_millis INT, q1 TEXT,
            q1_millis INT, q2 TEXT, q2_millis INT, q3 TEXT, q3_millis INT,
            gap_millis INT, laps INT
        );
        CREATE TABLE sprint_race_result (
            race_id INT, position_display_order INT, position_number INT,
            position_text TEXT, driver_number TEXT, driver_id TEXT,
            constructor_id TEXT, laps INT, time TEXT, time_millis INT,
            reason_retired TEXT, points REAL, qualification_position_number INT,
            grid_position_number INT, positions_gained INT
        );
        CREATE TABLE pit_stop (
            race_id INT, position_display_order INT, driver_id TEXT,
            constructor_id TEXT, stop INT, lap INT, time TEXT, time_millis INT
        );
        CREATE TABLE fastest_lap (
            race_id INT, position_display_order INT, position_number INT,
            driver_id TEXT, constructor_id TEXT, lap INT, time TEXT,
            time_millis INT, gap_millis INT
        );
        CREATE TABLE season_driver_standing (
            year INT, position_display_order INT, position_number INT,
            position_text TEXT, driver_id TEXT, points REAL, championship_won INT
        );
        CREATE TABLE season_constructor_standing (
            year INT, position_display_order INT, position_number INT,
            position_text TEXT, constructor_id TEXT, points REAL, championship_won INT
        );

        INSERT INTO country VALUES ('italy', 'IT', 'ITA', 'Italy', 'Italian', 'europe');
        INSERT INTO driver VALUES ('nino-farina', 'Nino Farina', 'Nino', 'Farina', 'Giuseppe Farina', 'FAR', NULL, 'male', '1906-10-30', '1966-06-30', 'Turin', 'italy', 'italy');
        INSERT INTO constructor VALUES ('alfa-romeo', 'Alfa Romeo', 'Alfa Romeo', 'italy');
        INSERT INTO constructor_chronology VALUES ('alfa-romeo', 1, 'alfa-romeo', 1950, 1951);
        INSERT INTO circuit VALUES ('silverstone', 'Silverstone', 'Silverstone Circuit', NULL, 'RACE', 'CLOCKWISE', 'Silverstone', 'italy', 52.0, -1.0, 4.6, 8);
        INSERT INTO season VALUES (1950);
        INSERT INTO grand_prix VALUES ('great-britain', 'British Grand Prix', 'British Grand Prix', 'British GP', 'GBR', 'italy');
        INSERT INTO race VALUES (1, 1950, 1, '1950-05-13', NULL, 'great-britain', '1950 British GP', 'TWO_SESSION', NULL, 'silverstone', 'RACE', 'CLOCKWISE', 4.6, 8, 70, 325.0, 70, 325.0);
        INSERT INTO race_result VALUES (1, 1, 1, '1', '2', 'nino-farina', 'alfa-romeo', 0, 70, '2:13:23.6', 8003600, NULL, NULL, NULL, 9.0, 1, 1, 1, 0, NULL, 1, 0, 1);
        INSERT INTO qualifying_result VALUES (1, 1, 1, '1', '2', 'nino-farina', 'alfa-romeo', '1:50.8', 110800, NULL, NULL, NULL, NULL, NULL, NULL, 0, 10);
        INSERT INTO season_driver_standing VALUES (1950, 1, 1, '1', 'nino-farina', 30.0, 1);
        INSERT INTO season_constructor_standing VALUES (1950, 1, 1, '1', 'alfa-romeo', 30.0, 1);
        """
    )
    conn.commit()
    conn.close()


def test_extract_tgz_and_zip(tmp_path: Path) -> None:
    src_db = tmp_path / "src.db"
    src_db.write_bytes(b"sqlite-dummy")

    tgz_path = tmp_path / "f1db-sqlite.tgz"
    with tarfile.open(tgz_path, "w:gz") as tf:
        info = tarfile.TarInfo("package/data/f1db.db")
        data = src_db.read_bytes()
        info.size = len(data)
        tf.addfile(info, io.BytesIO(data))

    out_tgz = extract_f1db_archive(tgz_path, tmp_path / "out1" / "f1db.db")
    assert out_tgz.read_bytes() == b"sqlite-dummy"

    zip_path = tmp_path / "f1db-sqlite.zip"
    with zipfile.ZipFile(zip_path, "w") as zf:
        zf.writestr("f1db.db", b"sqlite-zip-dummy")

    out_zip = extract_f1db_archive(zip_path, tmp_path / "out2" / "f1db.db")
    assert out_zip.read_bytes() == b"sqlite-zip-dummy"


def test_read_mini_f1db(tmp_path: Path) -> None:
    db_path = tmp_path / "mini.db"
    _create_mini_f1db(db_path)

    tables = read_f1db_tables(db_path)
    assert len(tables["drivers"]) == 1
    assert len(tables["races"]) == 1
    assert len(tables["race_results"]) == 1
    assert tables["race_results"][0][7] is False  # shared_car -> bool
    assert tables["season_driver_standings"][0][6] is True  # championship_won -> bool


def test_read_real_f1db_if_present() -> None:
    real_db = Path(__file__).resolve().parents[2] / "data" / "f1db" / "f1db.db"
    if not real_db.exists():
        return
    tables = read_f1db_tables(real_db)
    assert len(tables["races"]) > 1100
    assert len(tables["drivers"]) > 800
    assert len(tables["race_results"]) > 25000
    assert any(r[0] == 1950 for r in tables["seasons"])
