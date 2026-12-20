/**
 * Formatting helpers for PostgreSQL NUMERIC strings, lap times, and percentages.
 */

export function toNum(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === "") {
    return null;
  }
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

export function formatInt(val: string | number | null | undefined): string {
  const n = toNum(val);
  if (n === null) return "—";
  return Math.round(n).toLocaleString("en-US");
}

export function formatPoints(val: string | number | null | undefined): string {
  const n = toNum(val);
  if (n === null) return "—";
  if (Number.isInteger(n)) {
    return n.toLocaleString("en-US");
  }
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
}

export function formatDecimal(
  val: string | number | null | undefined,
  digits = 2,
): string {
  const n = toNum(val);
  if (n === null) return "—";
  return n.toFixed(digits);
}

export function formatPct(
  val: string | number | null | undefined,
  digits = 1,
): string {
  const n = toNum(val);
  if (n === null) return "—";
  return `${n.toFixed(digits)}%`;
}

export function formatGapPct(val: string | number | null | undefined): string {
  const n = toNum(val);
  if (n === null) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(3)}%`;
}

export function formatMillis(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || ms <= 0) return "—";
  const totalSeconds = Math.floor(ms / 1000);
  const millis = ms % 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const msStr = String(millis).padStart(3, "0");
  if (minutes > 0) {
    return `${minutes}:${String(seconds).padStart(2, "0")}.${msStr}`;
  }
  return `${seconds}.${msStr}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso;
}
