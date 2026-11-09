// ShrinkSmart data model — prep planning + markdown prevention.
// Field names mirror the target production schema so the in-memory mock can
// later map to real tables (store_id, department_id, product_id,
// ingredient_id, recipe_spec_qty, forecasted_qty, produced_qty, sold_qty,
// prepped_ingredient_qty, qty_remaining, close_time, shelf_life_cutoff,
// markdown_tiers, markdown_taken, markdown_pct_applied, …).

export type DepartmentId = 'deli' | 'bakery' | 'meat' | 'produce' | 'seafood' | 'center';
export type Role = 'lead' | 'manager' | 'district';

// Supplier / brand attribution. Attached to product & ingredient records so
// it's available anywhere the item appears (prep, markdown, shrink).
export interface Supplier {
  id: string;
  name: string;
  brand: string;
}

export interface SupplierAttribution {
  supplier_id?: string;
  supplier_name?: string;
  brand_name?: string;
  /** comparable product grouping across suppliers, e.g. "Shredded Lettuce" */
  product_group?: string;
}

// Center Store packaged-goods item (no prep/forecast cycle).
export type PullLocation = 'shelf' | 'cooler' | 'backroom';
export interface CenterProduct extends SupplierAttribution {
  id: string;
  name: string;
  unit_cost: number;
  pull_category: string; // bread / dairy / snacks / beverages / canned goods / health & beauty
  /** relative pull frequency — short-dated bread/dairy pull far more often
   *  than long shelf-life health & beauty */
  pull_weight: number;
}

export type CategoryType = 'forecast' | 'execution' | 'external';

export interface ShrinkCategory {
  code: string;
  label: string;
  type: CategoryType;
  crossDept?: boolean;
}

export interface Department {
  id: DepartmentId;
  name: string;
  short: string;
  categories: ShrinkCategory[];
}

export interface Store {
  id: string;
  name: string;
  city: string;
}

export interface Ingredient extends SupplierAttribution {
  id: string;
  name: string;
  unit: string; // lb, slice, ea, head, portion
  unit_cost: number; // $ per unit
}

export interface BomLine {
  ingredient_id: string;
  recipe_spec_qty: number; // qty of ingredient per 1 finished unit
  spec_note: string; // "4 oz turkey per sub — standard portion"
  prep_action: string; // sliced / fried / shredded / staged / portioned
}

export interface DaypartForecast {
  windowKey: string; // ties to a PrepWindow
  forecasted_qty: number;
  sold_qty: number; // actual so far (0 for not-yet windows)
}

export interface Product extends SupplierAttribution {
  id: string;
  department_id: DepartmentId;
  name: string;
  unit_price: number;
  unit_cost: number;
  bom: BomLine[];
  dayparts: DaypartForecast[];
}

export interface PrepWindow {
  key: string;
  department_id: DepartmentId;
  label: string; // "Lunch rush"
  startHour: number; // 24h
  endHour: number;
  readyByHour: number; // decimal hour, e.g. 10.75 = 10:45
}

// Resolved tier used by the recommendation engine (velocity = units/hour).
export interface MarkdownTier {
  pct: number; // 0, 20, 25, 30, 50
  velocity: number; // sell-through units/hour at this discount
}

export interface MarkdownItem {
  id: string;
  store_id: string;
  department_id: DepartmentId;
  name: string;
  product_id?: string;
  unit_price: number;
  unit_cost: number;
  qty_remaining: number; // live
  close_hour: number; // store close (decimal hour)
  shelf_life_cutoff_hour: number; // hard sell-by (decimal hour) — may be < close
  full_price_velocity: number; // units/hour at full price
  // Typical markdown lot size — anchors "hours to sell through" config to a
  // velocity: velocity = reference_qty / assumed_hours_to_sell.
  reference_qty: number;
  note?: string;
}

// ---- Configurable markdown settings -----------------------------------
// markdown_config: scope (department_default | item_override), item_id if
// override, markdown_pct, assumed_hours_to_sell, last_updated_timestamp.
export interface MarkdownConfigTier {
  markdown_pct: number;
  assumed_hours_to_sell: number;
  last_updated: string; // ISO timestamp
}

export interface ItemMarkdownConfig {
  useDefault: boolean; // when true, department default applies
  tiers: MarkdownConfigTier[]; // used when useDefault === false
}

export interface MarkdownConfigState {
  departmentDefaults: Record<DepartmentId, MarkdownConfigTier[]>;
  itemOverrides: Record<string, ItemMarkdownConfig>; // key = markdown item id
}

