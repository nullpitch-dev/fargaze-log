// The demo's master lists as documents, by list (Design §15.22): what the nightly job writes
// whole, and what the tests check every generated record against. Pure.
import { LISTS, REFERENCE_LIST_NAMES } from '@/lib/admin/lists';
import { ACTIVITIES, ALCOHOL, BOWEL, COSTS, EXCHANGE, INGREDIENTS, PLACES, REFERENCE, ZONES } from './cast';

export const DEMO_USER = 'demo';

/** slug (as in lists.ts) → documents without userId. */
export function demoMasterDocs(): Record<string, Record<string, unknown>[]> {
  const out: Record<string, Record<string, unknown>[]> = {
    activity: Object.entries(ACTIVITIES).flatMap(([category, names]) => names.map(name => ({ category, name }))),
    cost: Object.entries(COSTS).flatMap(([category, ds]) => ds.map(categoryDetail => ({ category, categoryDetail }))),
    alcohol: ALCOHOL.map(a => ({ ...a })),
    ingredient: Object.entries(INGREDIENTS).flatMap(([level1, xs]) => xs.map(level2 => ({ level1, level2 }))),
    bowel: BOWEL.map(b => ({ ...b })),
    timezone: ZONES.map(z => ({ ...z })),
    exchange: EXCHANGE.map(x => ({ ...x })),
    'place-coord': PLACES.map(p => ({ name: p.name, lat: p.lat, lng: p.lng, note: p.note ?? '' })),
  };
  for (const r of REFERENCE_LIST_NAMES) {
    const slug = LISTS.find(d => (d as any).filter?.listName === r.listName)?.slug;
    if (slug) out[slug] = (REFERENCE[r.listName] ?? []).map(value => ({ listName: r.listName, value }));
  }
  return out;
}
