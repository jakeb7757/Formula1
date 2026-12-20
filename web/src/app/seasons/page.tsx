import type { Metadata } from "next";

import { SeasonsTableClient } from "@/components/SeasonsTableClient";
import { getAllSeasonsSummary } from "@/lib/queries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Seasons",
  description:
    "All Formula 1 World Championship seasons (1950–present) with Drivers' and Constructors' Champions.",
};

export default async function SeasonsPage() {
  const seasons = await getAllSeasonsSummary();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Formula 1 Seasons (1950–Present)
        </h1>
        <p className="text-sm text-zinc-600">
          Complete {seasons.length}-season archive with World Drivers&apos; and
          Constructors&apos; Champions.
        </p>
      </div>

      <SeasonsTableClient seasons={seasons} />
    </div>
  );
}
