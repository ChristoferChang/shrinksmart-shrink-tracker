// In-place hydration of the catalog module from Delta-loaded rows.
//
// catalog.ts historically bundled static reference data + seeded history. The
// app now loads that data from cchang_demo.shrinksmart Delta tables via AppKit
// analytics queries (see store/DeltaData.ts). Rather than threading data
// through every consumer (prep, pace, rollup, pages), this module swaps the
// contents of the exported arrays/maps in place before the app renders, so
// all existing imports keep working unchanged.
//
// hydrateCatalog() must run exactly once, before <AppStoreProvider> mounts —
// the app gates rendering on it (App.tsx DeltaGate).

import {
  CENTER_PRODUCT_BY_ID,
  CENTER_PRODUCTS,
  DEPT_LEADS,
  FRESH_ITEMS,
  INGREDIENT_BY_ID,
  INGREDIENTS,
  MARKDOWN_ITEMS,
  MARKDOWN_OUTCOMES,
  PREP_WINDOWS,
  PRODUCT_BY_ID,
  PRODUCTS,
  SCHEDULES,
  STORES,
  SUPPLIERS,
  SUPPLIER_BY_ID,
  WINDOW_BY_KEY,
  YIELD_TRACKS,
  type FreshItem,
  type ScheduleTask,
} from './catalog';
import type {
  CenterProduct,
  Ingredient,
  MarkdownItem,
  MarkdownOutcome,
  PrepWindow,
  Product,
  Store,
  Supplier,
  YieldTrack,
} from './types';

// Original store ordering (primary demo store first, matching the seed data).
const STORE_ORDER = ['store-1288', 'store-0642', 'store-1455'];

export interface CatalogData {
  stores: Store[];
  suppliers: Supplier[];
  ingredients: Ingredient[];
  prepWindows: PrepWindow[];
  products: Product[];
  freshItems: FreshItemRow[];
  centerProducts: CenterProduct[];
  schedules: ScheduleTask[];
  yieldTracks: YieldTrack[];
  deptLeads: { department_id: string; lead_name: string }[];
  markdownItems: MarkdownItem[];
  markdownOutcomes: MarkdownOutcome[];
}

// Delta rows for fresh_items carry department_id alongside the FreshItem fields.
type FreshItemRow = FreshItem & { department_id: 'meat' | 'seafood' | 'produce' };

function replaceArray<T>(arr: T[], next: readonly T[]): void {
  arr.length = 0;
  arr.push(...next);
}

function replaceRecord<T>(rec: Record<string, T>, next: Record<string, T>): void {
  for (const k of Object.keys(rec)) delete rec[k];
  Object.assign(rec, next);
}

export function hydrateCatalog(data: CatalogData): void {
  replaceArray(
    STORES,
    [...data.stores].sort((a, b) => STORE_ORDER.indexOf(a.id) - STORE_ORDER.indexOf(b.id))
  );

  replaceArray(SUPPLIERS, data.suppliers);
  replaceRecord(SUPPLIER_BY_ID, Object.fromEntries(data.suppliers.map((s) => [s.id, s])));

  replaceArray(INGREDIENTS, data.ingredients);
  replaceRecord(INGREDIENT_BY_ID, Object.fromEntries(data.ingredients.map((i) => [i.id, i])));

  replaceArray(PREP_WINDOWS, data.prepWindows);
  replaceRecord(WINDOW_BY_KEY, Object.fromEntries(data.prepWindows.map((w) => [w.key, w])));

  replaceArray(PRODUCTS, data.products);
  replaceRecord(PRODUCT_BY_ID, Object.fromEntries(data.products.map((p) => [p.id, p])));

  // FRESH_ITEMS is a Record of per-department arrays; rebuild each in place.
  const byDept: Record<string, FreshItemRow[]> = { meat: [], seafood: [], produce: [] };
  for (const row of data.freshItems) {
    (byDept[row.department_id] ??= []).push(row);
  }
  for (const dept of Object.keys(FRESH_ITEMS) as ('meat' | 'seafood' | 'produce')[]) {
    replaceArray(FRESH_ITEMS[dept], byDept[dept] ?? []);
  }

  replaceArray(CENTER_PRODUCTS, data.centerProducts);
  replaceRecord(CENTER_PRODUCT_BY_ID, Object.fromEntries(data.centerProducts.map((p) => [p.id, p])));

  replaceArray(SCHEDULES, data.schedules);
  replaceArray(YIELD_TRACKS, data.yieldTracks);

  replaceRecord(DEPT_LEADS, Object.fromEntries(data.deptLeads.map((d) => [d.department_id, d.lead_name])));

  replaceArray(MARKDOWN_ITEMS, data.markdownItems);
  replaceArray(MARKDOWN_OUTCOMES, data.markdownOutcomes);
}
