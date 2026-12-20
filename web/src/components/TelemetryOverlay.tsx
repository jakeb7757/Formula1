"use client";

import type { EChartsCoreOption } from "echarts";
import { useEffect, useMemo, useState } from "react";

import { EChart } from "@/components/EChart";
import { formatMillis } from "@/lib/format";
import {
  computeTelemetryComparison,
  computeTrackDominance,
  projectTrackPoint,
  type TelemetryTrace,
  type TrackMapData,
} from "@/lib/telemetry";

export interface TelemetryAssetOption {
  sessionType: string;
  driverId: string | null;
  driverName: string | null;
  abbreviation: string | null;
  lapNumber: number | null;
  storageKey: string;
}

export function TelemetryOverlay({
  assets,
  trackMapKey,
  initialSession,
  initialDriverA,
  initialDriverB,
}: {
  assets: TelemetryAssetOption[];
  trackMapKey: string | null;
  initialSession?: string;
  initialDriverA?: string;
  initialDriverB?: string;
}) {
  const sessions = useMemo(
    () => Array.from(new Set(assets.map((a) => a.sessionType))),
    [assets],
  );
  const [session, setSession] = useState<string>(
    initialSession && sessions.includes(initialSession)
      ? initialSession
      : (sessions.includes("Q") ? "Q" : (sessions[0] ?? "Q")),
  );

  const sessionAssets = useMemo(
    () => assets.filter((a) => a.sessionType === session && a.driverId),
    [assets, session],
  );

  const [driverA, setDriverA] = useState<string>(
    initialDriverA && sessionAssets.some((a) => a.driverId === initialDriverA)
      ? initialDriverA
      : (sessionAssets[0]?.driverId ?? ""),
  );
  const [driverB, setDriverB] = useState<string>(
    initialDriverB && sessionAssets.some((a) => a.driverId === initialDriverB)
      ? initialDriverB
      : (sessionAssets[1]?.driverId ?? sessionAssets[0]?.driverId ?? ""),
  );

  // Keep driver selections valid when switching sessions
  useEffect(() => {
    if (!sessionAssets.some((a) => a.driverId === driverA)) {
      setDriverA(sessionAssets[0]?.driverId ?? "");
    }
    if (!sessionAssets.some((a) => a.driverId === driverB)) {
      setDriverB(
        sessionAssets[1]?.driverId ?? sessionAssets[0]?.driverId ?? "",
      );
    }
  }, [sessionAssets, driverA, driverB]);

  const assetA = sessionAssets.find((a) => a.driverId === driverA);
  const assetB = sessionAssets.find((a) => a.driverId === driverB);

  const [traceA, setTraceA] = useState<TelemetryTrace | null>(null);
  const [traceB, setTraceB] = useState<TelemetryTrace | null>(null);
  const [trackMap, setTrackMap] = useState<TrackMapData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!trackMapKey) {
      setTrackMap(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/telemetry?key=${encodeURIComponent(trackMapKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: TrackMapData | null) => {
        if (!cancelled) setTrackMap(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [trackMapKey]);

  useEffect(() => {
    if (!assetA || !assetB) return;
    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetch(`/api/telemetry?key=${encodeURIComponent(assetA.storageKey)}`).then(
        (r) => (r.ok ? r.json() : null),
      ),
      fetch(`/api/telemetry?key=${encodeURIComponent(assetB.storageKey)}`).then(
        (r) => (r.ok ? r.json() : null),
      ),
    ])
      .then(([a, b]: [TelemetryTrace | null, TelemetryTrace | null]) => {
        if (!cancelled) {
          setTraceA(a);
          setTraceB(b);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [assetA?.storageKey, assetB?.storageKey]);

  const comparison = useMemo(() => {
    if (!traceA || !traceB) return null;
    return computeTelemetryComparison(traceA, traceB);
  }, [traceA, traceB]);

  const dominance = useMemo(() => {
    if (!trackMap || !traceA || !traceB) return [];
    return computeTrackDominance(trackMap, traceA, traceB, 24);
  }, [trackMap, traceA, traceB]);

  const speedOption = useMemo<EChartsCoreOption>(() => {
    if (!traceA || !traceB || !comparison) return {};
    return {
      tooltip: { trigger: "axis" },
      legend: { top: 2 },
      grid: { left: 50, right: 16, top: 30, bottom: 24 },
      xAxis: { type: "category", data: comparison.dist, show: false },
      yAxis: { type: "value", name: "km/h", scale: true },
      series: [
        {
          name: traceA.meta.abbreviation,
          type: "line",
          showSymbol: false,
          color: "#e10600",
          lineStyle: { width: 2 },
          data: traceA.speed.slice(0, comparison.dist.length),
        },
        {
          name: traceB.meta.abbreviation,
          type: "line",
          showSymbol: false,
          color: "#2563eb",
          lineStyle: { width: 2 },
          data: traceB.speed.slice(0, comparison.dist.length),
        },
      ],
    };
  }, [traceA, traceB, comparison]);

  const deltaOption = useMemo<EChartsCoreOption>(() => {
    if (!traceA || !traceB || !comparison) return {};
    return {
      tooltip: { trigger: "axis" },
      grid: { left: 50, right: 16, top: 18, bottom: 24 },
      xAxis: { type: "category", data: comparison.dist, show: false },
      yAxis: { type: "value", name: "Δ s" },
      series: [
        {
          name: `${traceA.meta.abbreviation} vs ${traceB.meta.abbreviation}`,
          type: "line",
          showSymbol: false,
          color: "#18181b",
          lineStyle: { width: 2 },
          areaStyle: { opacity: 0.12 },
          data: comparison.deltaSec,
        },
      ],
    };
  }, [traceA, traceB, comparison]);

  const throttleBrakeOption = useMemo<EChartsCoreOption>(() => {
    if (!traceA || !traceB || !comparison) return {};
    return {
      tooltip: { trigger: "axis" },
      legend: { top: 2 },
      grid: { left: 50, right: 16, top: 30, bottom: 24 },
      xAxis: { type: "category", data: comparison.dist, show: false },
      yAxis: { type: "value", name: "%", min: 0, max: 100 },
      series: [
        {
          name: `${traceA.meta.abbreviation} Thr`,
          type: "line",
          showSymbol: false,
          color: "#e10600",
          lineStyle: { width: 1.8 },
          data: traceA.throttle.slice(0, comparison.dist.length),
        },
        {
          name: `${traceB.meta.abbreviation} Thr`,
          type: "line",
          showSymbol: false,
          color: "#2563eb",
          lineStyle: { width: 1.8 },
          data: traceB.throttle.slice(0, comparison.dist.length),
        },
        {
          name: `${traceA.meta.abbreviation} Brk`,
          type: "line",
          showSymbol: false,
          color: "#f97316",
          lineStyle: { width: 1.2, type: "dashed" },
          data: traceA.brake
            .slice(0, comparison.dist.length)
            .map((v) => v * 100),
        },
      ],
    };
  }, [traceA, traceB, comparison]);

  const gearOption = useMemo<EChartsCoreOption>(() => {
    if (!traceA || !traceB || !comparison) return {};
    return {
      tooltip: { trigger: "axis" },
      grid: { left: 50, right: 16, top: 18, bottom: 28 },
      xAxis: {
        type: "category",
        data: comparison.dist,
        name: "Distance (m)",
        nameLocation: "middle",
        nameGap: 18,
      },
      yAxis: { type: "value", name: "Gear", min: 1, max: 8, minInterval: 1 },
      series: [
        {
          name: traceA.meta.abbreviation,
          type: "line",
          step: "end",
          showSymbol: false,
          color: "#e10600",
          lineStyle: { width: 1.8 },
          data: traceA.gear.slice(0, comparison.dist.length),
        },
        {
          name: traceB.meta.abbreviation,
          type: "line",
          step: "end",
          showSymbol: false,
          color: "#2563eb",
          lineStyle: { width: 1.8 },
          data: traceB.gear.slice(0, comparison.dist.length),
        },
      ],
    };
  }, [traceA, traceB, comparison]);

  if (assets.length === 0) {
    return (
      <div className="ref-card p-6 text-center text-xs text-zinc-500">
        No telemetry traces available for this race yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="ref-card flex flex-wrap items-center gap-4 p-3 text-xs">
        <label className="flex items-center gap-2 font-semibold text-zinc-700">
          Session
          <select
            value={session}
            onChange={(e) => setSession(e.target.value)}
            className="rounded border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-900"
          >
            {sessions.map((s) => (
              <option key={s} value={s}>
                {s === "Q"
                  ? "Qualifying"
                  : s === "R"
                    ? "Race"
                    : s === "S"
                      ? "Sprint"
                      : "Sprint Qualifying"}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 font-semibold text-red-700">
          Driver A
          <select
            value={driverA}
            onChange={(e) => setDriverA(e.target.value)}
            className="rounded border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-900"
          >
            {sessionAssets.map((a) => (
              <option key={a.storageKey} value={a.driverId!}>
                {a.driverName} ({a.abbreviation}) — Lap {a.lapNumber}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 font-semibold text-blue-700">
          Driver B
          <select
            value={driverB}
            onChange={(e) => setDriverB(e.target.value)}
            className="rounded border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-900"
          >
            {sessionAssets.map((a) => (
              <option key={a.storageKey} value={a.driverId!}>
                {a.driverName} ({a.abbreviation}) — Lap {a.lapNumber}
              </option>
            ))}
          </select>
        </label>

        {loading && <span className="text-zinc-500">Loading traces...</span>}
      </div>

      {traceA && traceB && comparison && (
        <>
          {/* Summary Metrics */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="ref-card p-3">
              <div className="font-semibold uppercase text-zinc-500">
                Lap Time
              </div>
              <div className="mt-1 flex items-baseline justify-between tabular-nums">
                <span className="font-bold text-red-600">
                  {traceA.meta.abbreviation}:{" "}
                  {formatMillis(traceA.meta.lapTimeMillis)}
                </span>
                <span className="font-bold text-blue-600">
                  {traceB.meta.abbreviation}:{" "}
                  {formatMillis(traceB.meta.lapTimeMillis)}
                </span>
              </div>
            </div>

            <div className="ref-card p-3">
              <div className="font-semibold uppercase text-zinc-500">
                Top Speed
              </div>
              <div className="mt-1 flex items-baseline justify-between tabular-nums">
                <span className="font-bold text-red-600">
                  {comparison.summaryA.maxSpeed} km/h
                </span>
                <span className="font-bold text-blue-600">
                  {comparison.summaryB.maxSpeed} km/h
                </span>
              </div>
            </div>

            <div className="ref-card p-3">
              <div className="font-semibold uppercase text-zinc-500">
                Full Throttle %
              </div>
              <div className="mt-1 flex items-baseline justify-between tabular-nums">
                <span className="font-bold text-red-600">
                  {comparison.summaryA.fullThrottlePct}%
                </span>
                <span className="font-bold text-blue-600">
                  {comparison.summaryB.fullThrottlePct}%
                </span>
              </div>
            </div>

            <div className="ref-card p-3">
              <div className="font-semibold uppercase text-zinc-500">
                Braking %
              </div>
              <div className="mt-1 flex items-baseline justify-between tabular-nums">
                <span className="font-bold text-red-600">
                  {comparison.summaryA.brakingPct}%
                </span>
                <span className="font-bold text-blue-600">
                  {comparison.summaryB.brakingPct}%
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* Synchronized Telemetry Charts */}
            <div className="space-y-3 lg:col-span-2">
              <div className="ref-card p-2">
                <div className="px-2 text-[11px] font-bold uppercase text-zinc-500">
                  Speed (km/h)
                </div>
                <EChart option={speedOption} height={210} group="tel-sync" />
              </div>
              <div className="ref-card p-2">
                <div className="px-2 text-[11px] font-bold uppercase text-zinc-500">
                  Time Delta ({traceA.meta.abbreviation} −{" "}
                  {traceB.meta.abbreviation}, negative ={" "}
                  {traceA.meta.abbreviation} faster)
                </div>
                <EChart option={deltaOption} height={150} group="tel-sync" />
              </div>
              <div className="ref-card p-2">
                <div className="px-2 text-[11px] font-bold uppercase text-zinc-500">
                  Throttle &amp; Brake (%)
                </div>
                <EChart
                  option={throttleBrakeOption}
                  height={160}
                  group="tel-sync"
                />
              </div>
              <div className="ref-card p-2">
                <div className="px-2 text-[11px] font-bold uppercase text-zinc-500">
                  Gear
                </div>
                <EChart option={gearOption} height={140} group="tel-sync" />
              </div>
            </div>

            {/* Track Map Dominance */}
            <div className="ref-card flex flex-col gap-3 p-4 self-start lg:sticky lg:top-16">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-700">
                  Mini-Sector Track Dominance
                </h3>
                <div className="mt-1 flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                    {traceA.meta.abbreviation} (
                    {dominance.filter((s) => s.faster === "A").length})
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                    {traceB.meta.abbreviation} (
                    {dominance.filter((s) => s.faster === "B").length})
                  </span>
                </div>
              </div>

              {trackMap && dominance.length > 0 ? (
                <TrackDominanceSvg
                  trackMap={trackMap}
                  segments={dominance}
                />
              ) : (
                <div className="py-16 text-center text-xs text-zinc-400">
                  Track map unavailable
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function TrackDominanceSvg({
  trackMap,
  segments,
}: {
  trackMap: TrackMapData;
  segments: Array<{ points: Array<[number, number]>; faster: "A" | "B" | "TIE" }>;
}) {
  const rot = trackMap.rotationDeg ?? 0;

  const projectedTrack = trackMap.x.map((x, i) =>
    projectTrackPoint(x, trackMap.y[i], rot),
  );
  const projectedSegments = segments.map((seg) => ({
    faster: seg.faster,
    points: seg.points.map(([x, y]) => projectTrackPoint(x, y, rot)),
  }));
  const projectedCorners = (trackMap.corners ?? []).map((c) => {
    const [px, py] = projectTrackPoint(c.x, c.y, rot);
    return { ...c, px, py };
  });

  const allXs = projectedTrack.map((p) => p[0]);
  const allYs = projectedTrack.map((p) => p[1]);
  const minX = Math.min(...allXs);
  const maxX = Math.max(...allXs);
  const minY = Math.min(...allYs);
  const maxY = Math.max(...allYs);

  const size = 400;
  const pad = 32;
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min((size - pad * 2) / spanX, (size - pad * 2) / spanY);
  const offsetX = (size - spanX * scale) / 2;
  const offsetY = (size - spanY * scale) / 2;

  const toSvg = (px: number, py: number): [number, number] => [
    offsetX + (px - minX) * scale,
    offsetY + (py - minY) * scale,
  ];

  const trackSvgPts = projectedTrack.map(([px, py]) => toSvg(px, py));
  const startPt = trackSvgPts[0];

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-h-[380px]"
      aria-label="Circuit dominance map"
    >
      {/* Subtle outer track casing */}
      <polyline
        fill="none"
        stroke="#e4e4e7"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={trackSvgPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
      />

      {/* Colored mini-sectors */}
      {projectedSegments.map((seg, i) => {
        const svgPts = seg.points.map(([px, py]) => toSvg(px, py));
        return (
          <polyline
            key={i}
            fill="none"
            stroke={
              seg.faster === "A"
                ? "#e10600"
                : seg.faster === "B"
                  ? "#2563eb"
                  : "#71717a"
            }
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={svgPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
          />
        );
      })}

      {/* Start / Finish marker */}
      {startPt && (
        <g>
          <circle
            cx={startPt[0]}
            cy={startPt[1]}
            r={5}
            fill="#18181b"
            stroke="#ffffff"
            strokeWidth={2}
          />
          <text
            x={startPt[0] + 8}
            y={startPt[1] - 6}
            fontSize={9}
            fontWeight={700}
            fill="#18181b"
            stroke="#ffffff"
            strokeWidth={3}
            paintOrder="stroke"
          >
            S/F
          </text>
        </g>
      )}

      {/* Corner numbers */}
      {projectedCorners.map((c) => {
        const [cx, cy] = toSvg(c.px, c.py);
        return (
          <text
            key={`${c.number}${c.letter}`}
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={8.5}
            fontWeight={700}
            fill="#3f3f46"
            stroke="#ffffff"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {c.number}
            {c.letter}
          </text>
        );
      })}
    </svg>
  );
}
