"""Unit tests for tyre stint summarization and degradation slope."""

from f1_etl.analytics.stints import LapInput, compute_stint_summaries


def test_compute_stint_summaries_clean_air_and_deg() -> None:
    laps = [
        # Stint 1: Soft, pit out on lap 1, clean laps 2..5 (+50ms/lap), SC on lap 6, pit in on lap 7
        LapInput("max-verstappen", 1, 95000, "SOFT", 1, 1, "1", False, True, False),
        LapInput("max-verstappen", 2, 80000, "SOFT", 2, 1, "1", False, False, True),
        LapInput("max-verstappen", 3, 80050, "SOFT", 3, 1, "1", False, False, True),
        LapInput("max-verstappen", 4, 80100, "SOFT", 4, 1, "1", False, False, True),
        LapInput("max-verstappen", 5, 80150, "SOFT", 5, 1, "1", False, False, True),
        LapInput("max-verstappen", 6, 110000, "SOFT", 6, 1, "4", False, False, False),
        LapInput("max-verstappen", 7, 92000, "SOFT", 7, 1, "1", True, False, False),
        # Stint 2: Hard, only 2 clean laps -> avg computed, deg slope is None
        LapInput("max-verstappen", 8, 96000, "HARD", 1, 2, "1", False, True, False),
        LapInput("max-verstappen", 9, 81000, "HARD", 2, 2, "1", False, False, True),
        LapInput("max-verstappen", 10, 81200, "HARD", 3, 2, "1", False, False, True),
    ]

    summaries = compute_stint_summaries(laps)
    assert len(summaries) == 2

    s1 = summaries[0]
    assert s1.stint_number == 1
    assert s1.compound == "SOFT"
    assert s1.start_lap == 1
    assert s1.end_lap == 7
    assert s1.laps_count == 7
    assert s1.tyre_age_at_start == 1
    assert s1.clean_air_avg_millis == 80075.0
    assert s1.deg_slope_millis_per_lap == 50.0

    s2 = summaries[1]
    assert s2.stint_number == 2
    assert s2.compound == "HARD"
    assert s2.clean_air_avg_millis == 81100.0
    assert s2.deg_slope_millis_per_lap is None
