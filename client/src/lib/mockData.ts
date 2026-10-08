import { DEPARTMENTS } from './departments';
import type {
  Dataset,
  DepartmentId,
  ForecastDay,
  Item,
  ShrinkEntry,
  Store,
  TodayForecastItem,
} from './types';

// ---- Clock / store-hours constants -------------------------------------
export const STORE_OPEN = 7; // 7 AM
export const STORE_CLOSE = 21; // 9 PM
export const HOURS = Array.from({ length: STORE_CLOSE - STORE_OPEN }, (_, i) => STORE_OPEN + i); // 7..20
// Fixed "current moment" so intraday pacing demos consistently (1:00 PM).
export const NOW_HOUR = 13;
export const NOW_INDEX = NOW_HOUR - STORE_OPEN; // index into HOURS
const HISTORY_DAYS = 56; // two 28-day periods, so month-over-month compares have data

// Deli daypart groupings used by the hour-by-hour forecast grid.
export const DAYPARTS: { key: string; label: string; hours: number[] }[] = [
  { key: 'morning', label: 'Morning prep', hours: [7, 8, 9, 10] },
  { key: 'lunch', label: 'Lunch rush', hours: [11, 12, 13, 14] },
  { key: 'afternoon', label: 'Afternoon lull', hours: [15, 16, 17] },
  { key: 'evening', label: 'Evening', hours: [18, 19, 20] },
];

// Normalized intraday demand curve for the deli (sums to 1 across HOURS).
const DELI_CURVE = [0.02, 0.03, 0.04, 0.06, 0.11, 0.14, 0.13, 0.08, 0.05, 0.05, 0.07, 0.09, 0.08, 0.05];
const DAY_FRACTION_BY_NOW = DELI_CURVE.slice(0, NOW_INDEX + 1).reduce((a, b) => a + b, 0); // ~0.53

// ---- Seeded RNG (mulberry32) -------------------------------------------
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
const between = (rng: () => number, lo: number, hi: number) => lo + rng() * (hi - lo);
const pick = <T>(rng: () => number, arr: T[]) => arr[Math.floor(rng() * arr.length)];

// ---- Stores ------------------------------------------------------------
export const STORES: Store[] = [
  { id: 'store-1288', name: 'Publix #1288', city: 'Lakeland, FL' },
  { id: 'store-0642', name: 'Publix #0642', city: 'Tampa, FL' },
  { id: 'store-1455', name: 'Publix #1455', city: 'Orlando, FL' },
];

// ---- Items -------------------------------------------------------------
interface ItemDef extends Item {
  window: string;
}
const ITEMS: ItemDef[] = [
  // Meat
  { sku: 'm-ribeye', name: 'Ribeye Steak', department_id: 'meat', unit_cost: 14.99, unit: 'lb', window: 'Early cut 6–8a' },
  { sku: 'm-ground', name: 'Ground Chuck', department_id: 'meat', unit_cost: 5.49, unit: 'lb', window: 'Continuous' },
  { sku: 'm-pork', name: 'Pork Chops', department_id: 'meat', unit_cost: 4.99, unit: 'lb', window: 'Early cut 6–8a' },
  { sku: 'm-chicken', name: 'Chicken Breast', department_id: 'meat', unit_cost: 3.99, unit: 'lb', window: 'Midday cut 10–12p' },
  { sku: 'm-ribs', name: 'Beef Short Ribs', department_id: 'meat', unit_cost: 7.99, unit: 'lb', window: 'Case-ready AM' },
  // Bakery
  { sku: 'b-french', name: 'French Bread', department_id: 'bakery', unit_cost: 1.99, unit: 'ea', window: 'Morning bake 5–7a' },
  { sku: 'b-croissant', name: 'Butter Croissant', department_id: 'bakery', unit_cost: 1.49, unit: 'ea', window: 'Morning bake 5–7a' },
  { sku: 'b-cookies', name: 'Choc Chip Cookies (12)', department_id: 'bakery', unit_cost: 4.99, unit: 'ea', window: 'Midday replenish 11a' },
  { sku: 'b-cake', name: 'Celebration Cake', department_id: 'bakery', unit_cost: 18.99, unit: 'ea', window: 'Custom / AM' },
  { sku: 'b-danish', name: 'Cheese Danish', department_id: 'bakery', unit_cost: 1.79, unit: 'ea', window: 'Morning bake 5–7a' },
  { sku: 'b-muffin', name: 'Jumbo Muffin', department_id: 'bakery', unit_cost: 1.69, unit: 'ea', window: 'Evening markdown candidate' },
  // Deli / Sub Counter
  { sku: 'd-tender', name: 'Chicken Tender Sub', department_id: 'deli', unit_cost: 6.99, unit: 'sub', window: 'All dayparts' },
  { sku: 'd-italian', name: 'Italian Sub', department_id: 'deli', unit_cost: 7.49, unit: 'sub', window: 'All dayparts' },
  { sku: 'd-turkey', name: 'Turkey Sub', department_id: 'deli', unit_cost: 6.99, unit: 'sub', window: 'All dayparts' },
  { sku: 'd-ham', name: 'Ham & Cheese Sub', department_id: 'deli', unit_cost: 6.49, unit: 'sub', window: 'All dayparts' },
  { sku: 'd-veggie', name: 'Veggie Sub', department_id: 'deli', unit_cost: 5.99, unit: 'sub', window: 'All dayparts' },
  { sku: 'd-cordon', name: 'Chicken Cordon Bleu Sub', department_id: 'deli', unit_cost: 7.99, unit: 'sub', window: 'All dayparts' },
  // Produce
  { sku: 'p-straw', name: 'Strawberries 1lb', department_id: 'produce', unit_cost: 3.99, unit: 'ea', window: 'Daily plan' },
  { sku: 'p-banana', name: 'Bananas', department_id: 'produce', unit_cost: 0.59, unit: 'lb', window: 'Daily plan' },
  { sku: 'p-romaine', name: 'Romaine Hearts 3ct', department_id: 'produce', unit_cost: 3.49, unit: 'ea', window: 'Daily plan' },
  { sku: 'p-avocado', name: 'Avocado', department_id: 'produce', unit_cost: 1.25, unit: 'ea', window: 'Daily plan' },
  { sku: 'p-blue', name: 'Blueberries 1pt', department_id: 'produce', unit_cost: 3.79, unit: 'ea', window: 'Daily plan' },
  { sku: 'p-tomato', name: 'Vine Tomatoes', department_id: 'produce', unit_cost: 2.49, unit: 'lb', window: 'Daily plan' },
  // Seafood
  { sku: 's-salmon', name: 'Atlantic Salmon', department_id: 'seafood', unit_cost: 11.99, unit: 'lb', window: 'Case-ready 7a' },
  { sku: 's-shrimp', name: 'Jumbo Shrimp', department_id: 'seafood', unit_cost: 12.99, unit: 'lb', window: 'Case-ready 7a' },
  { sku: 's-tilapia', name: 'Tilapia Fillet', department_id: 'seafood', unit_cost: 7.99, unit: 'lb', window: 'Midday cut 11a' },
  { sku: 's-crab', name: 'Snow Crab Clusters', department_id: 'seafood', unit_cost: 15.99, unit: 'lb', window: 'Case-ready 7a' },
  { sku: 's-cod', name: 'Cod Fillet', department_id: 'seafood', unit_cost: 9.99, unit: 'lb', window: 'Midday cut 11a' },
];

