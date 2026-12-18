// src/lib/insights/how-long-db.ts — How Long's database part (server only; see how-long.ts).

import Log from '@/models/Log';
import CalendarSettings from '@/models/CalendarSettings';
import { loadNames } from '@/lib/names/names-db';
import { type HowOftenItem } from './how-often';
import { matchOf } from './how-often-db';
import { computeHowLong, rowOf, type HowLongCard, type LengthRow } from './how-long';
import { aroundWindows, splitLengths } from './how-long-split';

export type HowLongMode = 'sum' | 'split';

// What Time Use's rules read (time-use.ts loadRecords); Sum needs only the times.
const SUM_FIELDS = { _id: 0, 'start.datetime': 1, 'start.timezoneOffset': 1, 'end.datetime': 1, 'end.timezoneOffset': 1,
  'end.year': 1, 'end.month': 1, 'end.day': 1 };
const SPLIT_FIELDS = {
  'activity.category': 1, 'activity.name': 1, 'activity.relationship': 1, 'activity.crossActivity': 1,
  'activity.title': 1, 'location.activity': 1,
  'start.datetime': 1, 'start.timezoneOffset': 1, 'end.datetime': 1, 'end.timezoneOffset': 1,
  'start.year': 1, 'start.month': 1, 'start.day': 1, 'start.hour': 1,
  'end.year': 1, 'end.month': 1, 'end.day': 1, 'end.hour': 1, overlap: 1,
};
/** Windows per read: one $or of this many windows, two index ranges each (a card over 5 years may have ~1,000). */
const WINDOWS_PER_READ = 100;

/** Every card for the list. `today` = the viewer's local date. Sum: the query only fetches
 *  each record's start and end; the lengths are worked out in rowOf (pure, tested).
 *  Split (v4.94, §15.30): also the records around each card's records, then Time Use's Split. */
export async function loadHowLong(userId: string, items: HowOftenItem[], today: string, mode: HowLongMode = 'sum'): Promise<HowLongCard[]> {
  const t0 = Date.now();
  const split = mode === 'split';
  const perItem = await Promise.all(items.map(it => Log.find(
    // A start time and an end time (no all-day records, none still going).
    { ...matchOf(userId, it), 'start.hour': { $nin: [null, ''] }, 'end.hour': { $nin: [null, ''] }, 'end.year': { $gt: 0 } },
    split ? SPLIT_FIELDS : SUM_FIELDS,
  ).lean()));
  if (!split) {
    return items.map((it, i) => computeHowLong(it, (perItem[i] as any[]).map(rowOf).filter((r): r is LengthRow => r !== null), today));
  }
  const t1 = Date.now();
  const names = await loadNames(userId);
  const settings = await CalendarSettings.findOne({ userId }, { hiddenNames: 1 }).lean() as any;
  const hidden = new Set<string>(settings?.hiddenNames ?? names.hiddenByDefault);
  // The records around each card's records: those starting or ending inside its windows (by wall
  // clock, a day either side). Both ends bounded, so each window reads only its own days through
  // the start / end indexes (v4.95, measured 18 Dec: "start before the window's end" alone read
  // every older record again for each window — 2.7–3.3 s for 5,402 records). Not read: a record
  // starting before a window and ending after it (over two days long, wrapped round the card's).
  const around = await Promise.all(perItem.map(async own => {
    const wins = aroundWindows(own as any[]);
    const reads: Promise<any[]>[] = [];
    for (let i = 0; i < wins.length; i += WINDOWS_PER_READ) {
      reads.push(Log.find({ userId, $or: wins.slice(i, i + WINDOWS_PER_READ).flatMap(([s, e]) => [
        { 'start.datetime': { $gte: new Date(s), $lt: new Date(e) } },
        { 'end.datetime': { $gt: new Date(s), $lte: new Date(e) } },
      ]) }, SPLIT_FIELDS).lean() as any);
    }
    return (await Promise.all(reads)).flat();
  }));
  const t2 = Date.now();
  const cards = items.map((it, i) => {
    const own = perItem[i] as any[];
    const got = splitLengths(own, around[i], names, hidden);
    const rows = own.map(d => {
      const r = rowOf(d);
      const s = got.get(String(d._id)) ?? 0;
      return r && s > 0 ? { ...r, seconds: s } : null;
    }).filter((r): r is LengthRow => r !== null);
    return computeHowLong(it, rows, today);
  });
  // Measured before tuning (§15.21 rule): Vercel → Logs, search "[timing] how-long".
  console.log(`[timing] how-long split ${Date.now() - t0} ms: cards ${t1 - t0}, around ${t2 - t1} (${around.reduce((n, a) => n + a.length, 0)} records), split ${Date.now() - t2}`);
  return cards;
}
