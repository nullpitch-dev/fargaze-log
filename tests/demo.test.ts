// The demo generator (Design §15.22): every generated record passes the app's own checks —
// buildRecord and the master lists — and the same date always gives the same records.
import { test } from 'node:test';
import assert from 'node:assert/strict';

async function checker() {
  const { LISTS, toRow, rowKey } = await import('@/lib/admin/lists');
  const { unknownValues } = await import('@/lib/migration/checkRecords');
  const { buildRecord } = await import('@/lib/records/form');
  const { demoMasterDocs } = await import('@/lib/demo/masters');
  const { DEMO_NAMES, ZONES, activityCategory } = await import('@/lib/demo/cast');
  const docs = demoMasterDocs();
  // As loadMasterChecks builds them, from the demo's documents instead of the database.
  const checks: any[] = [];
  for (const def of LISTS) {
    if (!def.usage?.length || def.refuseUnknown === false) continue;
    const rows = (docs[def.slug] ?? []).map(d => toRow(def, d));
    assert.ok(rows.length, `the demo has no rows for ${def.slug}`);
    for (const spec of def.usage) {
      const cols = Object.keys(spec.key);
      const known = new Set(rows.filter(r => !spec.when || Object.entries(spec.when).every(([k, v]) => r.values[k] === v)).map(r => rowKey(r.values, cols)));
      if (def.slug === 'ingredient') known.add(rowKey({ level2: 'Not Defined' }, cols));
      checks.push({ def, spec, cols, paths: cols.map(c => spec.key[c]), known });
    }
  }
  const ctx = {
    activityCategory, sheetIsTruth: false, names: DEMO_NAMES,
    zones: new Map(ZONES.map(z => [z.code, { offset: z.offsetUTC, iana: z.ianaTimezone }])),
  };
  return (form: any) => {
    const b = buildRecord(form, null, ctx as any);
    return { ...b, unknown: b.problems.length ? [] : unknownValues(b.doc, checks) };
  };
}

test('every demo record from 1 Jan 2022 to the end of 2026 passes the app’s checks', async () => {
  const { demoDay } = await import('@/lib/demo/day');
  const { addDays, DEMO_START } = await import('@/lib/demo/seed');
  const check = await checker();
  const bad: string[] = [];
  let n = 0, days = 0;
  for (let d = DEMO_START; d <= '2026-12-31'; d = addDays(d, 1)) {
    days++;
    for (const { form } of demoDay(d)) {
      n++;
      const r = check(form);
      const warn = r.warnings.filter(w => !/^No end time/.test(w));
      if (r.problems.length || r.unknown.length || warn.length) bad.push(`${d} ${form.activity.name}: ${[...r.problems, ...r.unknown, ...warn].join('; ')}`);
    }
  }
  assert.deepEqual(bad.slice(0, 15), [], `${bad.length} bad of ${n}`);
  const perDay = n / days;
  assert.ok(perDay >= 12 && perDay <= 22, `records a day: ${perDay.toFixed(1)}`);
});

test('the same date gives the same records and IDs; IDs never repeat', async () => {
  const { demoDay } = await import('@/lib/demo/day');
  const { addDays } = await import('@/lib/demo/seed');
  assert.deepEqual(demoDay('2025-08-12'), demoDay('2025-08-12'));
  const ids = new Set<string>();
  for (let d = '2024-01-01'; d <= '2024-12-31'; d = addDays(d, 1)) for (const { id } of demoDay(d)) {
    assert.match(id, /^[0-9a-f]{24}$/);
    assert.ok(!ids.has(id), `repeated id ${id} on ${d}`);
    ids.add(id);
  }
});

test('the stories show in the data', async () => {
  const { demoDay } = await import('@/lib/demo/day');
  const { addDays } = await import('@/lib/demo/seed');
  const mins = (h: string) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
  const bedtimes = (from: string, to: string) => {
    const xs: number[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) for (const { form } of demoDay(d)) {
      if (form.activity.name !== 'Sleep' || form.location.activity !== 'Home') continue;
      const m = mins(form.start.hour);
      xs.push(form.start.date === d ? m : m + 1440);
    }
    return xs.reduce((a, b) => a + b, 0) / xs.length;
  };
  // The 2 pm coffee rule (1 Mar 2023): bedtime ~20+ minutes earlier.
  assert.ok(bedtimes('2022-04-01', '2022-12-15') - bedtimes('2023-04-01', '2023-12-15') > 20);
  // 5 km to a half marathon: longer runs, none while injured, 21.1 km on the day.
  const runs = (from: string, to: string) => {
    const xs: number[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) for (const { form } of demoDay(d)) if (form.activity.name === 'Run') xs.push(form.exercise[0].amount ?? 0);
    return xs;
  };
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  assert.ok(avg(runs('2024-03-01', '2024-07-31')) > avg(runs('2022-03-06', '2022-07-31')) + 2);
  assert.equal(runs('2024-08-01', '2024-10-31').length, 0);
  assert.deepEqual(runs('2025-10-12', '2025-10-12'), [21.1]);
  // Lisbon: an hour ahead; New York: the flight home is in two zones.
  const lisbon = demoDay('2025-08-12').find(x => x.form.activity.name === 'Sleep')!.form;
  assert.equal(lisbon.start.timezone, 'WEST');
  const home = demoDay('2024-05-17').find(x => x.form.transport.method === 'Flight')!.form;
  assert.deepEqual([home.start.timezone, home.end.timezone, home.end.date], ['EDT', 'BST', '2024-05-18']);
});
