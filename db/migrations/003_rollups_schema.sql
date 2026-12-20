-- 003_rollups_schema.sql
-- Precomputed Basketball-Reference-style rollup tables refreshed by ETL.

CREATE TABLE IF NOT EXISTS driver_career_stats (
    driver_id TEXT PRIMARY KEY REFERENCES drivers(id),
    first_year INT,
    last_year INT,
    seasons_count INT NOT NULL DEFAULT 0,
    championships INT NOT NULL DEFAULT 0,
    race_entries INT NOT NULL DEFAULT 0,
    race_starts INT NOT NULL DEFAULT 0,
    wins INT NOT NULL DEFAULT 0,
    podiums INT NOT NULL DEFAULT 0,
    poles INT NOT NULL DEFAULT 0,
    fastest_laps INT NOT NULL DEFAULT 0,
    points NUMERIC(10, 2) NOT NULL DEFAULT 0,
    front_row_starts INT NOT NULL DEFAULT 0,
    dnfs INT NOT NULL DEFAULT 0,
    grand_slams INT NOT NULL DEFAULT 0,
    sprint_wins INT NOT NULL DEFAULT 0,
    sprint_podiums INT NOT NULL DEFAULT 0,
    best_finish INT,
    best_grid INT,
    avg_finish NUMERIC(6, 2),
    avg_grid NUMERIC(6, 2),
    win_pct NUMERIC(6, 2),
    podium_pct NUMERIC(6, 2),
    points_per_start NUMERIC(6, 2),
    dnf_pct NUMERIC(6, 2)
);

CREATE TABLE IF NOT EXISTS driver_season_stats (
    year INT NOT NULL REFERENCES seasons(year),
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    constructor_ids TEXT[] NOT NULL DEFAULT '{}',
    championship_position INT,
    race_starts INT NOT NULL DEFAULT 0,
    wins INT NOT NULL DEFAULT 0,
    podiums INT NOT NULL DEFAULT 0,
    poles INT NOT NULL DEFAULT 0,
    fastest_laps INT NOT NULL DEFAULT 0,
    points NUMERIC(8, 2) NOT NULL DEFAULT 0,
    dnfs INT NOT NULL DEFAULT 0,
    avg_finish NUMERIC(6, 2),
    avg_grid NUMERIC(6, 2),
    best_finish INT,
    PRIMARY KEY (year, driver_id)
);

CREATE TABLE IF NOT EXISTS constructor_career_stats (
    constructor_id TEXT PRIMARY KEY REFERENCES constructors(id),
    first_year INT,
    last_year INT,
    seasons_count INT NOT NULL DEFAULT 0,
    constructors_championships INT NOT NULL DEFAULT 0,
    drivers_championships INT NOT NULL DEFAULT 0,
    race_starts INT NOT NULL DEFAULT 0,
    wins INT NOT NULL DEFAULT 0,
    podiums INT NOT NULL DEFAULT 0,
    poles INT NOT NULL DEFAULT 0,
    fastest_laps INT NOT NULL DEFAULT 0,
    one_two_finishes INT NOT NULL DEFAULT 0,
    points NUMERIC(10, 2) NOT NULL DEFAULT 0,
    win_pct NUMERIC(6, 2)
);

CREATE TABLE IF NOT EXISTS teammate_h2h (
    year INT NOT NULL REFERENCES seasons(year),
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    driver_a_id TEXT NOT NULL REFERENCES drivers(id),
    driver_b_id TEXT NOT NULL REFERENCES drivers(id),
    shared_races INT NOT NULL DEFAULT 0,
    race_wins_a INT NOT NULL DEFAULT 0,
    race_wins_b INT NOT NULL DEFAULT 0,
    race_both_finished INT NOT NULL DEFAULT 0,
    quali_sessions INT NOT NULL DEFAULT 0,
    quali_wins_a INT NOT NULL DEFAULT 0,
    quali_wins_b INT NOT NULL DEFAULT 0,
    median_quali_gap_pct NUMERIC(6, 3),
    points_a NUMERIC(8, 2) NOT NULL DEFAULT 0,
    points_b NUMERIC(8, 2) NOT NULL DEFAULT 0,
    CHECK (driver_a_id < driver_b_id),
    PRIMARY KEY (year, constructor_id, driver_a_id, driver_b_id)
);

CREATE TABLE IF NOT EXISTS circuit_records (
    circuit_id TEXT PRIMARY KEY REFERENCES circuits(id),
    races_held INT NOT NULL DEFAULT 0,
    first_year INT,
    last_year INT,
    most_wins_driver_id TEXT REFERENCES drivers(id),
    most_wins_count INT NOT NULL DEFAULT 0,
    most_poles_driver_id TEXT REFERENCES drivers(id),
    most_poles_count INT NOT NULL DEFAULT 0,
    most_wins_constructor_id TEXT REFERENCES constructors(id),
    most_wins_constructor_count INT NOT NULL DEFAULT 0,
    lap_record_driver_id TEXT REFERENCES drivers(id),
    lap_record_millis INT,
    lap_record_text TEXT,
    lap_record_year INT
);

CREATE INDEX IF NOT EXISTS idx_driver_season_stats_driver ON driver_season_stats(driver_id);
CREATE INDEX IF NOT EXISTS idx_teammate_h2h_drivers ON teammate_h2h(driver_a_id, driver_b_id);
