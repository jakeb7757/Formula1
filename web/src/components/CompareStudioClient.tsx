"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  TelemetryOverlay,
  type TelemetryAssetOption,
} from "@/components/TelemetryOverlay";
import { formatGapPct, formatInt, formatPct, formatPoints } from "@/lib/format";

export interface SyncedRaceOption {
  raceId: number;
  year: number;
  round: number;
  gpName: string;
  trackMapKey: string | null;
  traces: TelemetryAssetOption[];
}

export interface DriverShortOption {
  id: string;
  slug: string;
  name: string;
  wins: number;
  raceStarts: number;
}

export interface DriverComparisonPayload {
  driverA: {
    driver: { slug: string; name: string; abbreviation: string };
    career: {
      championships: number;
      raceStarts: number;
      wins: number;
      podiums: number;
      poles: number;
      fastestLaps: number;
      points: string;
      winPct: string | null;
      podiumPct: string | null;
    } | null;
  };
  driverB: {
    driver: { slug: string; name: string; abbreviation: string };
    career: {
      championships: number;
      raceStarts: number;
      wins: number;
      podiums: number;
      poles: number;
      fastestLaps: number;
      points: string;
      winPct: string | null;
      podiumPct: string | null;
    } | null;
  };
  sharedH2h: Array<{
    year: number;
    constructorName: string;
    constructorSlug: string;
    sharedRaces: number;
    raceWinsSelf: number;
    raceWinsTeammate: number;
    qualiWinsSelf: number;
    qualiWinsTeammate: number;
    medianQualiGapPct: number | null;
  }>;
}

