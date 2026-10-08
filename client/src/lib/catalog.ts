import { DEPARTMENTS, DEPT_BY_ID } from './departments';
import type {
  Ingredient,
  MarkdownConfigState,
  MarkdownItem,
  MarkdownOutcome,
  PrepWindow,
  Product,
  ShrinkEntry,
  Store,
  YieldTrack,
} from './types';

export const STORES: Store[] = [
  { id: 'store-1288', name: 'Publix #1288', city: 'Lakeland, FL' },
  { id: 'store-0642', name: 'Publix #0642', city: 'Tampa, FL' },
  { id: 'store-1455', name: 'Publix #1455', city: 'Orlando, FL' },
];
export const PRIMARY_STORE = 'store-1288';

// ---- Ingredients -------------------------------------------------------
export const INGREDIENTS: Ingredient[] = [
  { id: 'turkey', name: 'Turkey breast', unit: 'lb', unit_cost: 8.99 },
  { id: 'ham', name: 'Ham', unit: 'lb', unit_cost: 7.49 },
  { id: 'italian_meats', name: 'Italian meats (salami/capicola)', unit: 'lb', unit_cost: 9.49 },
  { id: 'chicken_tenders', name: 'Chicken tenders', unit: 'lb', unit_cost: 6.49 },
  { id: 'provolone', name: 'Provolone', unit: 'slice', unit_cost: 0.18 },
  { id: 'swiss', name: 'Swiss', unit: 'slice', unit_cost: 0.2 },
  { id: 'sub_roll', name: 'Sub rolls', unit: 'ea', unit_cost: 0.55 },
  { id: 'lettuce', name: 'Lettuce', unit: 'head', unit_cost: 1.29 },
  { id: 'tomato', name: 'Tomato', unit: 'ea', unit_cost: 0.45 },
  { id: 'onion', name: 'Onion', unit: 'ea', unit_cost: 0.35 },
  { id: 'condiments', name: 'Condiments', unit: 'portion', unit_cost: 0.1 },
  { id: 'flour', name: 'Bread flour', unit: 'lb', unit_cost: 0.55 },
  { id: 'butter', name: 'Butter', unit: 'lb', unit_cost: 3.2 },
  { id: 'sugar', name: 'Sugar', unit: 'lb', unit_cost: 0.8 },
  { id: 'eggs', name: 'Eggs', unit: 'ea', unit_cost: 0.22 },
  { id: 'choc_chips', name: 'Chocolate chips', unit: 'lb', unit_cost: 4.5 },
];
export const INGREDIENT_BY_ID: Record<string, Ingredient> = Object.fromEntries(
  INGREDIENTS.map((i) => [i.id, i])
);

// ---- Prep windows ------------------------------------------------------
export const PREP_WINDOWS: PrepWindow[] = [
  // Deli
  { key: 'deli-lunch', department_id: 'deli', label: 'Lunch rush', startHour: 11, endHour: 14, readyByHour: 10.75 },
  { key: 'deli-afternoon', department_id: 'deli', label: 'Afternoon', startHour: 14, endHour: 17, readyByHour: 13.75 },
  { key: 'deli-evening', department_id: 'deli', label: 'Evening', startHour: 17, endHour: 20, readyByHour: 16.75 },
  // Bakery
  { key: 'bak-morning', department_id: 'bakery', label: 'Morning bake', startHour: 7, endHour: 11, readyByHour: 6.0 },
  { key: 'bak-midday', department_id: 'bakery', label: 'Midday replenish', startHour: 11, endHour: 16, readyByHour: 11.0 },
];
export const WINDOW_BY_KEY: Record<string, PrepWindow> = Object.fromEntries(
  PREP_WINDOWS.map((w) => [w.key, w])
);

