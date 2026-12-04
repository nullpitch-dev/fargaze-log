// Plans and repeats follow a master-list rename (4 Dec 2026, Hyoje: "extend the concept").
// A rename / merge changed the records; open plans (Coming up) and repeat rules (their
// form makes every new plan) kept the old value — a 수면 plan after 수면 → 잠 named an
// activity that no longer existed. Now, after the change: the same value is replaced in
// open plans and in the rules' forms, the change keeps each one's before / after (Undo puts
// them back, if still as the change left them), and Google Calendar hears of the plans.
//
// Bowel / ingredient renames already changed open plans themselves (renameItem): here only
// their rules. Place names also move their details ("회사 - 회의실 1").
import LogPlan from '@/models/LogPlan';
import RepeatRule from '@/models/RepeatRule';
import { syncAfter } from '@/lib/gcal/sync';
import { refShape } from './renameRef';
import type { Link } from './nameLink';

interface Target { doc: string[]; form: string[]; prefix: boolean; plans: boolean }

function targetsOf(l: Link): Target | null {
  if (l.src === 'activity') return { doc: ['activity.name'], form: ['activity.name'], prefix: false, plans: true };
  if (l.src === 'category') return { doc: ['activity.category'], form: [], prefix: false, plans: true };
  if (l.src === 'place') {
    const p = ['location.activity', 'transport.from', 'transport.to'];
    return { doc: p, form: p, prefix: true, plans: true };
  }
  if (l.src === 'bowelQuality') return { doc: [], form: ['bowel.quality'], prefix: false, plans: false };
  if (l.src === 'bowelCharacteristic') return { doc: [], form: ['bowel.characteristics'], prefix: false, plans: false };
  if (l.src === 'ingredient') return { doc: [], form: ['food.foods.ingredients', 'food.drinks.ingredients'], prefix: false, plans: false };
  if (l.src.startsWith('ref:')) {
    const sh = refShape(l.src.slice(4));
    const p = [...sh.paths, ...(sh.peopleField ? [`people.${sh.peopleField}`] : [])];
    return { doc: p, form: p, prefix: false, plans: true };
  }
  return null;
}

/** Replace `from` at a dotted path, walking into lists (people.method, food.foods.ingredients).
 *  A string equal to `from` (or "from - …" for places) takes `to`; a list of strings has its
 *  items replaced, kept once. Returns whether anything changed. */
export function replaceAt(obj: any, path: string, from: string, to: string, prefix = false): boolean {
  const [head, ...rest] = path.split('.');
  if (obj == null || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) return obj.map(x => replaceAt(x, path, from, to, prefix)).some(Boolean);
  const swap = (v: unknown) => (typeof v !== 'string' ? v : v === from ? to : prefix && v.startsWith(`${from} - `) ? `${to}${v.slice(from.length)}` : v);
  if (rest.length) return replaceAt(obj[head], rest.join('.'), from, to, prefix);
  const cur = obj[head];
  if (Array.isArray(cur) && cur.every(x => typeof x === 'string')) {
    const out = cur.map(swap) as string[];
    if (out.every((x, i) => x === cur[i])) return false;
    obj[head] = out.filter((x, i) => out.indexOf(x) === i);
    return true;
  }
  const next = swap(cur);
  if (next === cur) return false;
  obj[head] = next;
  return true;
}

interface Snap { id: string; before: Record<string, unknown>; after: Record<string, unknown> }
export interface PlansFollowed { plans: Snap[]; rules: Snap[] }

const tops = (paths: string[]) => [...new Set(paths.map(p => p.split('.')[0]))];

/** After a change: open plans and repeat rules follow it. Returns what changed (for Undo). */
export async function plansFollow(userId: string, l: Link, dry = false): Promise<PlansFollowed> {
  const out: PlansFollowed = { plans: [], rules: [] };
  const t = targetsOf(l);
  if (!t || !l.from || !l.to) return out;
  const moved = l.src === 'activity' && l.toCategory && l.toCategory !== l.fromCategory;
  if (l.from === l.to && !moved) return out;

  if (t.plans && t.doc.length) {
    const keys = tops(t.doc);
    const plans = await LogPlan.find({ userId, 'plan.state': 'open' }).select(keys.join(' ')).lean() as any[];
    const writes: any[] = [];
    for (const d of plans) {
      const before = Object.fromEntries(keys.map(k => [k, structuredClone(d[k] ?? null)]));
      let hit = false;
      for (const p of t.doc) hit = replaceAt(d, p, l.from, l.to, t.prefix) || hit;
      // an activity moved to another category: its plans' category too
      if (moved && d.activity?.name === l.to) { if (d.activity.category !== l.toCategory) { d.activity.category = l.toCategory; hit = true; } }
      if (!hit) continue;
      const after = Object.fromEntries(keys.map(k => [k, d[k] ?? null]));
      out.plans.push({ id: String(d._id), before, after });
      writes.push({ updateOne: { filter: { _id: d._id, userId }, update: { $set: after } } });
    }
    if (writes.length && !dry) await LogPlan.bulkWrite(writes);
  }

  if (t.form.length) {
    const rules = await RepeatRule.find({ userId }).select('form').lean() as any[];
    const writes: any[] = [];
    for (const r of rules) {
      const form = structuredClone(r.form ?? {});
      let hit = false;
      for (const p of t.form) hit = replaceAt(form, p, l.from, l.to, t.prefix) || hit;
      if (!hit) continue;
      out.rules.push({ id: String(r._id), before: { form: r.form }, after: { form } });
      writes.push({ updateOne: { filter: { _id: r._id, userId }, update: { $set: { form } } } });
    }
    if (writes.length && !dry) await RepeatRule.bulkWrite(writes);
  }
  if (out.plans.length && !dry) syncAfter(userId, out.plans.map(p => p.id));
  return out;
}

/** The preview line: how many open plans / repeats change too (null: none). */
export async function plansNote(userId: string, l: Link): Promise<string | null> {
  const f = await plansFollow(userId, l, true);
  const parts = [f.plans.length && `${f.plans.length} open plan${f.plans.length === 1 ? '' : 's'}`,
    f.rules.length && `${f.rules.length} repeat${f.rules.length === 1 ? '' : 's'}`].filter(Boolean);
  return parts.length ? `${parts.join(' and ')} change${f.plans.length + f.rules.length === 1 ? 's' : ''} too.` : null;
}

/** Undo: each plan / rule goes back, if it still holds what the change gave it. */
export async function plansUndo(userId: string, f: PlansFollowed | null | undefined): Promise<number> {
  if (!f) return 0;
  let n = 0;
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  for (const [M, list] of [[LogPlan, f.plans], [RepeatRule, f.rules]] as const) {
    for (const s of list ?? []) {
      const cur = await (M as any).findOne({ _id: s.id, userId }).select(Object.keys(s.after).join(' ')).lean();
      if (!cur || !Object.keys(s.after).every(k => same(cur[k] ?? null, s.after[k]))) continue;
      await (M as any).updateOne({ _id: s.id, userId }, { $set: s.before });
      n++;
    }
  }
  if (f.plans?.length) syncAfter(userId, f.plans.map(p => p.id));
  return n;
}
