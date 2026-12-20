import {
  bigint,
  bigserial,
  boolean,
  date,
  doublePrecision,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const countries = pgTable("countries", {
  id: text("id").primaryKey(),
  alpha2Code: text("alpha2_code").notNull(),
  alpha3Code: text("alpha3_code").notNull(),
  name: text("name").notNull(),
  demonym: text("demonym"),
  continentId: text("continent_id").notNull(),
});

export const drivers = pgTable("drivers", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  fullName: text("full_name").notNull(),
  abbreviation: text("abbreviation").notNull(),
  permanentNumber: text("permanent_number"),
  gender: text("gender").notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  dateOfDeath: date("date_of_death"),
  placeOfBirth: text("place_of_birth").notNull(),
  countryOfBirthId: text("country_of_birth_id").notNull(),
  nationalityCountryId: text("nationality_country_id").notNull(),
});

export const constructors = pgTable("constructors", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  fullName: text("full_name").notNull(),
  countryId: text("country_id").notNull(),
});

export const constructorChronology = pgTable(
  "constructor_chronology",
  {
    constructorId: text("constructor_id").notNull(),
    positionDisplayOrder: integer("position_display_order").notNull(),
    otherConstructorId: text("other_constructor_id").notNull(),
    yearFrom: integer("year_from").notNull(),
    yearTo: integer("year_to"),
  },
  (t) => [primaryKey({ columns: [t.constructorId, t.positionDisplayOrder] })],
);

export const constructorLineages = pgTable("constructor_lineages", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  firstYear: integer("first_year"),
  lastYear: integer("last_year"),
});

export const constructorLineageMembers = pgTable(
  "constructor_lineage_members",
  {
    lineageId: text("lineage_id").notNull(),
    constructorId: text("constructor_id").notNull(),
    yearFrom: integer("year_from"),
    yearTo: integer("year_to"),
  },
  (t) => [primaryKey({ columns: [t.lineageId, t.constructorId] })],
);

export const circuits = pgTable("circuits", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  fullName: text("full_name").notNull(),
  previousNames: text("previous_names"),
  type: text("type").notNull(),
  direction: text("direction").notNull(),
  placeName: text("place_name").notNull(),
  countryId: text("country_id").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  lengthKm: doublePrecision("length_km").notNull(),
  turns: integer("turns").notNull(),
});

export const seasons = pgTable("seasons", {
  year: integer("year").primaryKey(),
});

export const grandPrix = pgTable("grand_prix", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  fullName: text("full_name").notNull(),
  shortName: text("short_name").notNull(),
  abbreviation: text("abbreviation").notNull(),
  countryId: text("country_id"),
});

export const races = pgTable("races", {
  id: integer("id").primaryKey(),
  year: integer("year").notNull(),
  round: integer("round").notNull(),
  date: date("date").notNull(),
  time: text("time"),
  grandPrixId: text("grand_prix_id").notNull(),
  officialName: text("official_name").notNull(),
  qualifyingFormat: text("qualifying_format").notNull(),
  sprintQualifyingFormat: text("sprint_qualifying_format"),
  circuitId: text("circuit_id").notNull(),
  circuitType: text("circuit_type").notNull(),
  direction: text("direction").notNull(),
  courseLengthKm: doublePrecision("course_length_km").notNull(),
  turns: integer("turns").notNull(),
  laps: integer("laps").notNull(),
  distanceKm: doublePrecision("distance_km").notNull(),
  scheduledLaps: integer("scheduled_laps"),
  scheduledDistanceKm: doublePrecision("scheduled_distance_km"),
});

