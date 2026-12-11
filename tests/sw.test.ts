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

// §15.21 (11 Dec incident): the worker sends no per-item warm-ups, whatever a page asks.
function runWorker() {
  const handlers: Record<string, (e: any) => void> = {};
  const stores = new Map<string, Map<string, any>>();
  const fetched: string[] = [];
  const caches = {
    open: async (n: string) => {
      if (!stores.has(n)) stores.set(n, new Map());
      const m = stores.get(n)!;
      return { match: async (k: string) => m.get(String(k)), put: async (k: string, v: any) => { m.set(String(k), v); }, keys: async () => [...m.keys()], delete: async (k: string) => m.delete(k) };
    },
    keys: async () => [...stores.keys()],
  };
  const fakeFetch = async (u: any) => {
    fetched.push(String(u));
    const res: any = { ok: true, redirected: false, type: 'basic', status: 200, statusText: 'OK', headers: new Headers(), text: async () => '<html></html>', blob: async () => new Blob(['x']) };
    res.clone = () => res;
    return res;
  };
  const self: any = { addEventListener: (t: string, f: any) => { handlers[t] = f; }, location: { origin: 'https://log.example' }, clients: { matchAll: async () => [] }, navigator: { onLine: true } };
  new Function('self', 'caches', 'fetch', src)(self, caches, fakeFetch);
  const message = async (data: any) => {
    let p: Promise<any> = Promise.resolve();
    handlers.message({ data, waitUntil: (x: Promise<any>) => { p = x; } });
    await p;
  };
  return { message, fetched, stores };
}
const hexId = (n: number) => n.toString(16).padStart(24, '0');

test('a warm message from an old page: its item lists are ignored', async () => {
  const w = runWorker();
  const items = Array.from({ length: 40 }, (_, i) => `/api/records/${hexId(i + 1)}`);
  await w.message({ type: 'warm', data: items, fresh: items });
  // Only the 3 pages and the 4 data lists, nothing per item.
  assert.equal(w.fetched.length, 7);
  assert.ok(!w.fetched.some(u => u.startsWith('/api/records/') && u !== '/api/records/options'));
  // Asked again at once: every copy is young, nothing fetched.
  await w.message({ type: 'warm', data: items });
  assert.equal(w.fetched.length, 7);
  // only: true (an old Now's message): nothing at all.
  const w2 = runWorker();
  await w2.message({ type: 'warm', fresh: items, only: true });
  assert.equal(w2.fetched.length, 0);
});

test('the page writes the pack into the worker’s data cache', async () => {
  const v = src.match(/const VERSION = '([^']+)'/)?.[1];
  const { DATA_CACHE } = await import('@/lib/offline/save-pack');
  assert.equal(DATA_CACHE, `fg-data-${v}`);
});