// ---- Products with BOM (Deli = flagship depth, Bakery = batch depth) ----
export const PRODUCTS: Product[] = [
  {
    id: 'deli-tender',
    department_id: 'deli',
    name: 'Chicken Tender Sub',
    unit_price: 6.99,
    unit_cost: 2.8,
    bom: [
      { ingredient_id: 'chicken_tenders', recipe_spec_qty: 0.3, spec_note: '5 oz fried tenders per sub', prep_action: 'fried' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.3, spec_note: '2 slices', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'standard portions', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 47, sold_qty: 56 },
      { windowKey: 'deli-afternoon', forecasted_qty: 12, sold_qty: 14 },
      { windowKey: 'deli-evening', forecasted_qty: 18, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-italian',
    department_id: 'deli',
    name: 'Italian Sub',
    unit_price: 7.49,
    unit_cost: 3.1,
    bom: [
      { ingredient_id: 'italian_meats', recipe_spec_qty: 0.3, spec_note: '5 oz Italian meats per sub', prep_action: 'sliced' },
      { ingredient_id: 'provolone', recipe_spec_qty: 2, spec_note: '2 slices provolone', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.5, spec_note: '3 slices', prep_action: 'sliced' },
      { ingredient_id: 'onion', recipe_spec_qty: 0.1, spec_note: 'thin slice', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'oil & vinegar', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 32, sold_qty: 31 },
      { windowKey: 'deli-afternoon', forecasted_qty: 10, sold_qty: 9 },
      { windowKey: 'deli-evening', forecasted_qty: 14, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-turkey',
    department_id: 'deli',
    name: 'Turkey Sub',
    unit_price: 6.99,
    unit_cost: 2.7,
    bom: [
      { ingredient_id: 'turkey', recipe_spec_qty: 0.25, spec_note: '4 oz turkey per sub — standard portion', prep_action: 'sliced' },
      { ingredient_id: 'provolone', recipe_spec_qty: 2, spec_note: '2 slices provolone', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.5, spec_note: '3 slices', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'standard portions', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 28, sold_qty: 20 },
      { windowKey: 'deli-afternoon', forecasted_qty: 8, sold_qty: 5 },
      { windowKey: 'deli-evening', forecasted_qty: 10, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-ham',
    department_id: 'deli',
    name: 'Ham & Cheese Sub',
    unit_price: 6.49,
    unit_cost: 2.4,
    bom: [
      { ingredient_id: 'ham', recipe_spec_qty: 0.25, spec_note: '4 oz ham per sub', prep_action: 'sliced' },
      { ingredient_id: 'swiss', recipe_spec_qty: 2, spec_note: '2 slices swiss', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.5, spec_note: '3 slices', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'standard portions', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 24, sold_qty: 23 },
      { windowKey: 'deli-afternoon', forecasted_qty: 7, sold_qty: 7 },
      { windowKey: 'deli-evening', forecasted_qty: 9, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-veggie',
    department_id: 'deli',
    name: 'Veggie Sub',
    unit_price: 5.99,
    unit_cost: 1.9,
    bom: [
      { ingredient_id: 'provolone', recipe_spec_qty: 2, spec_note: '2 slices provolone', prep_action: 'sliced' },
      { ingredient_id: 'swiss', recipe_spec_qty: 1, spec_note: '1 slice swiss', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.1, spec_note: 'double shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 1, spec_note: '5 slices', prep_action: 'sliced' },
      { ingredient_id: 'onion', recipe_spec_qty: 0.2, spec_note: 'thin slice', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'oil & vinegar', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 15, sold_qty: 13 },
      { windowKey: 'deli-afternoon', forecasted_qty: 5, sold_qty: 4 },
      { windowKey: 'deli-evening', forecasted_qty: 6, sold_qty: 0 },
    ],
  },
  // Bakery — batch explosion
  {
    id: 'bak-sourdough',
    department_id: 'bakery',
    name: 'Artisan Sourdough Loaf',
    unit_price: 4.99,
    unit_cost: 1.4,
    bom: [
      { ingredient_id: 'flour', recipe_spec_qty: 0.9, spec_note: '0.9 lb flour per loaf', prep_action: 'mixed' },
      { ingredient_id: 'butter', recipe_spec_qty: 0.03, spec_note: 'pan grease', prep_action: 'mixed' },
    ],
    dayparts: [
      { windowKey: 'bak-morning', forecasted_qty: 15, sold_qty: 12 },
      { windowKey: 'bak-midday', forecasted_qty: 6, sold_qty: 3 },
    ],
  },
  {
    id: 'bak-rolls',
    department_id: 'bakery',
    name: 'Dinner Rolls (dozen)',
    unit_price: 3.49,
    unit_cost: 0.9,
    bom: [
      { ingredient_id: 'flour', recipe_spec_qty: 1.1, spec_note: '1.1 lb flour per dozen', prep_action: 'mixed' },
      { ingredient_id: 'butter', recipe_spec_qty: 0.15, spec_note: 'enriched dough', prep_action: 'mixed' },
      { ingredient_id: 'eggs', recipe_spec_qty: 1, spec_note: '1 egg wash', prep_action: 'mixed' },
    ],
    dayparts: [
      { windowKey: 'bak-morning', forecasted_qty: 28, sold_qty: 25 },
      { windowKey: 'bak-midday', forecasted_qty: 12, sold_qty: 6 },
    ],
  },
  {
    id: 'bak-cookies',
    department_id: 'bakery',
    name: 'Choc Chip Cookies (dozen)',
    unit_price: 4.99,
    unit_cost: 1.6,
    bom: [
      { ingredient_id: 'flour', recipe_spec_qty: 0.4, spec_note: '0.4 lb flour per dozen', prep_action: 'mixed' },
      { ingredient_id: 'butter', recipe_spec_qty: 0.3, spec_note: '0.3 lb butter', prep_action: 'mixed' },
      { ingredient_id: 'sugar', recipe_spec_qty: 0.3, spec_note: '0.3 lb sugar', prep_action: 'mixed' },
      { ingredient_id: 'choc_chips', recipe_spec_qty: 0.35, spec_note: '0.35 lb chips', prep_action: 'mixed' },
      { ingredient_id: 'eggs', recipe_spec_qty: 1, spec_note: '1 egg', prep_action: 'mixed' },
    ],
    dayparts: [
      { windowKey: 'bak-morning', forecasted_qty: 5, sold_qty: 4 },
      { windowKey: 'bak-midday', forecasted_qty: 3, sold_qty: 1 },
    ],
  },
];
export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

// ---- Cut / replenishment schedules (meat / seafood / produce) ----------
export interface ScheduleTask {
  id: string;
  department_id: 'meat' | 'seafood' | 'produce';
  label: string;
  detail: string;
  readyByHour: number;
}
export const SCHEDULES: ScheduleTask[] = [
  { id: 'm1', department_id: 'meat', label: 'Ribeye — portion 42 lb to 12 oz steaks', detail: 'Target yield ≥ 92% · flag if trending below', readyByHour: 6.5 },
  { id: 'm2', department_id: 'meat', label: 'Ground chuck — grind 60 lb', detail: 'Continuous replenish through lunch', readyByHour: 8 },
  { id: 'm3', department_id: 'meat', label: 'Chicken breast — tray 50 lb case-ready', detail: 'Stage for midday rush', readyByHour: 10 },
  { id: 's1', department_id: 'seafood', label: 'Atlantic salmon — portion 30 lb fillets', detail: 'Target yield ≥ 90%', readyByHour: 7 },
  { id: 's2', department_id: 'seafood', label: 'Jumbo shrimp — stage 20 lb case', detail: 'Case-ready for open', readyByHour: 7 },
  { id: 'p1', department_id: 'produce', label: 'Cut fruit bowls — 40 units', detail: 'FIFO ripest melon first', readyByHour: 8 },
  { id: 'p2', department_id: 'produce', label: 'Salad kits — 25 units', detail: 'Shred romaine, portion toppings', readyByHour: 9 },
  { id: 'p3', department_id: 'produce', label: 'Berry display replenish', detail: 'Cull & front-face; pull soft pints', readyByHour: 14 },
];

// ---- Yield tracking ----------------------------------------------------
export const YIELD_TRACKS: YieldTrack[] = [
  { department_id: 'meat', item: 'Ribeye', target_pct: 0.92, actual_pct: 0.87, processed_lb: 42, unit_cost: 14.99 },
  { department_id: 'seafood', item: 'Atlantic salmon', target_pct: 0.9, actual_pct: 0.91, processed_lb: 30, unit_cost: 11.99 },
];

// ---- Markdown items (live, store-1288) ---------------------------------
// Discount-tier velocities are NOT hardcoded here — they are derived from the
// configurable Markdown Settings (hours-to-sell-through ÷ reference_qty).
export const MARKDOWN_ITEMS: MarkdownItem[] = [
  { id: 'md-deli-tender', store_id: PRIMARY_STORE, department_id: 'deli', name: 'Chicken Tender Sub (grab & go)', product_id: 'deli-tender', unit_price: 6.99, unit_cost: 2.8, qty_remaining: 5, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 1.1, reference_qty: 5 },
  { id: 'md-deli-italian', store_id: PRIMARY_STORE, department_id: 'deli', name: 'Italian Sub (grab & go)', product_id: 'deli-italian', unit_price: 7.49, unit_cost: 3.1, qty_remaining: 8, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 1.3, reference_qty: 8 },
  { id: 'md-deli-turkey', store_id: PRIMARY_STORE, department_id: 'deli', name: 'Sliced turkey (deli case · sell-by today)', unit_price: 8.99, unit_cost: 4.5, qty_remaining: 4, close_hour: 20, shelf_life_cutoff_hour: 19, full_price_velocity: 0.8, reference_qty: 4 },
  { id: 'md-bak-sourdough', store_id: PRIMARY_STORE, department_id: 'bakery', name: 'Artisan sourdough (day-old)', product_id: 'bak-sourdough', unit_price: 4.99, unit_cost: 1.4, qty_remaining: 11, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 0.9, reference_qty: 11, note: 'History: 25% off clears ~60% of units by close — 35% clears ~90%.' },
  { id: 'md-meat-ribeye', store_id: PRIMARY_STORE, department_id: 'meat', name: 'Ribeye steak (sell-by today)', unit_price: 15.99, unit_cost: 9.5, qty_remaining: 6, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 0.7, reference_qty: 6 },
  { id: 'md-sea-salmon', store_id: PRIMARY_STORE, department_id: 'seafood', name: 'Atlantic salmon (sell-by 6:00 PM)', unit_price: 12.99, unit_cost: 7.5, qty_remaining: 5, close_hour: 20, shelf_life_cutoff_hour: 18, full_price_velocity: 0.9, reference_qty: 5 },
  { id: 'md-prod-straw', store_id: PRIMARY_STORE, department_id: 'produce', name: 'Strawberries 1 lb (ripeness)', unit_price: 3.99, unit_cost: 1.6, qty_remaining: 14, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 1.4, reference_qty: 14 },
];

// Department-level default markdown tiers (hours-to-sell-through a typical lot).
const DEPT_DEFAULT_TIERS: Record<string, { markdown_pct: number; assumed_hours_to_sell: number }[]> = {
  deli: [
    { markdown_pct: 20, assumed_hours_to_sell: 4 },
    { markdown_pct: 30, assumed_hours_to_sell: 2.5 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
  bakery: [
    { markdown_pct: 25, assumed_hours_to_sell: 3 },
    { markdown_pct: 35, assumed_hours_to_sell: 2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
  meat: [
    { markdown_pct: 20, assumed_hours_to_sell: 5 },
    { markdown_pct: 30, assumed_hours_to_sell: 3 },
    { markdown_pct: 50, assumed_hours_to_sell: 1.5 },
  ],
  seafood: [
    { markdown_pct: 20, assumed_hours_to_sell: 3.5 },
    { markdown_pct: 30, assumed_hours_to_sell: 2.5 },
    { markdown_pct: 50, assumed_hours_to_sell: 1.2 },
  ],
  produce: [
    { markdown_pct: 20, assumed_hours_to_sell: 3 },
    { markdown_pct: 30, assumed_hours_to_sell: 2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
};

// Item-level overrides seeded for a few Deli items + a Bakery day-old tie-in,
// to demonstrate items that behave differently from the department default.
const ITEM_OVERRIDE_SEED: Record<string, { markdown_pct: number; assumed_hours_to_sell: number }[]> = {
  // Tender subs move fast even at a small discount → tighter curve.
  'md-deli-tender': [
    { markdown_pct: 20, assumed_hours_to_sell: 2.5 },
    { markdown_pct: 30, assumed_hours_to_sell: 1.5 },
    { markdown_pct: 50, assumed_hours_to_sell: 0.8 },
  ],
  'md-deli-italian': [
    { markdown_pct: 20, assumed_hours_to_sell: 3 },
    { markdown_pct: 30, assumed_hours_to_sell: 2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
  // Day-old sourdough is stickier than the bakery default — needs deeper cut.
  'md-bak-sourdough': [
    { markdown_pct: 25, assumed_hours_to_sell: 3.5 },
    { markdown_pct: 35, assumed_hours_to_sell: 2.2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1.2 },
  ],
};

// Seeded observed outcomes (what the app has "learned" from past markdowns),
// used to surface recalibration suggestions in Markdown Settings.
export const MARKDOWN_OUTCOMES: MarkdownOutcome[] = [
  { item_id: 'md-deli-tender', markdown_pct: 20, observed_avg_hours: 1.8, count: 5 },
  { item_id: 'md-deli-italian', markdown_pct: 30, observed_avg_hours: 1.6, count: 4 },
  { item_id: 'md-bak-sourdough', markdown_pct: 25, observed_avg_hours: 2.6, count: 6 },
];

export function initialMarkdownConfig(): MarkdownConfigState {
  const ts = new Date().toISOString();
  const departmentDefaults = Object.fromEntries(
    DEPARTMENTS.map((d) => [
      d.id,
      (DEPT_DEFAULT_TIERS[d.id] ?? []).map((t) => ({ ...t, last_updated: ts })),
    ])
  ) as MarkdownConfigState['departmentDefaults'];

  const itemOverrides: MarkdownConfigState['itemOverrides'] = {};
  for (const [itemId, tiers] of Object.entries(ITEM_OVERRIDE_SEED)) {
    itemOverrides[itemId] = { useDefault: false, tiers: tiers.map((t) => ({ ...t, last_updated: ts })) };
  }
  return { departmentDefaults, itemOverrides };
}

// ---- Seeded shrink history (for rollup + ShrinkChat grounding) ---------
function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(rng: () => number, arr: T[]) => arr[Math.floor(rng() * arr.length)];
const between = (rng: () => number, lo: number, hi: number) => lo + rng() * (hi - lo);

const HISTORY_DAYS = 28;

export function seedShrinkEntries(): ShrinkEntry[] {
  const entries: ShrinkEntry[] = [];
  let seq = 0;
  const id = () => `sk-${(seq++).toString(36).padStart(5, '0')}`;

  for (const store of STORES) {
    const rng = makeRng(hash(store.id));
    const scale = store.id === 'store-0642' ? 1.15 : store.id === 'store-1455' ? 0.85 : 1;

    for (let offset = HISTORY_DAYS - 1; offset >= 0; offset--) {
      const day = new Date();
      day.setDate(day.getDate() - offset);
      const dow = day.getDay();

      for (const dept of DEPARTMENTS) {
        const n = 1 + Math.floor(rng() * 3);
        for (let e = 0; e < n; e++) {
          const cat = pick(rng, dept.categories);
          const prod = pickItemName(rng, dept.id);
          const ts = new Date(day);
          ts.setHours(8 + Math.floor(rng() * 11), Math.floor(rng() * 60), 0, 0);
          entries.push({
            id: id(),
            store_id: store.id,
            department_id: dept.id,
            shrink_category: cat.code,
            reason_code: cat.code,
            item_name: prod.name,
            product_id: prod.productId,
            shrink_qty: Math.round(between(rng, 1, 6) * scale),
            unit_cost: prod.cost,
            timestamp: ts.toISOString(),
          });
        }

        // Pattern: Bakery over-produces on Sundays → recurring waste.
        if (dept.id === 'bakery' && dow === 0) {
          const ts = new Date(day);
          ts.setHours(19, 30, 0, 0);
          entries.push({
            id: id(),
            store_id: store.id,
            department_id: 'bakery',
            shrink_category: 'overproduction',
            reason_code: 'overproduction',
            item_name: 'Dinner Rolls (dozen)',
            product_id: 'bak-rolls',
            shrink_qty: Math.round(between(rng, 8, 14) * scale),
            unit_cost: 0.9,
            timestamp: ts.toISOString(),
            notes: 'Sunday bake ran well above actual demand',
          });
        }

        // Pattern (this week, primary store): deli prepped-but-unsold waste.
        if (dept.id === 'deli' && store.id === PRIMARY_STORE && (offset === 1 || offset === 2)) {
          const ts = new Date(day);
          ts.setHours(20, 10, 0, 0);
          entries.push({
            id: id(),
            store_id: store.id,
            department_id: 'deli',
            shrink_category: 'prepped_unsold',
            reason_code: 'prepped_unsold',
            item_name: 'Turkey Sub (grab & go)',
            product_id: 'deli-turkey',
            shrink_qty: Math.round(between(rng, 10, 16)),
            unit_cost: 2.7,
            timestamp: ts.toISOString(),
            notes: 'Close-of-day sub builds unsold — turkey ran below plan',
          });
        }
      }
    }
  }
  return entries;
}

function pickItemName(rng: () => number, deptId: string): { name: string; cost: number; productId?: string } {
  const prods = PRODUCTS.filter((p) => p.department_id === deptId);
  if (prods.length) {
    const p = pick(rng, prods);
    return { name: p.name, cost: p.unit_cost, productId: p.id };
  }
  const fallback: Record<string, { name: string; cost: number }[]> = {
    meat: [
      { name: 'Ribeye Steak', cost: 14.99 },
      { name: 'Ground Chuck', cost: 5.49 },
      { name: 'Chicken Breast', cost: 3.99 },
    ],
    seafood: [
      { name: 'Atlantic Salmon', cost: 11.99 },
      { name: 'Jumbo Shrimp', cost: 12.99 },
      { name: 'Cod Fillet', cost: 9.99 },
    ],
    produce: [
      { name: 'Strawberries', cost: 1.6 },
      { name: 'Romaine Hearts', cost: 1.2 },
      { name: 'Avocado', cost: 0.9 },
    ],
  };
  return pick(rng, fallback[deptId] ?? [{ name: 'Item', cost: 2 }]);
}

// Item choices for the shrink-logging form, per department.
export interface LogItem {
  name: string;
  unit_cost: number;
  product_id?: string;
}
export function itemOptions(deptId: string): LogItem[] {
  const prods = PRODUCTS.filter((p) => p.department_id === deptId).map((p) => ({
    name: p.name,
    unit_cost: p.unit_cost,
    product_id: p.id,
  }));
  const fallback: Record<string, LogItem[]> = {
    meat: [
      { name: 'Ribeye Steak', unit_cost: 14.99 },
      { name: 'Ground Chuck', unit_cost: 5.49 },
      { name: 'Pork Chops', unit_cost: 4.99 },
      { name: 'Chicken Breast', unit_cost: 3.99 },
    ],
    seafood: [
      { name: 'Atlantic Salmon', unit_cost: 11.99 },
      { name: 'Jumbo Shrimp', unit_cost: 12.99 },
      { name: 'Tilapia Fillet', unit_cost: 7.99 },
      { name: 'Cod Fillet', unit_cost: 9.99 },
    ],
    produce: [
      { name: 'Strawberries', unit_cost: 1.6 },
      { name: 'Bananas', unit_cost: 0.59 },
      { name: 'Romaine Hearts', unit_cost: 1.2 },
      { name: 'Avocado', unit_cost: 0.9 },
      { name: 'Blueberries', unit_cost: 2.4 },
    ],
  };
  return [...prods, ...(fallback[deptId] ?? [])];
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export { DEPT_BY_ID };