export const raceResults = pgTable("race_results", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  raceId: integer("race_id").notNull(),
  positionDisplayOrder: integer("position_display_order").notNull(),
  positionNumber: integer("position_number"),
  positionText: text("position_text").notNull(),
  driverNumber: text("driver_number").notNull(),
  driverId: text("driver_id").notNull(),
  constructorId: text("constructor_id").notNull(),
  sharedCar: boolean("shared_car").notNull(),
  laps: integer("laps"),
  timeText: text("time_text"),
  timeMillis: integer("time_millis"),
  gapText: text("gap_text"),
  gapMillis: integer("gap_millis"),
  reasonRetired: text("reason_retired"),
  points: numeric("points", { precision: 6, scale: 2 }),
  polePosition: boolean("pole_position"),
  qualificationPositionNumber: integer("qualification_position_number"),
  gridPositionNumber: integer("grid_position_number"),
  positionsGained: integer("positions_gained"),
  pitStops: integer("pit_stops"),
  fastestLap: boolean("fastest_lap"),
  driverOfTheDay: boolean("driver_of_the_day"),
  grandSlam: boolean("grand_slam"),
});

export const qualifyingResults = pgTable("qualifying_results", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  raceId: integer("race_id").notNull(),
  sessionType: text("session_type").notNull(),
  positionDisplayOrder: integer("position_display_order").notNull(),
  positionNumber: integer("position_number"),
  positionText: text("position_text").notNull(),
  driverNumber: text("driver_number").notNull(),
  driverId: text("driver_id").notNull(),
  constructorId: text("constructor_id").notNull(),
  timeText: text("time_text"),
  timeMillis: integer("time_millis"),
  q1Text: text("q1_text"),
  q1Millis: integer("q1_millis"),
  q2Text: text("q2_text"),
  q2Millis: integer("q2_millis"),
  q3Text: text("q3_text"),
  q3Millis: integer("q3_millis"),
  gapMillis: integer("gap_millis"),
  laps: integer("laps"),
});

export const sprintResults = pgTable("sprint_results", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  raceId: integer("race_id").notNull(),
  positionDisplayOrder: integer("position_display_order").notNull(),
  positionNumber: integer("position_number"),
  positionText: text("position_text").notNull(),
  driverNumber: text("driver_number").notNull(),
  driverId: text("driver_id").notNull(),
  constructorId: text("constructor_id").notNull(),
  laps: integer("laps"),
  timeText: text("time_text"),
  timeMillis: integer("time_millis"),
  reasonRetired: text("reason_retired"),
  points: numeric("points", { precision: 6, scale: 2 }),
  qualificationPositionNumber: integer("qualification_position_number"),
  gridPositionNumber: integer("grid_position_number"),
  positionsGained: integer("positions_gained"),
});

export const pitStops = pgTable("pit_stops", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  raceId: integer("race_id").notNull(),
  positionDisplayOrder: integer("position_display_order").notNull(),
  driverId: text("driver_id").notNull(),
  constructorId: text("constructor_id").notNull(),
  stop: integer("stop").notNull(),
  lap: integer("lap").notNull(),
  timeText: text("time_text"),
  timeMillis: integer("time_millis"),
});

export const fastestLaps = pgTable("fastest_laps", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  raceId: integer("race_id").notNull(),
  positionDisplayOrder: integer("position_display_order").notNull(),
  positionNumber: integer("position_number"),
  driverId: text("driver_id").notNull(),
  constructorId: text("constructor_id").notNull(),
  lap: integer("lap"),
  timeText: text("time_text"),
  timeMillis: integer("time_millis"),
  gapMillis: integer("gap_millis"),
});

export const seasonDriverStandings = pgTable(
  "season_driver_standings",
  {
    year: integer("year").notNull(),
    positionDisplayOrder: integer("position_display_order").notNull(),
    positionNumber: integer("position_number"),
    positionText: text("position_text").notNull(),
    driverId: text("driver_id").notNull(),
    points: numeric("points", { precision: 8, scale: 2 }).notNull(),
    championshipWon: boolean("championship_won").notNull(),
  },
  (t) => [primaryKey({ columns: [t.year, t.positionDisplayOrder] })],
);

export const seasonConstructorStandings = pgTable(
  "season_constructor_standings",
  {
    year: integer("year").notNull(),
    positionDisplayOrder: integer("position_display_order").notNull(),
    positionNumber: integer("position_number"),
    positionText: text("position_text").notNull(),
    constructorId: text("constructor_id").notNull(),
    points: numeric("points", { precision: 8, scale: 2 }).notNull(),
    championshipWon: boolean("championship_won").notNull(),
  },
  (t) => [primaryKey({ columns: [t.year, t.positionDisplayOrder] })],
);

