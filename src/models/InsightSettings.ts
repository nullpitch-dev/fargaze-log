import { Schema, model, models } from 'mongoose';

// Insights settings — one document per user, so the phone and the desktop agree.
//   howOften  (28 Nov 2026) the How Often widget's cards, in the order added:
//             { kind: 'activity', category, name } or { kind: 'title', title }
//             (src/lib/insights/how-often.ts). Kept until × removes it.
//   sinceThen (28 Nov 2026) the Since Then widget's cards: the same, plus
//             from: 'first' | 'last' (src/lib/insights/since-then.ts).
// Every field an item can have must be listed here, or Mongoose drops it on save
// (28 Nov: `keyword` was missing, and the Contains cards came back broken).
const InsightSettingsSchema = new Schema(
  {
    userId:   { type: String, required: true },
    howOften: {
      type: [{ _id: false, kind: String, category: String, name: String, title: String, keyword: String }],
      default: [],
    },
    sinceThen: {
      type: [{ _id: false, kind: String, category: String, name: String, title: String, keyword: String, from: String }],
      default: [],
    },
    // (9 Dec 2026) the How Long widget's cards: How Often's item shape.
    howLong: {
      type: [{ _id: false, kind: String, category: String, name: String, title: String, keyword: String }],
      default: [],
    },
  },
  { timestamps: true, collection: 'insight_settings', minimize: false }
);

InsightSettingsSchema.index({ userId: 1 }, { unique: true });

export default models.InsightSettings || model('InsightSettings', InsightSettingsSchema);
