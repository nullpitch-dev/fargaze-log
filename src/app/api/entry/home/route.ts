// GET /api/entry/home?tz=Europe/London — the entry app's home (#71, Design §15.7):
// { today, toConfirm, open, todayRecords, comingUp, presets, refreshed }. Opening it
// tops up the repeats and settles "count as done" plans whose end has passed.
import { requireUser } from '@/lib/admin/guard';
import { home } from '@/lib/entry/home';
import { reply } from '@/lib/entry/reply';
import { syncSoon } from '@/lib/gcal/sync';

export async function GET(req: Request) {
  const g = await requireUser();
  if (g.denied) return g.denied;
  syncSoon(g.userId);   // Google Calendar (§15.9): a catch-up run after the answer, at most every 30 s
  const tz = new URL(req.url).searchParams.get('tz') || 'Europe/London';
  try { new Intl.DateTimeFormat('en-GB', { timeZone: tz }); } catch { return reply({ ok: false, status: 400, error: `Unknown time zone '${tz}'.` }); }
  // The demo site only (Design §15.22): today's records up to now, at most every 10 minutes.
  if (process.env.DEMO_SITE === '1') {
    try { await (await import('@/lib/demo/write')).topUp(); } catch (e) { console.error('[demo] top-up failed', e); }
  }
  return reply(await home(g.userId, tz));
}
