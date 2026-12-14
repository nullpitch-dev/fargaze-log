// log_plan (#71, Design §15.7, agreed with Hyoje 8 Nov 2026): plans — records whose start
// is still to come, kept apart from `log` so that Insights, Search and the Calendar's
// counts never see something that may not happen. A plan has a record's shape plus
// `plan`. When it happens (confirmed, or by itself for a "count as done" repeat) a
// record is written to `log` and the plan stays behind as 'done', so a repeat never
// makes the same occurrence twice; a deleted plan stays as 'deleted' for Undo and for
// the same reason.

import mongoose, { Schema } from 'mongoose';
import { LogPlanBaseSchema } from './Log';

// The copy of Log's schema made in Log.ts before Log is used (see there: the 500s of 12 Nov).
const LogPlanSchema = LogPlanBaseSchema;
LogPlanSchema.add({
  plan: {
    state: { type: String, enum: ['open', 'done', 'deleted'], default: 'open' },
    /** The repeat rule that made it, and which occurrence (its local start date). */
    repeatId: { type: Schema.Types.ObjectId, default: null },
    occurrence: { type: String, default: null },
    /** Changed by hand since the rule made it: a rule change leaves it alone. */
    edited: { type: Boolean, default: false },
    /** The record written when it happened (state 'done'). */
    recordId: { type: Schema.Types.ObjectId, default: null },
    /** 'confirmed' (by Hyoje) or 'auto' (a "count as done" repeat). */
    doneBy: { type: String, default: null },
    doneAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    /** Notifications (§15.23, 14 Dec): '' (Off) | 'start' | 'before' | 'both'. */
    notify: { type: String, default: '' },
    /** When the next one is due; null = none. Only ticked plans have one (the check's index). */
    alertAt: { type: Date, default: null },
    /** What was sent, keyed by the start it was for ('before@<ms>', 'start@<ms>'). */
    sent: { type: [String], default: undefined },
  },
} as any);
LogPlanSchema.set('collection', 'log_plan');
LogPlanSchema.index({ userId: 1, 'plan.state': 1, 'start.datetime': 1 });
// The per-minute notification check (§15.23): only plans with an alert due hold a date here.
LogPlanSchema.index({ 'plan.alertAt': 1 }, { partialFilterExpression: { 'plan.alertAt': { $type: 'date' } } });
// One plan per occurrence of a rule, whatever its state.
LogPlanSchema.index(
  { userId: 1, 'plan.repeatId': 1, 'plan.occurrence': 1 },
  { unique: true, partialFilterExpression: { 'plan.repeatId': { $type: 'objectId' } } },
);

export default mongoose.models.LogPlan || mongoose.model('LogPlan', LogPlanSchema);
