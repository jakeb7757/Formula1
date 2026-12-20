import type { Metadata } from "next";

import { CompareStudioClient } from "@/components/CompareStudioClient";
import {
  getAllDriversShortList,
  getDriverComparison,
  getSyncedTelemetryRaces,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Compare",
  description:
    "Compare Formula 1 drivers side-by-side with interactive telemetry overlays and career head-to-head statistics.",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    year?: string;
    round?: string;
    session?: string;
    d1?: string;
    d2?: string;
    a?: string;
    b?: string;
  }>;
}) {
  const sp = await searchParams;
  const slugA = sp.a ?? "lewis-hamilton";
  const slugB = sp.b ?? "max-verstappen";

  const [syncedRaces, driversList, comparison] = await Promise.all([
    getSyncedTelemetryRaces(),
    getAllDriversShortList(),
    getDriverComparison(slugA, slugB),
  ]);

  const initialTab = sp.tab === "h2h" ? "h2h" : "telemetry";
  const targetRace =
    sp.year && sp.round
      ? syncedRaces.find(
          (r) => r.year === Number(sp.year) && r.round === Number(sp.round),
        )
      : undefined;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Driver &amp; Telemetry Comparison Studio
        </h1>
        <p className="text-sm text-zinc-600">
          Overlay 10m distance-resampled car telemetry (Speed, Time Delta,
          Throttle, Brake, Gear) or compare career stats &amp; teammate H2H.
        </p>
      </div>

      <CompareStudioClient
        syncedRaces={syncedRaces}
        driversList={driversList}
        initialComparison={comparison}
        initialTab={initialTab}
        initialRaceId={targetRace?.raceId}
        initialSession={sp.session}
        initialDriverA={sp.d1}
        initialDriverB={sp.d2}
      />
    </div>
  );
}
