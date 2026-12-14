'use client';

// /admin/notifications (Design §15.23, Hyoje 14 Dec 2026): "Notify me on this device".
// Each device (the phone, the PC) is turned on separately; which plans notify is set per plan
// on the form's 🔔 chip. Needs the service worker (log.fargaze.co) and the VAPID keys.

import { useEffect, useState } from 'react';
import Link from 'next/link';

const card = 'border border-stone-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900 shadow-sm p-4 flex flex-col gap-3';
const note = 'text-xs text-stone-500 dark:text-zinc-400';
const btn = 'self-start px-3 py-1.5 rounded border border-stone-300 dark:border-zinc-600 text-sm text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-50';

/** The public key (base64url) as the browser wants it. */
function keyBytes(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(s.length));
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

const send = async (url: string, method: string, body: unknown) => {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const b = await r.json().catch(() => ({}));
  if (!r.ok || b.ok === false) throw new Error(b.error ?? `HTTP ${r.status}`);
  return b;
};

export default function NotificationsPage() {
  const [key, setKey] = useState<string | null | undefined>(undefined);
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [problem, setProblem] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        setProblem('This browser cannot show notifications from the app.'); return;
      }
      const reg = await navigator.serviceWorker.getRegistration('/');
      if (!reg) { setProblem('Notifications need the offline support, which is not running on this site.'); return; }
      setSub(await reg.pushManager.getSubscription());
      const b = await fetch('/api/push').then(r => r.json()).catch(() => ({}));
      setKey(b.key ?? null);
    })().catch(e => setProblem(String(e?.message ?? e)));
  }, []);

  async function turnOn() {
    setBusy(true); setStatus(''); setProblem('');
    try {
      if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked for this site. Allow them in the browser’s site settings, then try again.');
      const reg = await navigator.serviceWorker.ready;
      const s = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key!) });
      await send('/api/push', 'POST', { subscription: s.toJSON(), device: navigator.userAgent });
      setSub(s); setStatus('On for this device.');
    } catch (e: any) { setProblem(String(e?.message ?? e)); }
    setBusy(false);
  }

  async function turnOff() {
    if (!sub) return;
    setBusy(true); setStatus(''); setProblem('');
    try {
      await send('/api/push', 'DELETE', { endpoint: sub.endpoint });
      await sub.unsubscribe();
      setSub(null); setStatus('Off for this device.');
    } catch (e: any) { setProblem(String(e?.message ?? e)); }
    setBusy(false);
  }

  async function test() {
    if (!sub) return;
    setBusy(true); setStatus(''); setProblem('');
    try { await send('/api/push/test', 'POST', { endpoint: sub.endpoint }); setStatus('Test sent: it should appear in a few seconds.'); }
    catch (e: any) { setProblem(String(e?.message ?? e)); }
    setBusy(false);
  }

  return (
    <div className="flex flex-col flex-1 px-4 py-8 max-w-3xl mx-auto w-full gap-6">
      <div>
        <Link href="/admin" className="text-sm text-stone-500 dark:text-zinc-400 hover:underline">← Master lists</Link>
        <h1 className="mt-2 text-lg font-semibold text-stone-800 dark:text-zinc-100">Notifications</h1>
        <p className={note}>Which plans notify is set on each plan, with the 🔔 next to Google Calendar: at the start, 10 minutes before, or both. Off unless you tick it.</p>
      </div>
      {problem && <p className="px-3 py-2 rounded border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 text-sm text-red-600 dark:text-red-400">{problem}</p>}
      {status && <p className="text-sm text-stone-500 dark:text-zinc-400" role="status">{status}</p>}
      <section className={card}>
        <div>
          <h2 className="text-sm font-semibold text-stone-800 dark:text-zinc-100">Notify me on this device</h2>
          <p className={note}>Turn it on on each device you want them on — your phone and your PC separately.</p>
        </div>
        {key === undefined && !problem ? <p className={note}>Loading…</p>
          : key === null ? <p className={note}>Notifications are not set up on this site.</p>
          : key ? (
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-sm text-stone-700 dark:text-zinc-200 cursor-pointer">
                <input type="checkbox" className="accent-blue-600" checked={!!sub} disabled={busy}
                  onChange={e => (e.target.checked ? turnOn() : turnOff())} />
                {sub ? 'On' : 'Off'}
              </label>
              {sub && <button className={btn} disabled={busy} onClick={test}>Send a test</button>}
            </div>
          ) : null}
      </section>
    </div>
  );
}
