export interface StatItem {
  label: string;
  value: string | number;
  sublabel?: string;
  highlight?: boolean;
}

export function StatStrip({ items }: { items: StatItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
      {items.map((item) => (
        <div
          key={item.label}
          className={`rounded-md border px-3 py-2.5 ${
            item.highlight
              ? "border-amber-300 bg-amber-50/80"
              : "border-zinc-200 bg-white"
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
            {item.label}
          </div>
          <div
            className={`mt-0.5 text-lg font-bold tabular-nums ${
              item.highlight ? "text-amber-800" : "text-zinc-900"
            }`}
          >
            {item.value}
          </div>
          {item.sublabel && (
            <div className="text-[11px] text-zinc-500">{item.sublabel}</div>
          )}
        </div>
      ))}
    </div>
  );
}
