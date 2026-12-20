-- 002_modern_analytics_schema.sql
-- Modern 2018+ session analytics & telemetry index tables (populated in Milestone 3 via FastF1).

CREATE TABLE IF NOT EXISTS laps (
    race_id INT NOT NULL REFERENCES races(id) ON DELETE CASCADE,
    session_type TEXT NOT NULL CHECK (session_type IN ('R', 'Q', 'S', 'SQ')),
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    lap_number INT NOT NULL,
    lap_time_millis INT,
    sector1_millis INT,
    sector2_millis INT,
    sector3_millis INT,
    compound TEXT,
    tyre_life INT,
    stint_number INT,
    track_status TEXT,
    is_pit_in_lap BOOLEAN NOT NULL DEFAULT FALSE,
    is_pit_out_lap BOOLEAN NOT NULL DEFAULT FALSE,
    is_quick_lap BOOLEAN NOT NULL DEFAULT FALSE,
    position_at_lap INT,
    PRIMARY KEY (race_id, session_type, driver_id, lap_number)
);

CREATE TABLE IF NOT EXISTS stints (
    race_id INT NOT NULL REFERENCES races(id) ON DELETE CASCADE,
    session_type TEXT NOT NULL CHECK (session_type IN ('R', 'S')),
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    stint_number INT NOT NULL,
    compound TEXT,
    start_lap INT NOT NULL,
    end_lap INT NOT NULL,
    laps_count INT NOT NULL,
    tyre_age_at_start INT,
    clean_air_avg_millis DOUBLE PRECISION,
    deg_slope_millis_per_lap DOUBLE PRECISION,
    PRIMARY KEY (race_id, session_type, driver_id, stint_number)
);

CREATE TABLE IF NOT EXISTS session_weather (
    race_id INT NOT NULL REFERENCES races(id) ON DELETE CASCADE,
    session_type TEXT NOT NULL CHECK (session_type IN ('R', 'Q', 'S', 'SQ')),
    air_temp_avg DOUBLE PRECISION,
    track_temp_avg DOUBLE PRECISION,
    humidity_avg DOUBLE PRECISION,
    wind_speed_avg DOUBLE PRECISION,
    rainfall BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (race_id, session_type)
);

CREATE TABLE IF NOT EXISTS telemetry_assets (
    id BIGSERIAL PRIMARY KEY,
    race_id INT NOT NULL REFERENCES races(id) ON DELETE CASCADE,
    session_type TEXT NOT NULL CHECK (session_type IN ('R', 'Q', 'S', 'SQ', 'TRACK_MAP')),
    driver_id TEXT REFERENCES drivers(id),
    lap_number INT,
    asset_type TEXT NOT NULL CHECK (asset_type IN ('lap_trace', 'track_map', 'session_parquet')),
    storage_key TEXT NOT NULL UNIQUE,
    byte_size INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_laps_race_driver ON laps(race_id, driver_id);
CREATE INDEX IF NOT EXISTS idx_stints_race_driver ON stints(race_id, driver_id);
CREATE INDEX IF NOT EXISTS idx_telemetry_assets_lookup ON telemetry_assets(race_id, session_type, driver_id);
