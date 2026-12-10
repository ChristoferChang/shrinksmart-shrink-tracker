// Delta-backed data loading for ShrinkSmart.
//
// Runs every AppKit analytics query (config/queries/*.sql → cchang_demo.shrinksmart
// Delta tables) and produces the initial state the AppStore needs. While
// loading, App renders a gating screen; on error it renders a retry card.
// hydrateCatalog() runs once the data is complete so every module-level
// catalog constant (PRODUCTS, SUPPLIER_BY_ID, DEPT_LEADS, …) reflects the
// Delta tables instead of the compiled-in seed data.
//
// Queries use ARROW_STREAM format: the JSON_ARRAY format stringifies all
// numbers and nested structures on the wire, which breaks every rollup.
// tableToRecords() (lib/arrow.ts) converts each Arrow table into plain
// records with correct JS types.
//
// shrink_events is split per store (shrink_events_1288/0642/1455) to stay
// under the 1 MB analytics event payload cap; the client concatenates them.

import { useAnalyticsQuery } from '@databricks/appkit-ui/react';
import { sql } from '@databricks/appkit-ui/js';
import { useMemo } from 'react';
import { TARGET_SCHEMA } from '../config';
import { tableToRecords } from '../lib/arrow';
import { initialMarkdownConfig } from '../lib/catalog';
import { hydrateCatalog, type CatalogData } from '../lib/hydrate';
import type {
  AgenticAlert,
  Cooler,
  MarkdownConfigState,
  MarkdownEvent,
  MarkdownItem,
  MarkdownOutcome,
  ShrinkEntry,
  Store,
} from '../lib/types';

const ARROW = { format: 'ARROW_STREAM' } as const;
// Bound into every query's IDENTIFIER(:target_schema || '.table') — the single
// deployment knob (client/src/config.ts) selecting catalog + schema.
const PARAMS = { target_schema: sql.string(TARGET_SCHEMA) };

// Initial state consumed by <AppStoreProvider initial={...}>.
export interface AppInitialData {
  stores: Store[];
  shrinkEntries: ShrinkEntry[];
  markdownItems: MarkdownItem[];
  markdownEvents: MarkdownEvent[];
  markdownConfig: MarkdownConfigState;
  markdownOutcomes: MarkdownOutcome[];
  coolers: Cooler[];
  agenticAlerts: AgenticAlert[];
}

export interface DeltaDataState {
  data: AppInitialData | null;
  loading: boolean;
  error: string | null;
}

export function useDeltaData(): DeltaDataState {
  const stores = useAnalyticsQuery('stores', PARAMS, ARROW);
  const suppliers = useAnalyticsQuery('suppliers', PARAMS, ARROW);
  const ingredients = useAnalyticsQuery('ingredients', PARAMS, ARROW);
  const prepWindows = useAnalyticsQuery('prep_windows', PARAMS, ARROW);
  const products = useAnalyticsQuery('products', PARAMS, ARROW);
  const freshItems = useAnalyticsQuery('fresh_items', PARAMS, ARROW);
  const centerProducts = useAnalyticsQuery('center_products', PARAMS, ARROW);
  const schedules = useAnalyticsQuery('schedules', PARAMS, ARROW);
  const yieldTracks = useAnalyticsQuery('yield_tracks', PARAMS, ARROW);
  const deptLeads = useAnalyticsQuery('dept_leads', PARAMS, ARROW);
  const markdownItems = useAnalyticsQuery('markdown_items', PARAMS, ARROW);
  const markdownOutcomes = useAnalyticsQuery('markdown_outcomes', PARAMS, ARROW);
  const markdownConfig = useAnalyticsQuery('markdown_config', PARAMS, ARROW);
  const coolers = useAnalyticsQuery('coolers', PARAMS, ARROW);
  const agenticAlerts = useAnalyticsQuery('agentic_alerts', PARAMS, ARROW);
  const markdownEvents = useAnalyticsQuery('markdown_events', PARAMS, ARROW);
  const shrink1288 = useAnalyticsQuery('shrink_events_1288', PARAMS, ARROW);
  const shrink0642 = useAnalyticsQuery('shrink_events_0642', PARAMS, ARROW);
  const shrink1455 = useAnalyticsQuery('shrink_events_1455', PARAMS, ARROW);

  return useMemo(() => {
    const queries = [
      stores, suppliers, ingredients, prepWindows, products, freshItems,
      centerProducts, schedules, yieldTracks, deptLeads, markdownItems,
      markdownOutcomes, markdownConfig, coolers, agenticAlerts,
      markdownEvents, shrink1288, shrink0642, shrink1455,
    ];

    if (queries.some((q) => q.loading)) {
      return { data: null, loading: true, error: null };
    }
    const failed = queries.find((q) => q.error);
    if (failed) {
      return { data: null, loading: false, error: failed.error ?? 'Analytics query failed' };
    }

    const catalog: CatalogData = {
      stores: records(stores) as CatalogData['stores'],
      suppliers: records(suppliers) as CatalogData['suppliers'],
      ingredients: records(ingredients) as CatalogData['ingredients'],
      prepWindows: records(prepWindows) as CatalogData['prepWindows'],
      products: records(products) as CatalogData['products'],
      freshItems: records(freshItems) as CatalogData['freshItems'],
      centerProducts: records(centerProducts) as CatalogData['centerProducts'],
      schedules: records(schedules) as CatalogData['schedules'],
      yieldTracks: records(yieldTracks) as CatalogData['yieldTracks'],
      deptLeads: records(deptLeads) as CatalogData['deptLeads'],
      markdownItems: records(markdownItems) as MarkdownItem[],
      markdownOutcomes: records(markdownOutcomes) as MarkdownOutcome[],
    };
    hydrateCatalog(catalog);

    const shrinkEntries = [
      ...(records(shrink1288) as ShrinkEntry[]),
      ...(records(shrink0642) as ShrinkEntry[]),
      ...(records(shrink1455) as ShrinkEntry[]),
    ];

    // Single-row nested config from Delta; fall back to the compiled-in
    // defaults if the row is missing so a partial load can't brick settings.
    const configFromDelta = records(markdownConfig)[0] as MarkdownConfigState | undefined;

    return {
      data: {
        stores: catalog.stores,
        shrinkEntries,
        markdownItems: catalog.markdownItems,
        markdownEvents: records(markdownEvents) as MarkdownEvent[],
        markdownConfig: configFromDelta ?? initialMarkdownConfig(),
        markdownOutcomes: catalog.markdownOutcomes,
        coolers: records(coolers) as Cooler[],
        agenticAlerts: records(agenticAlerts) as AgenticAlert[],
      },
      loading: false,
      error: null,
    };
  }, [
    stores, suppliers, ingredients, prepWindows, products, freshItems,
    centerProducts, schedules, yieldTracks, deptLeads, markdownItems,
    markdownOutcomes, markdownConfig, coolers, agenticAlerts,
    markdownEvents, shrink1288, shrink0642, shrink1455,
  ]);
}

// Convert a query's Arrow table (or null) into plain records.
function records(q: { data: unknown }): unknown[] {
  const d = q.data as { numRows?: number } | null;
  return d ? (tableToRecords(d as never) as unknown[]) : [];
}
