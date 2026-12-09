// src/lib/insights/how-often.ts
//
// How Often (28 Nov 2026, Hyoje): how often he does something regularly
// (목욕, 손톱 깎기, 라운드, 조윤석 통화 …).
//
// - An item is an activity (category + activity name) or a record title — the third
//   level: category › activity › title (Hyoje, 28 Nov). A title matches whole
//   (trimmed). Items saved before 28 Nov evening may hold a title alone; those match
//   the title under any activity. Or a keyword (Hyoje, 28 Nov): the records of one
//   activity whose title CONTAINS it, any case (여행(기간) + BeatOffice; 구매 - 생활 +
//   장보기 → Morrisons에서 장보기, Lidl에서 장보기 …). Exercise items may come later.
// - Counted by days: two 목욕 on one day = one day done. A record counts on its END
//   day (a long (기간) record is done when it finishes); no end → its start day.
// - Windows end today (the viewer's local date): 5y, 3y, 1y, 6m, 3m, 1m (28 Nov).
//   "Every N days" = the window's days ÷ the days done in it. No day done → null.
// - (9 Dec, Hyoje: a 정수기 filter bought this year showed "every 913 days" on 5y) Windows
//   that reach back before the ITEM's first day: the shortest of them is cut at that day
//   (marked *), the longer ones are n/a (windowPlan). Was: cut at the user's first record.
// - Days since = today − the last day done (0 = done today).
// - The global period / cross filters are not used: today matters here.
// - Records whose Relationship is 타인 count too (Hyoje, 28 Nov): unlike Time Use, the
//   question here can be about someone else's doing (윤희's playdates).
//
// The list of items is kept per user in insight_settings.howOften. Pure (the widget
// imports it); the database part is how-often-db.ts.

export type HowOftenItem =
  | { kind: 'activity'; category: string; name: string }
  | { kind: 'title'; title: string; category?: string; name?: string }
  | { kind: 'keyword'; keyword: string; category: string; name: string };

export const WINDOWS = [
  { key: '5y', label: '5y', months: 60 },
  { key: '3y', label: '3y', months: 36 },
  { key: '1y', label: '1y', months: 12 },
  { key: '6m', label: '6m', months: 6 },
  { key: '3m', label: '3m', months: 3 },
  { key: '1m', label: '1m', months: 1 },
] as const;

export interface WindowStat {
  key: string;
  label: string;
  /** Days in the window (after the cut at the item's first day). */
  days: number;
  /** Days with at least one record. */
  done: number;
  /** days ÷ done; null when nothing was done or the window is n/a. */
  every: number | null;
  /** True when the window was cut at the item's first day. */
  cut: boolean;
  /** True when the window reaches back before the item began and a shorter one is cut there. */
  na: boolean;
}

export interface HowOftenCard {
  item: HowOftenItem;
  /** The last day done (YYYY-MM-DD), any time in the past; null = never. */
  last: string | null;
  daysSince: number | null;
  /** All days done, ever. */
  totalDays: number;
  windows: WindowStat[];
}

export const sameItem = (a: HowOftenItem, b: HowOftenItem) =>
  a.kind === b.kind && (a.category ?? '') === (b.category ?? '') && (a.name ?? '') === (b.name ?? '')
  && (a.kind === 'activity'
    || (a.kind === 'title' && a.title === (b as { title: string }).title)
    || (a.kind === 'keyword' && a.keyword === (b as { keyword: string }).keyword));

/** The line under the name: the category, or "category › activity" for a title / keyword. */
export const itemPath = (it: HowOftenItem) =>
  it.kind === 'activity' ? it.category : it.category && it.name ? `${it.category} › ${it.name}` : 'Title';

/** The name: the activity, the title, or “keyword” (quoted: "titles containing"). */
export const itemLabel = (it: HowOftenItem) =>
  it.kind === 'activity' ? it.name : it.kind === 'title' ? it.title : `“${it.keyword}”`;

