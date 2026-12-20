"use client";

import type { EChartsCoreOption } from "echarts";
import { useMemo } from "react";

import { EChart } from "@/components/EChart";
import { formatMillis } from "@/lib/format";

export interface StintRow {
  driverId: string;
  driverName: string;
  abbreviation: string;
  stintNumber: number;
  compound: string | null;
  startLap: number;
  endLap: number;
  lapsCount: number;
  tyreAgeAtStart: number | null;
  cleanAirAvgMillis: number | null;
  degSlopeMillisPerLap: number | null;
}

export interface WeatherRow {
  sessionType: string;
  airTempAvg: number | null;
  trackTempAvg: number | null;
  humidityAvg: number | null;
  windSpeedAvg: number | null;
  rainfall: boolean;
}

const COMPOUND_COLORS: Record<string, string> = {
  SOFT: "#ef4444",
  MEDIUM: "#eab308",
  HARD: "#d4d4d8",
  INTERMEDIATE: "#22c55e",
  WET: "#3b82f6",
};

export function TyreStrategyChart({
  stints,
  driverOrder,
  weather,
}: {
  stints: StintRow[];
  driverOrder: string[];
  weather: WeatherRow[];
}) {
  const orderedDrivers = useMemo(() => {
    const present = Array.from(new Set(stints.map((s) => s.driverId)));
    const orderIdx = new Map(driverOrder.map((id, i) => [id, i]));
    present.sort(
      (a, b) => (orderIdx.get(a) ?? 999) - (orderIdx.get(b) ?? 999),
    );
    return present.reverse();
  }, [stints, driverOrder]);

  const driverNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of stints) {
      map.set(s.driverId, s.abbreviation);
    }
    return map;
  }, [stints]);

  const maxLap = useMemo(
    () => Math.max(1, ...stints.map((s) => s.endLap)),
    [stints],
  );

  const option = useMemo<EChartsCoreOption>(() => {
    const yIndex = new Map(orderedDrivers.map((id, idx) => [id, idx]));
    const data = stints.map((s) => ({
      value: [
        yIndex.get(s.driverId) ?? 0,
        s.startLap - 1,
        s.endLap,
        s.lapsCount,
      ],
      stint: s,
      itemStyle: {
        color: COMPOUND_COLORS[s.compound ?? ""] ?? "#71717a",
        borderColor: "#18181b",
        borderWidth: 1,
      },
    }));

    return {
      tooltip: {
        trigger: "item",
        formatter: (params: unknown) => {
          const p = params as { data?: { stint?: StintRow } };
          const s = p.data?.stint;
          if (!s) return "";
          const avg = s.cleanAirAvgMillis
            ? formatMillis(Math.round(s.cleanAirAvgMillis))
            : "—";
          const deg =
            s.degSlopeMillisPerLap !== null
              ? `${s.degSlopeMillisPerLap >= 0 ? "+" : ""}${s.degSlopeMillisPerLap.toFixed(0)} ms/lap`
              : "—";
          return [
            `<strong>${s.driverName}</strong> — Stint ${s.stintNumber}`,
            `Compound: <strong>${s.compound ?? "UNKNOWN"}</strong>`,
            `Laps: ${s.startLap}–${s.endLap} (${s.lapsCount} laps)`,
            `Clean-air avg: ${avg}`,
            `Tyre deg slope: ${deg}`,
          ].join("<br/>");
        },
      },
      grid: { left: 56, right: 20, top: 16, bottom: 32 },
      xAxis: {
        type: "value",
        min: 0,
        max: maxLap,
        name: "Lap",
        nameLocation: "middle",
        nameGap: 20,
        splitLine: { lineStyle: { color: "#e4e4e7" } },
      },
      yAxis: {
        type: "category",
        data: orderedDrivers.map((id) => driverNames.get(id) ?? id),
        axisLabel: { fontSize: 11, fontWeight: 600 },
      },
      series: [
        {
          type: "custom",
          renderItem: (
            _params: unknown,
            api: {
              value: (idx: number) => number;
              coord: (pt: [number, number]) => [number, number];
              size: (sz: [number, number]) => [number, number];
            },
          ) => {
            const catIdx = api.value(0);
            const start = api.coord([api.value(1), catIdx]);
            const end = api.coord([api.value(2), catIdx]);
            const barHeight = api.size([0, 1])[1] * 0.65;
            return {
              type: "rect",
              shape: {
                x: start[0],
                y: start[1] - barHeight / 2,
                width: Math.max(2, end[0] - start[0]),
                height: barHeight,
                r: 2,
              },
              style: {
                fill: undefined,
              },
            };
          },
          encode: { x: [1, 2], y: 0 },
          data,
        },
      ],
    };
  }, [orderedDrivers, driverNames, stints, maxLap]);

  const raceWeather = weather.find((w) => w.sessionType === "R");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {Object.entries(COMPOUND_COLORS).map(([name, color]) => (
            <span key={name} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-xs border border-zinc-400"
                style={{ backgroundColor: color }}
              />
              <span className="font-medium text-zinc-700">{name}</span>
            </span>
          ))}
        </div>

        {raceWeather && (
          <div className="flex flex-wrap gap-3 rounded border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs text-zinc-600">
            <span>
              Air:{" "}
              <strong>
                {raceWeather.airTempAvg?.toFixed(1) ?? "—"}°C
              </strong>
            </span>
            <span>
              Track:{" "}
              <strong>
                {raceWeather.trackTempAvg?.toFixed(1) ?? "—"}°C
              </strong>
            </span>
            <span>
              Humidity:{" "}
              <strong>
                {raceWeather.humidityAvg?.toFixed(0) ?? "—"}%
              </strong>
            </span>
            <span>
              Rain: <strong>{raceWeather.rainfall ? "Yes" : "No"}</strong>
            </span>
          </div>
        )}
      </div>

      <div className="ref-card p-3">
        <EChart
          option={option}
          height={Math.max(320, orderedDrivers.length * 24 + 64)}
        />
      </div>
    </div>
  );
}
