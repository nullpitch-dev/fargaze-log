import mongoose, { Schema, Document } from 'mongoose';

export interface ILog extends Document {
  userId: string;
  /** 'app' = made in the entry app (#71): not in the sheet, so its edits need no sheet step. */
  origin?: string;
  allDay?: boolean;
  /** Ended, required details still to come (29 Nov). */
  needsDetails?: boolean;
  /** (5 Dec, §15.17) 'interrupt' | 'share' | 'background' — how it met what ran at its start; null = inferred */
  overlap?: 'interrupt' | 'share' | 'background' | null;
  sync?: {
    status?: string;
    eventId?: string;
    export?: string;
    /** Google Calendar sync (§15.9): the calendar key (calendars.ts) when export is 'Y'. */
    calendar?: string;
  };
  activity?: {
    category?: string;
    name?: string;
    title?: string;
    additionalInfo?: string;
    crossActivity?: string;
    relationship?: string;
  };
  start?: {
    timezone?: string;
    datetime?: Date;
    year?: number;
    month?: number;
    day?: number;
    weekday?: string;
    hour?: string;
    timezoneOffset?: number;
  };
  end?: {
    timezone?: string;
    datetime?: Date;
    year?: number;
    month?: number;
    day?: number;
    weekday?: string;
    hour?: string;
    timezoneOffset?: number;
  };
  plannedEnd?: ILog['end'] | null;
  duration?: {
    totalSeconds?: number;
  };
  location?: {
    activity?: string;
    online?: string;
    other?: string;
  };
  cost?: {
    amountKRW?: number;
    amountForeign?: number;
    currency?: string;
    categoryDetail?: string;
    category?: string;
  };
  purchase?: Array<{
    item?: string;
    amount?: string;
    unit?: string;
  }>;
  food?: {
    type?: string;
    carbs?: string;
    fat?: string;
    spiciness?: string;
    drinks?: Array<{ item?: string; amount?: string; unit?: string; note?: string; ingredients?: string[] }>;
    foods?: Array<{ item?: string; amount?: string; unit?: string; note?: string; ingredients?: string[] }>;
    alcohols?: Array<{ item?: string; amount?: string; unit?: string; note?: string }>;
    wholeMeal?: boolean;
  };
  people?: Array<{
    method?: string;
    category?: string;
    target?: string;
  }>;
  transport?: {
    from?: string;
    to?: string;
    purpose?: string;
    method?: string;
    returnType?: string;
  };
  bowel?: {
    amount?: string;
		quality?: string[];
    characteristics?: string[];
  };
  body?: {
    weight?: number;
    muscleMass?: number;
    bodyFat?: number;
    bodyFatPercent?: number;
  };
  sleep?: {
    quality?: string;
  };
	exercise?: Array<{
    item?: string;
    amount?: number;
    unit?: string;
    loadKg?: number;
    setStyle?: string;
  }>;
  reading?: {
    title?: string;
  };
  movie?: {
    title?: string;
  };
  golf?: {
    score?: number;
    approach?: number;
    putts?: number;
  };
  income?: {
    gross?: number;
    net?: number;
  };
  travel?: {
    city?: string;
    theme?: string;
  };
  notes?: string;
}

const multiValueSchema = {
  item: String,
  amount: String,
  unit: String,
};

const foodItemSchema = {
  item: String,
  amount: String,
  unit: String,
  note: String,
};

// food.foods has an extra ingredients[] field (level2 values)
const foodsItemSchema = {
  item: String,
  amount: String,
  unit: String,
  note: String,
  ingredients: { type: [String], default: undefined },
};

// food.drinks also carries ingredients[] (level2 values); note tag is preserved
const drinksItemSchema = {
  item: String,
  amount: String,
  unit: String,
  note: String,
  ingredients: { type: [String], default: undefined },
};

