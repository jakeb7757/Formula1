-- 001_core_schema.sql
-- Core F1 Reference schema (1950-present, sourced from F1DB).

CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS etl_runs (
    id BIGSERIAL PRIMARY KEY,
    source TEXT NOT NULL,
    source_version TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ,
    status TEXT NOT NULL,
    row_counts JSONB,
    notes TEXT
);

-- Core reference entities

CREATE TABLE IF NOT EXISTS countries (
    id TEXT PRIMARY KEY,
    alpha2_code TEXT NOT NULL,
    alpha3_code TEXT NOT NULL,
    name TEXT NOT NULL,
    demonym TEXT,
    continent_id TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS drivers (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    full_name TEXT NOT NULL,
    abbreviation TEXT NOT NULL,
    permanent_number TEXT,
    gender TEXT NOT NULL,
    date_of_birth DATE NOT NULL,
    date_of_death DATE,
    place_of_birth TEXT NOT NULL,
    country_of_birth_id TEXT NOT NULL REFERENCES countries(id),
    nationality_country_id TEXT NOT NULL REFERENCES countries(id)
);

CREATE TABLE IF NOT EXISTS constructors (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    full_name TEXT NOT NULL,
    country_id TEXT NOT NULL REFERENCES countries(id)
);

CREATE TABLE IF NOT EXISTS constructor_chronology (
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    position_display_order INT NOT NULL,
    other_constructor_id TEXT NOT NULL REFERENCES constructors(id),
    year_from INT NOT NULL,
    year_to INT,
    PRIMARY KEY (constructor_id, position_display_order)
);

CREATE TABLE IF NOT EXISTS constructor_lineages (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    first_year INT,
    last_year INT
);

CREATE TABLE IF NOT EXISTS constructor_lineage_members (
    lineage_id TEXT NOT NULL REFERENCES constructor_lineages(id) ON DELETE CASCADE,
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    year_from INT,
    year_to INT,
    PRIMARY KEY (lineage_id, constructor_id)
);

CREATE TABLE IF NOT EXISTS circuits (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    full_name TEXT NOT NULL,
    previous_names TEXT,
    type TEXT NOT NULL,
    direction TEXT NOT NULL,
    place_name TEXT NOT NULL,
    country_id TEXT NOT NULL REFERENCES countries(id),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    length_km DOUBLE PRECISION NOT NULL,
    turns INT NOT NULL
);

CREATE TABLE IF NOT EXISTS seasons (
    year INT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS grand_prix (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    full_name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    abbreviation TEXT NOT NULL,
    country_id TEXT REFERENCES countries(id)
);

CREATE TABLE IF NOT EXISTS races (
    id INT PRIMARY KEY,
    year INT NOT NULL REFERENCES seasons(year),
    round INT NOT NULL,
    date DATE NOT NULL,
    time TEXT,
    grand_prix_id TEXT NOT NULL REFERENCES grand_prix(id),
    official_name TEXT NOT NULL,
    qualifying_format TEXT NOT NULL,
    sprint_qualifying_format TEXT,
    circuit_id TEXT NOT NULL REFERENCES circuits(id),
    circuit_type TEXT NOT NULL,
    direction TEXT NOT NULL,
    course_length_km DOUBLE PRECISION NOT NULL,
    turns INT NOT NULL,
    laps INT NOT NULL,
    distance_km DOUBLE PRECISION NOT NULL,
    scheduled_laps INT,
    scheduled_distance_km DOUBLE PRECISION,
    UNIQUE (year, round)
);

-- Historical session and result tables

CREATE TABLE IF NOT EXISTS race_results (
    id BIGSERIAL PRIMARY KEY,
    race_id INT NOT NULL REFERENCES races(id),
    position_display_order INT NOT NULL,
    position_number INT,
    position_text TEXT NOT NULL,
    driver_number TEXT NOT NULL,
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    shared_car BOOLEAN NOT NULL DEFAULT FALSE,
    laps INT,
    time_text TEXT,
    time_millis INT,
    gap_text TEXT,
    gap_millis INT,
    reason_retired TEXT,
    points NUMERIC(6, 2),
    pole_position BOOLEAN,
    qualification_position_number INT,
    grid_position_number INT,
    positions_gained INT,
    pit_stops INT,
    fastest_lap BOOLEAN,
    driver_of_the_day BOOLEAN,
    grand_slam BOOLEAN,
    UNIQUE (race_id, position_display_order)
);

CREATE TABLE IF NOT EXISTS qualifying_results (
    id BIGSERIAL PRIMARY KEY,
    race_id INT NOT NULL REFERENCES races(id),
    session_type TEXT NOT NULL CHECK (session_type IN ('qualifying', 'sprint_qualifying')),
    position_display_order INT NOT NULL,
    position_number INT,
    position_text TEXT NOT NULL,
    driver_number TEXT NOT NULL,
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    time_text TEXT,
    time_millis INT,
    q1_text TEXT,
    q1_millis INT,
    q2_text TEXT,
    q2_millis INT,
    q3_text TEXT,
    q3_millis INT,
    gap_millis INT,
    laps INT,
    UNIQUE (race_id, session_type, position_display_order)
);

CREATE TABLE IF NOT EXISTS sprint_results (
    id BIGSERIAL PRIMARY KEY,
    race_id INT NOT NULL REFERENCES races(id),
    position_display_order INT NOT NULL,
    position_number INT,
    position_text TEXT NOT NULL,
    driver_number TEXT NOT NULL,
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    laps INT,
    time_text TEXT,
    time_millis INT,
    reason_retired TEXT,
    points NUMERIC(6, 2),
    qualification_position_number INT,
    grid_position_number INT,
    positions_gained INT,
    UNIQUE (race_id, position_display_order)
);

CREATE TABLE IF NOT EXISTS pit_stops (
    id BIGSERIAL PRIMARY KEY,
    race_id INT NOT NULL REFERENCES races(id),
    position_display_order INT NOT NULL,
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    stop INT NOT NULL,
    lap INT NOT NULL,
    time_text TEXT,
    time_millis INT,
    UNIQUE (race_id, position_display_order)
);

CREATE TABLE IF NOT EXISTS fastest_laps (
    id BIGSERIAL PRIMARY KEY,
    race_id INT NOT NULL REFERENCES races(id),
    position_display_order INT NOT NULL,
    position_number INT,
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    lap INT,
    time_text TEXT,
    time_millis INT,
    gap_millis INT,
    UNIQUE (race_id, position_display_order)
);

CREATE TABLE IF NOT EXISTS season_driver_standings (
    year INT NOT NULL REFERENCES seasons(year),
    position_display_order INT NOT NULL,
    position_number INT,
    position_text TEXT NOT NULL,
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    points NUMERIC(8, 2) NOT NULL,
    championship_won BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (year, position_display_order)
);

CREATE TABLE IF NOT EXISTS season_constructor_standings (
    year INT NOT NULL REFERENCES seasons(year),
    position_display_order INT NOT NULL,
    position_number INT,
    position_text TEXT NOT NULL,
    constructor_id TEXT NOT NULL REFERENCES constructors(id),
    points NUMERIC(8, 2) NOT NULL,
    championship_won BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (year, position_display_order)
);

-- Lookup & join indexes

CREATE INDEX IF NOT EXISTS idx_races_year_round ON races(year, round);
CREATE INDEX IF NOT EXISTS idx_races_circuit_id ON races(circuit_id);
CREATE INDEX IF NOT EXISTS idx_races_grand_prix_id ON races(grand_prix_id);

CREATE INDEX IF NOT EXISTS idx_race_results_driver_id ON race_results(driver_id);
CREATE INDEX IF NOT EXISTS idx_race_results_constructor_id ON race_results(constructor_id);
CREATE INDEX IF NOT EXISTS idx_race_results_race_driver ON race_results(race_id, driver_id);

CREATE INDEX IF NOT EXISTS idx_qualifying_results_driver_id ON qualifying_results(driver_id);
CREATE INDEX IF NOT EXISTS idx_qualifying_results_constructor_id ON qualifying_results(constructor_id);
CREATE INDEX IF NOT EXISTS idx_qualifying_results_race_session ON qualifying_results(race_id, session_type);

CREATE INDEX IF NOT EXISTS idx_sprint_results_driver_id ON sprint_results(driver_id);
CREATE INDEX IF NOT EXISTS idx_sprint_results_constructor_id ON sprint_results(constructor_id);

CREATE INDEX IF NOT EXISTS idx_pit_stops_race_driver ON pit_stops(race_id, driver_id);
CREATE INDEX IF NOT EXISTS idx_fastest_laps_race_driver ON fastest_laps(race_id, driver_id);

CREATE INDEX IF NOT EXISTS idx_season_driver_standings_driver ON season_driver_standings(driver_id);
CREATE INDEX IF NOT EXISTS idx_season_constructor_standings_constructor ON season_constructor_standings(constructor_id);
CREATE INDEX IF NOT EXISTS idx_lineage_members_constructor ON constructor_lineage_members(constructor_id);
