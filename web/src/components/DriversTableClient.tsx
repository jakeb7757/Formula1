"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DataTable } from "@/components/DataTable";
import { formatInt, formatPct, formatPoints } from "@/lib/format";

export interface DriverRow {
  id: string;
  slug: string;
  name: string;
  abbreviation: string;
  nationality: string | null;
  nationalityCode: string | null;
  firstYear: number | null;
  lastYear: number | null;
  seasonsCount: number;
  championships: number;
  raceStarts: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  pointsNum: number;
  winPctNum: number | null;
}

type FilterMode = "all" | "champions" | "winners";

export function DriversTableClient({ drivers }: { drivers: DriverRow[] }) {
  const [filterMode, setFilterMode] = useState<FilterMode>("all");

  const filtered = useMemo(() => {
    if (filterMode === "champions") {
      return drivers.filter((d) => d.championships > 0);
    }
    if (filterMode === "winners") {
      return drivers.filter((d) => d.wins > 0);
    }
    return drivers;
  }, [drivers, filterMode]);

  const columns = useMemo<ColumnDef<DriverRow, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Driver",
        cell: ({ row }) => (
          <Link
            href={`/drivers/${row.original.slug}`}
            className="ref-link font-semibold"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: "nationalityCode",
        header: "Nat",
        cell: ({ row }) => (
          <span className="text-xs text-zinc-600">
            {row.original.nationalityCode ?? "—"}
          </span>
        ),
      },
      {
        id: "years",
        accessorFn: (row) => row.firstYear ?? 0,
        header: "Span",
        cell: ({ row }) =>
          row.original.firstYear
            ? `${row.original.firstYear}–${row.original.lastYear ?? ""}`
            : "—",
      },
      {
        accessorKey: "championships",
        header: "WDC",
        cell: ({ row }) =>
          row.original.championships > 0 ? (
            <span className="font-bold text-amber-700">
              {row.original.championships}
            </span>
          ) : (
            "0"
          ),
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
        accessorKey: "winPctNum",
        header: "Win%",
        cell: ({ row }) => formatPct(row.original.winPctNum),
      },
    ],
    [],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", `All Drivers (${drivers.length})`],
            [
              "champions",
              `World Champions (${drivers.filter((d) => d.championships > 0).length})`,
            ],
            [
              "winners",
              `Race Winners (${drivers.filter((d) => d.wins > 0).length})`,
            ],
          ] as const
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            onClick={() => setFilterMode(mode)}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
              filterMode === mode
                ? "bg-zinc-900 text-white"
                : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        enableSearch
        searchPlaceholder="Filter by driver or nationality..."
        initialSorting={[
          { id: "championships", desc: true },
          { id: "wins", desc: true },
        ]}
        getRowClassName={(r) =>
          r.championships > 0 ? "bg-amber-50/50" : ""
        }
      />
    </div>
  );
}
