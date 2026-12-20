import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ConstructorProfileTables } from "@/components/ConstructorProfileTables";
import { StatStrip } from "@/components/StatStrip";
import { formatInt, formatPct, formatPoints } from "@/lib/format";
import { getConstructorProfile } from "@/lib/queries";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getConstructorProfile(slug, false);
  if (!profile) return { title: "Constructor Not Found" };
  return {
    title: profile.constructor.name,
    description: `Formula 1 constructor statistics, season history, and team lineage for ${profile.constructor.fullName}.`,
  };
}

export default async function ConstructorProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const includeLineage = sp.view === "lineage";

  const profile = await getConstructorProfile(slug, includeLineage);
  if (!profile) notFound();

  const { constructor, lineage, lineageMembers, summary, seasons, topDrivers } =
    profile;
  const hasMultipleLineageMembers = lineageMembers.length > 1;

  const statItems = [
    {
      label: "Constructors' Titles",
      value: formatInt(summary.constructorsChampionships),
      highlight: summary.constructorsChampionships > 0,
    },
    {
      label: "Drivers' Titles",
      value: formatInt(summary.driversChampionships),
    },
    { label: "Race Starts", value: formatInt(summary.raceStarts) },
    { label: "Wins", value: formatInt(summary.wins) },
    { label: "Podiums", value: formatInt(summary.podiums) },
    { label: "Poles", value: formatInt(summary.poles) },
    { label: "1–2 Finishes", value: formatInt(summary.oneTwoFinishes) },
    {
      label: "Points",
      value: formatPoints(summary.points),
      sublabel: `Win% ${formatPct(summary.winPct)}`,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="ref-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {constructor.country && (
              <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {constructor.country}
              </div>
            )}
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
              {includeLineage && lineage
                ? `${lineage.displayName} (Full Lineage)`
                : constructor.name}
            </h1>
            <p className="text-xs text-zinc-500">
              {constructor.fullName}
              {summary.firstYear
                ? ` • ${summary.firstYear}–${summary.lastYear ?? ""} (${summary.seasonsCount} seasons)`
                : ""}
            </p>
          </div>

          {hasMultipleLineageMembers && (
            <div className="inline-flex rounded-md border border-zinc-300 bg-zinc-100 p-0.5 text-xs font-semibold">
              <Link
                href={`/constructors/${constructor.slug}`}
                className={`rounded px-3 py-1 transition-colors ${
                  !includeLineage
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {constructor.name} Only
              </Link>
              <Link
                href={`/constructors/${constructor.slug}?view=lineage`}
                className={`rounded px-3 py-1 transition-colors ${
                  includeLineage
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Combined Lineage ({lineageMembers.length})
              </Link>
            </div>
          )}
        </div>

        {hasMultipleLineageMembers && (
          <div className="border-t border-zinc-200 pt-3">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Team Lineage Chronology
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {lineageMembers.map((m, idx) => (
                <span key={m.constructorId} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <span className="text-zinc-400">&rarr;</span>}
                  <Link
                    href={`/constructors/${m.slug}`}
                    className={`rounded border px-2 py-0.5 ${
                      m.constructorId === constructor.id
                        ? "border-zinc-900 bg-zinc-900 font-semibold text-white"
                        : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    {m.name}{" "}
                    <span className="opacity-75">
                      ({m.yearFrom ?? "?"}–{m.yearTo ?? "present"})
                    </span>
                  </Link>
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <StatStrip items={statItems} />

      <ConstructorProfileTables
        seasons={seasons}
        topDrivers={topDrivers}
        showEntityColumn={includeLineage && hasMultipleLineageMembers}
      />
    </div>
  );
}