export function CompareStudioClient({
  syncedRaces,
  driversList,
  initialComparison,
  initialTab,
  initialRaceId,
  initialSession,
  initialDriverA,
  initialDriverB,
}: {
  syncedRaces: SyncedRaceOption[];
  driversList: DriverShortOption[];
  initialComparison: DriverComparisonPayload | null;
  initialTab: "telemetry" | "h2h";
  initialRaceId?: number;
  initialSession?: string;
  initialDriverA?: string;
  initialDriverB?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"telemetry" | "h2h">(initialTab);
  const [selectedRaceId, setSelectedRaceId] = useState<number>(
    initialRaceId && syncedRaces.some((r) => r.raceId === initialRaceId)
      ? initialRaceId
      : (syncedRaces[0]?.raceId ?? 0),
  );

  const [slugA, setSlugA] = useState<string>(
    initialComparison?.driverA.driver.slug ?? "lewis-hamilton",
  );
  const [slugB, setSlugB] = useState<string>(
    initialComparison?.driverB.driver.slug ?? "max-verstappen",
  );

  const selectedRace = syncedRaces.find((r) => r.raceId === selectedRaceId);

  const applyH2H = () => {
    router.push(`/compare?tab=h2h&a=${slugA}&b=${slugB}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 border-b border-zinc-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("telemetry")}
          className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            tab === "telemetry"
              ? "bg-zinc-900 text-white"
              : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          Telemetry Overlay Studio
        </button>
        <button
          type="button"
          onClick={() => setTab("h2h")}
          className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            tab === "h2h"
              ? "bg-zinc-900 text-white"
              : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          Career &amp; Teammate Head-to-Head
        </button>
      </div>

      {tab === "telemetry" && (
        <div className="space-y-4">
          {syncedRaces.length === 0 ? (
            <div className="ref-card p-8 text-center text-sm text-zinc-600">
              No FastF1 telemetry sessions synced yet. Run{" "}
              <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs">
                .venv/bin/f1-etl sync-session 2024 12
              </code>{" "}
              to ingest a Grand Prix.
            </div>
          ) : (
            <>
              <div className="ref-card flex flex-wrap items-center gap-3 p-3 text-xs">
                <label className="flex items-center gap-2 font-semibold text-zinc-700">
                  Grand Prix
                  <select
                    value={selectedRaceId}
                    onChange={(e) => setSelectedRaceId(Number(e.target.value))}
                    className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900"
                  >
                    {syncedRaces.map((r) => (
                      <option key={r.raceId} value={r.raceId}>
                        {r.year} R{r.round} — {r.gpName}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedRace && (
                  <Link
                    href={`/races/${selectedRace.year}/${selectedRace.round}`}
                    className="ml-auto text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Open Race Box Score &rarr;
                  </Link>
                )}
              </div>

              {selectedRace && (
                <TelemetryOverlay
                  key={selectedRace.raceId}
                  assets={selectedRace.traces}
                  trackMapKey={selectedRace.trackMapKey}
                  initialSession={initialSession}
                  initialDriverA={initialDriverA}
                  initialDriverB={initialDriverB}
                />
              )}
            </>
          )}
        </div>
      )}

      {tab === "h2h" && (
        <div className="space-y-5">
          <div className="ref-card flex flex-wrap items-center gap-3 p-3 text-xs">
            <label className="flex items-center gap-2 font-semibold text-red-700">
              Driver A
              <select
                value={slugA}
                onChange={(e) => setSlugA(e.target.value)}
                className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900"
              >
                {driversList.map((d) => (
                  <option key={d.id} value={d.slug}>
                    {d.name} ({d.wins}W / {d.raceStarts}S)
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 font-semibold text-blue-700">
              Driver B
              <select
                value={slugB}
                onChange={(e) => setSlugB(e.target.value)}
                className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900"
              >
                {driversList.map((d) => (
                  <option key={d.id} value={d.slug}>
                    {d.name} ({d.wins}W / {d.raceStarts}S)
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={applyH2H}
              className="rounded bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Compare
            </button>
          </div>

          {initialComparison && (
            <>
              <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
                    <tr>
                      <th className="px-3 py-2">Metric</th>
                      <th className="px-3 py-2 text-right text-red-700">
                        <Link
                          href={`/drivers/${initialComparison.driverA.driver.slug}`}
                          className="hover:underline"
                        >
                          {initialComparison.driverA.driver.name}
                        </Link>
                      </th>
                      <th className="px-3 py-2 text-right text-blue-700">
                        <Link
                          href={`/drivers/${initialComparison.driverB.driver.slug}`}
                          className="hover:underline"
                        >
                          {initialComparison.driverB.driver.name}
                        </Link>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 tabular-nums">
                    {[
                      [
                        "Championships",
                        formatInt(
                          initialComparison.driverA.career?.championships ?? 0,
                        ),
                        formatInt(
                          initialComparison.driverB.career?.championships ?? 0,
                        ),
                      ],
                      [
                        "Race Starts",
                        formatInt(
                          initialComparison.driverA.career?.raceStarts ?? 0,
                        ),
                        formatInt(
                          initialComparison.driverB.career?.raceStarts ?? 0,
                        ),
                      ],
                      [
                        "Wins",
                        formatInt(initialComparison.driverA.career?.wins ?? 0),
                        formatInt(initialComparison.driverB.career?.wins ?? 0),
                      ],
                      [
                        "Podiums",
                        formatInt(
                          initialComparison.driverA.career?.podiums ?? 0,
                        ),
                        formatInt(
                          initialComparison.driverB.career?.podiums ?? 0,
                        ),
                      ],
                      [
                        "Pole Positions",
                        formatInt(initialComparison.driverA.career?.poles ?? 0),
                        formatInt(initialComparison.driverB.career?.poles ?? 0),
                      ],
                      [
                        "Fastest Laps",
                        formatInt(
                          initialComparison.driverA.career?.fastestLaps ?? 0,
                        ),
                        formatInt(
                          initialComparison.driverB.career?.fastestLaps ?? 0,
                        ),
                      ],
                      [
                        "Career Points",
                        formatPoints(
                          initialComparison.driverA.career?.points ?? 0,
                        ),
                        formatPoints(
                          initialComparison.driverB.career?.points ?? 0,
                        ),
                      ],
                      [
                        "Win %",
                        formatPct(initialComparison.driverA.career?.winPct),
                        formatPct(initialComparison.driverB.career?.winPct),
                      ],
                      [
                        "Podium %",
                        formatPct(initialComparison.driverA.career?.podiumPct),
                        formatPct(initialComparison.driverB.career?.podiumPct),
                      ],
                    ].map(([label, valA, valB]) => (
                      <tr key={label} className="hover:bg-zinc-50">
                        <td className="px-3 py-1.5 font-medium text-zinc-700">
                          {label}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold">
                          {valA}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold">
                          {valB}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {initialComparison.sharedH2h.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-zinc-900">
                    Shared Teammate Seasons
                  </h3>
                  <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
                    <table className="w-full text-left text-[13px]">
                      <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
                        <tr>
                          <th className="px-3 py-2">Year</th>
                          <th className="px-3 py-2">Team</th>
                          <th className="px-3 py-2 text-right">Shared</th>
                          <th className="px-3 py-2 text-right">Quali H2H</th>
                          <th className="px-3 py-2 text-right">Med Quali Gap</th>
                          <th className="px-3 py-2 text-right">Race H2H</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 tabular-nums">
                        {initialComparison.sharedH2h.map((h) => (
                          <tr
                            key={`${h.year}-${h.constructorSlug}`}
                            className="hover:bg-zinc-50"
                          >
                            <td className="px-3 py-1.5 font-semibold">
                              <Link
                                href={`/seasons/${h.year}`}
                                className="ref-link"
                              >
                                {h.year}
                              </Link>
                            </td>
                            <td className="px-3 py-1.5">
                              <Link
                                href={`/constructors/${h.constructorSlug}`}
                                className="ref-link"
                              >
                                {h.constructorName}
                              </Link>
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              {h.sharedRaces}
                            </td>
                            <td className="px-3 py-1.5 text-right font-semibold">
                              {h.qualiWinsSelf}–{h.qualiWinsTeammate}
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              {formatGapPct(h.medianQualiGapPct)}
                            </td>
                            <td className="px-3 py-1.5 text-right font-semibold">
                              {h.raceWinsSelf}–{h.raceWinsTeammate}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
