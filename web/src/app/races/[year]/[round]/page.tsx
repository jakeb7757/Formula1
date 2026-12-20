import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RaceBoxScoreTabs } from "@/components/RaceBoxScoreTabs";
import { formatDate } from "@/lib/format";
import { getRaceAnalytics, getRaceBoxScore } from "@/lib/queries";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ year: string; round: string }>;
}): Promise<Metadata> {
  const { year, round } = await params;
  const data = await getRaceBoxScore(Number(year), Number(round));
  if (!data) return { title: "Race Not Found" };
  return {
    title: `${data.race.year} ${data.race.gpName}`,
    description: `Full box score, qualifying, pit stops, and fastest laps for the ${data.race.officialName}.`,
  };
}

export default async function RaceBoxScorePage({
  params,
}: {
  params: Promise<{ year: string; round: string }>;
}) {
  const { year: rawYear, round: rawRound } = await params;
  const yearNum = Number(rawYear);
  const roundNum = Number(rawRound);
  if (!Number.isInteger(yearNum) || !Number.isInteger(roundNum)) notFound();

  const data = await getRaceBoxScore(yearNum, roundNum);
  if (!data) notFound();

  const analytics = await getRaceAnalytics(data.race.id);
  const { race, prevRound, nextRound } = data;
  const winner = data.raceClassification.find((r) => r.positionNumber === 1);
  const pole = data.raceClassification.find((r) => r.polePosition);
  const fastest = data.fastestLaps[0];

  return (
    <div className="space-y-6">
      <section className="ref-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              <Link href={`/seasons/${race.year}`} className="hover:underline">
                {race.year} Season
              </Link>{" "}
              &bull; Round {race.round}
            </div>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
              {race.officialName}
            </h1>
            <p className="text-xs text-zinc-600">
              {formatDate(race.date)} &bull;{" "}
              <Link
                href={`/circuits/${race.circuitSlug}`}
                className="ref-link font-medium"
              >
                {race.circuitName}
              </Link>{" "}
              ({race.circuitPlace}
              {race.circuitCountry ? `, ${race.circuitCountry}` : ""}) &bull;{" "}
              {race.laps} laps ({race.distanceKm} km)
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            {prevRound !== null && (
              <Link
                href={`/races/${race.year}/${prevRound}`}
                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
              >
                &larr; Round {prevRound}
              </Link>
            )}
            <Link
              href={`/seasons/${race.year}`}
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
            >
              Season
            </Link>
            {nextRound !== null && (
              <Link
                href={`/races/${race.year}/${nextRound}`}
                className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
              >
                Round {nextRound} &rarr;
              </Link>
            )}
          </div>
        </div>

        {/* Key Race Highlights */}
        <div className="grid gap-3 border-t border-zinc-200 pt-3 sm:grid-cols-3 text-xs">
          <div className="rounded border border-zinc-200 bg-zinc-50 px-3 py-2">
            <div className="font-semibold uppercase text-zinc-500">Winner</div>
            {winner ? (
              <div className="mt-0.5 font-bold text-zinc-900">
                <Link
                  href={`/drivers/${winner.driverSlug}`}
                  className="ref-link"
                >
                  {winner.driverName}
                </Link>{" "}
                <span className="font-normal text-zinc-600">
                  ({winner.constructorName})
                </span>
              </div>
            ) : (
              "—"
            )}
          </div>
          <div className="rounded border border-zinc-200 bg-zinc-50 px-3 py-2">
            <div className="font-semibold uppercase text-zinc-500">
              Pole Position
            </div>
            {pole ? (
              <div className="mt-0.5 font-bold text-zinc-900">
                <Link href={`/drivers/${pole.driverSlug}`} className="ref-link">
                  {pole.driverName}
                </Link>{" "}
                <span className="font-normal text-zinc-600">
                  ({pole.constructorName})
                </span>
              </div>
            ) : (
              "—"
            )}
          </div>
          <div className="rounded border border-zinc-200 bg-zinc-50 px-3 py-2">
            <div className="font-semibold uppercase text-zinc-500">
              Fastest Lap
            </div>
            {fastest ? (
              <div className="mt-0.5 font-bold text-zinc-900">
                <Link
                  href={`/drivers/${fastest.driverSlug}`}
                  className="ref-link"
                >
                  {fastest.driverName}
                </Link>{" "}
                <span className="font-normal text-zinc-600">
                  ({fastest.timeText ?? "—"})
                </span>
              </div>
            ) : (
              "—"
            )}
          </div>
        </div>
      </section>

      <RaceBoxScoreTabs
        year={race.year}
        round={race.round}
        analytics={analytics}
        raceClassification={data.raceClassification}
        qualifying={data.qualifying}
        sprint={data.sprint}
        sprintQualifying={data.sprintQualifying}
        pitStops={data.pitStops}
        fastestLaps={data.fastestLaps}
      />
    </div>
  );
}
