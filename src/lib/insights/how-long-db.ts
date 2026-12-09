// src/lib/insights/how-long-db.ts — How Long's database part (server only; see how-long.ts).

import Log from '@/models/Log';
import { type HowOftenItem } from './how-often';
import { matchOf } from './how-often-db';
import { computeHowLong, rowOf, type HowLongCard, type LengthRow } from './how-long';

/** Every card for the list. `today` = the viewer's local date. The query only fetches
 *  each record's start and end; the lengths are worked out in rowOf (pure, tested). */
export async function loadHowLong(userId: string, items: HowOftenItem[], today: string): Promise<HowLongCard[]> {
  const perItem = await Promise.all(items.map(it => Log.find(
    // A start time and an end time (no all-day records, none still going).
    { ...matchOf(userId, it), 'start.hour': { $nin: [null, ''] }, 'end.hour': { $nin: [null, ''] }, 'end.year': { $gt: 0 } },
    { _id: 0, 'start.datetime': 1, 'start.timezoneOffset': 1, 'end.datetime': 1, 'end.timezoneOffset': 1,
      'end.year': 1, 'end.month': 1, 'end.day': 1 },
  ).lean()));
  return items.map((it, i) => {
    const rows = (perItem[i] as any[]).map(rowOf).filter((r): r is LengthRow => r !== null);
    return computeHowLong(it, rows, today);
  });
}
