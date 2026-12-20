# F1 Reference & Telemetry Platform

A Basketball-Reference-style Formula 1 statistics website (1950–present) paired with modern 2018+ interactive pace and telemetry analysis.

See [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) for the full 4-milestone roadmap.

---

## Milestone 1: Quickstart (Database + ETL)

### 1. Configure Environment

```bash
cp .env.example .env
```

### 2. Start Local PostgreSQL

**Option A — Docker:**

```bash
docker compose up -d
```

**Option B — Native PostgreSQL (Arch Linux):**

```bash
sudo pacman -S postgresql
sudo -iu postgres initdb -D /var/lib/postgres/data
sudo systemctl enable --now postgresql
sudo -iu postgres psql -c "CREATE USER f1 WITH PASSWORD 'f1';"
sudo -iu postgres psql -c "CREATE DATABASE f1ref OWNER f1;"
```

### 3. Install ETL & Load Historical Data (1950–present)

```bash
.venv/bin/pip install -e "./etl[dev]"
.venv/bin/f1-etl sync-all
.venv/bin/f1-etl verify
```

### 4. Run Tests

```bash
.venv/bin/pytest -v etl/tests
```
