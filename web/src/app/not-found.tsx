import Link from "next/link";

export default function NotFound() {
  return (
    <div className="ref-card mx-auto max-w-lg p-8 text-center">
      <div className="text-xs font-bold uppercase tracking-wider text-red-600">
        404 — Not Found
      </div>
      <h1 className="mt-2 text-2xl font-bold text-zinc-900">
        Record not found
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        The driver, constructor, season, race, or circuit you requested does not
        exist in the F1Ref archive.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-semibold">
        <Link
          href="/"
          className="rounded-md bg-zinc-900 px-3.5 py-2 text-white hover:bg-zinc-800"
        >
          Home
        </Link>
        <Link
          href="/drivers"
          className="rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-zinc-700 hover:bg-zinc-50"
        >
          Drivers
        </Link>
        <Link
          href="/seasons"
          className="rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-zinc-700 hover:bg-zinc-50"
        >
          Seasons
        </Link>
      </div>
    </div>
  );
}
