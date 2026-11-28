// src/lib/insights/how-often-db.ts — How Often's database part (server only; see how-often.ts).

import Log from '@/models/Log';
import ActivityMaster from '@/models/ActivityMaster';
import { computeCard, escapeRe, isoDate, type HowOftenCard, type HowOftenItem } from './how-often';

// ── Database ──────────────────────────────────────────────────────────────────

/** The match for one item. 타인 records count (see how-often.ts). */
export function matchOf(userId: string, it: HowOftenItem): Record<string, unknown> {
  const base: Record<string, unknown> = { userId };
  if (it.kind === 'keyword') {
    return { ...base, 'activity.category': it.category, 'activity.name': it.name,
      'activity.title': new RegExp(escapeRe(it.keyword), 'i') };
  }
  return it.kind === 'activity'
    ? { ...base, 'activity.category': it.category, 'activity.name': it.name }
    : {
      ...base,
      ...(it.category && it.name && { 'activity.category': it.category, 'activity.name': it.name }),
      'activity.title': new RegExp(`^\\s*${escapeRe(it.title)}\\s*$`),
    };
}

/** Every card for the list, newest data. `today` = the viewer's local date. */
export async function loadCards(userId: string, items: HowOftenItem[], today: string): Promise<HowOftenCard[]> {
  const [first, ...perItem] = await Promise.all([
    Log.findOne({ userId, 'start.year': { $gt: 0 } }, { 'start.year': 1, 'start.month': 1, 'start.day': 1 })
      .sort({ 'start.year': 1, 'start.month': 1, 'start.day': 1 }).lean(),
    ...items.map(it => Log.aggregate([
      { $match: matchOf(userId, it) },
      // The day a record counts on = its END day (Hyoje, 28 Nov: a 독서(기간) from 3 to
      // 20 Nov is done on 20 Nov); a record with no end counts on its start day.
      { $project: { e: { $gt: ['$end.year', 0] }, start: 1, end: 1 } },
      { $group: { _id: {
        y: { $cond: ['$e', '$end.year', '$start.year'] },
        m: { $cond: ['$e', '$end.month', '$start.month'] },
        d: { $cond: ['$e', '$end.day', '$start.day'] },
      } } },
    ])),
  ]);
  const f: any = first;
  const firstRecord = f?.start?.year ? isoDate(f.start.year, f.start.month, f.start.day) : null;
  return items.map((it, i) => {
    const rows = perItem[i] as { _id: { y: number; m: number; d: number } }[];
    const dates = rows.filter(r => r._id?.y).map(r => isoDate(r._id.y, r._id.m, r._id.d));
    return computeCard(it, dates, today, firstRecord);
  });
}

export interface SearchHit {
  item: HowOftenItem;
  /** Records it covers (titles); activities from the list have none. */
  count?: number;
}

/**
 * The Add picker's search (28 Nov): activities whose name or category contains the
 * text; then, for each activity with titles containing it, "contains <text>" (the
 * keyword item); then the titles themselves, each under its category › activity,
 * most used first.
 */
export async function searchItems(userId: string, q: string, limit = 40): Promise<SearchHit[]> {
  const text = q.trim();
  if (!text) return [];
  const re = new RegExp(escapeRe(text), 'i');
  const [acts, rows, perActivity] = await Promise.all([
    ActivityMaster.find({ userId, $or: [{ name: re }, { category: re }] }).select('name category -_id').lean(),
    Log.aggregate([
      { $match: { userId, 'activity.title': re } },
      { $group: { _id: { c: '$activity.category', n: '$activity.name', t: '$activity.title' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit * 2 },
    ]),
    Log.aggregate([
      { $match: { userId, 'activity.title': re } },
      { $group: { _id: { c: '$activity.category', n: '$activity.name' }, count: { $sum: 1 }, titles: { $addToSet: '$activity.title' } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]),
  ]);
  // "Contains <text>" only where it means more than one title (else the title is the same thing).
  const keywords: SearchHit[] = (perActivity as any[])
    .filter(r => r._id?.c && r._id?.n
      && new Set((r.titles as unknown[]).map(t => String(t ?? '').trim())).size > 1)
    .map(r => ({ item: { kind: 'keyword' as const, keyword: text, category: String(r._id.c).trim(), name: String(r._id.n).trim() }, count: r.count }));
  const activities: SearchHit[] = (acts as any[]).filter(a => a.name && a.category)
    .map(a => ({ item: { kind: 'activity' as const, category: String(a.category), name: String(a.name) } }))
    // Name matches before category-only matches, then by name.
    .sort((a, b) => Number(!re.test((b.item as any).name)) - Number(!re.test((a.item as any).name))
      || (a.item as any).name.localeCompare((b.item as any).name, 'ko'));
  // Titles are matched trimmed, so " 조윤석 통화" and "조윤석 통화" are one.
  const merged = new Map<string, SearchHit>();
  for (const r of rows as any[]) {
    const title = String(r._id?.t ?? '').trim(), category = String(r._id?.c ?? '').trim(), name = String(r._id?.n ?? '').trim();
    if (!title || !category || !name) continue;
    const key = JSON.stringify([category, name, title]);
    const hit = merged.get(key);
    if (hit) hit.count = (hit.count ?? 0) + r.count;
    else merged.set(key, { item: { kind: 'title', title, category, name }, count: r.count });
  }
  const titles = [...merged.values()].sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  return [...activities.slice(0, limit), ...keywords, ...titles.slice(0, limit)];
}