const LogSchema = new Schema<ILog>({
  userId: { type: String, required: true, index: true },
  origin: String,
  allDay: Boolean,
  // Ended, but required details are still to come (29 Nov; entry/drafts.ts allowUnfinished):
  // Today keeps it in In progress until a save with everything clears it.
  needsDetails: Boolean,
  overlap: { type: String, default: undefined },   // §15.17
  sync: {
    status: String,
    eventId: String,
    export: String,
    calendar: String,
  },
  activity: {
    category: String,
    name: String,
    title: String,
    additionalInfo: String,
    crossActivity: String,
    relationship: String,
  },
  start: {
    timezone: String,
    datetime: Date,
    year: Number,
    month: Number,
    day: Number,
    weekday: String,
    hour: String,
    timezoneOffset: Number,
  },
  end: {
    timezone: String,
    datetime: Date,
    year: Number,
    month: Number,
    day: Number,
    weekday: String,
    hour: String,
    timezoneOffset: Number,
  },
  /** #71 (Hyoje, 10 Nov): when it was meant to end. A plan has only this (no end); a
   *  record keeps it from its plan or the record it was copied from, so an open record
   *  can show "until 12:00" while End stays empty. Not in the sheet, not in any figure. */
  plannedEnd: {
    timezone: String,
    datetime: Date,
    year: Number,
    month: Number,
    day: Number,
    weekday: String,
    hour: String,
    timezoneOffset: Number,
  },
  duration: {
    totalSeconds: Number,
  },
  location: {
    activity: String,
    online: String,
    other: String,
  },
  cost: {
    amountKRW: Number,
    amountForeign: Number,
    currency: String,
    categoryDetail: String,
    category: String,
  },
  purchase: [multiValueSchema],
  food: {
    type: {
      type: String,
    },
    carbs: String,
    fat: String,
    spiciness: String,
    drinks: [drinksItemSchema],
    foods: [foodsItemSchema],
    alcohols: [foodItemSchema],
    // Foods entered as one whole-meal amount (8 Dec): the form reopens with the tick on.
    wholeMeal: Boolean,
  },
  people: [{
    method: String,
    category: String,
    target: String,
  }],
  transport: {
    from: String,
    to: String,
    purpose: String,
    method: String,
    returnType: String,
  },
  bowel: {
    amount: String,
		quality: { type: [String], default: undefined },
    characteristics: { type: [String], default: undefined },
  },
  body: {
    weight: Number,
    muscleMass: Number,
    bodyFat: Number,
    bodyFatPercent: Number,
  },
  sleep: {
    quality: String,
  },
	exercise: [{
    item: String,
    amount: Number,
    unit: String,
    loadKg: Number,
    setStyle: String,
  }],
  reading: { title: String },
  movie: { title: String },
  golf: {
    score: Number,
    approach: Number,
    putts: Number,
  },
  income: {
    gross: Number,
    net: Number,
  },
  travel: {
    city: String,
    theme: String,
  },
  notes: String,
}, {
  timestamps: true,
  collection: 'log',
});

// Index for time-based queries
LogSchema.index({ userId: 1, 'start.datetime': -1 });

// Calendar (#59): finds long "(기간)" records that started before the viewed range.
LogSchema.index({ userId: 1, 'duration.totalSeconds': -1 });

// Today (25 Nov, speed): records ended today and records with no end looked through every
// record (only start.datetime had an index). The first also serves `end.year: null`; the
// second serves "a start time but no end time". Built by Mongoose on the app's next start.
LogSchema.index({ userId: 1, 'end.year': 1, 'end.month': 1, 'end.day': 1 });
LogSchema.index({ userId: 1, 'end.hour': 1 });
// Now page and the form's overlap check (9 Dec, speed): records ending after a time, and
// records with no end (overlaps.ts around). Built by Mongoose on the app's next start.
LogSchema.index({ userId: 1, 'end.datetime': 1 });

// Google Calendar sync (§15.9, 26 Nov): records and plans changed since the last sync, and
// who holds an old Google event (sync.eventId, from the Apps Script days). Both collections.
LogSchema.index({ userId: 1, updatedAt: 1 });
LogSchema.index({ userId: 1, needsDetails: 1 }, { partialFilterExpression: { needsDetails: true } });
LogSchema.index({ userId: 1, 'sync.eventId': 1 }, { partialFilterExpression: { 'sync.eventId': { $type: 'string' } } });

// Efficiency review (17 Dec, Design §15.27): queries by activity looked through every record of
// the user, all years — each How Often / Since Then / How Long card on every Insights load (and
// again after a save, kept pages), plus Sleep, Bowel and the cross activity's period lookup.
// Name first (equality), then category, then start (ranges and newest-first).
LogSchema.index({ userId: 1, 'activity.name': 1, 'activity.category': 1, 'start.datetime': -1 });
// The form's ingredients fill: "the latest record with this food / drink" walked back through
// records until one had it — all the way for a rare item. Only records with food are indexed.
LogSchema.index({ userId: 1, 'food.foods.item': 1, 'start.datetime': -1 }, { partialFilterExpression: { 'food.foods.item': { $exists: true } } });
LogSchema.index({ userId: 1, 'food.drinks.item': 1, 'start.datetime': -1 }, { partialFilterExpression: { 'food.drinks.item': { $exists: true } } });

// The entry app's plans (log_plan, #71) are records of the same shape.
// log_plan's schema starts as a copy of this one (LogPlan.ts). The copy is made here, before
// the model is compiled or used: Mongoose 9 can't clone a schema with document arrays once
// it has been used ("Cannot create DocumentArrayElement schematype without a parent" — the
// HTTP 500s on /api/entry/home whenever a warm instance had used Log first; Hyoje, 12 Nov).
const LogPlanBaseSchema = LogSchema.clone();

export { LogSchema, LogPlanBaseSchema };

export default mongoose.models.Log || mongoose.model<ILog>('Log', LogSchema);
