"""Unit tests for teammate head-to-head calculations."""

from decimal import Decimal

from f1_etl.analytics.teammate_h2h import (
    QualifyingResultRow,
    RaceResultRow,
    compute_teammate_h2h,
)


def test_teammate_h2h_quali_segments_and_race_dnf() -> None:
    races = [
        # Round 1: leclerc P1 (25), sainz P3 (15), both finished
        RaceResultRow(2024, 1, "ferrari", "leclerc", 1, 1, None, Decimal("25")),
        RaceResultRow(2024, 1, "ferrari", "sainz", 3, 3, None, Decimal("15")),
        # Round 2: leclerc DNF, sainz P2 (18)
        RaceResultRow(2024, 2, "ferrari", "leclerc", 18, None, "Engine", Decimal("0")),
        RaceResultRow(2024, 2, "ferrari", "sainz", 2, 2, None, Decimal("18")),
    ]
    quali = [
        # Round 1: both reached Q3; leclerc faster by 1.0% (80000 vs 80800)
        QualifyingResultRow(2024, 1, "ferrari", "leclerc", 1, 1, None, 81000, 80500, 80000),
        QualifyingResultRow(2024, 1, "ferrari", "sainz", 2, 2, None, 81200, 80700, 80800),
        # Round 2: sainz out in Q2, leclerc in Q3 -> compare on Q2!
        # leclerc Q2=90900, sainz Q2=90000 -> leclerc is +1.0% slower
        QualifyingResultRow(2024, 2, "ferrari", "leclerc", 3, 3, None, 91500, 90900, 89500),
        QualifyingResultRow(2024, 2, "ferrari", "sainz", 11, 11, None, 91000, 90000, None),
        # Round 3: pre-2006 style single time_millis
        QualifyingResultRow(2024, 3, "ferrari", "leclerc", 1, 1, 100000, None, None, None),
        QualifyingResultRow(2024, 3, "ferrari", "sainz", 2, 2, 100500, None, None, None),
    ]

    rows = compute_teammate_h2h(races, quali)
    assert len(rows) == 1
    row = rows[0]

    # Canonical ordering: 'leclerc' < 'sainz'
    assert row.driver_a_id == "leclerc"
    assert row.driver_b_id == "sainz"
    assert row.shared_races == 2
    assert row.race_wins_a == 1
    assert row.race_wins_b == 1
    assert row.race_both_finished == 1
    assert row.points_a == Decimal("25")
    assert row.points_b == Decimal("33")

    assert row.quali_sessions == 3
    assert row.quali_wins_a == 3
    assert row.quali_wins_b == 0
    # Gaps: -1.0%, +1.0%, -0.5% -> median is -0.5%
    assert row.median_quali_gap_pct == -0.5
