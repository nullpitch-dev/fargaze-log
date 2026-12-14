// /api/push (Design §15.23) — "Notify me on this device".
//   GET                              → { key }  the public VAPID key, or null where notifications are off
//   POST   { subscription, device }  → this device is registered (again: updated)
//   DELETE { endpoint }              → this device is removed
import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/admin/guard';
import PushSubscription from '@/models/PushSubscription';
import { pushConfigured } from '@/lib/notify/send';

export async function GET() {
  const g = await requireUser();
  if (g.denied) return g.denied;
  return NextResponse.json({ ok: true, key: pushConfigured() ? process.env.VAPID_PUBLIC_KEY : null });
}

export async function POST(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  if (!pushConfigured()) return NextResponse.json({ ok: false, error: 'Notifications are not set up on this site.' }, { status: 400 });
  const b = await req.json().catch(() => null);
  const s = b?.subscription;
  const endpoint = typeof s?.endpoint === 'string' && /^https:\/\//.test(s.endpoint) ? s.endpoint : '';
  const p256dh = typeof s?.keys?.p256dh === 'string' ? s.keys.p256dh : '';
  const auth = typeof s?.keys?.auth === 'string' ? s.keys.auth : '';
  if (!endpoint || !p256dh || !auth) return NextResponse.json({ ok: false, error: 'Send { subscription: { endpoint, keys: { p256dh, auth } } }.' }, { status: 400 });
  await PushSubscription.updateOne({ endpoint }, { $set: { userId: g.userId, keys: { p256dh, auth }, device: String(b?.device ?? '').slice(0, 300) } }, { upsert: true });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  const b = await req.json().catch(() => null);
  if (typeof b?.endpoint !== 'string') return NextResponse.json({ ok: false, error: 'Send { endpoint }.' }, { status: 400 });
  await PushSubscription.deleteOne({ endpoint: b.endpoint, userId: g.userId });
  return NextResponse.json({ ok: true });
}
