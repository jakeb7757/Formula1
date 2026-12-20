"use client";

import Link from "next/link";
import { useState } from "react";

import { LapPaceChart, type LapRow } from "@/components/LapPaceChart";
import {
  TelemetryOverlay,
  type TelemetryAssetOption,
} from "@/components/TelemetryOverlay";
import {
  TyreStrategyChart,
  type StintRow,
  type WeatherRow,
} from "@/components/TyreStrategyChart";
import { formatMillis, formatPoints } from "@/lib/format";

export interface RaceAnalyticsData {
  hasAnalytics: boolean;
  stints: StintRow[];
  laps: LapRow[];
  weather: WeatherRow[];
  trackMapKey: string | null;
  telemetryTraces: TelemetryAssetOption[];
}

export interface RaceBoxScoreTabsProps {
  year: number;
  round: number;
  analytics?: RaceAnalyticsData;
  raceClassification: Array<{
    positionDisplayOrder: number;
    positionNumber: number | null;
    positionText: string;
    driverNumber: string;
    driverId: string;
    driverSlug: string;
    driverName: string;
    constructorSlug: string;
    constructorName: string;
    laps: number | null;
    timeText: string | null;
    gapText: string | null;
    reasonRetired: string | null;
    points: string | null;
    gridPositionNumber: number | null;
    positionsGained: number | null;
    pitStops: number | null;
    fastestLap: boolean | null;
    polePosition: boolean | null;
    sharedCar: boolean;
  }>;
  qualifying: Array<{
    positionDisplayOrder: number;
    positionNumber: number | null;
    positionText: string;
    driverNumber: string;
    driverSlug: string;
    driverName: string;
    constructorSlug: string;
    constructorName: string;
    timeText: string | null;
    q1Text: string | null;
    q2Text: string | null;
    q3Text: string | null;
    gapMillis: number | null;
    laps: number | null;
  }>;
  sprint: Array<{
    positionDisplayOrder: number;
    positionNumber: number | null;
    positionText: string;
    driverNumber: string;
    driverSlug: string;
    driverName: string;
    constructorSlug: string;
    constructorName: string;
    laps: number | null;
    timeText: string | null;
    reasonRetired: string | null;
    points: string | null;
    gridPositionNumber: number | null;
    positionsGained: number | null;
  }>;
  sprintQualifying: Array<{
    positionDisplayOrder: number;
    positionNumber: number | null;
    positionText: string;
    driverNumber: string;
    driverSlug: string;
    driverName: string;
    constructorSlug: string;
    constructorName: string;
    timeText: string | null;
    q1Text: string | null;
    q2Text: string | null;
    q3Text: string | null;
    gapMillis: number | null;
    laps: number | null;
  }>;
  pitStops: Array<{
    positionDisplayOrder: number;
    driverSlug: string;
    driverName: string;
    constructorSlug: string;
    constructorName: string;
    stop: number;
    lap: number;
    timeText: string | null;
    timeMillis: number | null;
  }>;
  fastestLaps: Array<{
    positionDisplayOrder: number;
    positionNumber: number | null;
    driverSlug: string;
    driverName: string;
    constructorSlug: string;
    constructorName: string;
    lap: number | null;
    timeText: string | null;
    timeMillis: number | null;
    gapMillis: number | null;
  }>;
}

type TabId =
  | "race"
  | "qualifying"
  | "sprint"
  | "sprint_qualifying"
  | "pit_stops"
  | "fastest_laps"
  | "strategy"
  | "pace"
  | "telemetry";

