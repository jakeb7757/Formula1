import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DriverProfileTables } from "@/components/DriverProfileTables";
import { StatStrip } from "@/components/StatStrip";
import {
  formatDate,
  formatDecimal,
  formatInt,
  formatPct,
  formatPoints,
} from "@/lib/format";
import { getDriverProfile } from "@/lib/queries";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getDriverProfile(slug);
  if (!profile) return { title: "Driver Not Found" };
  return {
    title: profile.driver.name,
    description: `Career Formula 1 statistics, season splits, and teammate head-to-head for ${profile.driver.fullName}.`,
  };
}

export default async function DriverProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getDriverProfile(slug);
  if (!profile) notFound();

  const { driver, career, seasons, teammateH2h, recentRaces } = profile;

  const statItems = [
    {
      label: "Championships",
      value: formatInt(career?.championships ?? 0),
      highlight: (career?.championships ?? 0) > 0,
    },
    { label: "Starts", value: formatInt(career?.raceStarts ?? 0) },
    { label: "Wins", value: formatInt(career?.wins ?? 0) },
    { label: "Podiums", value: formatInt(career?.podiums ?? 0) },
    { label: "Poles", value: formatInt(career?.poles ?? 0) },
    { label: "Fastest Laps", value: formatInt(career?.fastestLaps ?? 0) },
    { label: "Points", value: formatPoints(career?.points ?? 0) },
    {
      label: "Win %",
      value: formatPct(career?.winPct),
      sublabel: `Podium ${formatPct(career?.podiumPct)}`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Bio */}
      <section className="ref-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[11px] font-bold text-white">
                {driver.abbreviation}
              </span>
              {driver.permanentNumber && (
                <span className="rounded border border-zinc-300 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700">
                  #{driver.permanentNumber}
                </span>
              )}
              {driver.nationality && (
                <span className="text-xs font-medium text-zinc-500">
                  {driver.nationality}
                </span>
              )}
            </div>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
              {driver.name}
            </h1>
            <p className="text-xs text-zinc-500">
              Full name: {driver.fullName} &bull; Born:{" "}
              {formatDate(driver.dateOfBirth)} in {driver.placeOfBirth}
              {driver.dateOfDeath
                ? ` • Died: ${formatDate(driver.dateOfDeath)}`
                : ""}
            </p>
          </div>

          {career && (
            <div className="text-right text-xs text-zinc-600">
              <div className="font-semibold text-zinc-900">
                {career.firstYear}–{career.lastYear} ({career.seasonsCount}{" "}
                seasons)
              </div>
              <div>
                Avg Grid: {formatDecimal(career.avgGrid, 1)} &bull; Avg Finish:{" "}
                {formatDecimal(career.avgFinish, 1)} &bull; DNF:{" "}
                {formatPct(career.dnfPct)}
              </div>
            </div>
          )}
        </div>
      </section>

      <StatStrip items={statItems} />

      <DriverProfileTables seasons={seasons} teammateH2h={teammateH2h} />

      {/* Recent Race Results */}
      <section className="space-y-2">
        <h2 className="text-base font-bold text-zinc-900">
          Recent Grand Prix Results (Latest 25)
        </h2>
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-300 bg-zinc-100 text-[11px] font-semibold uppercase tracking-wide text-zinc-700">
              <tr>
                <th className="px-2.5 py-2">Date</th>
                <th className="px-2.5 py-2">Grand Prix</th>
                <th className="px-2.5 py-2">Constructor</th>
                <th className="px-2.5 py-2">Grid</th>
                <th className="px-2.5 py-2">Pos</th>
                <th className="px-2.5 py-2 text-right">Pts</th>
                <th className="px-2.5 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {recentRaces.map((r) => (
                <tr
                  key={r.raceId}
                  className={
                    r.positionNumber === 1
                      ? "bg-amber-50/70"
                      : "hover:bg-zinc-50"
                  }
                >
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-xs text-zinc-500 tabular-nums">
                    {r.date}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/races/${r.year}/${r.round}`}
                      className="ref-link font-medium"
                    >
                      {r.year} {r.gpName}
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
                  <td className="px-2.5 py-1.5 tabular-nums">
                    {r.gridPositionNumber ?? "—"}
                  </td>
                  <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                    {r.positionText}
                    {r.fastestLap && (
                      <span className="ml-1 rounded bg-purple-100 px-1 text-[10px] font-bold text-purple-700">
                        FL
                      </span>
                    )}
                  </td>
                  <td className="px-2.5 py-1.5 text-right tabular-nums">
                    {formatPoints(r.points)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-xs text-zinc-500">
                    {r.reasonRetired ?? "Finished"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
