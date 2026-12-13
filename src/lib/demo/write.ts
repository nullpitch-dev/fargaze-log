// The demo's writer (Design §15.22): the first build, the nightly reset and today's top-up.
// Server only. Everything here runs only on the demo site (assertDemo, first line of each).
//
// Load on the shared cluster (§15.21, §15.22.3): writes go in batches of BATCH with a pause,
// so at most ~WRITES_PER_SECOND; a night rewrites only the days visitors touched and
// yesterday; the top-up runs at most every TOPUP_EVERY per site (one claim).
//
// A generated record's _id starts with 'de' + its day number (seed.ts demoId), so a day's
// records are one _id range: rewriting a day = delete that range + insert the day again.

import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import Log from '@/models/Log';
import LogPlan from '@/models/LogPlan';
import LogTrash from '@/models/LogTrash';
import RepeatRule from '@/models/RepeatRule';
import EntryStamp from '@/models/EntryStamp';
import EntryPreset from '@/models/EntryPreset';
import InsightSettings from '@/models/InsightSettings';
import NameSettings from '@/models/NameSettings';
import CalendarSettings from '@/models/CalendarSettings';
import { LISTS } from '@/lib/admin/lists';
import { buildRecord } from '@/lib/records/form';
import { refresh } from '@/lib/entry/repeats';
import { DEMO_NAMES, ZONES, activityCategory } from './cast';
import { demoDay } from './day';
import { DEMO_USER, demoMasterDocs } from './masters';
import { calendarSettings, insightSettings, nameSettings, oneOffPlans, presets, repeatRules, stamps } from './extras';
import { DEMO_START, GENERATOR_VERSION, addDays, offsetOn } from './seed';

const BATCH = 200;
const WRITES_PER_SECOND = 50;
const TOPUP_EVERY = 10 * 60_000;
const NIGHT_MAX_DAYS = 60;          // a night rewrites at most this many touched days; the rest wait
const LONDON = 'Europe/London';

// ── Safety ───────────────────────────────────────────────────────────────────

/** Stops unless this is the demo site, on a database whose name ends in -demo. */
export function assertDemo() {
  const db = mongoose.connection.db?.databaseName ?? '';
  if (process.env.DEMO_SITE !== '1') throw new Error('Not the demo site (DEMO_SITE is not 1).');
  if (!db.endsWith('-demo')) throw new Error(`Not a demo database: ${db || '(none)'}`);
}
export const isDemoSite = () => process.env.DEMO_SITE === '1';

// ── State (one document) ─────────────────────────────────────────────────────

const State = () => mongoose.connection.db!.collection<{ _id: string; version?: number; builtUntil?: string; lastBuild?: Date; topUpAt?: Date }>('demo_state');

// ── Records ──────────────────────────────────────────────────────────────────

const ctx = {
  activityCategory, sheetIsTruth: false, names: DEMO_NAMES,
  zones: new Map(ZONES.map(z => [z.code, { offset: z.offsetUTC, iana: z.ianaTimezone }])),
} as any;

/** A day's documents, as the app's save writes them. `until` drops what hasn't happened yet
 *  (today): a record running now is written open, without its end. */
export function dayDocs(date: string, until?: Date) {
  const now = new Date();
  const out: any[] = [];
  for (const { id, form } of demoDay(date)) {
    let f = form;
    if (until) {
      const at = (p: { date: string; hour: string; timezone: string }) => p.date && p.hour
        ? Date.parse(`${p.date}T${p.hour.padStart(5, '0')}:00Z`) - (ZONES.find(z => z.code === p.timezone)?.offsetUTC ?? offsetOn(LONDON, p.date, p.hour)) * 3600e3 : NaN;
      const s = at(form.start), e = at(form.end);
      if (form.start.hour && !(s <= until.getTime())) continue;  // not started yet (an all-day one stays)
      if (e > until.getTime()) f = { ...form, end: { date: '', hour: '', timezone: '' } };   // In progress
    }
    const b = buildRecord(f, null, ctx);
    if (b.problems.length) throw new Error(`demo ${date}: ${b.problems.join('; ')}`);   // a generator bug: tests stop it first
    out.push({ ...b.doc, _id: new mongoose.Types.ObjectId(id), userId: DEMO_USER, origin: 'app', createdAt: now, updatedAt: now });
  }
  return out;
}

