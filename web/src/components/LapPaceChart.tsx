"use client";

import type { EChartsCoreOption } from "echarts";
import { useMemo, useState } from "react";

import { EChart } from "@/components/EChart";
import { formatMillis } from "@/lib/format";

export interface LapRow {
  driverId: string;
  driverName: string;
  abbreviation: string;
  lapNumber: number;
  lapTimeMillis: number | null;
  compound: string | null;
  stintNumber: number | null;
  isQuickLap: boolean;
  isPitInLap: boolean;
  isPitOutLap: boolean;
  positionAtLap: number | null;
}

const PALETTE = [
  "#e10600",
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#9333ea",
  "#0891b2",
  "#db2777",
  "#4f46e5",
];

export function LapPaceChart({
  laps,
  driverOrder,
}: {
  laps: LapRow[];
  driverOrder: string[];
}) {
  const availableDrivers = useMemo(() => {
    const map = new Map<string, { id: string; name: string; abbr: string }>();
    for (const l of laps) {
      if (!map.has(l.driverId)) {
        map.set(l.driverId, {
          id: l.driverId,
          name: l.driverName,
          abbr: l.abbreviation,
        });
      }
    }
    const orderIdx = new Map(driverOrder.map((id, i) => [id, i]));
    return Array.from(map.values()).sort(
      (a, b) => (orderIdx.get(a.id) ?? 999) - (orderIdx.get(b.id) ?? 999),
    );
  }, [laps, driverOrder]);

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    availableDrivers.slice(0, 5).map((d) => d.id),
  );
  const [quickOnly, setQuickOnly] = useState(true);

  const toggleDriver = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const option = useMemo<EChartsCoreOption>(() => {
    const series = selectedIds.map((did, idx) => {
      const drv = availableDrivers.find((d) => d.id === did);
      const pts = laps
        .filter(
          (l) =>
            l.driverId === did &&
            l.lapTimeMillis !== null &&
            (!quickOnly ||
              (l.isQuickLap && !l.isPitInLap && !l.isPitOutLap)),
        )
        .map((l) => [l.lapNumber, l.lapTimeMillis! / 1000]);

      return {
        name: drv?.abbr ?? did,
        type: "line",
        showSymbol: false,
        smooth: false,
        lineStyle: { width: 2 },
        color: PALETTE[idx % PALETTE.length],
        data: pts,
      };
    });

    return {
      tooltip: {
        trigger: "axis",
        valueFormatter: (val: unknown) =>
          typeof val === "number"
            ? formatMillis(Math.round(val * 1000))
            : "—",
      },
      legend: { top: 4, type: "scroll" },
      grid: { left: 58, right: 20, top: 38, bottom: 34 },
      xAxis: {
        type: "value",
        name: "Lap",
        nameLocation: "middle",
        nameGap: 22,
        minInterval: 1,
      },
      yAxis: {
        type: "value",
        scale: true,
        name: "Lap Time (s)",
        axisLabel: {
          formatter: (v: number) => formatMillis(Math.round(v * 1000)),
        },
      },
      series,
    };
  }, [selectedIds, availableDrivers, laps, quickOnly]);

  const paceSummary = useMemo(() => {
    return availableDrivers.map((d) => {
      const dLaps = laps.filter(
        (l) => l.driverId === d.id && l.lapTimeMillis !== null,
      );
      const clean = dLaps
        .filter((l) => l.isQuickLap && !l.isPitInLap && !l.isPitOutLap)
        .map((l) => l.lapTimeMillis!)
        .sort((a, b) => a - b);
      const fastest = dLaps.length
        ? Math.min(...dLaps.map((l) => l.lapTimeMillis!))
        : null;
      const medianClean = clean.length
        ? clean[Math.floor(clean.length / 2)]
        : null;
      return {
        ...d,
        totalLaps: dLaps.length,
        cleanLaps: clean.length,
        fastest,
        medianClean,
      };
    });
  }, [availableDrivers, laps]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {availableDrivers.map((d) => {
            const active = selectedIds.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => toggleDriver(d.id)}
                className={`rounded px-2 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {d.abbr}
              </button>
            );
          })}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
          <input
            type="checkbox"
            checked={quickOnly}
            onChange={(e) => setQuickOnly(e.target.checked)}
            className="rounded border-zinc-300"
          />
          Quick Laps Only (exclude pit / SC)
        </label>
      </div>

      <div className="ref-card p-3">
        <EChart option={option} height={380} />
      </div>

      <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
            <tr>
              <th className="px-2.5 py-2">Driver</th>
              <th className="px-2.5 py-2 text-right">Laps</th>
              <th className="px-2.5 py-2 text-right">Clean Laps</th>
              <th className="px-2.5 py-2 text-right">Median Clean Pace</th>
              <th className="px-2.5 py-2 text-right">Fastest Lap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {paceSummary.map((row) => (
              <tr key={row.id} className="hover:bg-zinc-50">
                <td className="px-2.5 py-1.5 font-medium">
                  {row.name}{" "}
                  <span className="text-xs text-zinc-400">({row.abbr})</span>
                </td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">
                  {row.totalLaps}
                </td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">
                  {row.cleanLaps}
                </td>
                <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums">
                  {formatMillis(row.medianClean)}
                </td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">
                  {formatMillis(row.fastest)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
