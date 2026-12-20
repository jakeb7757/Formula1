"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";

import { DataTable } from "@/components/DataTable";
import {
  formatDecimal,
  formatGapPct,
  formatInt,
  formatPoints,
} from "@/lib/format";

export interface DriverSeasonRow {
  year: number;
  championshipPosition: number | null;
  raceStarts: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  pointsNum: number;
  dnfs: number;
  avgFinishNum: number | null;
  avgGridNum: number | null;
  bestFinish: number | null;
  constructors: Array<{ id: string; slug: string; name: string }>;
}

export interface TeammateH2HViewRow {
  year: number;
  constructorId: string;
  constructorName: string;
  constructorSlug: string;
  teammateId: string;
  teammateName: string;
  teammateSlug: string;
  sharedRaces: number;
  raceWinsSelf: number;
  raceWinsTeammate: number;
  raceBothFinished: number;
  qualiSessions: number;
  qualiWinsSelf: number;
  qualiWinsTeammate: number;
  medianQualiGapPct: number | null;
  pointsSelf: number;
  pointsTeammate: number;
}

export function DriverProfileTables({
  seasons,
  teammateH2h,
}: {
  seasons: DriverSeasonRow[];
  teammateH2h: TeammateH2HViewRow[];
}) {
  const seasonColumns = useMemo<ColumnDef<DriverSeasonRow, unknown>[]>(
    () => [
      {
        accessorKey: "year",
        header: "Year",
        cell: ({ row }) => (
          <Link
            href={`/seasons/${row.original.year}`}
            className="ref-link font-semibold"
          >
            {row.original.year}
          </Link>
        ),
      },
      {
        id: "constructors",
        accessorFn: (r) => r.constructors.map((c) => c.name).join(", "),
        header: "Constructor(s)",
        cell: ({ row }) => (
          <span className="flex flex-wrap gap-x-1.5">
            {row.original.constructors.map((c, idx) => (
              <span key={c.id}>
                {idx > 0 && ", "}
                <Link href={`/constructors/${c.slug}`} className="ref-link">
                  {c.name}
                </Link>
              </span>
            ))}
          </span>
        ),
      },
      {
        accessorKey: "championshipPosition",
        header: "WDC",
        cell: ({ row }) => {
          const pos = row.original.championshipPosition;
          if (pos === null) return "—";
          return pos === 1 ? (
            <span className="font-bold text-amber-700">1st</span>
          ) : (
            pos
          );
        },
      },
      {
        accessorKey: "raceStarts",
        header: "Starts",
        cell: ({ row }) => formatInt(row.original.raceStarts),
      },
      {
        accessorKey: "wins",
        header: "Wins",
        cell: ({ row }) => formatInt(row.original.wins),
      },
      {
        accessorKey: "podiums",
        header: "Podiums",
        cell: ({ row }) => formatInt(row.original.podiums),
      },
      {
        accessorKey: "poles",
        header: "Poles",
        cell: ({ row }) => formatInt(row.original.poles),
      },
      {
        accessorKey: "fastestLaps",
        header: "FL",
        cell: ({ row }) => formatInt(row.original.fastestLaps),
      },
      {
        accessorKey: "pointsNum",
        header: "Pts",
        cell: ({ row }) => formatPoints(row.original.pointsNum),
      },
      {
        accessorKey: "dnfs",
        header: "DNFs",
        cell: ({ row }) => formatInt(row.original.dnfs),
      },
      {
        accessorKey: "avgGridNum",
        header: "Avg Grid",
        cell: ({ row }) => formatDecimal(row.original.avgGridNum, 1),
      },
      {
        accessorKey: "avgFinishNum",
        header: "Avg Fin",
        cell: ({ row }) => formatDecimal(row.original.avgFinishNum, 1),
      },
      {
        accessorKey: "bestFinish",
        header: "Best",
        cell: ({ row }) =>
          row.original.bestFinish !== null ? `P${row.original.bestFinish}` : "—",
      },
    ],
    [],
  );

  const h2hColumns = useMemo<ColumnDef<TeammateH2HViewRow, unknown>[]>(
    () => [
      {
        accessorKey: "year",
        header: "Year",
        cell: ({ row }) => (
          <Link
            href={`/seasons/${row.original.year}`}
            className="ref-link font-semibold"
          >
            {row.original.year}
          </Link>
        ),
      },
      {
        accessorKey: "constructorName",
        header: "Team",
        cell: ({ row }) => (
          <Link
            href={`/constructors/${row.original.constructorSlug}`}
            className="ref-link"
          >
            {row.original.constructorName}
          </Link>
        ),
      },
      {
        accessorKey: "teammateName",
        header: "Teammate",
        cell: ({ row }) => (
          <Link
            href={`/drivers/${row.original.teammateSlug}`}
            className="ref-link font-medium"
          >
            {row.original.teammateName}
          </Link>
        ),
      },
      {
        accessorKey: "sharedRaces",
        header: "Shared",
        cell: ({ row }) => formatInt(row.original.sharedRaces),
      },
      {
        id: "qualiH2H",
        accessorFn: (r) => r.qualiWinsSelf - r.qualiWinsTeammate,
        header: "Quali H2H",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.qualiWinsSelf}–{row.original.qualiWinsTeammate}
          </span>
        ),
      },
      {
        accessorKey: "medianQualiGapPct",
        header: "Med Quali Gap",
        cell: ({ row }) => {
          const gap = row.original.medianQualiGapPct;
          if (gap === null) return "—";
          const color =
            gap < 0
              ? "text-emerald-700 font-semibold"
              : gap > 0
                ? "text-red-600 font-semibold"
                : "text-zinc-600";
          return <span className={color}>{formatGapPct(gap)}</span>;
        },
      },
      {
        id: "raceH2H",
        accessorFn: (r) => r.raceWinsSelf - r.raceWinsTeammate,
        header: "Race H2H",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.raceWinsSelf}–{row.original.raceWinsTeammate}
          </span>
        ),
      },
      {
        id: "pointsH2H",
        accessorFn: (r) => r.pointsSelf - r.pointsTeammate,
        header: "Pts (Self / Tm)",
        cell: ({ row }) =>
          `${formatPoints(row.original.pointsSelf)} / ${formatPoints(row.original.pointsTeammate)}`,
      },
    ],
    [],
  );

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h2 className="text-base font-bold text-zinc-900">
          Season-by-Season Statistics
        </h2>
        <DataTable
          data={seasons}
          columns={seasonColumns}
          initialSorting={[{ id: "year", desc: true }]}
          getRowClassName={(r) =>
            r.championshipPosition === 1 ? "bg-amber-50/80" : ""
          }
        />
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-zinc-900">
            Teammate Head-to-Head
          </h2>
          <span className="text-xs text-zinc-500">
            Quali H2H uses qualifying classification (excluding grid penalties);
            negative gap = faster than teammate.
          </span>
        </div>
        <DataTable
          data={teammateH2h}
          columns={h2hColumns}
          initialSorting={[{ id: "year", desc: true }]}
          emptyMessage="No shared teammate seasons recorded."
        />
      </section>
    </div>
  );
}
