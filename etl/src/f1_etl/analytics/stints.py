"""Tyre stint summarization, clean-air pace, and degradation slope calculations."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from typing import Iterable

import numpy as np


@dataclass(frozen=True)
class LapInput:
    """Minimal lap fields required for stint aggregation."""

    driver_id: str
    lap_number: int
    lap_time_millis: int | None
    compound: str | None
    tyre_life: int | None
    stint_number: int | None
    track_status: str | None
    is_pit_in_lap: bool
    is_pit_out_lap: bool
    is_quick_lap: bool


@dataclass(frozen=True)
class StintSummary:
    """Aggregated stint summary with clean-air pace and linear degradation slope."""

    driver_id: str
    stint_number: int
    compound: str | None
    start_lap: int
    end_lap: int
    laps_count: int
    tyre_age_at_start: int | None
    clean_air_avg_millis: float | None
    deg_slope_millis_per_lap: float | None


def compute_stint_summaries(laps: Iterable[LapInput]) -> list[StintSummary]:
    """Compute stint summaries for each (driver_id, stint_number)."""
    grouped: dict[tuple[str, int], list[LapInput]] = defaultdict(list)
    for lap in laps:
        if lap.stint_number is None:
            continue
        grouped[(lap.driver_id, lap.stint_number)].append(lap)

    summaries: list[StintSummary] = []
    for (driver_id, stint_num), stint_laps in sorted(grouped.items()):
        stint_laps.sort(key=lambda l: l.lap_number)
        start_lap = stint_laps[0].lap_number
        end_lap = stint_laps[-1].lap_number
        laps_count = len(stint_laps)

        compounds = [
            l.compound.strip().upper()
            for l in stint_laps
            if l.compound and l.compound.strip()
        ]
        compound = compounds[0] if compounds else None

        tyre_ages = [l.tyre_life for l in stint_laps if l.tyre_life is not None]
        tyre_age_at_start = tyre_ages[0] if tyre_ages else None

        clean_laps = [
            l
            for l in stint_laps
            if l.lap_time_millis is not None
            and not l.is_pit_in_lap
            and not l.is_pit_out_lap
            and (l.track_status is None or l.track_status == "1")
            and l.is_quick_lap
        ]

        clean_air_avg: float | None = None
        deg_slope: float | None = None
        if clean_laps:
            times = np.array([l.lap_time_millis for l in clean_laps], dtype=float)
            clean_air_avg = round(float(np.mean(times)), 2)
            if len(clean_laps) >= 3:
                lap_nums = np.array([l.lap_number for l in clean_laps], dtype=float)
                if np.ptp(lap_nums) > 0:
                    slope, _ = np.polyfit(lap_nums, times, 1)
                    deg_slope = round(float(slope), 2)

        summaries.append(
            StintSummary(
                driver_id=driver_id,
                stint_number=stint_num,
                compound=compound,
                start_lap=start_lap,
                end_lap=end_lap,
                laps_count=laps_count,
                tyre_age_at_start=tyre_age_at_start,
                clean_air_avg_millis=clean_air_avg,
                deg_slope_millis_per_lap=deg_slope,
            )
        )

    return summaries
