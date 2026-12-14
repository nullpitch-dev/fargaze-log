// GET /api/cron/notify — plan notifications (Design §15.23), run by Vercel Cron every minute.
// vercel.json serves every project built from this repo: where the VAPID keys are not set
// (test.log, the demo) it answers at once and touches nothing.
// Vercel sends "Authorization: Bearer <CRON_SECRET>"; anything else is refused.
import { NextResponse } from 'next/server';

export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { pushConfigured, checkAlerts } = await import('@/lib/notify/send');
  if (!pushConfigured()) return NextResponse.json({ ok: true, skipped: 'notifications are not set up on this site' });
  const { default: dbConnect } = await import('@/lib/mongodb');
  try {
    await dbConnect();
    return NextResponse.json({ ok: true, ...(await checkAlerts()) });
  } catch (e: any) {
    console.error('[notify] check failed', e);
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
