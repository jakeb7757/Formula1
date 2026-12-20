"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import type { SearchResults } from "@/lib/queries";

export function GlobalSearch({
  placeholder = "Search drivers, teams, circuits, years (press /)...",
  large = false,
}: {
  placeholder?: string;
  large?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (res.ok) {
          const data: SearchResults = await res.json();
          setResults(data);
          setOpen(true);
        }
      } catch {
        // Ignore aborted requests
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const hasResults =
    results &&
    (results.drivers.length > 0 ||
      results.constructors.length > 0 ||
      results.circuits.length > 0 ||
      results.seasons.length > 0 ||
      results.grandPrix.length > 0);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search
          className={`pointer-events-none absolute left-3 text-zinc-400 ${
            large ? "top-3.5 h-4 w-4" : "top-2.5 h-3.5 w-3.5"
          }`}
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            if (results) setOpen(true);
          }}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-md border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:border-red-600 focus:outline-none ${
            large ? "py-2.5 pl-9 pr-9 text-sm shadow-xs" : "py-1.5 pl-8 pr-8 text-xs"
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults(null);
              setOpen(false);
            }}
            aria-label="Clear search"
            className={`absolute right-2.5 text-zinc-400 hover:text-zinc-700 ${
              large ? "top-3" : "top-2"
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-96 overflow-y-auto rounded-md border border-zinc-200 bg-white shadow-lg">
          {loading && !results ? (
            <div className="px-3 py-3 text-xs text-zinc-500">Searching...</div>
          ) : !hasResults ? (
            <div className="px-3 py-3 text-xs text-zinc-500">
              No matches for &ldquo;{query.trim()}&rdquo;
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 text-xs">
              {results.seasons.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Seasons
                  </div>
                  {results.seasons.map((s) => (
                    <Link
                      key={s.year}
                      href={`/seasons/${s.year}`}
                      onClick={() => setOpen(false)}
                      className="block rounded px-2 py-1.5 font-medium text-zinc-900 hover:bg-zinc-100"
                    >
                      {s.year} Formula 1 Season
                    </Link>
                  ))}
                </div>
              )}

              {results.drivers.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Drivers
                  </div>
                  {results.drivers.map((d) => (
                    <Link
                      key={d.id}
                      href={`/drivers/${d.slug}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-zinc-100"
                    >
                      <span className="font-medium text-zinc-900">
                        {d.name}
                      </span>
                      {d.nationality && (
                        <span className="text-[11px] text-zinc-500">
                          {d.nationality}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}

              {results.constructors.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Constructors
                  </div>
                  {results.constructors.map((c) => (
                    <Link
                      key={c.id}
                      href={`/constructors/${c.slug}`}
                      onClick={() => setOpen(false)}
                      className="block rounded px-2 py-1.5 font-medium text-zinc-900 hover:bg-zinc-100"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}

              {results.circuits.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Circuits
                  </div>
                  {results.circuits.map((c) => (
                    <Link
                      key={c.id}
                      href={`/circuits/${c.slug}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-zinc-100"
                    >
                      <span className="font-medium text-zinc-900">
                        {c.name}
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        {c.placeName}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {results.grandPrix.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Grands Prix (Latest)
                  </div>
                  {results.grandPrix
                    .filter((g) => g.latestYear && g.latestRound)
                    .map((g) => (
                      <Link
                        key={g.id}
                        href={`/races/${g.latestYear}/${g.latestRound}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between rounded px-2 py-1.5 hover:bg-zinc-100"
                      >
                        <span className="font-medium text-zinc-900">
                          {g.name}
                        </span>
                        <span className="text-[11px] text-zinc-500">
                          {g.latestYear} R{g.latestRound}
                        </span>
                      </Link>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
