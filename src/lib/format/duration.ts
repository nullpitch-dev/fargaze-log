// src/lib/format/duration.ts
// (28 Nov) The ONE duration format, used everywhere (Insights, Search, Today,
// Spending, the record pane):
//   under a day  → "13h 5m", "3h", "45m", "0m" (zero parts left out)
//   a day or more → "2d 03h 05m" (hours and minutes always two digits)
// `empty` is what a missing value shows (pages differ: "—" or "").

export function formatDuration(seconds?: number | null, empty = '—'): string {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds)) return empty;
  const s = Math.max(0, seconds);
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
