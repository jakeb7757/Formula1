"use client";

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { useState } from "react";

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  initialSorting?: SortingState;
  searchPlaceholder?: string;
  enableSearch?: boolean;
  getRowClassName?: (row: TData) => string;
  emptyMessage?: string;
  maxHeightClass?: string;
}

export function DataTable<TData>({
  data,
  columns,
  initialSorting = [],
  searchPlaceholder = "Filter table...",
  enableSearch = false,
  getRowClassName,
  emptyMessage = "No records found.",
  maxHeightClass,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const rows = table.getRowModel().rows;

  return (
    <div className="space-y-2">
      {enableSearch && (
        <div className="flex items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-md border border-zinc-300 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none"
            />
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">
            {rows.length.toLocaleString("en-US")} rows
          </span>
        </div>
      )}

      <div
        className={`overflow-x-auto rounded-md border border-zinc-200 bg-white ${
          maxHeightClass ? `overflow-y-auto ${maxHeightClass}` : ""
        }`}
      >
        <table className="w-full border-collapse text-left text-[13px]">
          <thead className="sticky top-0 z-10 border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      onClick={
                        canSort
                          ? header.column.getToggleSortingHandler()
                          : undefined
                      }
                      className={`whitespace-nowrap px-2.5 py-2 select-none ${
                        canSort ? "cursor-pointer hover:bg-zinc-200/70" : ""
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                        {canSort &&
                          (sorted === "asc" ? (
                            <ArrowUp className="h-3 w-3 text-red-600" />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="h-3 w-3 text-red-600" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                          ))}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-3 py-6 text-center text-xs text-zinc-500"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const customClass = getRowClassName
                  ? getRowClassName(row.original)
                  : "";
                const defaultStripe =
                  idx % 2 === 1 ? "bg-zinc-50/70" : "bg-white";
                return (
                  <tr
                    key={row.id}
                    className={`transition-colors hover:bg-blue-50/50 ${
                      customClass || defaultStripe
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="whitespace-nowrap px-2.5 py-1.5 tabular-nums"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
