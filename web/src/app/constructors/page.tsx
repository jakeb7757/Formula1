import type { Metadata } from "next";

import { ConstructorsTableClient } from "@/components/ConstructorsTableClient";
import { getAllConstructorsWithCareerStats } from "@/lib/queries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Constructors",
  description:
    "All-time Formula 1 constructors directory with championship and lineage statistics.",
};

export default async function ConstructorsPage() {
  const constructors = await getAllConstructorsWithCareerStats();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Formula 1 Constructors
        </h1>
        <p className="text-sm text-zinc-600">
          All {constructors.length.toLocaleString("en-US")} constructors in
          World Championship history (1950–present). Open any team to view its
          full rebrand lineage.
        </p>
      </div>

      <ConstructorsTableClient constructors={constructors} />
    </div>
  );
}
