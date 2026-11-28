// src/lib/insights/how-often-db.ts — How Often's database part (server only; see how-often.ts).

import Log from '@/models/Log';
import { computeCard, escapeRe, isoDate, type HowOftenCard, type HowOftenItem } from './how-often';

// ── Database ──────────────────────────────────────────────────────────────────

/** The match for one item (the Relationship 타인 rule added). */
export function matchOf(userId: string, it: HowOftenItem): Record<string, unknown> {
  const base: Record<string, unknown> = { userId, 'activity.relationship': { $ne: '타인' } };
  return it.kind === 'activity'
    ? { ...base, 'activity.category': it.category, 'activity.name': it.name }
    : { ...base, 'activity.title': new RegExp(`^\\s*${escapeRe(it.title)}\\s*$`) };
}

/** Every card for the list, newest data. `today` = the viewer's local date. */
export async function loadCards(userId: string, items: HowOftenItem[], today: string): Promise<HowOftenCard[]> {
  const [first, ...perItem] = await Promise.all([
    Log.findOne({ userId, 'start.year': { $gt: 0 } }, { 'start.year': 1, 'start.month': 1, 'start.day': 1 })
      .sort({ 'start.year': 1, 'start.month': 1, 'start.day': 1 }).lean(),
    ...items.map(it => Log.aggregate([
      { $match: matchOf(userId, it) },
      { $group: { _id: { y: '$start.year', m: '$start.month', d: '$start.day' } } },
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

/** Titles containing the text (any case), most used first — the Add picker. */
export async function searchTitles(userId: string, q: string, limit = 30): Promise<{ title: string; count: number }[]> {
  const text = q.trim();
  if (!text) return [];
  const re = new RegExp(escapeRe(text), 'i');
  const rows = await Log.aggregate([
    { $match: { userId, 'activity.title': re } },
    { $group: { _id: '$activity.title', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: limit * 2 },
  ]);
  // Titles are matched trimmed, so " 조윤석 통화" and "조윤석 통화" are one.
  const merged = new Map<string, number>();
  for (const r of rows) {
    const t = String(r._id ?? '').trim();
    if (t) merged.set(t, (merged.get(t) ?? 0) + r.count);
  }
  return [...merged].map(([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count).slice(0, limit);
}
