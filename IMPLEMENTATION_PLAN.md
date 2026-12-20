# F1 Reference & Telemetry Platform — Implementation Plan

## Architecture Overview

A Basketball-Reference-style Formula 1 statistics site paired with modern 2018+ interactive pace and telemetry analysis.

- **Data Sources:**
  - **F1DB** (1950–present): Historical backbone (drivers, constructors, lineages, circuits, seasons, race results, qualifying, sprints, pit stops, fastest laps, standings).
  - **FastF1** (2018–present): Session lap times, tyre stints, weather, and high-frequency car telemetry.
- **ETL & Analytics (`etl/`):** Python 3.11+ (`psycopg`, `click`, `fastf1`, `polars`) running offline/on-schedule.
- **Storage:**
  - **PostgreSQL 16** (`db/migrations/`): Normalized relational stats, 2018+ lap/stint summaries, and precomputed Reference rollups (`driver_career_stats`, `driver_season_stats`, `constructor_career_stats`, `teammate_h2h`, `circuit_records`).
  - **Cloudflare R2** (local `data/telemetry/` in dev): 10m distance-resampled columnar JSON lap traces and session Parquet files.
- **Web App (`web/`):** Next.js (App Router, TypeScript) + Drizzle ORM + Tailwind CSS + TanStack Table + Apache ECharts, using ISR for instant page loads and SEO.
- **Automation (`.github/workflows/`):** Post-session ETL sync + on-demand Next.js ISR revalidation.

---

## Milestones

### Milestone 1: Foundation (Current)
- PostgreSQL setup (`docker-compose.yml` + native Postgres support) and `.env.example`.
- Idempotent SQL migrations:
  - `001_core_schema.sql`: Core entities, constructor chronology/lineages, historical results, qualifying, sprints, pit stops, fastest laps, standings, and `etl_runs` audit log.
  - `002_modern_analytics_schema.sql`: `laps`, `stints`, `session_weather`, `telemetry_assets` for Milestone 3.
  - `003_rollups_schema.sql`: `driver_career_stats`, `driver_season_stats`, `constructor_career_stats`, `teammate_h2h`, `circuit_records`.
- Python `f1-etl` package (`etl/`):
  - F1DB release downloader & SQLite reader.
  - Non-destructive Postgres sync (upserting core entities/races so Milestone 3 FKs are preserved).
  - Constructor lineage connected-components resolver.
  - Teammate head-to-head calculator (qualifying H2H using qualifying sessions rather than grid, median qualifying gap %, race H2H).
  - Precomputed rollup builder and database verification suite.
- Unit & integration tests (`etl/tests/`).

### Milestone 2: Core Reference Web App
- Scaffold Next.js (App Router, TypeScript) + Drizzle ORM + Tailwind CSS + TanStack Table.
- Global search across drivers, constructors, circuits, and Grands Prix.
- Reference-style pages with sortable tables and ISR:
  - `/drivers/[slug]` (career totals, season-by-season splits, teammate H2H)
  - `/constructors/[slug]` (individual constructor + full team lineage toggle)
  - `/seasons/[year]` (driver & constructor standings, race calendar)
  - `/races/[year]/[round]` (full box score: race, qualifying, sprint, pit stops, fastest laps)
  - `/circuits/[slug]` (track metadata, circuit records, race history)

### Milestone 3: FastF1 Analytics & Telemetry
- Extend `f1-etl` with FastF1 ingestion for 2018+ sessions (`laps`, `stints`, `session_weather`).
- Compute clean-air race pace, tyre degradation slopes, and qualifying sector comparisons.
- Resample car telemetry onto a uniform 10m distance grid and export compact columnar JSON + circuit track maps (`telemetry_assets`).
- Add Race Strategy Gantt, Lap Pace scatter/box plots, and synchronized multi-driver Telemetry Overlay tabs to `/races/[year]/[round]` and `/compare`.

### Milestone 4: Stathead Explorer & Automation
- Custom multi-filter "Stathead-style" query explorer (`/explorer`) backed by indexed Postgres queries.
- GitHub Actions workflow to run post-session ETL after Quali/Sprint/Race and trigger on-demand ISR cache revalidation.