export const dayRange = (date: string) => {
  const day = Math.round(Date.parse(`${date}T00:00:00Z`) / 86400e3).toString(16).padStart(6, '0').slice(-6);
  return { $gte: new mongoose.Types.ObjectId(`de${day}0000000000000000`), $lte: new mongoose.Types.ObjectId(`de${day}ffffffffffffffff`) };
};
export const dayOfId = (id: string) => (id.startsWith('de')
  ? new Date(parseInt(id.slice(2, 8), 16) * 86400e3).toISOString().slice(0, 10) : null);

const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Rewrites these days: each day's range deleted, then its records inserted, in capped batches. */
export async function writeDays(dates: string[], opts: { until?: Date; fresh?: boolean; log?: (s: string) => void; onDay?: (date: string, docs: any[]) => Promise<unknown> } = {}) {
  assertDemo();
  let buf: any[] = [], written = 0;
  const last: any[] = [];   // the last day's documents (settlePlans for today)
  const flush = async () => {
    if (!buf.length) return;
    const t0 = Date.now();
    await Log.insertMany(buf, { ordered: false });
    written += buf.length;
    buf = [];
    const wait = (BATCH / WRITES_PER_SECOND) * 1000 - (Date.now() - t0);
    if (wait > 0) await pause(wait);
  };
  for (const date of dates) {
    if (!opts.fresh) await Log.deleteMany({ userId: DEMO_USER, _id: dayRange(date) });   // fresh: all deleted already
    const docs = dayDocs(date, opts.until);
    last.splice(0, last.length, ...docs);
    buf.push(...docs);
    if (buf.length >= BATCH) { await flush(); opts.log?.(`${date}: ${written} records`); }
  }
  await flush();
  if (opts.onDay && dates.length === 1) await opts.onDay(dates[0], last);
  return written;
}

/** The rules' plans for this date that a generated record now covers: marked done and linked
 *  to it, as a person ticking them off would (13 Dec: without this, the plan and the record
 *  both showed, and the plan went overdue). Matched by activity name; plans only, records
 *  untouched. */
export async function settlePlans(date: string, docs: any[]) {
  const open = await LogPlan.find({ userId: DEMO_USER, 'plan.state': 'open', 'plan.repeatId': { $ne: null }, 'plan.occurrence': date })
    .select('activity.name plan').lean() as any[];
  const now = new Date();
  let n = 0;
  for (const p of open) {
    const rec = docs.find(d => d.activity?.name === p.activity?.name);
    if (!rec) continue;
    await LogPlan.updateOne({ _id: p._id, userId: DEMO_USER, 'plan.state': 'open' },
      { $set: { 'plan.state': 'done', 'plan.recordId': rec._id, 'plan.doneBy': 'confirmed', 'plan.doneAt': now, updatedAt: now } });
    n++;
  }
  return n;
}

// ── Lists, settings, rules, plans, stamps, presets (small: replaced whole) ───

export async function writeSmall(today: string) {
  assertDemo();
  const u = DEMO_USER;
  const now = new Date();
  // Master lists, by the list definitions (the same models and filters the admin pages use).
  const docs = demoMasterDocs();
  for (const def of LISTS) {
    const rows = docs[def.slug];
    if (!rows) continue;
    const model: any = (def as any).model();
    const filter = { userId: u, ...((def as any).filter ?? {}) };
    await model.deleteMany(filter);
    if (rows.length) await model.insertMany(rows.map(r => ({ ...r, userId: u })), { ordered: false });
  }
  await NameSettings.replaceOne({ userId: u }, { userId: u, ...nameSettings() }, { upsert: true });
  await InsightSettings.replaceOne({ userId: u }, { userId: u, ...insightSettings() }, { upsert: true });
  await CalendarSettings.replaceOne({ userId: u }, { userId: u, ...calendarSettings() }, { upsert: true });
  // Rules and plans: the rules' plans are made again by the app's own repeat fill.
  await LogPlan.deleteMany({ userId: u });
  await RepeatRule.deleteMany({ userId: u });
  await RepeatRule.insertMany(repeatRules(today).map(r => ({ ...r, userId: u, filledUntil: null })));
  const plans = oneOffPlans(today).map(f => {
    const b = buildRecord(f, null, ctx);
    if (b.problems.length) throw new Error(`demo plan: ${b.problems.join('; ')}`);
    return { ...b.doc, userId: u, origin: 'app', createdAt: now, updatedAt: now, plan: { state: 'open' } };
  });
  await LogPlan.insertMany(plans);
  await EntryStamp.deleteMany({ userId: u });
  await EntryStamp.insertMany(stamps(today).map(s => ({ ...s, userId: u })));
  await EntryPreset.deleteMany({ userId: u });
  await EntryPreset.insertMany(presets().map(p => ({ ...p, userId: u })));
}