export function RaceBoxScoreTabs({
  year,
  round,
  analytics,
  raceClassification,
  qualifying,
  sprint,
  sprintQualifying,
  pitStops,
  fastestLaps,
}: RaceBoxScoreTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>("race");
  const driverOrder = raceClassification.map((r) => r.driverId);

  const tabs: Array<{ id: TabId; label: string; count?: number }> = [
    { id: "race", label: "Race Classification", count: raceClassification.length },
    { id: "qualifying", label: "Qualifying", count: qualifying.length },
    ...(sprint.length > 0
      ? [{ id: "sprint" as const, label: "Sprint", count: sprint.length }]
      : []),
    ...(sprintQualifying.length > 0
      ? [
          {
            id: "sprint_qualifying" as const,
            label: "Sprint Qualifying",
            count: sprintQualifying.length,
          },
        ]
      : []),
    ...(pitStops.length > 0
      ? [
          {
            id: "pit_stops" as const,
            label: "Pit Stops",
            count: pitStops.length,
          },
        ]
      : []),
    ...(fastestLaps.length > 0
      ? [
          {
            id: "fastest_laps" as const,
            label: "Fastest Laps",
            count: fastestLaps.length,
          },
        ]
      : []),
    ...(analytics && analytics.stints.length > 0
      ? [{ id: "strategy" as const, label: "Tyre Strategy" }]
      : []),
    ...(analytics && analytics.laps.length > 0
      ? [{ id: "pace" as const, label: "Lap Pace" }]
      : []),
    ...(analytics && analytics.telemetryTraces.length > 0
      ? [{ id: "telemetry" as const, label: "Telemetry Overlay" }]
      : []),
  ];

  const hasKnockoutQuali = qualifying.some(
    (q) => q.q1Text || q.q2Text || q.q3Text,
  );
  const hasSprintKnockout = sprintQualifying.some(
    (q) => q.q1Text || q.q2Text || q.q3Text,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === t.id
                  ? "bg-zinc-900 text-white"
                  : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {t.label}
              {t.count !== undefined ? ` (${t.count})` : ""}
            </button>
          ))}
        </div>

        {year >= 2018 && !analytics?.hasAnalytics && (
          <span className="rounded border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] text-zinc-500">
            Sync telemetry:{" "}
            <code className="font-mono">
              f1-etl sync-session {year} {round}
            </code>
          </span>
        )}
      </div>

      {activeTab === "race" && (
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
              <tr>
                <th className="px-2.5 py-2">Pos</th>
                <th className="px-2.5 py-2">No</th>
                <th className="px-2.5 py-2">Driver</th>
                <th className="px-2.5 py-2">Constructor</th>
                <th className="px-2.5 py-2 text-right">Laps</th>
                <th className="px-2.5 py-2">Time / Retired</th>
                <th className="px-2.5 py-2 text-right">Grid</th>
                <th className="px-2.5 py-2 text-right">+/-</th>
                <th className="px-2.5 py-2 text-right">Stops</th>
                <th className="px-2.5 py-2 text-right">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {raceClassification.map((r) => (
                <tr
                  key={r.positionDisplayOrder}
                  className={
                    r.positionNumber === 1
                      ? "bg-amber-50/70"
                      : "hover:bg-zinc-50"
                  }
                >
                  <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                    {r.positionText}
                  </td>
                  <td className="px-2.5 py-1.5 text-xs text-zinc-500 tabular-nums">
                    {r.driverNumber}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/drivers/${r.driverSlug}`}
                      className="ref-link font-medium"
                    >
                      {r.driverName}
                    </Link>
                    {r.fastestLap && (
                      <span className="ml-1.5 rounded bg-purple-100 px-1 text-[10px] font-bold text-purple-700">
                        FL
                      </span>
                    )}
                    {r.sharedCar && (
                      <span className="ml-1.5 rounded bg-zinc-200 px-1 text-[10px] font-semibold text-zinc-700">
                        Shared
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/constructors/${r.constructorSlug}`}
                      className="text-zinc-700 hover:underline"
                    >
                      {r.constructorName}
                    </Link>
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {r.laps ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-zinc-700">
                    {r.reasonRetired ?? r.gapText ?? r.timeText ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {r.gridPositionNumber ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {r.positionsGained !== null ? (
                      <span
                        className={
                          r.positionsGained > 0
                            ? "text-emerald-700 font-semibold"
                            : r.positionsGained < 0
                              ? "text-red-600"
                              : "text-zinc-500"
                        }
                      >
                        {r.positionsGained > 0
                          ? `+${r.positionsGained}`
                          : r.positionsGained}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {r.pitStops ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums">
                    {formatPoints(r.points)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "qualifying" && (
        <QualiTable rows={qualifying} hasKnockout={hasKnockoutQuali} />
      )}

      {activeTab === "sprint_qualifying" && (
        <QualiTable rows={sprintQualifying} hasKnockout={hasSprintKnockout} />
      )}

      {activeTab === "sprint" && (
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
              <tr>
                <th className="px-2.5 py-2">Pos</th>
                <th className="px-2.5 py-2">No</th>
                <th className="px-2.5 py-2">Driver</th>
                <th className="px-2.5 py-2">Constructor</th>
                <th className="px-2.5 py-2 text-right">Laps</th>
                <th className="px-2.5 py-2">Time / Retired</th>
                <th className="px-2.5 py-2 text-right">Grid</th>
                <th className="px-2.5 py-2 text-right">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {sprint.map((r) => (
                <tr key={r.positionDisplayOrder} className="hover:bg-zinc-50">
                  <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                    {r.positionText}
                  </td>
                  <td className="px-2.5 py-1.5 text-xs text-zinc-500 tabular-nums">
                    {r.driverNumber}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/drivers/${r.driverSlug}`}
                      className="ref-link font-medium"
                    >
                      {r.driverName}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/constructors/${r.constructorSlug}`}
                      className="text-zinc-700 hover:underline"
                    >
                      {r.constructorName}
                    </Link>
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {r.laps ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 tabular-nums text-zinc-700">
                    {r.reasonRetired ?? r.timeText ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {r.gridPositionNumber ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums">
                    {formatPoints(r.points)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "pit_stops" && (
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
              <tr>
                <th className="px-2.5 py-2">#</th>
                <th className="px-2.5 py-2">Driver</th>
                <th className="px-2.5 py-2">Constructor</th>
                <th className="px-2.5 py-2 text-right">Stop</th>
                <th className="px-2.5 py-2 text-right">Lap</th>
                <th className="px-2.5 py-2 text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {pitStops.map((p) => (
                <tr key={p.positionDisplayOrder} className="hover:bg-zinc-50">
                  <td className="px-2.5 py-1.5 text-xs text-zinc-500 tabular-nums">
                    {p.positionDisplayOrder}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/drivers/${p.driverSlug}`}
                      className="ref-link font-medium"
                    >
                      {p.driverName}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/constructors/${p.constructorSlug}`}
                      className="text-zinc-700 hover:underline"
                    >
                      {p.constructorName}
                    </Link>
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {p.stop}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {p.lap}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-medium tabular-nums">
                    {p.timeText ?? formatMillis(p.timeMillis)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "fastest_laps" && (
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
              <tr>
                <th className="px-2.5 py-2">Pos</th>
                <th className="px-2.5 py-2">Driver</th>
                <th className="px-2.5 py-2">Constructor</th>
                <th className="px-2.5 py-2 text-right">Lap</th>
                <th className="px-2.5 py-2 text-right">Time</th>
                <th className="px-2.5 py-2 text-right">Gap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {fastestLaps.map((fl) => (
                <tr key={fl.positionDisplayOrder} className="hover:bg-zinc-50">
                  <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                    {fl.positionNumber ?? fl.positionDisplayOrder}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/drivers/${fl.driverSlug}`}
                      className="ref-link font-medium"
                    >
                      {fl.driverName}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/constructors/${fl.constructorSlug}`}
                      className="text-zinc-700 hover:underline"
                    >
                      {fl.constructorName}
                    </Link>
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {fl.lap ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-medium tabular-nums">
                    {fl.timeText ?? formatMillis(fl.timeMillis)}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums text-zinc-500">
                    {fl.gapMillis ? `+${(fl.gapMillis / 1000).toFixed(3)}s` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "strategy" && analytics && (
        <TyreStrategyChart
          stints={analytics.stints}
          driverOrder={driverOrder}
          weather={analytics.weather}
        />
      )}

      {activeTab === "pace" && analytics && (
        <LapPaceChart laps={analytics.laps} driverOrder={driverOrder} />
      )}

      {activeTab === "telemetry" && analytics && (
        <TelemetryOverlay
          assets={analytics.telemetryTraces}
          trackMapKey={analytics.trackMapKey}
        />
      )}
    </div>
  );
}

function QualiTable({
  rows,
  hasKnockout,
}: {
  rows: RaceBoxScoreTabsProps["qualifying"];
  hasKnockout: boolean;
}) {
  if (rows.length === 0) {
    return (
      <div className="ref-card p-6 text-center text-xs text-zinc-500">
        No qualifying data recorded for this session.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
      <table className="w-full text-left text-[13px]">
        <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
          <tr>
            <th className="px-2.5 py-2">Pos</th>
            <th className="px-2.5 py-2">No</th>
            <th className="px-2.5 py-2">Driver</th>
            <th className="px-2.5 py-2">Constructor</th>
            {hasKnockout ? (
              <>
                <th className="px-2.5 py-2 text-right">Q1</th>
                <th className="px-2.5 py-2 text-right">Q2</th>
                <th className="px-2.5 py-2 text-right">Q3</th>
              </>
            ) : (
              <th className="px-2.5 py-2 text-right">Time</th>
            )}
            <th className="px-2.5 py-2 text-right">Gap</th>
            <th className="px-2.5 py-2 text-right">Laps</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200">
          {rows.map((q) => (
            <tr
              key={q.positionDisplayOrder}
              className={
                q.positionNumber === 1 ? "bg-amber-50/70" : "hover:bg-zinc-50"
              }
            >
              <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                {q.positionText}
              </td>
              <td className="px-2.5 py-1.5 text-xs text-zinc-500 tabular-nums">
                {q.driverNumber}
              </td>
              <td className="whitespace-nowrap px-2.5 py-1.5">
                <Link
                  href={`/drivers/${q.driverSlug}`}
                  className="ref-link font-medium"
                >
                  {q.driverName}
                </Link>
              </td>
              <td className="whitespace-nowrap px-2.5 py-1.5">
                <Link
                  href={`/constructors/${q.constructorSlug}`}
                  className="text-zinc-700 hover:underline"
                >
                  {q.constructorName}
                </Link>
              </td>
              {hasKnockout ? (
                <>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {q.q1Text ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {q.q2Text ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums">
                    {q.q3Text ?? "—"}
                  </td>
                </>
              ) : (
                <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums">
                  {q.timeText ?? "—"}
                </td>
              )}
              <td className="px-2.5 py-1.5 text-right tabular-nums text-zinc-500">
                {q.gapMillis ? `+${(q.gapMillis / 1000).toFixed(3)}s` : "—"}
              </td>
              <td className="px-2.5 py-1.5 text-right tabular-nums">
                {q.laps ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
