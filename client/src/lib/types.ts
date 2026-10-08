// ShrinkSmart data model. Shapes are intentionally close to how real
// fields would map so this prototype can later swap mock data for a backend.

export type DepartmentId = 'meat' | 'bakery' | 'deli' | 'produce' | 'seafood';

export type Role = 'lead' | 'manager' | 'district';

// A shrink category drives both the logging UI and the reasoning engine.
// `type` lets ShrinkChat classify a driver as a forecast/planning issue,
// an execution issue, or an external/loss issue.
export type CategoryType = 'forecast' | 'execution' | 'external';

export interface ShrinkCategory {
  code: string; // reason_code slug, e.g. "overproduction"
  label: string;
  type: CategoryType;
  /** true when shared across every department */
  crossDept?: boolean;
}

export interface Department {
  id: DepartmentId;
  name: string;
  short: string;
  categories: ShrinkCategory[];
}

export interface Item {
  sku: string;
  name: string;
  department_id: DepartmentId;
  unit_cost: number;
  unit: string; // "ea", "lb", "sub"
}

export interface Store {
  id: string;
  name: string;
  city: string;
}

// A single logged shrink event.
export interface ShrinkEntry {
  id: string;
  store_id: string;
  department_id: DepartmentId;
  category: string; // reason_code slug
  sku: string;
  item_name: string;
  qty: number;
  unit_cost: number;
  timestamp: string; // ISO
  reason_code: string; // same slug, kept explicit per data model
  notes?: string;
  photo?: string; // optional data URL
}

// Daily forecast rollup per department (for history / accuracy charts).
export interface ForecastDay {
  date: string; // YYYY-MM-DD
  store_id: string;
  department_id: DepartmentId;
  forecast_units: number;
  produced_units: number;
  sold_units: number;
  forecast_dollars: number;
}

// Today's forecast line for a single item, with intraday pacing.
export interface TodayForecastItem {
  department_id: DepartmentId;
  sku: string;
  item_name: string;
  unit: string;
  unit_cost: number;
  forecast_qty: number;
  produced_qty: number;
  sold_so_far: number;
  expected_by_now: number; // forecast pace up to the current hour
  /** daypart or batch/cut window label, department-specific */
  window: string;
  /** per-hour forecast across store hours (index 0 = STORE_OPEN) */
  hourly?: number[];
}

export interface Dataset {
  stores: Store[];
  departments: Department[];
  items: Item[];
  entries: ShrinkEntry[];
  forecastDays: ForecastDay[];
  today: TodayForecastItem[]; // for all stores + departments
}