// ── The three entry points ───────────────────────────────────────────────────

const londonToday = (now: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: LONDON }).format(now);

/** First build (or a new generator version): everything from DEMO_START to yesterday, then
 *  today up to now. Slow on purpose (~50 writes a second): run from a script, not a request. */
export async function buildAll(log: (s: string) => void = console.log) {
  await connectDB();
  assertDemo();
  const now = new Date(), today = londonToday(now);
  await Log.deleteMany({ userId: DEMO_USER });
  await LogTrash.deleteMany({ userId: DEMO_USER });
  await writeSmall(today);
  const dates: string[] = [];
  for (let d = DEMO_START; d < today; d = addDays(d, 1)) dates.push(d);
  const n = await writeDays(dates, { log, fresh: true });
  const m = await writeDays([today], { until: now });
  await State().updateOne({ _id: 'demo' }, { $set: { version: GENERATOR_VERSION, builtUntil: addDays(today, -1), lastBuild: now, topUpAt: now } }, { upsert: true });
  log(`[demo] built: ${n + m} records, ${dates.length + 1} days`);
  return n + m;
}

/** Nightly: undo what visitors changed, finish yesterday, replace the small lists. */
export async function nightly(log: (s: string) => void = console.log) {
  await connectDB();
  assertDemo();
  const now = new Date(), today = londonToday(now);
  const st = await State().findOne({ _id: 'demo' });
  if (!st || st.version !== GENERATOR_VERSION) throw new Error('The demo needs a full build first (npm run demo:build).');
  const since = st.lastBuild ?? new Date(0);
  // What visitors touched: changed or made records (made ones have no 'de' day), deleted ones.
  const touched = await Log.find({ userId: DEMO_USER, updatedAt: { $gt: since } }).select('_id').lean() as any[];
  const trashed = await LogTrash.find({ userId: DEMO_USER }).select('record._id').lean() as any[];
  const days = new Set<string>(), strays: any[] = [];
  for (const t of touched) { const d = dayOfId(String(t._id)); if (d) days.add(d); else strays.push(t._id); }
  for (const t of trashed) { const d = dayOfId(String(t.record?._id ?? '')); if (d) days.add(d); }
  if (strays.length) await Log.deleteMany({ userId: DEMO_USER, _id: { $in: strays } });
  await LogTrash.deleteMany({ userId: DEMO_USER });
  // Days the last runs missed, then yesterday, finished.
  for (let d = addDays(st.builtUntil ?? addDays(today, -2), 1); d < today; d = addDays(d, 1)) days.add(d);
  const list = [...days].filter(d => d >= DEMO_START && d < today).sort();
  const now30 = list.slice(-NIGHT_MAX_DAYS);   // the newest first; any rest waits for the next nights
  if (list.length > now30.length) log(`[demo] ${list.length - now30.length} touched days left for the next nights`);
  const n = await writeDays(now30);
  await writeDays([today], { until: now });
  await writeSmall(today);
  await State().updateOne({ _id: 'demo' }, { $set: { builtUntil: addDays(today, -1), lastBuild: list.length > now30.length ? since : now, topUpAt: now } });
  log(`[demo] nightly: ${now30.length} days, ${n} records, ${strays.length} visitor records removed`);
  return { days: now30.length, records: n, strays: strays.length };
}

/** Today's records up to now, at most every TOPUP_EVERY per site (one conditional update).
 *  Also fills days a failed night missed (up to 7). Called from the demo's Now page load. */
export async function topUp(now = new Date()) {
  if (!isDemoSite()) return;
  await connectDB();
  assertDemo();
  const got = await State().findOneAndUpdate(
    { _id: 'demo', $or: [{ topUpAt: { $exists: false } }, { topUpAt: { $lt: new Date(now.getTime() - TOPUP_EVERY) } }] },
    { $set: { topUpAt: now } },
  );
  if (!got) return;
  const today = londonToday(now);
  const missed: string[] = [];
  for (let d = addDays(got.builtUntil ?? today, 1); d < today && missed.length < 7; d = addDays(d, 1)) missed.push(d);
  if (missed.length) {
    await writeDays(missed);
    await State().updateOne({ _id: 'demo' }, { $set: { builtUntil: missed[missed.length - 1] } });
  }
  // The rules' plans for today first (the app's own fill, as the Now page would), so today's
  // records settle them at once rather than at the next top-up.
  await refresh(DEMO_USER, now.getTime());
  await writeDays([today], { until: now, onDay: settlePlans });
}
