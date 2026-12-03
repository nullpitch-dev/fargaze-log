// The service worker's time limit (3 Dec): an answer in time must not leave "weak" on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('public/sw.js', 'utf8');
const body = src.match(/async function within[\s\S]*?\n}\n/)?.[0];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const make = () => new Function('state', `let weakUntil = 0; const WEAK_FOR = 60000;
  ${body}
  return { within, weak: () => weakUntil > Date.now() };`)() as { within: (p: Promise<string>, ms: number) => Promise<string>; weak: () => boolean };
const after = (ms: number, v = 'fresh') => new Promise<string>(r => setTimeout(() => r(v), ms));

test('sw.js still has the within() helper', () => assert.ok(body));

test('an answer in time: no weak signal afterwards', async () => {
  const w = make();
  assert.equal(await w.within(after(20), 80), 'fresh');
  await after(120);
  assert.equal(w.weak(), false);
});

test('no answer in time: an error, and weak signal on', async () => {
  const w = make();
  await assert.rejects(w.within(after(150), 40));
  assert.equal(w.weak(), true);
});
