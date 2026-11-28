// src/lib/insights/since-then-db.ts — Since Then's database part (server only; see since-then.ts).

import Log from '@/models/Log';
import { isoDate } from './how-often';
import { matchOf } from './how-often-db';
import { computeSinceCard, type SinceCard, type SinceItem } from './since-then';

/** Every card for the list. `today` = the viewer's local date. */
export async function loadSinceCards(userId: string, items: SinceItem[], today: string): Promise<SinceCard[]> {
  const rows = await Promise.all(items.map(it => Log.aggregate([
    { $match: matchOf(userId, it) },
    // first: the start day; last: the end day, or the start day when there is no end.
    { $project: it.from === 'first'
      ? { y: '$start.year', m: '$start.month', d: '$start.day' }
      : {
        y: { $cond: [{ $gt: ['$end.year', 0] }, '$end.year', '$start.year'] },
        m: { $cond: [{ $gt: ['$end.year', 0] }, '$end.month', '$start.month'] },
        d: { $cond: [{ $gt: ['$end.year', 0] }, '$end.day', '$start.day'] },
      } },
    { $match: { y: { $gt: 0 } } },
    { $group: { _id: { y: '$y', m: '$m', d: '$d' } } },
  ])));
  return items.map((it, i) => {
    // A day after today (a record ending in the future) is not "done" yet.
    const days = (rows[i] as { _id: { y: number; m: number; d: number } }[])
      .map(r => isoDate(r._id.y, r._id.m, r._id.d)).filter(d => d <= today).sort();
    const date = days.length ? (it.from === 'first' ? days[0] : days[days.length - 1]) : null;
    return computeSinceCard(it, date, today);
  });
}
