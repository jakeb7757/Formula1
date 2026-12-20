"""Resolve constructor rebrand chains into canonical team lineages."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class ConstructorLineage:
    """Canonical team lineage spanning one or more constructor rebrands."""

    id: str
    display_name: str
    first_year: int | None
    last_year: int | None


@dataclass(frozen=True)
class ConstructorLineageMember:
    """Membership record linking a constructor to its canonical lineage."""

    lineage_id: str
    constructor_id: str
    year_from: int | None
    year_to: int | None


def build_constructor_lineages(
    constructors: Iterable[tuple[str, str]],
    chronology_edges: Iterable[tuple[str, str, int | None, int | None]],
) -> tuple[list[ConstructorLineage], list[ConstructorLineageMember]]:
    """Group constructors into connected components via constructor_chronology.

    Args:
        constructors: Iterable of (constructor_id, constructor_name).
        chronology_edges: Iterable of (constructor_id, other_constructor_id, year_from, year_to).

    Returns:
        Tuple of (lineages, lineage_members).
    """
    names: dict[str, str] = {cid: cname for cid, cname in constructors}
    if not names:
        return [], []

    adj: dict[str, set[str]] = {cid: set() for cid in names}
    member_years: dict[str, tuple[int | None, int | None]] = {}

    for cid, other_id, year_from, year_to in chronology_edges:
        if cid in names and other_id in names:
            adj[cid].add(other_id)
            adj[other_id].add(cid)
        if other_id in names and year_from is not None:
            prev = member_years.get(other_id)
            if prev is None:
                member_years[other_id] = (year_from, year_to)
            else:
                min_from = min(prev[0], year_from) if prev[0] is not None else year_from
                if prev[1] is None or year_to is None:
                    max_to = None
                else:
                    max_to = max(prev[1], year_to)
                member_years[other_id] = (min_from, max_to)

    visited: set[str] = set()
    lineages: list[ConstructorLineage] = []
    members: list[ConstructorLineageMember] = []

    for start_id in sorted(names):
        if start_id in visited:
            continue
        component: list[str] = []
        stack = [start_id]
        visited.add(start_id)
        while stack:
            curr = stack.pop()
            component.append(curr)
            for nxt in adj[curr]:
                if nxt not in visited:
                    visited.add(nxt)
                    stack.append(nxt)

        def _sort_key(cid: str) -> tuple[int, int, int, str]:
            y_from, y_to = member_years.get(cid, (None, None))
            has_years = 1 if y_from is not None else 0
            is_active = 1 if (y_from is not None and y_to is None) else 0
            end_year = y_to if y_to is not None else (y_from or 0)
            start_year = y_from or 0
            return (has_years, is_active, end_year, start_year, cid)

        latest_cid = max(component, key=_sort_key)
        lineage_id = latest_cid
        display_name = names[latest_cid]

        from_years = [
            member_years[c][0]
            for c in component
            if c in member_years and member_years[c][0] is not None
        ]
        first_year = min(from_years) if from_years else None

        has_active = any(
            c in member_years
            and member_years[c][0] is not None
            and member_years[c][1] is None
            for c in component
        )
        if has_active:
            last_year = None
        else:
            to_years = [
                member_years[c][1]
                for c in component
                if c in member_years and member_years[c][1] is not None
            ]
            last_year = max(to_years) if to_years else None

        lineages.append(
            ConstructorLineage(
                id=lineage_id,
                display_name=display_name,
                first_year=first_year,
                last_year=last_year,
            )
        )
        for cid in sorted(component):
            y_from, y_to = member_years.get(cid, (None, None))
            members.append(
                ConstructorLineageMember(
                    lineage_id=lineage_id,
                    constructor_id=cid,
                    year_from=y_from,
                    year_to=y_to,
                )
            )

    return lineages, members