const ITEMS_BY_DEPT: Record<DepartmentId, ItemDef[]> = Object.fromEntries(
  DEPARTMENTS.map((d) => [d.id, ITEMS.filter((i) => i.department_id === d.id)])
) as Record<DepartmentId, ItemDef[]>;

// Baseline daily forecast units per department (store-level).
const DEPT_BASE_UNITS: Record<DepartmentId, number> = {
  deli: 190,
  bakery: 320,
  meat: 240,
  produce: 560,
  seafood: 95,
};

// Store scale multipliers (relative size).
const STORE_SCALE: Record<string, number> = {
  'store-1288': 1.0,
  'store-0642': 1.18,
  'store-1455': 0.86,
};

function avgPrice(dept: DepartmentId): number {
  const items = ITEMS_BY_DEPT[dept];
  return items.reduce((s, i) => s + i.unit_cost, 0) / items.length;
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Mild weekend lift for perishables.
function weekdayFactor(dow: number): number {
  // Sun..Sat
  return [1.12, 0.9, 0.92, 0.95, 1.0, 1.15, 1.22][dow];
}

export function buildDataset(): Dataset {
  const today = new Date();
  today.setHours(NOW_HOUR, 0, 0, 0);

  const entries: ShrinkEntry[] = [];
  const forecastDays: ForecastDay[] = [];
  const todayItems: TodayForecastItem[] = [];
  let seq = 0;
  const nextId = () => `sk-${(seq++).toString(36).padStart(5, '0')}`;

  for (const store of STORES) {
    const scale = STORE_SCALE[store.id] ?? 1;
    const rng = makeRng(hashString(store.id));

    for (let offset = HISTORY_DAYS - 1; offset >= 0; offset--) {
      const day = new Date(today);
      day.setDate(today.getDate() - offset);
      const dow = day.getDay();
      const isThisWeek = offset <= 6;

      for (const dept of DEPARTMENTS) {
        const base = DEPT_BASE_UNITS[dept.id] * scale * weekdayFactor(dow);
        const forecastUnits = Math.round(base * between(rng, 0.95, 1.05));
        // forecast accuracy: usually close, occasionally soft
        let accuracy = between(rng, 0.86, 1.04);
        const produced = Math.round(forecastUnits * between(rng, 0.98, 1.08));

        // --- Scripted deli story (primary store, 2–3 days ago): a sales
        // soft-patch (~15% below forecast) that drove close-of-day prepped
        // sub builds to go unsold. Gives ShrinkChat a clean root cause. ---
        const deliDip = store.id === 'store-1288' && dept.id === 'deli' && (offset === 2 || offset === 3);
        if (deliDip) accuracy = between(rng, 0.83, 0.87);

        const soldUnits = Math.round(forecastUnits * accuracy);
        const price = avgPrice(dept.id);

        forecastDays.push({
          date: dateKey(day),
          store_id: store.id,
          department_id: dept.id,
          forecast_units: forecastUnits,
          produced_units: produced,
          sold_units: soldUnits,
          forecast_dollars: Math.round(forecastUnits * price),
        });

        // --- Shrink entries for the day ---
        const deptCats = dept.categories;
        const entryCount = 2 + Math.floor(rng() * 3); // 2..4
        for (let e = 0; e < entryCount; e++) {
          const cat = pick(rng, deptCats);
          const item = pick(rng, ITEMS_BY_DEPT[dept.id]);
          const qty = Math.round(between(rng, 1, item.unit === 'lb' ? 10 : 6));
          const ts = new Date(day);
          ts.setHours(8 + Math.floor(rng() * 11), Math.floor(rng() * 60), 0, 0);
          entries.push({
            id: nextId(),
            store_id: store.id,
            department_id: dept.id,
            category: cat.code,
            reason_code: cat.code,
            sku: item.sku,
            item_name: item.name,
            qty,
            unit_cost: item.unit_cost,
            timestamp: ts.toISOString(),
            notes: isThisWeek && rng() > 0.8 ? 'Flagged for review' : undefined,
          });
        }

        if (deliDip) {
          // Big close-of-day prepped-but-unsold waste on these two days.
          const comp = ITEMS_BY_DEPT.deli;
          for (let k = 0; k < 2; k++) {
            const item = pick(rng, comp);
            const ts = new Date(day);
            ts.setHours(20, 15 + k * 10, 0, 0);
            entries.push({
              id: nextId(),
              store_id: store.id,
              department_id: 'deli',
              category: 'prepped_unsold',
              reason_code: 'prepped_unsold',
              sku: item.sku,
              item_name: item.name,
              qty: Math.round(between(rng, 18, 26)),
              unit_cost: item.unit_cost,
              timestamp: ts.toISOString(),
              notes: 'Close-of-day sub builds unsold — sales ran below plan',
            });
          }
        }
      }
    }

    // --- Today's intraday forecast lines (per department / item) ---
    for (const dept of DEPARTMENTS) {
      const items = ITEMS_BY_DEPT[dept.id];
      for (const item of items) {
        const share = 1 / items.length;
        const base = DEPT_BASE_UNITS[dept.id] * scale * weekdayFactor(today.getDay());
        const forecast = Math.round(base * share * between(rng, 0.8, 1.2));
        const produced = Math.round(forecast * between(rng, 0.97, 1.08));

        let hourly: number[] | undefined;
        let expectedByNow: number;
        if (dept.id === 'deli') {
          hourly = DELI_CURVE.map((f) => Math.round(forecast * f));
          expectedByNow = hourly.slice(0, NOW_INDEX + 1).reduce((a, b) => a + b, 0);
        } else {
          expectedByNow = Math.round(forecast * DAY_FRACTION_BY_NOW);
        }

        // Pace: deli at the primary store runs a touch soft today → nudge.
        const softDeli = store.id === 'store-1288' && dept.id === 'deli';
        const perf = softDeli ? between(rng, 0.78, 0.9) : between(rng, 0.92, 1.08);
        const soldSoFar = Math.min(produced, Math.round(expectedByNow * perf));

        todayItems.push({
          department_id: dept.id,
          sku: `${store.id}:${item.sku}`,
          item_name: item.name,
          unit: item.unit,
          unit_cost: item.unit_cost,
          forecast_qty: forecast,
          produced_qty: produced,
          sold_so_far: soldSoFar,
          expected_by_now: expectedByNow,
          window: item.window,
          hourly,
        });
      }

      // A couple of shrink entries already logged today (before "now").
      const nToday = 1 + Math.floor(rng() * 2);
      for (let e = 0; e < nToday; e++) {
        const cat = pick(rng, dept.categories);
        const item = pick(rng, items);
        const ts = new Date(today);
        ts.setHours(STORE_OPEN + Math.floor(rng() * (NOW_HOUR - STORE_OPEN)), Math.floor(rng() * 60), 0, 0);
        entries.push({
          id: nextId(),
          store_id: store.id,
          department_id: dept.id,
          category: cat.code,
          reason_code: cat.code,
          sku: item.sku,
          item_name: item.name,
          qty: Math.round(between(rng, 1, item.unit === 'lb' ? 8 : 5)),
          unit_cost: item.unit_cost,
          timestamp: ts.toISOString(),
        });
      }
    }
  }

  return {
    stores: STORES,
    departments: DEPARTMENTS,
    items: ITEMS,
    entries,
    forecastDays,
    today: todayItems,
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function entryDollars(e: Pick<ShrinkEntry, 'qty' | 'unit_cost'>): number {
  return e.qty * e.unit_cost;
}
