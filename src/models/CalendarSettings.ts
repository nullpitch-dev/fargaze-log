import mongoose, { Schema, model, models } from 'mongoose';

// Calendar view (WBS #59) — one document per user, saved on every change so
// the phone and the desktop always agree.
//   hiddenCategories       categories whose tick is off (new ones show by default)
//   hiddenCrossActivities  cross-activity values switched off
//   colors                 category → palette key (see calendar-colors.ts);
//                          a category not listed uses its default colour
//   showReading            the "Reading & study" row
//   hiddenRows             quiet rows switched off (quietRows.ts keys: 평일 업무, 음료 at
//                          집 / 회사 …; Hyoje, 17 Nov); none = all shown
//   hides                  the Hide list (26 Nov; hides.ts): { category, name (null =
//                          All), scope records|plans|both, on }. Absent = made from
//                          hiddenCategories, which it replaced (kept for that only)
//   hiddenNames            activity names never shown (e.g. 정식 운동; /admin/calendar-settings). No
//                          schema default on purpose: while the field is
//                          absent the API supplies the starting list.
//   timeZone               the zone the Calendar is shown in (Hyoje, 29 Nov: kept until changed,
//                          like the other settings); null = this device's zone
const CalendarSettingsSchema = new Schema(
  {
    userId:                { type: String, required: true },
    hiddenCategories:      { type: [String], default: [] },
    hiddenCrossActivities: { type: [String], default: [] },
    colors:                { type: Schema.Types.Mixed, default: {} },
    showReading:           { type: Boolean, default: true },
    hiddenRows:            { type: [String], default: [] },
    hiddenNames:           { type: [String], default: undefined },
    hides:                 { type: [{ _id: false, category: String, name: { type: String, default: null }, scope: String, on: Boolean }], default: undefined },
    timeZone:              { type: String, default: null },
  },
  { timestamps: true, collection: 'calendar_settings', minimize: false }
);

CalendarSettingsSchema.index({ userId: 1 }, { unique: true });

export default models.CalendarSettings || model('CalendarSettings', CalendarSettingsSchema);
