import type { Metadata } from "next";

import { DriversTableClient } from "@/components/DriversTableClient";
import { getAllDriversWithCareerStats } from "@/lib/queries";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Drivers",
  description: "All-time Formula 1 drivers directory with career statistics.",
};

export default async function DriversPage() {
  const drivers = await getAllDriversWithCareerStats();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">
          Formula 1 Drivers
        </h1>
        <p className="text-sm text-zinc-600">
          All {drivers.length.toLocaleString("en-US")} drivers in World
          Championship history (1950–present). Click any column header to sort.
        </p>
      </div>

      <DriversTableClient drivers={drivers} />
    </div>
  );
}
