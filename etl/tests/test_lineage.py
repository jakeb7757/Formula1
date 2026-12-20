"""Unit tests for constructor lineage resolution."""

from f1_etl.analytics.lineage import build_constructor_lineages


def test_multi_rebrand_chain_and_standalone() -> None:
    constructors = [
        ("jordan", "Jordan"),
        ("midland", "Midland"),
        ("spyker", "Spyker"),
        ("force-india", "Force India"),
        ("racing-point", "Racing Point"),
        ("aston-martin", "Aston Martin"),
        ("ferrari", "Ferrari"),
    ]
    edges = [
        ("aston-martin", "jordan", 1991, 2005),
        ("aston-martin", "midland", 2006, 2006),
        ("aston-martin", "spyker", 2007, 2007),
        ("aston-martin", "force-india", 2008, 2018),
        ("aston-martin", "racing-point", 2019, 2020),
        ("aston-martin", "aston-martin", 2021, None),
        ("ferrari", "ferrari", 1950, None),
    ]

    lineages, members = build_constructor_lineages(constructors, edges)

    by_id = {l.id: l for l in lineages}
    assert set(by_id.keys()) == {"aston-martin", "ferrari"}
    assert by_id["aston-martin"].display_name == "Aston Martin"
    assert by_id["aston-martin"].first_year == 1991
    assert by_id["aston-martin"].last_year is None

    assert by_id["ferrari"].display_name == "Ferrari"
    assert by_id["ferrari"].first_year == 1950
    assert by_id["ferrari"].last_year is None

    am_members = {m.constructor_id for m in members if m.lineage_id == "aston-martin"}
    assert am_members == {
        "jordan",
        "midland",
        "spyker",
        "force-india",
        "racing-point",
        "aston-martin",
    }


def test_defunct_lineage_selects_latest_ended_constructor() -> None:
    constructors = [
        ("tyrrell", "Tyrrell"),
        ("bar", "BAR"),
        ("honda", "Honda"),
        ("brawn", "Brawn"),
    ]
    edges = [
        ("brawn", "tyrrell", 1970, 1998),
        ("brawn", "bar", 1999, 2005),
        ("brawn", "honda", 2006, 2008),
        ("brawn", "brawn", 2009, 2009),
    ]

    lineages, _ = build_constructor_lineages(constructors, edges)
    assert len(lineages) == 1
    assert lineages[0].id == "brawn"
    assert lineages[0].display_name == "Brawn"
    assert lineages[0].first_year == 1970
    assert lineages[0].last_year == 2009
