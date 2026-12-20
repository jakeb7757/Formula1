"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";

import { DataTable } from "@/components/DataTable";
import { formatInt, formatPoints } from "@/lib/format";

export interface SeasonSummaryRow {
  year: number;
  racesCount: number;
  driverChampion: {
    driverSlug: string;
    driverName: string;
    points: string;
  } | null;
  constructorChampion: {
    constructorSlug: string;
    constructorName: string;
    points: string;
  } | null;
}

export function SeasonsTableClient({
  seasons,
}: {
  seasons: SeasonSummaryRow[];
}) {
  const columns = useMemo<ColumnDef<SeasonSummaryRow, unknown>[]>(
    () => [
      {
        accessorKey: "year",
        header: "Season",
        cell: ({ row }) => (
          <Link
            href={`/seasons/${row.original.year}`}
            className="ref-link font-bold"
          >
            {row.original.year}
          </Link>
        ),
      },
      {
        accessorKey: "racesCount",
        header: "Races",
        cell: ({ row }) => formatInt(row.original.racesCount),
      },
      {
        id: "driverChampion",
        accessorFn: (r) => r.driverChampion?.driverName ?? "",
        header: "Drivers' Champion",
        cell: ({ row }) =>
          row.original.driverChampion ? (
            <Link
              href={`/drivers/${row.original.driverChampion.driverSlug}`}
              className="ref-link font-medium"
            >
              {row.original.driverChampion.driverName}
            </Link>
          ) : (
            "—"
          ),
      },
      {
        id: "wdcPoints",
        accessorFn: (r) =>
          r.driverChampion ? Number(r.driverChampion.points) : 0,
        header: "WDC Pts",
        cell: ({ row }) =>
          row.original.driverChampion
            ? formatPoints(row.original.driverChampion.points)
            : "—",
      },
      {
        id: "constructorChampion",
        accessorFn: (r) => r.constructorChampion?.constructorName ?? "",
        header: "Constructors' Champion",
        cell: ({ row }) =>
          row.original.constructorChampion ? (
            <Link
              href={`/constructors/${row.original.constructorChampion.constructorSlug}`}
              className="ref-link font-medium"
            >
              {row.original.constructorChampion.constructorName}
            </Link>
          ) : (
            <span className="text-xs text-zinc-400">
              {row.original.year < 1958 ? "N/A (pre-1958)" : "—"}
            </span>
          ),
      },
      {
        id: "wccPoints",
        accessorFn: (r) =>
          r.constructorChampion ? Number(r.constructorChampion.points) : 0,
        header: "WCC Pts",
        cell: ({ row }) =>
          row.original.constructorChampion
            ? formatPoints(row.original.constructorChampion.points)
            : "—",
      },
    ],
    [],
  );

  return (
    <DataTable
      data={seasons}
      columns={columns}
      enableSearch
      searchPlaceholder="Filter by year or champion..."
      initialSorting={[{ id: "year", desc: true }]}
    />
  );
}
