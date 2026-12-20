import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { formatDate, formatInt } from "@/lib/format";
import { getCircuitDetail } from "@/lib/queries";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getCircuitDetail(slug);
  if (!detail) return { title: "Circuit Not Found" };
  return {
    title: detail.circuit.name,
    description: `Formula 1 circuit records and complete Grand Prix history at ${detail.circuit.fullName}.`,
  };
}

export default async function CircuitDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getCircuitDetail(slug);
  if (!detail) notFound();

  const { circuit, records, races } = detail;

  return (
    <div className="space-y-6">
      <section className="ref-card p-5 space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {circuit.placeName}
          {circuit.country ? `, ${circuit.country}` : ""} &bull; {circuit.type}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
          {circuit.name}
        </h1>
        <p className="text-xs text-zinc-600">
          {circuit.fullName} &bull; {circuit.lengthKm.toFixed(3)} km &bull;{" "}
          {circuit.turns} turns &bull; {circuit.direction}
          {circuit.previousNames
            ? ` • Previously: ${circuit.previousNames}`
            : ""}
        </p>
      </section>

      {records && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="ref-card p-4">
            <div className="text-[11px] font-semibold uppercase text-zinc-500">
              Races Held
            </div>
            <div className="mt-1 text-xl font-bold tabular-nums text-zinc-900">
              {formatInt(records.racesHeld)}
            </div>
            <div className="text-xs text-zinc-500">
              {records.firstYear}–{records.lastYear}
            </div>
          </div>

          <div className="ref-card p-4">
            <div className="text-[11px] font-semibold uppercase text-zinc-500">
              Most Driver Wins
            </div>
            <div className="mt-1 text-sm font-bold text-zinc-900">
              {records.mostWinsDriver ? (
                <Link
                  href={`/drivers/${records.mostWinsDriver.slug}`}
                  className="ref-link"
                >
                  {records.mostWinsDriver.name}
                </Link>
              ) : (
                "—"
              )}
            </div>
            <div className="text-xs text-zinc-500">
              {records.mostWinsCount} wins
            </div>
          </div>

          <div className="ref-card p-4">
            <div className="text-[11px] font-semibold uppercase text-zinc-500">
              Most Constructor Wins
            </div>
            <div className="mt-1 text-sm font-bold text-zinc-900">
              {records.mostWinsConstructor ? (
                <Link
                  href={`/constructors/${records.mostWinsConstructor.slug}`}
                  className="ref-link"
                >
                  {records.mostWinsConstructor.name}
                </Link>
              ) : (
                "—"
              )}
            </div>
            <div className="text-xs text-zinc-500">
              {records.mostWinsConstructorCount} wins
            </div>
          </div>

          <div className="ref-card p-4">
            <div className="text-[11px] font-semibold uppercase text-zinc-500">
              Race Lap Record
            </div>
            <div className="mt-1 text-base font-bold tabular-nums text-zinc-900">
              {records.lapRecordText ?? "—"}
            </div>
            <div className="text-xs text-zinc-500">
              {records.lapRecordDriver ? (
                <>
                  <Link
                    href={`/drivers/${records.lapRecordDriver.slug}`}
                    className="ref-link"
                  >
                    {records.lapRecordDriver.name}
                  </Link>{" "}
                  ({records.lapRecordYear})
                </>
              ) : (
                "—"
              )}
            </div>
          </div>
        </section>
      )}

      <section className="ref-card overflow-hidden">
        <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm font-bold text-zinc-900">
          Grand Prix History ({races.length} races)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase text-zinc-500">
              <tr>
                <th className="px-2.5 py-2">Year</th>
                <th className="px-2.5 py-2">Date</th>
                <th className="px-2.5 py-2">Grand Prix</th>
                <th className="px-2.5 py-2">Pole</th>
                <th className="px-2.5 py-2">Winner</th>
                <th className="px-2.5 py-2">Constructor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {races.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50">
                  <td className="px-2.5 py-1.5 font-semibold tabular-nums">
                    <Link href={`/seasons/${r.year}`} className="ref-link">
                      {r.year}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5 text-xs text-zinc-500 tabular-nums">
                    {formatDate(r.date)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-1.5">
                    <Link
                      href={`/races/${r.year}/${r.round}`}
                      className="ref-link font-medium"
                    >
                      {r.gpName}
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