// Observed markdown sell-through outcomes feed the recalibration suggestion.
export interface MarkdownOutcome {
  item_id: string;
  markdown_pct: number;
  observed_avg_hours: number;
  count: number;
}

// Yield tracking for cut departments (butcher / seafood).
export interface YieldTrack {
  department_id: DepartmentId;
  item: string;
  target_pct: number; // e.g. 0.92
  actual_pct: number; // e.g. 0.87
  processed_lb: number;
  unit_cost: number;
}

// A calculated shrink ledger event. Shrink is NOT self-reported — it is
// computed from the data feeds:
//   calculated_shrink_qty = received/produced − sold − on_hand (− known waste)
// The lead optionally ADDS CONTEXT (reason_code + notes/photo); the record
// exists regardless, so uncategorized shrink can never be hidden.
export interface ShrinkEntry extends SupplierAttribution {
  id: string;
  store_id: string;
  department_id: DepartmentId;
  item_name: string;
  product_id?: string;
  ingredient_id?: string;
  markdown_item_id?: string;

  // How the shrink record came to exist:
  //  - 'calculated' = fresh departments, derived from POS + inventory feeds
  //  - 'logged'     = Center Store expiration-walk pull (associate-logged)
  detection: 'calculated' | 'logged';

  // Center Store expiration-walk fields (present when detection === 'logged')
  pull_location?: 'shelf' | 'cooler' | 'backroom';
  pull_category?: string; // center store product category
  logged_by?: string; // associate / shift (optional)

  // --- Source feed quantities (POS + inventory/receiving + production) ---
  received_qty: number; // units received from DC/vendor
  produced_qty?: number; // units produced where a production feed exists
  sold_qty: number; // POS units sold
  on_hand_qty: number; // live on-hand / remaining

  // --- Calculated shrink ---
  calculated_shrink_qty: number;
  unit_cost: number;
  calculated_shrink_value: number;
  /** @deprecated alias of calculated_shrink_qty, kept for existing rollups */
  shrink_qty: number;

  // --- Optional lead-added context (nullable — not required) ---
  shrink_category: string | null; // reason_code slug, null = uncategorized
  reason_code: string | null;
  notes?: string | null;
  photo?: string;

  timestamp: string; // ISO — when the shrink was detected/calculated
}

// A markdown action the lead took (feeds reconciliation + learning).
export interface MarkdownAction {
  markdown_item_id: string;
  markdown_pct_applied: number;
  qty_at_markdown: number;
  timestamp: string;
}

// ---- Agentic AI Action Center (shared across the app) ------------------
// An IoT-monitored refrigeration unit (Cold Chain page).
export type CoolerStatus = 'optimal' | 'warning' | 'critical';
export interface Cooler {
  id: string;
  store_id: string;
  name: string;
  zone: 'sales' | 'backroom';
  type: 'fridge' | 'freezer';
  low: number;
  high: number;
  temp: number;
  status: CoolerStatus;
  valueAtRisk: number;
  rising?: boolean;
  note?: string;
}

// Which part of the business an agentic alert comes from.
export type AlertDomain = 'cold-chain' | 'markdown' | 'supplier' | 'uncategorized' | 'chronic' | 'pace';
export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface AgenticAction {
  label: string;
  icon?: string; // key into an icon map in the UI
}

// One thing the AI noticed, diagnosed, and already started acting on — the
// shared unit powering every Action Center surface in the app.
export interface AgenticAlert {
  id: string;
  store_id: string;
  domain: AlertDomain;
  severity: AlertSeverity;
  title: string; // e.g. "Meat Dept Display #4" or "GreenLine · Shredded Lettuce"
  eta?: string; // short urgency label, e.g. "~4h to spoilage"
  problem: string;
  diagnosis: string;
  actions: AgenticAction[];
  valueAtRisk: number;
  confirmLabel: string;
  resolutionNote: string;
  department_id?: DepartmentId;
  linkTo?: string; // originating page
  resolved?: boolean;
  // Domain-specific side-effect metadata (e.g. cold-chain product move).
  meta?: { coolerId?: string; movedToId?: string; movedToName?: string };
}

// A historical markdown event — one product marked down to clear before it
// expires. The ledger of these powers Markdown Trends (which items/brands get
// repeatedly marked down, so the business can address it strategically).
export interface MarkdownEvent extends SupplierAttribution {
  id: string;
  store_id: string;
  department_id: DepartmentId;
  item_name: string;
  product_id?: string;
  markdown_pct: number;
  qty: number;
  unit_cost: number;
  cost_value: number; // qty × unit_cost — cost basis of product marked down
  reason: string; // day-old / ripeness / sell-by / close-of-day
  timestamp: string; // ISO
}
