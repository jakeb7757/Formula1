# F1 Reference & Telemetry Platform

A Basketball-Reference-style Formula 1 statistics website (1950–present) paired with modern 2018+ interactive pace and telemetry analysis.

See [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) for the full 4-milestone roadmap.

---

## Milestone 1: Database + ETL Quickstart

### 1. Configure Environment & Start Local PostgreSQL

```bash
cp .env.example .env
docker compose up -d
```

*(Native Arch Linux PostgreSQL also works: install `postgresql`, run `initdb`, create user `f1` with password `f1`, and create database `f1ref` owned by `f1`.)*

### 2. Install ETL & Load Historical Data (1950–present)

```bash
.venv/bin/pip install -e "./etl[dev]"
.venv/bin/f1-etl sync-all
.venv/bin/f1-etl verify
.venv/bin/pytest -v etl/tests
```

---

## Milestone 2: Core Reference Web App (`web/`)

### 1. Install & Run Development Server

```bash
cd web
cp .env.local.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

### 2. Typecheck, Test & Production Build

```bash
npm --prefix web run typecheck
npm --prefix web run test
npm --prefix web run build
```

---

## Milestone 3: FastF1 Analytics & Telemetry (`2018+`)

### 1. Install FastF1 Extra & Authenticate F1TV (if prompted)

```bash
.venv/bin/pip install -e "./etl[dev,fastf1]"
.venv/bin/python -m fastf1 auth f1tv --authenticate
```

### 2. Ingest a Grand Prix (Qualifying & Race)

```bash
.venv/bin/f1-etl sync-session 2024 12 --sessions Q,R
```

### 3. Batch-Sync a Season

```bash
.venv/bin/f1-etl sync-season-fastf1 2024 --sessions Q,R
```
