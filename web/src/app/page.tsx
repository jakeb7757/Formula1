import Link from "next/link";

import { GlobalSearch } from "@/components/GlobalSearch";
import { formatDate, formatInt, formatPoints } from "@/lib/format";
import { getHomeDashboardData } from "@/lib/queries";

export const revalidate = 3600;

export default async function HomePage() {
  const data = await getHomeDashboardData();

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="ref-card p-6 sm:p-8">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
            <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
            1950–Present Historical Archive
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
            Formula 1 Reference &amp; Career Statistics
          </h1>
          <p className="text-sm text-zinc-600">
            Complete World Championship standings, driver career splits,
            teammate head-to-head comparisons, constructor lineages, circuit
            records, and Grand Prix box scores.
          </p>
          <div className="pt-2">
            <GlobalSearch
              large
              placeholder="Search drivers (e.g. Hamilton), teams (Ferrari), circuits (Silverstone), or years (2021)..."
            />
          </div>
        </div>
      </section>

      {/* Latest Standings Snapshot */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="ref-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
            <h2 className="text-sm font-bold text-zinc-900">
              {data.latestYear} Drivers&apos; Standings
            </h2>
            <Link
              href={`/seasons/${data.latestYear}`}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Full {data.latestYear} Season &rarr;
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase text-zinc-500">
                <tr>
                  <th className="px-3 py-2">Pos</th>
                  <th className="px-3 py-2">Driver</th>
                  <th className="px-3 py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.driverStandings.map((row) => (
                  <tr
                    key={row.driverId}
                    className={row.championshipWon ? "bg-amber-50/70" : ""}
                  >
                    <td className="px-3 py-1.5 font-semibold tabular-nums text-zinc-700">
                      {row.positionText}
                    </td>
                    <td className="px-3 py-1.5">
                      <Link
                        href={`/drivers/${row.driverSlug}`}
                        className="ref-link font-medium"
                      >
                        {row.driverName}
                      </Link>
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                      {formatPoints(row.points)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ref-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
            <h2 className="text-sm font-bold text-zinc-900">
              {data.latestYear} Constructors&apos; Standings
            </h2>
            <Link
              href={`/seasons/${data.latestYear}`}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Full {data.latestYear} Season &rarr;
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase text-zinc-500">
                <tr>
                  <th className="px-3 py-2">Pos</th>
                  <th className="px-3 py-2">Constructor</th>
                  <th className="px-3 py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.constructorStandings.map((row) => (
                  <tr
                    key={row.constructorId}
                    className={row.championshipWon ? "bg-amber-50/70" : ""}
                  >
                    <td className="px-3 py-1.5 font-semibold tabular-nums text-zinc-700">
                      {row.positionText}
                    </td>
                    <td className="px-3 py-1.5">
                      <Link
                        href={`/constructors/${row.constructorSlug}`}
                        className="ref-link font-medium"
                      >
                        {row.constructorName}
                      </Link>
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold tabular-nums">
                      {formatPoints(row.points)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Recent Grands Prix */}
      <section className="ref-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
          <h2 className="text-sm font-bold text-zinc-900">Recent Grands Prix</h2>
          <Link
            href="/seasons"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            All Seasons &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase text-zinc-500">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Grand Prix</th>
                <th className="px-3 py-2">Circuit</th>
                <th className="px-3 py-2">Winner</th>
                <th className="px-3 py-2">Constructor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.recentRaces.map((r) => (
                <tr key={r.raceId} className="hover:bg-zinc-50">
                  <td className="px-3 py-1.5 text-xs text-zinc-500 tabular-nums">
                    {formatDate(r.date)}
                  </td>
                  <td className="px-3 py-1.5">
                    <Link
                      href={`/races/${r.year}/${r.round}`}
                      className="ref-link font-medium"
                    >
                      {r.year} {r.gpName}
                    </Link>
                  </td>
                  <td className="px-3 py-1.5">
                    <Link
                      href={`/circuits/${r.circuitSlug}`}
                      className="text-zinc-700 hover:underline"
                    >
                      {r.circuitName}
                    </Link>
                  </td>
                  <td className="px-3 py-1.5">
                    <Link
                      href={`/drivers/${r.winnerSlug}`}
                      className="ref-link font-medium"
                    >
                      {r.winnerName}
                    </Link>
                  </td>
                  <td className="px-3 py-1.5">
                    <Link
                      href={`/constructors/${r.constructorSlug}`}
                      className="text-zinc-700 hover:underline"
                    >
                      {r.constructorName}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* All-Time Leaderboards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-zinc-900">
            All-Time Driver Leaders
          </h2>
          <Link
            href="/drivers"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            All Drivers &rarr;
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Championships", rows: data.leaders.championships },
            { title: "Grand Prix Wins", rows: data.leaders.wins },
            { title: "Pole Positions", rows: data.leaders.poles },
            { title: "Race Starts", rows: data.leaders.starts },
          ].map((card) => (
            <div key={card.title} className="ref-card overflow-hidden">
              <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-zinc-700">
                {card.title}
              </div>
              <ol className="divide-y divide-zinc-100 text-[13px]">
                {card.rows.map((item, idx) => (
                  <li
                    key={item.slug}
                    className="flex items-center justify-between px-3 py-1.5"
                  >
                    <span className="truncate pr-2">
                      <span className="mr-1.5 text-xs text-zinc-400 tabular-nums">
                        {idx + 1}.
                      </span>
                      <Link
                        href={`/drivers/${item.slug}`}
                        className="ref-link font-medium"
                      >
                        {item.name}
                      </Link>
                    </span>
                    <span className="font-bold tabular-nums text-zinc-900">
                      {formatInt(item.value)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