// Modern analytics tables (Milestone 3)

export const laps = pgTable(
  "laps",
  {
    raceId: integer("race_id").notNull(),
    sessionType: text("session_type").notNull(),
    driverId: text("driver_id").notNull(),
    lapNumber: integer("lap_number").notNull(),
    lapTimeMillis: integer("lap_time_millis"),
    sector1Millis: integer("sector1_millis"),
    sector2Millis: integer("sector2_millis"),
    sector3Millis: integer("sector3_millis"),
    compound: text("compound"),
    tyreLife: integer("tyre_life"),
    stintNumber: integer("stint_number"),
    trackStatus: text("track_status"),
    isPitInLap: boolean("is_pit_in_lap").notNull(),
    isPitOutLap: boolean("is_pit_out_lap").notNull(),
    isQuickLap: boolean("is_quick_lap").notNull(),
    positionAtLap: integer("position_at_lap"),
  },
  (t) => [
    primaryKey({ columns: [t.raceId, t.sessionType, t.driverId, t.lapNumber] }),
  ],
);

export const stints = pgTable(
  "stints",
  {
    raceId: integer("race_id").notNull(),
    sessionType: text("session_type").notNull(),
    driverId: text("driver_id").notNull(),
    stintNumber: integer("stint_number").notNull(),
    compound: text("compound"),
    startLap: integer("start_lap").notNull(),
    endLap: integer("end_lap").notNull(),
    lapsCount: integer("laps_count").notNull(),
    tyreAgeAtStart: integer("tyre_age_at_start"),
    cleanAirAvgMillis: doublePrecision("clean_air_avg_millis"),
    degSlopeMillisPerLap: doublePrecision("deg_slope_millis_per_lap"),
  },
  (t) => [
    primaryKey({
      columns: [t.raceId, t.sessionType, t.driverId, t.stintNumber],
    }),
  ],
);

export const sessionWeather = pgTable(
  "session_weather",
  {
    raceId: integer("race_id").notNull(),
    sessionType: text("session_type").notNull(),
    airTempAvg: doublePrecision("air_temp_avg"),
    trackTempAvg: doublePrecision("track_temp_avg"),
    humidityAvg: doublePrecision("humidity_avg"),
    windSpeedAvg: doublePrecision("wind_speed_avg"),
    rainfall: boolean("rainfall").notNull(),
  },
  (t) => [primaryKey({ columns: [t.raceId, t.sessionType] })],
);

