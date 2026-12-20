import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { formatDate, formatInt, formatPoints } from "@/lib/format";
import { getSeasonDetail } from "@/lib/queries";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ year: string }>;
}): Promise<Metadata> {
  const { year } = await params;
  return {
    title: `${year} Season`,
    description: `${year} Formula 1 World Championship standings, race calendar, and Grand Prix winners.`,
  };
}

export default async function SeasonDetailPage({
  params,
}: {
  params: Promise<{ year: string }>;
}) {
  const { year: rawYear } = await params;
  const yearNum = Number(rawYear);
  if (!Number.isInteger(yearNum)) notFound();

  const data = await getSeasonDetail(yearNum);
  if (!data) notFound();

  return (
    <div className="space-y-6">
      <section className="ref-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Formula 1 World Championship
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            {data.year} Season
          </h1>
          <p className="text-xs text-zinc-500">
            {data.races.length} Grands Prix scheduled
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          {data.prevYear !== null && (
            <Link
              href={`/seasons/${data.prevYear}`}
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
            >
              &larr; {data.prevYear}
            </Link>
          )}
          <Link
            href="/seasons"
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
          >
            All Seasons
          </Link>
          {data.nextYear !== null && (
            <Link
              href={`/seasons/${data.nextYear}`}
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
            >
              {data.nextYear} &rarr;
            </Link>
          )}
        </div>
      </section>

      {/* Standings */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="ref-card overflow-hidden">
          <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-bold text-zinc-900">
            Drivers&apos; Championship Standings
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase text-zinc-500">
                <tr>
                  <th className="px-2.5 py-2">Pos</th>
                  <th className="px-2.5 py-2">Driver</th>
                  <th className="px-2.5 py-2 text-right">Wins</th>
                  <th className="px-2.5 py-2 text-right">Podiums</th>
                  <th className="px-2.5 py-2 text-right">Poles</th>
                  <th className="px-2.5 py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.driverStandings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-3 py-4 text-center text-xs text-zinc-500"
                    >
                      No driver standings recorded yet for {data.year}.
                    </td>
                  </tr>
                ) : (
                  data.driverStandings.map((d) => (
                    <tr
                      key={d.driverId}
                      className={
                        d.championshipWon
                          ? "bg-amber-50/80"
                          : "hover:bg-zinc-50"
                      }
                    >
                      <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                        {d.positionText}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <Link
                          href={`/drivers/${d.driverSlug}`}
                          className="ref-link font-medium"
                        >
                          {d.driverName}
                        </Link>
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInt(d.wins ?? 0)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInt(d.podiums ?? 0)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInt(d.poles ?? 0)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                        {formatPoints(d.pointsNum)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ref-card overflow-hidden">
          <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-bold text-zinc-900">
            Constructors&apos; Championship Standings
          </div>
          {data.constructorStandings.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              {data.year < 1958
                ? "The World Constructors' Championship was first awarded in 1958."
                : `No constructor standings recorded yet for ${data.year}.`}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase text-zinc-500">
                  <tr>
                    <th className="px-2.5 py-2">Pos</th>
                    <th className="px-2.5 py-2">Constructor</th>
                    <th className="px-2.5 py-2 text-right">Wins</th>
                    <th className="px-2.5 py-2 text-right">Podiums</th>
                    <th className="px-2.5 py-2 text-right">Poles</th>
                    <th className="px-2.5 py-2 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {data.constructorStandings.map((c) => (
                    <tr
                      key={c.constructorId}
                      className={
                        c.championshipWon
                          ? "bg-amber-50/80"
                          : "hover:bg-zinc-50"
                      }
                    >
                      <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                        {c.positionText}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <Link
                          href={`/constructors/${c.constructorSlug}`}
                          className="ref-link font-medium"
                        >
                          {c.constructorName}
                        </Link>
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInt(c.wins)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInt(c.podiums)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">
                        {formatInt(c.poles)}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-bold tabular-nums">
                        {formatPoints(c.pointsNum)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Race Calendar */}
      <section className="ref-card overflow-hidden">
        <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-bold text-zinc-900">
          {data.year} Race Calendar &amp; Winners
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase text-zinc-500">
              <tr>
                <th className="px-2.5 py-2">Rd</th>
                <th className="px-2.5 py-2">Date</th>
                <th className="px-2.5 py-2">Grand Prix</th>
                <th className="px-2.5 py-2">Circuit</th>
                <th className="px-2.5 py-2">Pole</th>
                <th className="px-2.5 py-2">Winner</th>
                <th className="px-2.5 py-2">Constructor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.races.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50">
                  <td className="px-2.5 py-1.5 font-semibold tabular-nums text-zinc-600">
                    {r.round}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-xs text-zinc-500 tabular-nums">
                    {formatDate(r.date)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/races/${data.year}/${r.round}`}
                      className="ref-link font-medium"
                    >
                      {r.gpName}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/circuits/${r.circuitSlug}`}
                      className="text-zinc-700 hover:underline"
                    >
                      {r.circuitName}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {r.pole ? (
                      <Link
                        href={`/drivers/${r.pole.driverSlug}`}
                        className="text-zinc-700 hover:underline"
                      >
                        {r.pole.driverName}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {r.winner ? (
                      <Link
                        href={`/drivers/${r.winner.driverSlug}`}
                        className="ref-link font-semibold"
                      >
                        {r.winner.driverName}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    {r.winner ? (
                      <Link
                        href={`/constructors/${r.winner.constructorSlug}`}
                        className="text-zinc-700 hover:underline"
                      >
                        {r.winner.constructorName}
                      </Link>
                    ) : (
                      "—"
                    )}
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
