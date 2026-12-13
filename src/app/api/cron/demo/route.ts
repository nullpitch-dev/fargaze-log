// GET /api/cron/demo — the demo's nightly reset (Design §15.22), run by Vercel Cron (vercel.json,
// 04:41 UTC, away from the backup 02:23, the export 02:53 and Google Calendar 03:17).
// vercel.json serves every project built from this repo, so on any site but the demo
// (DEMO_SITE=1) it answers at once and touches nothing.
// Vercel sends "Authorization: Bearer <CRON_SECRET>"; anything else is refused.
import { NextResponse } from 'next/server';

export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (process.env.DEMO_SITE !== '1') return NextResponse.json({ ok: true, skipped: 'not the demo site' });
  const { nightly } = await import('@/lib/demo/write');
  try {
    return NextResponse.json({ ok: true, ...(await nightly()) });
  } catch (e: any) {
    console.error('[demo] nightly failed', e);
    return NextResponse.json({ ok: false, error: String(e?.message ?? e) }, { status: 500 });
  }
}
