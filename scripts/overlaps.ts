// Recent overlaps (Design §15.17, 5 Dec): for checking the interrupt / share rule on real days.
// Reads .env.local (MONGODB_URI). Writes nothing.
//
//   npm run overlaps                       the last 45 days
//   npm run overlaps -- --days 30          the last 30 days
//   npm run overlaps -- --activity 개발     only days where that activity met another
//   npm run overlaps -- --from 2026-11-01 --to 2026-11-30
//
// For each day with an overlap: every record that started while others ran — its choice
// (stored, or "(inferred)" by the 29 Nov rule) and what it met — and every record whose time in
// Time Use's Split is less than its length (paused, or sharing), with both figures. To change a
// choice: open the record (the id is shown) and use Overlaps in its Time section.

import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

const USER_ID = 'hyoje';
const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const DAY = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');
const hm = (ms: number) => { const m = Math.round(ms / 60_000); return m >= 60 ? `${Math.floor(m / 60)}h ${pad(m % 60)}m` : `${m}m`; };

async function main() {
  const mongoose = (await import('mongoose')).default;
  const { default: Log } = await import('../src/models/Log');
  const { default: CalendarSettings } = await import('../src/models/CalendarSettings');
  const { loadNames } = await import('../src/lib/names/names-db');
  const { overlapStarts } = await import('../src/lib/entry/overlaps');
  const { computeTimeUse, toRecord, isExcluded } = await import('../src/lib/insights/time-use');
  const { default: connectDB } = await import('../src/lib/mongodb');
  await connectDB();

  const today = new Date().toISOString().slice(0, 10);
  const to = opt('--to') ?? today;
  const from = opt('--from') ?? new Date(Date.parse(to) - (Number(opt('--days') ?? 45) - 1) * DAY).toISOString().slice(0, 10);
  const only = opt('--activity');
  console.log(`database: ${mongoose.connection.name} · ${from} → ${to}${only ? ` · days where ${only} met another` : ''} · nothing is written\n`);

  const fromWall = Date.parse(`${from}T00:00:00Z`), toWall = Date.parse(`${to}T00:00:00Z`) + DAY;
  // Two days either side, so layers that began before the window stand as they did.
  const docs = await Log.find({
    userId: USER_ID,
    'start.datetime': { $lt: new Date(toWall + DAY) },
    'end.datetime': { $gt: new Date(fromWall - 2 * DAY) },
  }).sort({ 'start.datetime': 1, _id: 1 }).lean() as any[];
  const names = await loadNames(USER_ID);
  const cal = await CalendarSettings.findOne({ userId: USER_ID }, { hiddenNames: 1 }).lean() as any;
  const hidden = new Set<string>(cal?.hiddenNames ?? names.hiddenByDefault);

  const starts = overlapStarts(docs, names, hidden);
  // Split's share of each record over the window (Time Use's own calculation).
  const counted = docs.filter(d => !isExcluded(d, names, hidden));
  const recs = counted.map(d => toRecord(d, names)).filter((r): r is NonNullable<typeof r> => r !== null);
  const split = new Map<string, number>();
  computeTimeUse(recs, fromWall, toWall, true, true, (i, ms) => {
    const id = recs[i].ref?.id;
    if (id) split.set(id, (split.get(id) ?? 0) + ms);
  });

  const byId = new Map(docs.map(d => [String(d._id), d]));
  const len = (d: any) => {
    const s = new Date(d.start.datetime).getTime() - (d.start.timezoneOffset ?? 0) * 3_600_000;
    const e = new Date(d.end.datetime).getTime() - (d.end.timezoneOffset ?? d.start.timezoneOffset ?? 0) * 3_600_000;
    return Math.max(0, e - s);
  };
  const dayOf = (d: any) => `${d.start.year}-${pad(d.start.month)}-${pad(d.start.day)}`;
  const label = (d: any) => [d.activity?.name, d.activity?.title].filter(Boolean).join(' · ');

  // Days with an overlap, in the window.
  const days = new Map<string, any[]>();
  for (const [id] of starts) {
    const d = byId.get(id);
    if (!d) continue;
    const day = dayOf(d);
    if (day < from || day > to) continue;
    days.set(day, [...(days.get(day) ?? []), d]);
  }
  let shown = 0, inferred = 0, stored = 0;
  for (const day of [...days.keys()].sort().reverse()) {
    const met = days.get(day)!;
    const all = counted.filter(d => dayOf(d) === day && d.end?.datetime);
    if (only && !all.some(d => d.activity?.name === only) ) continue;
    const wd = new Date(`${day}T00:00:00Z`).toUTCString().slice(0, 3);
    console.log(`── ${day} ${wd}`);
    for (const d of all.sort((a, b) => +new Date(a.start.datetime) - +new Date(b.start.datetime))) {
      const id = String(d._id);
      const o = starts.get(id);
      const l = len(d), s = split.get(id) ?? 0;
      const lost = l - s > 60_000;
      if (!o && !lost) continue;
      const time = `${d.start.hour ?? ''}–${d.end.hour ?? ''}`;
      const how = o ? `${o.choice}${o.stored ? '' : ' (inferred)'} → ${o.with.join(' + ')}` : '';
      const share = lost ? `Split ${hm(s)} of ${hm(l)}` : `Split ${hm(s)}`;
      console.log(`   ${time.padEnd(11)} ${label(d).slice(0, 34).padEnd(34)} ${how.padEnd(40)} ${share}   ${id}`);
      if (o) { shown++; if (o.stored) stored++; else inferred++; }
    }
  }
  console.log(`\n${shown} records started while others ran: ${stored} chosen, ${inferred} inferred.`);
  await mongoose.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
