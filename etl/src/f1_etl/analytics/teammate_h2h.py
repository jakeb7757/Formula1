"""Teammate head-to-head computation for race and qualifying sessions."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from decimal import Decimal
from statistics import median
from typing import Iterable


@dataclass(frozen=True)
class RaceResultRow:
    """Minimal race result fields needed for teammate H2H."""

    year: int
    race_id: int
    constructor_id: str
    driver_id: str
    position_display_order: int
    position_number: int | None
    reason_retired: str | None
    points: Decimal


@dataclass(frozen=True)
class QualifyingResultRow:
    """Minimal qualifying result fields needed for teammate H2H."""

    year: int
    race_id: int
    constructor_id: str
    driver_id: str
    position_display_order: int
    position_number: int | None
    time_millis: int | None
    q1_millis: int | None
    q2_millis: int | None
    q3_millis: int | None


@dataclass(frozen=True)
class TeammateH2HRow:
    """Aggregated season teammate head-to-head record."""

    year: int
    constructor_id: str
    driver_a_id: str
    driver_b_id: str
    shared_races: int
    race_wins_a: int
    race_wins_b: int
    race_both_finished: int
    quali_sessions: int
    quali_wins_a: int
    quali_wins_b: int
    median_quali_gap_pct: float | None
    points_a: Decimal
    points_b: Decimal


def _common_quali_times(
    a: QualifyingResultRow, b: QualifyingResultRow
) -> tuple[int, int] | None:
    """Return comparable (time_a, time_b) from the highest shared quali segment."""
    for attr in ("q3_millis", "q2_millis", "q1_millis", "time_millis"):
        ta = getattr(a, attr)
        tb = getattr(b, attr)
        if ta is not None and tb is not None and ta > 0 and tb > 0:
            return ta, tb
    return None


def compute_teammate_h2h(
    race_results: Iterable[RaceResultRow],
    qualifying_results: Iterable[QualifyingResultRow],
) -> list[TeammateH2HRow]:
    """Compute season-level teammate H2H across race and qualifying sessions.

    Qualifying H2H strictly uses qualifying_results (never starting grid) so grid
    penalties do not distort qualifying comparisons.
    """
    # Group race entries by (year, race_id, constructor_id) -> {driver_id: best row}
    race_groups: dict[tuple[int, int, str], dict[str, RaceResultRow]] = defaultdict(dict)
    for row in race_results:
        key = (row.year, row.race_id, row.constructor_id)
        existing = race_groups[key].get(row.driver_id)
        if existing is None or row.position_display_order < existing.position_display_order:
            race_groups[key][row.driver_id] = row

    quali_groups: dict[tuple[int, int, str], dict[str, QualifyingResultRow]] = defaultdict(
        dict
    )
    for row in qualifying_results:
        key = (row.year, row.race_id, row.constructor_id)
        existing = quali_groups[key].get(row.driver_id)
        if existing is None or row.position_display_order < existing.position_display_order:
            quali_groups[key][row.driver_id] = row

    # Accumulate per (year, constructor_id, driver_a_id, driver_b_id)
    acc: dict[tuple[int, str, str, str], dict[str, object]] = {}

    def _get_bucket(
        year: int, constructor_id: str, d1: str, d2: str
    ) -> dict[str, object]:
        driver_a, driver_b = (d1, d2) if d1 < d2 else (d2, d1)
        bkey = (year, constructor_id, driver_a, driver_b)
        if bkey not in acc:
            acc[bkey] = {
                "shared_races": 0,
                "race_wins_a": 0,
                "race_wins_b": 0,
                "race_both_finished": 0,
                "quali_sessions": 0,
                "quali_wins_a": 0,
                "quali_wins_b": 0,
                "quali_gaps": [],
                "points_a": Decimal("0"),
                "points_b": Decimal("0"),
            }
        return acc[bkey]

    for (year, _race_id, constructor_id), drivers_map in race_groups.items():
        if len(drivers_map) < 2:
            continue
        sorted_ids = sorted(drivers_map)
        for i in range(len(sorted_ids)):
            for j in range(i + 1, len(sorted_ids)):
                da = drivers_map[sorted_ids[i]]
                db = drivers_map[sorted_ids[j]]
                bucket = _get_bucket(year, constructor_id, da.driver_id, db.driver_id)
                bucket["shared_races"] = int(bucket["shared_races"]) + 1
                bucket["points_a"] = Decimal(bucket["points_a"]) + da.points
                bucket["points_b"] = Decimal(bucket["points_b"]) + db.points

                both_finished = (
                    da.position_number is not None
                    and db.position_number is not None
                    and da.reason_retired is None
                    and db.reason_retired is None
                )
                if both_finished:
                    bucket["race_both_finished"] = int(bucket["race_both_finished"]) + 1

                # Compare if at least one classified, or compare display order if both classified
                if da.position_number is not None and db.position_number is not None:
                    if da.position_number < db.position_number:
                        bucket["race_wins_a"] = int(bucket["race_wins_a"]) + 1
                    elif db.position_number < da.position_number:
                        bucket["race_wins_b"] = int(bucket["race_wins_b"]) + 1
                elif da.position_number is not None and db.position_number is None:
                    bucket["race_wins_a"] = int(bucket["race_wins_a"]) + 1
                elif db.position_number is not None and da.position_number is None:
                    bucket["race_wins_b"] = int(bucket["race_wins_b"]) + 1

    for (year, _race_id, constructor_id), drivers_map in quali_groups.items():
        if len(drivers_map) < 2:
            continue
        sorted_ids = sorted(drivers_map)
        for i in range(len(sorted_ids)):
            for j in range(i + 1, len(sorted_ids)):
                da = drivers_map[sorted_ids[i]]
                db = drivers_map[sorted_ids[j]]
                bucket = _get_bucket(year, constructor_id, da.driver_id, db.driver_id)
                bucket["quali_sessions"] = int(bucket["quali_sessions"]) + 1

                if da.position_number is not None and db.position_number is not None:
                    if da.position_number < db.position_number:
                        bucket["quali_wins_a"] = int(bucket["quali_wins_a"]) + 1
                    elif db.position_number < da.position_number:
                        bucket["quali_wins_b"] = int(bucket["quali_wins_b"]) + 1
                elif da.position_number is not None and db.position_number is None:
                    bucket["quali_wins_a"] = int(bucket["quali_wins_a"]) + 1
                elif db.position_number is not None and da.position_number is None:
                    bucket["quali_wins_b"] = int(bucket["quali_wins_b"]) + 1

                times = _common_quali_times(da, db)
                if times is not None:
                    ta, tb = times
                    gap_pct = ((ta - tb) / min(ta, tb)) * 100.0
                    gaps: list[float] = bucket["quali_gaps"]  # type: ignore[assignment]
                    gaps.append(gap_pct)

    results: list[TeammateH2HRow] = []
    for (year, constructor_id, driver_a, driver_b), bucket in sorted(acc.items()):
        gaps = bucket["quali_gaps"]  # type: ignore[assignment]
        med_gap = round(float(median(gaps)), 3) if gaps else None
        results.append(
            TeammateH2HRow(
                year=year,
                constructor_id=constructor_id,
                driver_a_id=driver_a,
                driver_b_id=driver_b,
                shared_races=int(bucket["shared_races"]),
                race_wins_a=int(bucket["race_wins_a"]),
                race_wins_b=int(bucket["race_wins_b"]),
                race_both_finished=int(bucket["race_both_finished"]),
                quali_sessions=int(bucket["quali_sessions"]),
                quali_wins_a=int(bucket["quali_wins_a"]),
                quali_wins_b=int(bucket["quali_wins_b"]),
                median_quali_gap_pct=med_gap,
                points_a=Decimal(bucket["points_a"]),
                points_b=Decimal(bucket["points_b"]),
            )
        )
    return results
