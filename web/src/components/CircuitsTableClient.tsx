"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";

import { DataTable } from "@/components/DataTable";
import { formatInt } from "@/lib/format";

export interface CircuitRow {
  id: string;
  slug: string;
  name: string;
  placeName: string;
  country: string | null;
  type: string;
  direction: string;
  lengthKm: number;
  turns: number;
  racesHeld: number;
  firstYear: number | null;
  lastYear: number | null;
  lapRecordText: string | null;
  lapRecordYear: number | null;
}

export function CircuitsTableClient({ circuits }: { circuits: CircuitRow[] }) {
  const columns = useMemo<ColumnDef<CircuitRow, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Circuit",
        cell: ({ row }) => (
          <Link
            href={`/circuits/${row.original.slug}`}
            className="ref-link font-semibold"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: "placeName",
        header: "Location",
        cell: ({ row }) => (
          <span className="text-xs text-zinc-600">
            {row.original.placeName}
            {row.original.country ? `, ${row.original.country}` : ""}
          </span>
        ),
      },
      {
        accessorKey: "racesHeld",
        header: "Races",
        cell: ({ row }) => formatInt(row.original.racesHeld),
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
        accessorKey: "lengthKm",
        header: "Length (km)",
        cell: ({ row }) => row.original.lengthKm.toFixed(3),
      },
      {
        accessorKey: "turns",
        header: "Turns",
        cell: ({ row }) => formatInt(row.original.turns),
      },
      {
        accessorKey: "lapRecordText",
        header: "Lap Record",
        cell: ({ row }) =>
          row.original.lapRecordText
            ? `${row.original.lapRecordText} (${row.original.lapRecordYear ?? ""})`
            : "—",
      },
    ],
    [],
  );

  return (
    <DataTable
      data={circuits}
      columns={columns}
      enableSearch
      searchPlaceholder="Filter circuits or countries..."
      initialSorting={[{ id: "racesHeld", desc: true }]}
    />
  );
}
