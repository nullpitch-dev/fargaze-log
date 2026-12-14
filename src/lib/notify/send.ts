// Plan notifications, the server side (Design §15.23, 14 Dec 2026).
//
// Runs only where both VAPID keys are set (log.fargaze.co); test.log and the demo have none,
// so the per-minute check answers at once there without touching the database.
// Per minute: one indexed read ("plan.alertAt ≤ now"), which finds nothing most minutes.
// Per alert: one claim (the plan's alertAt moves on — two overlapping runs can't both send)
// and one push per registered device. Claimed, then sent: a push that fails is not retried
// (a late notification is worse than none; push services also hold it only TTL seconds).

import webpush from 'web-push';
import LogPlan from '@/models/LogPlan';
import PushSubscription from '@/models/PushSubscription';
import { instantOf } from '@/lib/entry/time';
import { alertText, cleanNotify, dueNow } from './alerts';

export const PUSH_TTL_S = 15 * 60;
const BATCH = 50;

export function pushConfigured(): boolean {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) && process.env.DEMO_SITE !== '1';
}

let ready = false;
function setUp() {
  if (ready) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://fargaze.co', process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  ready = true;
}

export interface Payload { title: string; body: string; tag: string; url: string }

/** Sends one notification to each of these devices; drops the ones the push service says are gone. */
export async function pushTo(subs: any[], payload: Payload): Promise<{ sent: number; gone: number; failed: number }> {
  let sent = 0, gone = 0, failed = 0;
  if (!subs.length) return { sent, gone, failed };
  setUp();
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: PUSH_TTL_S, urgency: 'high' });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) { gone++; await PushSubscription.deleteOne({ _id: s._id }); }
      else { failed++; console.error('[notify] push failed', e?.statusCode ?? '', String(e?.body ?? e?.message ?? e).slice(0, 200)); }
    }
  }
  return { sent, gone, failed };
}

/** The per-minute check. */
export async function checkAlerts(now = Date.now()) {
  const due = await LogPlan.find({ 'plan.alertAt': { $lte: new Date(now) } })
    .select('userId activity start plan').limit(BATCH).lean() as any[];
  if (!due.length) return { due: 0, sent: 0 };
  const out: { userId: string; payload: Payload }[] = [];
  for (const p of due) {
    const was = p.plan?.alertAt;
    // Done or deleted since (those writes clear it too; this is the safety net).
    if (p.plan?.state !== 'open') {
      await LogPlan.updateOne({ _id: p._id, 'plan.alertAt': was }, { $set: { 'plan.alertAt': null } }, { timestamps: false } as any);
      continue;
    }
    const startMs = p.start?.datetime ? instantOf(p.start) : null;
    const r = dueNow(cleanNotify(p.plan?.notify), startMs, p.plan?.sent ?? [], now);
    // updatedAt is left alone: it is the plan's version for edits on the phone.
    const claim = await LogPlan.updateOne({ _id: p._id, 'plan.alertAt': was },
      { $set: { 'plan.sent': r.sent, 'plan.alertAt': r.alertAt } }, { timestamps: false } as any);
    if (!claim.modifiedCount) continue;
    const name = String(p.activity?.title || p.activity?.name || 'Plan');
    for (const a of r.send) {
      const t = alertText(a.kind, name, String(p.start?.hour ?? ''), startMs!, now);
      out.push({ userId: p.userId, payload: { ...t, tag: `plan-${p._id}`, url: '/entry' } });
    }
  }
  if (!out.length) return { due: due.length, sent: 0 };
  const users = [...new Set(out.map(o => o.userId))];
  const subs = await PushSubscription.find({ userId: { $in: users } }).lean() as any[];
  let sent = 0;
  for (const o of out) sent += (await pushTo(subs.filter(s => s.userId === o.userId), o.payload)).sent;
  console.log(`[notify] due ${due.length}, alerts ${out.length}, pushes ${sent}`);
  return { due: due.length, sent };
}
