import { Schema, model, models } from 'mongoose';

// Names the code looks for (2 Dec 2026) — one document per user.
//   values  the roles the user has set (src/lib/names/names.ts); a role not here uses its
//           default. Mixed on purpose: the roles are many and change shape (string, list,
//           object), and Mongoose drops any field a typed schema doesn't list. Saved with
//           markModified('values').
const NameSettingsSchema = new Schema(
  {
    userId: { type: String, required: true },
    values: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, collection: 'name_settings', minimize: false }
);

NameSettingsSchema.index({ userId: 1 }, { unique: true });

export default models.NameSettings || model('NameSettings', NameSettingsSchema);
