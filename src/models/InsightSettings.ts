import { Schema, model, models } from 'mongoose';

// Insights settings — one document per user, so the phone and the desktop agree.
//   howOften  (28 Nov 2026) the How Often widget's cards, in the order added:
//             { kind: 'activity', category, name } or { kind: 'title', title }
//             (src/lib/insights/how-often.ts). Kept until × removes it.
//   sinceThen (28 Nov 2026) the Since Then widget's cards: the same, plus
//             from: 'first' | 'last' (src/lib/insights/since-then.ts).
const InsightSettingsSchema = new Schema(
  {
    userId:   { type: String, required: true },
    howOften: {
      type: [{ _id: false, kind: String, category: String, name: String, title: String }],
      default: [],
    },
    sinceThen: {
      type: [{ _id: false, kind: String, category: String, name: String, title: String, from: String }],
      default: [],
    },
  },
  { timestamps: true, collection: 'insight_settings', minimize: false }
);

InsightSettingsSchema.index({ userId: 1 }, { unique: true });

export default models.InsightSettings || model('InsightSettings', InsightSettingsSchema);
