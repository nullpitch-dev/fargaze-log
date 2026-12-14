// push_subscription (Design §15.23, 14 Dec 2026): one row per device that turned on
// "Notify me on this device" — the browser's push address and keys. A device that turns it
// off, or that the push service says is gone (404 / 410), is removed.

import mongoose, { Schema } from 'mongoose';

const PushSubscriptionSchema = new Schema({
  userId: { type: String, required: true, index: true },
  endpoint: { type: String, required: true, unique: true },
  keys: { p256dh: { type: String, required: true }, auth: { type: String, required: true } },
  /** The browser's own words for the device (user agent), to tell phone from PC. */
  device: { type: String, default: '' },
}, { timestamps: true, collection: 'push_subscription' });

export default mongoose.models.PushSubscription || mongoose.model('PushSubscription', PushSubscriptionSchema);
