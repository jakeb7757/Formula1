"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";

import { DataTable } from "@/components/DataTable";
import { formatInt, formatPoints } from "@/lib/format";

export interface ConstructorSeasonRow {
  year: number;
  constructorId: string;
  constructorSlug: string;
  constructorName: string;
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  pointsNum: number;
  wccPosition: number | null;
  wccWon: boolean | null;
}

export interface ConstructorDriverRow {
  driverId: string;
  driverSlug: string;
  driverName: string;
  firstYear: number;
  lastYear: number;
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  pointsNum: number;
}

export function ConstructorProfileTables({
  seasons,
  topDrivers,
  showEntityColumn,
}: {
  seasons: ConstructorSeasonRow[];
  topDrivers: ConstructorDriverRow[];
  showEntityColumn: boolean;
}) {
  const seasonColumns = useMemo<ColumnDef<ConstructorSeasonRow, unknown>[]>(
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
      ...(showEntityColumn
        ? [
            {
              accessorKey: "constructorName",
              header: "Identity",
              cell: ({ row }: { row: { original: ConstructorSeasonRow } }) => (
                <Link
                  href={`/constructors/${row.original.constructorSlug}`}
                  className="ref-link"
                >
                  {row.original.constructorName}
                </Link>
              ),
            } satisfies ColumnDef<ConstructorSeasonRow, unknown>,
          ]
        : []),
      {
        accessorKey: "wccPosition",
        header: "WCC",
        cell: ({ row }) => {
          const pos = row.original.wccPosition;
          if (pos === null) return "—";
          return row.original.wccWon ? (
            <span className="font-bold text-amber-700">1st</span>
          ) : (
            pos
          );
        },
      },
      {
        accessorKey: "starts",
        header: "Races",
        cell: ({ row }) => formatInt(row.original.starts),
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
    ],
    [showEntityColumn],
  );

  const driverColumns = useMemo<ColumnDef<ConstructorDriverRow, unknown>[]>(
    () => [
      {
        accessorKey: "driverName",
        header: "Driver",
        cell: ({ row }) => (
          <Link
            href={`/drivers/${row.original.driverSlug}`}
            className="ref-link font-semibold"
          >
            {row.original.driverName}
          </Link>
        ),
      },
      {
        id: "years",
        accessorFn: (r) => r.firstYear,
        header: "Years",
        cell: ({ row }) =>
          row.original.firstYear === row.original.lastYear
            ? String(row.original.firstYear)
            : `${row.original.firstYear}–${row.original.lastYear}`,
      },
      {
        accessorKey: "starts",
        header: "Starts",
        cell: ({ row }) => formatInt(row.original.starts),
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
        accessorKey: "pointsNum",
        header: "Pts",
        cell: ({ row }) => formatPoints(row.original.pointsNum),
      },
    ],
    [],
  );

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h2 className="text-base font-bold text-zinc-900">
          Season-by-Season History
        </h2>
        <DataTable
          data={seasons}
          columns={seasonColumns}
          initialSorting={[{ id: "year", desc: true }]}
          getRowClassName={(r) => (r.wccWon ? "bg-amber-50/80" : "")}
        />
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-zinc-900">
          Top Drivers (Top 25 by Wins &amp; Starts)
        </h2>
        <DataTable
          data={topDrivers}
          columns={driverColumns}
          initialSorting={[
            { id: "wins", desc: true },
            { id: "starts", desc: true },
          ]}
        />
      </section>
    </div>
  );
}
