import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-zinc-200 bg-white py-6 text-xs text-zinc-500">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-2 px-4 sm:flex-row sm:items-center">
        <p>
          <strong className="text-zinc-700">F1Ref</strong> — Historical Formula 1
          Statistics (1950–present), powered by F1DB &amp; PostgreSQL.
        </p>
        <div className="flex items-center gap-4">
          <Link href="/seasons" className="hover:text-zinc-800">
            Seasons
          </Link>
          <Link href="/drivers" className="hover:text-zinc-800">
            Drivers
          </Link>
          <Link href="/constructors" className="hover:text-zinc-800">
            Constructors
          </Link>
          <Link href="/circuits" className="hover:text-zinc-800">
            Circuits
          </Link>
          <Link href="/compare" className="hover:text-zinc-800">
            Compare
          </Link>
        </div>
      </div>
    </footer>
  );
}
