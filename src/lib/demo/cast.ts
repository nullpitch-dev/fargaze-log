// The demo's world (Design §15.22, the living doc's scenario): Alex Morgan in Reading,
// partner Sam, children Lily and Ben; the master lists and the English names. Pure.
//
// Every value a generated record uses must be a row here: the tests run each record through
// buildRecord and the master-list check, exactly as the app's save does.

import type { Names } from '@/lib/names/names';

// ── Names the code looks for (name_settings, in English) ─────────────────────

export const DEMO_NAMES: Names = {
  sleep: { category: 'Body', name: 'Sleep' },
  bowel: { category: 'Body', name: 'Bowel' },
  exerciseCategory: 'Exercise',
  transportCategory: 'Transport',
  backgroundWork: ['Work', 'Weekend work'],
  routineWork: 'Routine work',
  mealWords: ['Food & drink', 'Meal', 'Drink', 'Drinks out', 'Snack'],
  notTimeCategories: ['Record', 'Anniversary'],
  readingRows: ['Reading (period)'],
  periodSuffix: '(period)',
  defaultCross: 'Normal',
  hiddenByDefault: [],
  servingUnit: 'serving',
  quietWork: 'Work',
  quietDrink: 'Drink',
  quietPlaces: ['Home', 'Office'],
  home: 'Home',
  relationship: { alone: 'Alone', together: 'Together', others: 'Others' },
  othersMethod: 'Others',
  meals: { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' },
  purpose: { commute: 'Commute', home: 'Home' },
  method: { walk: 'Walk', train: 'Train', flight: 'Flight' },
  returnType: { work: 'After work', workMeal: 'After a meal out', workErrand: 'After an errand', dinner: 'After a work dinner', social: 'After a night out' },
  golf: 'Golf',
  crossGreen: [],
  crossAmber: [],
  crossBlue: ['Holiday', 'Business trip'],
  sleepQuality: { good: 'Good', ok: 'OK', bad: 'Bad' },
  bowelHow: ['Easy', 'Rushed', 'Hard work'],
  bowelQuality: ['Pellets', 'Hard', 'Dry', 'Firm', 'Good', 'Normal', 'Soft', 'Loose', 'Watery'],
  bowelFolded: ['Outdoors'],
  exerciseDayTotal: 'Total',
  placeholderPerson: 'others',
  other: 'Other',
  caffeineWords: ['Coffee', 'Tea'],
  spiciness: { high: 'H', medium: 'M', low: 'L' },
  homeCurrency: 'GBP',
  baseCurrency: 'GBP',
  noPlaceWords: ['na', 'n/a'],
};

// ── Activities (category → names) ────────────────────────────────────────────

export const ACTIVITIES: Record<string, string[]> = {
  Body: ['Sleep', 'Bowel', 'Shower', 'Haircut', 'Nail trim'],
  'Food & drink': ['Meal', 'Drink', 'Drinks out', 'Snack'],
  Work: ['Work', 'Weekend work', 'Work dinner'],
  Transport: ['Journey'],
  Exercise: ['Run', 'Gym', 'Swim'],
  // Alex's own part in the children's day (Hyoje 13 Dec: not the children's activity itself).
  Family: ['Putting the kids to bed', 'Helping with homework', 'Taking the kids swimming', 'Family outing'],
  Chores: ['Cooking', 'Washing up', 'Laundry', 'Cleaning', 'Bins out', 'Groceries', 'Car wash', 'Boiler service', 'DIY'],
  Leisure: ['TV', 'Reading', 'Podcast', 'Cinema', 'Dinner with friends'],
  Contact: ['Video call', 'Phone call'],
  Record: ['Weigh-in', 'Payment', 'Reading (period)'],
  Anniversary: ['Birthday'],
};
export const activityCategory = new Map(Object.entries(ACTIVITIES).flatMap(([c, ns]) => ns.map(n => [n, c] as [string, string])));

// ── Reference lists ──────────────────────────────────────────────────────────

export const REFERENCE: Record<string, string[]> = {
  'activity.crossActivity': ['Normal', 'Holiday', 'Business trip'],
  'activity.relationship': ['Alone', 'Together', 'Others'],
  nutrient_level: ['L', 'M', 'H'],
  'food.type': ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Drink'],
  'transport.purpose': ['Commute', 'Home', 'Errand', 'Leisure', 'Trip', 'School'],
  'transport.method': ['Walk', 'Cycle', 'Car', 'Train', 'Bus', 'Taxi', 'Flight', 'Underground'],
  'transport.returnType': ['After work', 'After a meal out', 'After an errand', 'After a work dinner', 'After a night out', 'After a trip', 'After the school run'],
  'people.method': ['In person', 'Video call', 'Phone', 'Others'],
  'people.category': ['Family', 'Friend', 'Colleague', 'Other'],
};

// ── People ───────────────────────────────────────────────────────────────────

export const FAMILY = ['Sam', 'Lily', 'Ben'];
export const PARENTS = ['Mum', 'Dad'];
export const FRIENDS = ['Chris', 'Priya', 'Tom', 'Hannah', 'Marcus', 'Jess'];
export const COLLEAGUES = ['Olivia', 'Daniel', 'Aisha', 'George', 'Mei'];

// ── Places (public places with points; home, office and school are made-up points) ──

export interface DemoPlace { name: string; lat: number; lng: number; note?: string }
export const PLACES: DemoPlace[] = [
  { name: 'Home', lat: 51.4497, lng: -0.9566, note: 'made-up point' },
  { name: 'Office', lat: 51.4588, lng: -0.9690, note: 'made-up point' },
  { name: 'School', lat: 51.4462, lng: -0.9490, note: 'made-up point' },
  { name: 'Reading station', lat: 51.4588, lng: -0.9719 },
  { name: 'London Paddington', lat: 51.5154, lng: -0.1755 },
  { name: 'London office', lat: 51.5185, lng: -0.1780, note: 'made-up point' },
  { name: 'Forbury Gardens', lat: 51.4561, lng: -0.9663 },
  { name: 'Palmer Park', lat: 51.4513, lng: -0.9433 },
  { name: 'Reading town centre', lat: 51.4550, lng: -0.9715 },
  { name: 'Supermarket', lat: 51.4424, lng: -0.9612, note: 'made-up point' },
  { name: 'Gym', lat: 51.4528, lng: -0.9621, note: 'made-up point' },
  { name: 'Leisure centre pool', lat: 51.4515, lng: -0.9440, note: 'made-up point' },
  { name: 'The Pub', lat: 51.4560, lng: -0.9700, note: 'made-up point' },
  { name: 'Barber', lat: 51.4545, lng: -0.9690, note: 'made-up point' },
  { name: 'Cinema', lat: 51.4544, lng: -0.9684, note: 'made-up point' },
  { name: 'Heathrow Airport', lat: 51.4700, lng: -0.4543 },
  { name: 'Lisbon Airport', lat: 38.7742, lng: -9.1342 },
  { name: 'Lisbon - Alfama apartment', lat: 38.7118, lng: -9.1300, note: 'made-up point' },
  { name: 'Belém Tower', lat: 38.6916, lng: -9.2160 },
  { name: 'JFK Airport', lat: 40.6413, lng: -73.7781 },
  { name: 'New York - Midtown hotel', lat: 40.7549, lng: -73.9840, note: 'made-up point' },
  { name: 'New York office', lat: 40.7527, lng: -73.9772, note: 'made-up point' },
  { name: 'Central Park', lat: 40.7829, lng: -73.9654 },
  { name: 'Cornwall - holiday cottage', lat: 50.2150, lng: -5.4800, note: 'made-up point' },
  { name: 'Edinburgh - flat', lat: 55.9533, lng: -3.1883, note: 'made-up point' },
  // Sights (public places; points approximate)
  { name: 'Porthmeor Beach', lat: 50.2152, lng: -5.4825 }, { name: 'St Ives harbour', lat: 50.2125, lng: -5.4790 },
  { name: 'Eden Project', lat: 50.3619, lng: -4.7447 },
  { name: 'São Jorge Castle', lat: 38.7139, lng: -9.1335 }, { name: 'Sintra', lat: 38.7976, lng: -9.3904 }, { name: 'Cascais', lat: 38.6979, lng: -9.4215 },
  { name: 'Edinburgh Castle', lat: 55.9486, lng: -3.1999 }, { name: 'Arthur’s Seat', lat: 55.9441, lng: -3.1618 }, { name: 'Royal Mile', lat: 55.9505, lng: -3.1875 },
];

// ── Time zones ───────────────────────────────────────────────────────────────

export const ZONES = [
  { code: 'GMT', offsetUTC: 0, ianaTimezone: 'Europe/London', city: 'London' },
  { code: 'BST', offsetUTC: 1, ianaTimezone: 'Europe/London', city: 'London' },
  { code: 'WET', offsetUTC: 0, ianaTimezone: 'Europe/Lisbon', city: 'Lisbon' },
  { code: 'WEST', offsetUTC: 1, ianaTimezone: 'Europe/Lisbon', city: 'Lisbon' },
  { code: 'EST', offsetUTC: -5, ianaTimezone: 'America/New_York', city: 'New York' },
  { code: 'EDT', offsetUTC: -4, ianaTimezone: 'America/New_York', city: 'New York' },
];
/** The code for a zone and offset (Europe/London +1 → BST). */
export function zoneCode(iana: string, offset: number): string {
  return ZONES.find(z => z.ianaTimezone === iana && z.offsetUTC === offset)?.code ?? 'GMT';
}

// ── Money ────────────────────────────────────────────────────────────────────

/** Base currency GBP; rates are pounds per unit. */
export const EXCHANGE = [{ currency: 'EUR', rateKRW: 0.85 }, { currency: 'USD', rateKRW: 0.79 }];
export const COSTS: Record<string, string[]> = {
  Food: ['Groceries', 'Eating out', 'Coffee', 'Lunch'],
  Transport: ['Fuel', 'Train', 'Parking', 'Taxi', 'Flights', 'Car wash'],
  Home: ['Rent', 'Utilities', 'Repairs'],
  Family: ['Swimming lessons', 'School', 'Days out'],
  Personal: ['Haircut', 'Gym membership', 'Clothes'],
  Leisure: ['Pub', 'Cinema', 'Books', 'Events'],
  Travel: ['Accommodation', 'Activities'],
};

// ── Food, drink and alcohol ──────────────────────────────────────────────────

export const INGREDIENTS: Record<string, string[]> = {
  Grains: ['Oats', 'Bread', 'Pasta', 'Rice', 'Cereal', 'Noodles'],
  Protein: ['Chicken', 'Beef', 'Pork', 'Fish', 'Eggs', 'Beans', 'Tofu', 'Cheese', 'Turkey'],
  Vegetables: ['Potato', 'Salad', 'Tomato', 'Broccoli', 'Carrot', 'Onion', 'Pepper', 'Mushroom'],
  Fruit: ['Banana', 'Apple', 'Berries'],
  Dairy: ['Milk', 'Yoghurt', 'Butter'],
  Drinks: ['Coffee', 'Tea', 'Water', 'Juice'],
  Sweets: ['Chocolate', 'Cake', 'Biscuits'],
};

export interface Dish { item: string; ingredients: string[]; carbs?: string; fat?: string; spicy?: string }
export const BREAKFASTS: Dish[] = [
  { item: 'Porridge', ingredients: ['Oats', 'Milk', 'Banana'], carbs: 'M', fat: 'L' },
  { item: 'Toast', ingredients: ['Bread', 'Butter'], carbs: 'H', fat: 'M' },
  { item: 'Cereal', ingredients: ['Cereal', 'Milk'], carbs: 'H', fat: 'L' },
  { item: 'Scrambled eggs on toast', ingredients: ['Eggs', 'Bread', 'Butter'], carbs: 'M', fat: 'M' },
  { item: 'Yoghurt and berries', ingredients: ['Yoghurt', 'Berries'], carbs: 'L', fat: 'L' },
];
export const LUNCHES: Dish[] = [
  { item: 'Sandwich', ingredients: ['Bread', 'Cheese', 'Salad'], carbs: 'M', fat: 'M' },
  { item: 'Soup and bread', ingredients: ['Tomato', 'Bread'], carbs: 'M', fat: 'L' },
  { item: 'Salad bowl', ingredients: ['Salad', 'Chicken', 'Tomato'], carbs: 'L', fat: 'L' },
  { item: 'Leftover pasta', ingredients: ['Pasta', 'Tomato', 'Cheese'], carbs: 'H', fat: 'M' },
  { item: 'Noodle box', ingredients: ['Noodles', 'Chicken', 'Pepper'], carbs: 'H', fat: 'M', spicy: 'M' },
];
export const DINNERS: Dish[] = [
  { item: 'Spaghetti bolognese', ingredients: ['Pasta', 'Beef', 'Tomato', 'Onion'], carbs: 'H', fat: 'M' },
  { item: 'Roast chicken', ingredients: ['Chicken', 'Potato', 'Carrot', 'Broccoli'], carbs: 'M', fat: 'M' },
  { item: 'Fish pie', ingredients: ['Fish', 'Potato', 'Milk'], carbs: 'M', fat: 'M' },
  { item: 'Chicken curry', ingredients: ['Chicken', 'Rice', 'Onion', 'Pepper'], carbs: 'H', fat: 'M', spicy: 'H' },
  { item: 'Stir-fry', ingredients: ['Noodles', 'Tofu', 'Pepper', 'Mushroom'], carbs: 'M', fat: 'L', spicy: 'M' },
  { item: 'Fish fingers and chips', ingredients: ['Fish', 'Potato'], carbs: 'H', fat: 'H' },
  { item: 'Bean chilli', ingredients: ['Beans', 'Rice', 'Tomato', 'Pepper'], carbs: 'H', fat: 'L', spicy: 'H' },
  { item: 'Pizza', ingredients: ['Bread', 'Cheese', 'Tomato'], carbs: 'H', fat: 'H' },
];
export const SNACKS: Dish[] = [
  { item: 'Apple', ingredients: ['Apple'] }, { item: 'Biscuits', ingredients: ['Biscuits'] },
  { item: 'Chocolate', ingredients: ['Chocolate'] }, { item: 'Cake', ingredients: ['Cake'] },
];

/** Alcohol conversion: item, unit, unit → 50 ml, alcohol ratio, drinks per unit. */
export const ALCOHOL = [
  { item: 'Beer', unit: 'pint', unitTo50ml: 11.4, alcoholRatio: 0.045, drinks: 2.3 },
  { item: 'Wine', unit: 'glass', unitTo50ml: 3.5, alcoholRatio: 0.13, drinks: 2.1 },
  { item: 'Gin and tonic', unit: 'glass', unitTo50ml: 0.5, alcoholRatio: 0.4, drinks: 1 },
];

// ── Bowel scores ─────────────────────────────────────────────────────────────

export const BOWEL = [
  ...['Small', 'Normal', 'Large'].map((value, i) => ({ field: 'amount', value, score: i + 1 })),
  ...DEMO_NAMES.bowelQuality.map((value, i) => ({ field: 'quality', value, score: [1, 2, 3, 4, 5, 5, 4, 3, 1][i] })),
  ...[...DEMO_NAMES.bowelHow, ...DEMO_NAMES.bowelFolded].map((value, i) => ({ field: 'characteristics', value, score: [3, 2, 1, 1][i] })),
];
