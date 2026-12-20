import type { Metadata } from "next";

import { CircuitsTableClient } from "@/components/CircuitsTableClient";
import { getAllCircuitsWithRecords } from "@/lib/queries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Circuits",
  description:
    "All Formula 1 circuits (1950–present) with races held, track length, turns, and lap records.",
};

export default async function CircuitsPage() {
  const circuits = await getAllCircuitsWithRecords();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Formula 1 Circuits
        </h1>
        <p className="text-sm text-zinc-600">
          All {circuits.length} circuits to host a World Championship Grand Prix.
        </p>
      </div>

      <CircuitsTableClient circuits={circuits} />
    </div>
  );
}