export const telemetryAssets = pgTable("telemetry_assets", {
  id: bigint("id", { mode: "number" }).primaryKey(),
  raceId: integer("race_id").notNull(),
  sessionType: text("session_type").notNull(),
  driverId: text("driver_id"),
  lapNumber: integer("lap_number"),
  assetType: text("asset_type").notNull(),
  storageKey: text("storage_key").notNull().unique(),
  byteSize: integer("byte_size"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

// Precomputed rollup tables

export const driverCareerStats = pgTable("driver_career_stats", {
  driverId: text("driver_id").primaryKey(),
  firstYear: integer("first_year"),
  lastYear: integer("last_year"),
  seasonsCount: integer("seasons_count").notNull(),
  championships: integer("championships").notNull(),
  raceEntries: integer("race_entries").notNull(),
  raceStarts: integer("race_starts").notNull(),
  wins: integer("wins").notNull(),
  podiums: integer("podiums").notNull(),
  poles: integer("poles").notNull(),
  fastestLaps: integer("fastest_laps").notNull(),
  points: numeric("points", { precision: 10, scale: 2 }).notNull(),
  frontRowStarts: integer("front_row_starts").notNull(),
  dnfs: integer("dnfs").notNull(),
  grandSlams: integer("grand_slams").notNull(),
  sprintWins: integer("sprint_wins").notNull(),
  sprintPodiums: integer("sprint_podiums").notNull(),
  bestFinish: integer("best_finish"),
  bestGrid: integer("best_grid"),
  avgFinish: numeric("avg_finish", { precision: 6, scale: 2 }),
  avgGrid: numeric("avg_grid", { precision: 6, scale: 2 }),
  winPct: numeric("win_pct", { precision: 6, scale: 2 }),
  podiumPct: numeric("podium_pct", { precision: 6, scale: 2 }),
  pointsPerStart: numeric("points_per_start", { precision: 6, scale: 2 }),
  dnfPct: numeric("dnf_pct", { precision: 6, scale: 2 }),
});

export const driverSeasonStats = pgTable(
  "driver_season_stats",
  {
    year: integer("year").notNull(),
    driverId: text("driver_id").notNull(),
    constructorIds: text("constructor_ids").array().notNull(),
    championshipPosition: integer("championship_position"),
    raceStarts: integer("race_starts").notNull(),
    wins: integer("wins").notNull(),
    podiums: integer("podiums").notNull(),
    poles: integer("poles").notNull(),
    fastestLaps: integer("fastest_laps").notNull(),
    points: numeric("points", { precision: 8, scale: 2 }).notNull(),
    dnfs: integer("dnfs").notNull(),
    avgFinish: numeric("avg_finish", { precision: 6, scale: 2 }),
    avgGrid: numeric("avg_grid", { precision: 6, scale: 2 }),
    bestFinish: integer("best_finish"),
  },
  (t) => [primaryKey({ columns: [t.year, t.driverId] })],
);

export const constructorCareerStats = pgTable("constructor_career_stats", {
  constructorId: text("constructor_id").primaryKey(),
  firstYear: integer("first_year"),
  lastYear: integer("last_year"),
  seasonsCount: integer("seasons_count").notNull(),
  constructorsChampionships: integer("constructors_championships").notNull(),
  driversChampionships: integer("drivers_championships").notNull(),
  raceStarts: integer("race_starts").notNull(),
  wins: integer("wins").notNull(),
  podiums: integer("podiums").notNull(),
  poles: integer("poles").notNull(),
  fastestLaps: integer("fastest_laps").notNull(),
  oneTwoFinishes: integer("one_two_finishes").notNull(),
  points: numeric("points", { precision: 10, scale: 2 }).notNull(),
  winPct: numeric("win_pct", { precision: 6, scale: 2 }),
});

export const teammateH2h = pgTable(
  "teammate_h2h",
  {
    year: integer("year").notNull(),
    constructorId: text("constructor_id").notNull(),
    driverAId: text("driver_a_id").notNull(),
    driverBId: text("driver_b_id").notNull(),
    sharedRaces: integer("shared_races").notNull(),
    raceWinsA: integer("race_wins_a").notNull(),
    raceWinsB: integer("race_wins_b").notNull(),
    raceBothFinished: integer("race_both_finished").notNull(),
    qualiSessions: integer("quali_sessions").notNull(),
    qualiWinsA: integer("quali_wins_a").notNull(),
    qualiWinsB: integer("quali_wins_b").notNull(),
    medianQualiGapPct: numeric("median_quali_gap_pct", { precision: 6, scale: 3 }),
    pointsA: numeric("points_a", { precision: 8, scale: 2 }).notNull(),
    pointsB: numeric("points_b", { precision: 8, scale: 2 }).notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.year, t.constructorId, t.driverAId, t.driverBId],
    }),
  ],
);

export const circuitRecords = pgTable("circuit_records", {
  circuitId: text("circuit_id").primaryKey(),
  racesHeld: integer("races_held").notNull(),
  firstYear: integer("first_year"),
  lastYear: integer("last_year"),
  mostWinsDriverId: text("most_wins_driver_id"),
  mostWinsCount: integer("most_wins_count").notNull(),
  mostPolesDriverId: text("most_poles_driver_id"),
  mostPolesCount: integer("most_poles_count").notNull(),
  mostWinsConstructorId: text("most_wins_constructor_id"),
  mostWinsConstructorCount: integer("most_wins_constructor_count").notNull(),
  lapRecordDriverId: text("lap_record_driver_id"),
  lapRecordMillis: integer("lap_record_millis"),
  lapRecordText: text("lap_record_text"),
  lapRecordYear: integer("lap_record_year"),
});
