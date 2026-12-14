// POST /api/push/test { endpoint } (Design §15.23) — "Send a test" on this device only.
import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/admin/guard';
import PushSubscription from '@/models/PushSubscription';
import { pushConfigured, pushTo } from '@/lib/notify/send';

export async function POST(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  if (!pushConfigured()) return NextResponse.json({ ok: false, error: 'Notifications are not set up on this site.' }, { status: 400 });
  const b = await req.json().catch(() => null);
  const sub = typeof b?.endpoint === 'string' ? await PushSubscription.findOne({ endpoint: b.endpoint, userId: g.userId }).lean() : null;
  if (!sub) return NextResponse.json({ ok: false, error: 'This device is not registered.' }, { status: 404 });
  const r = await pushTo([sub], { title: 'FarGaze Log', body: 'Test notification · it works', tag: 'test', url: '/entry' });
  return NextResponse.json({ ok: r.sent === 1, ...r });
}
