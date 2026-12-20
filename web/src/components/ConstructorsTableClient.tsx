"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";

import { DataTable } from "@/components/DataTable";
import { formatInt, formatPct, formatPoints } from "@/lib/format";

export interface ConstructorRow {
  id: string;
  slug: string;
  name: string;
  country: string | null;
  lineageName: string | null;
  firstYear: number | null;
  lastYear: number | null;
  constructorsChampionships: number;
  driversChampionships: number;
  raceStarts: number;
  wins: number;
  podiums: number;
  poles: number;
  oneTwoFinishes: number;
  pointsNum: number;
  winPctNum: number | null;
}

export function ConstructorsTableClient({
  constructors,
}: {
  constructors: ConstructorRow[];
}) {
  const columns = useMemo<ColumnDef<ConstructorRow, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Constructor",
        cell: ({ row }) => (
          <Link
            href={`/constructors/${row.original.slug}`}
            className="ref-link font-semibold"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: "lineageName",
        header: "Lineage",
        cell: ({ row }) => (
          <span className="text-xs text-zinc-600">
            {row.original.lineageName ?? "—"}
          </span>
        ),
      },
      {
        id: "span",
        accessorFn: (r) => r.firstYear ?? 0,
        header: "Span",
        cell: ({ row }) =>
          row.original.firstYear
            ? `${row.original.firstYear}–${row.original.lastYear ?? ""}`
            : "—",
      },
      {
        accessorKey: "constructorsChampionships",
        header: "WCC",
        cell: ({ row }) =>
          row.original.constructorsChampionships > 0 ? (
            <span className="font-bold text-amber-700">
              {row.original.constructorsChampionships}
            </span>
          ) : (
            "0"
          ),
      },
      {
        accessorKey: "driversChampionships",
        header: "WDC",
        cell: ({ row }) => formatInt(row.original.driversChampionships),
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
        accessorKey: "oneTwoFinishes",
        header: "1–2s",
        cell: ({ row }) => formatInt(row.original.oneTwoFinishes),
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
    <DataTable
      data={constructors}
      columns={columns}
      enableSearch
      searchPlaceholder="Filter constructors or lineages..."
      initialSorting={[
        { id: "constructorsChampionships", desc: true },
        { id: "wins", desc: true },
      ]}
      getRowClassName={(r) =>
        r.constructorsChampionships > 0 ? "bg-amber-50/50" : ""
      }
    />
  );
}
