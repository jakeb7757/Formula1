import Link from "next/link";

import { GlobalSearch } from "./GlobalSearch";

const NAV_ITEMS = [
  { href: "/seasons", label: "Seasons" },
  { href: "/drivers", label: "Drivers" },
  { href: "/constructors", label: "Constructors" },
  { href: "/circuits", label: "Circuits" },
  { href: "/compare", label: "Compare" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-base font-extrabold tracking-tight text-zinc-900"
          >
            <span className="inline-block h-3.5 w-1.5 rounded-xs bg-red-600" />
            <span>F1Ref</span>
          </Link>
          <nav className="flex items-center gap-4 text-xs font-semibold text-zinc-600">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-zinc-950"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="w-full sm:w-72 md:w-80">
          <GlobalSearch placeholder="Search F1Ref (press /)..." />
        </div>
      </div>
    </header>
  );
}
