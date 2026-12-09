// Delta-backed data loading for ShrinkSmart.
//
// Runs every AppKit analytics query (config/queries/*.sql → pub_demos.shrinksmart
// Delta tables on the FEVM workspace) and produces the initial state the
// AppStore needs. While loading, App renders a gating screen; on error it
// renders a retry card. hydrateCatalog() runs once the data is complete so
// every module-level catalog constant (PRODUCTS, SUPPLIER_BY_ID, DEPT_LEADS,
// …) reflects the Delta tables instead of the compiled-in seed data.
//
// shrink_events is split per store (shrink_events_1288/0642/1455) to stay
// under the 1 MB analytics event payload cap; the client concatenates them.

import { useAnalyticsQuery } from '@databricks/appkit-ui/react';
import { useMemo } from 'react';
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
  const stores = useAnalyticsQuery('stores');
  const suppliers = useAnalyticsQuery('suppliers');
  const ingredients = useAnalyticsQuery('ingredients');
  const prepWindows = useAnalyticsQuery('prep_windows');
  const products = useAnalyticsQuery('products');
  const freshItems = useAnalyticsQuery('fresh_items');
  const centerProducts = useAnalyticsQuery('center_products');
  const schedules = useAnalyticsQuery('schedules');
  const yieldTracks = useAnalyticsQuery('yield_tracks');
  const deptLeads = useAnalyticsQuery('dept_leads');
  const markdownItems = useAnalyticsQuery('markdown_items');
  const markdownOutcomes = useAnalyticsQuery('markdown_outcomes');
  const markdownConfig = useAnalyticsQuery('markdown_config');
  const coolers = useAnalyticsQuery('coolers');
  const agenticAlerts = useAnalyticsQuery('agentic_alerts');
  const markdownEvents = useAnalyticsQuery('markdown_events');
  const shrink1288 = useAnalyticsQuery('shrink_events_1288');
  const shrink0642 = useAnalyticsQuery('shrink_events_0642');
  const shrink1455 = useAnalyticsQuery('shrink_events_1455');

  return useMemo(() => {
    const queries = [
      stores,
      suppliers,
      ingredients,
      prepWindows,
      products,
      freshItems,
      centerProducts,
      schedules,
      yieldTracks,
      deptLeads,
      markdownItems,
      markdownOutcomes,
      markdownConfig,
      coolers,
      agenticAlerts,
      markdownEvents,
      shrink1288,
      shrink0642,
      shrink1455,
    ];

    if (queries.some((q) => q.loading)) {
      return { data: null, loading: true, error: null };
    }
    const failed = queries.find((q) => q.error);
    if (failed) {
      return { data: null, loading: false, error: failed.error ?? 'Analytics query failed' };
    }

    const catalog: CatalogData = {
      stores: (stores.data ?? []) as Store[],
      suppliers: (suppliers.data ?? []) as CatalogData['suppliers'],
      ingredients: (ingredients.data ?? []) as CatalogData['ingredients'],
      prepWindows: (prepWindows.data ?? []) as CatalogData['prepWindows'],
      products: (products.data ?? []) as CatalogData['products'],
      freshItems: (freshItems.data ?? []) as CatalogData['freshItems'],
      centerProducts: (centerProducts.data ?? []) as CatalogData['centerProducts'],
      schedules: (schedules.data ?? []) as CatalogData['schedules'],
      yieldTracks: (yieldTracks.data ?? []) as CatalogData['yieldTracks'],
      deptLeads: (deptLeads.data ?? []) as CatalogData['deptLeads'],
      markdownItems: (markdownItems.data ?? []) as MarkdownItem[],
      markdownOutcomes: (markdownOutcomes.data ?? []) as MarkdownOutcome[],
    };
    hydrateCatalog(catalog);

    const shrinkEntries = [
      ...((shrink1288.data ?? []) as ShrinkEntry[]),
      ...((shrink0642.data ?? []) as ShrinkEntry[]),
      ...((shrink1455.data ?? []) as ShrinkEntry[]),
    ];

    // Single-row nested config from Delta; fall back to the compiled-in
    // defaults if the row is missing so a partial load can't brick settings.
    const configFromDelta = (markdownConfig.data as unknown[] | null)?.[0] as MarkdownConfigState | undefined;

    return {
      data: {
        stores: catalog.stores,
        shrinkEntries,
        markdownItems: catalog.markdownItems,
        markdownEvents: (markdownEvents.data ?? []) as MarkdownEvent[],
        markdownConfig: configFromDelta ?? initialMarkdownConfig(),
        markdownOutcomes: catalog.markdownOutcomes,
        coolers: (coolers.data ?? []) as Cooler[],
        agenticAlerts: (agenticAlerts.data ?? []) as AgenticAlert[],
      },
      loading: false,
      error: null,
    };
  }, [
    stores,
    suppliers,
    ingredients,
    prepWindows,
    products,
    freshItems,
    centerProducts,
    schedules,
    yieldTracks,
    deptLeads,
    markdownItems,
    markdownOutcomes,
    markdownConfig,
    coolers,
    agenticAlerts,
    markdownEvents,
    shrink1288,
    shrink0642,
    shrink1455,
  ]);
}