/** The picker's tag for a kind. */
export const kindLabel = (it: HowOftenItem) =>
  it.kind === 'activity' ? 'Activity' : it.kind === 'title' ? 'Title' : 'Contains';

/** Checks a list sent to the server; null when it isn't one. */
export function parseItems(v: unknown): HowOftenItem[] | null {
  if (!Array.isArray(v) || v.length > 100) return null;
  const out: HowOftenItem[] = [];
  for (const x of v) {
    const str = (s: unknown) => (typeof s === 'string' ? s.trim() : '');
    if (x?.kind === 'activity') {
      const category = str(x.category), name = str(x.name);
      if (!category || !name || category.length > 100 || name.length > 100) return null;
      out.push({ kind: 'activity', category, name });
    } else if (x?.kind === 'title') {
      const title = str(x.title), category = str(x.category), name = str(x.name);
      if (!title || title.length > 200 || category.length > 100 || name.length > 100) return null;
      out.push(category && name ? { kind: 'title', title, category, name } : { kind: 'title', title });
    } else if (x?.kind === 'keyword') {
      const keyword = str(x.keyword), category = str(x.category), name = str(x.name);
      if (!keyword || !category || !name || keyword.length > 100 || category.length > 100 || name.length > 100) return null;
      out.push({ kind: 'keyword', keyword, category, name });
    } else return null;
  }
  // Same item twice → once.
  return out.filter((it, i) => out.findIndex(o => sameItem(o, it)) === i);
}

/** Reading a saved list: a card that doesn't parse is left out, the rest kept. */
export const readItems = (v: unknown): HowOftenItem[] =>
  Array.isArray(v) ? parseItems(v.flatMap(x => parseItems([x]) ?? [])) ?? [] : [];

// ── Date helpers (YYYY-MM-DD, calendar arithmetic in UTC) ────────────────────

const DAY = 86_400_000;
const toMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const isoDate = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** The same day N months back; a missing day (31 → Feb) becomes the month's last day. */
export function monthsBack(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) - n;
  const yy = Math.floor(total / 12), mm = total % 12;
  const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
  return isoDate(yy, mm + 1, Math.min(d, last));
}

export const daysBetween = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY);

/**
 * The windows for an item that began on `first` (its first day; null = no record).
 * Each: `from` (exclusive — the window is the days after it, up to today), cut, na.
 * Windows reaching back before `first`: the SHORTEST is cut at `first` (cut), the
 * longer ones are n/a (Hyoje, 9 Dec). Shared by How Often and How Long.
 */
export function windowPlan(today: string, first: string | null) {
  const before = first ? toIso(toMs(first) - DAY) : null;
  const plan = WINDOWS.map(w => {
    const from = monthsBack(today, w.months);
    return { key: w.key, label: w.label, from, back: !!before && before > from };
  });
  // WINDOWS runs longest → shortest, so the last one reaching back is the shortest.
  const shortest = plan.map(p => p.back).lastIndexOf(true);
  return plan.map((p, i) => ({
    key: p.key, label: p.label,
    from: i === shortest ? before! : p.from,
    cut: i === shortest,
    na: p.back && i !== shortest,
  }));
}

/**
 * Pure: one card from the days an item was done.
 * A window of N months = the days after "today N months back", up to and
 * including today (1y on 28 Nov 2026 = 29 Nov 2025 … 28 Nov 2026, 365 days).
 */
export function computeCard(item: HowOftenItem, daysDone: string[], today: string): HowOftenCard {
  const days = [...new Set(daysDone)].filter(d => d <= today).sort();
  const last = days.length ? days[days.length - 1] : null;
  const windows: WindowStat[] = windowPlan(today, days[0] ?? null).map(w => {
    const len = Math.max(0, daysBetween(w.from, today));
    const done = w.na ? 0 : days.filter(d => d > w.from).length;
    return { key: w.key, label: w.label, days: len, done, every: done ? len / done : null, cut: w.cut, na: w.na };
  });
  return { item, last, daysSince: last ? daysBetween(last, today) : null, totalDays: days.length, windows };
}

export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
