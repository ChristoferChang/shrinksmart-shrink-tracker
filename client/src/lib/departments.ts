import type { Department, DepartmentId, ShrinkCategory } from './types';

// Cross-department categories available in every view.
export const CROSS_DEPT_CATEGORIES: ShrinkCategory[] = [
  { code: 'employee_error', label: 'Employee error', type: 'execution', crossDept: true },
  { code: 'theft_internal', label: 'Suspected internal theft', type: 'external', crossDept: true },
  { code: 'theft_customer', label: 'Suspected customer theft', type: 'external', crossDept: true },
  { code: 'vendor_shortage', label: 'Vendor / receiving shortage', type: 'external', crossDept: true },
  { code: 'equipment_failure', label: 'Equipment failure', type: 'execution', crossDept: true },
];

const DEPT_CATEGORIES: Record<DepartmentId, ShrinkCategory[]> = {
  meat: [
    { code: 'trim_yield_loss', label: 'Trim / yield loss', type: 'execution' },
    { code: 'spoilage_expiration', label: 'Spoilage / expiration', type: 'execution' },
    { code: 'markdown_to_clear', label: 'Markdown-to-clear', type: 'forecast' },
    { code: 'weight_scale', label: 'Weight / scale discrepancy', type: 'execution' },
    { code: 'receiving_rejection', label: 'Receiving / quality rejection', type: 'external' },
  ],
  bakery: [
    { code: 'overproduction', label: 'Overproduction vs. plan', type: 'forecast' },
    { code: 'day_old_markdown', label: 'Day-old markdown / donation', type: 'forecast' },
    { code: 'decorating_error', label: 'Decorating / custom order error', type: 'execution' },
    { code: 'batch_waste', label: 'Ingredient / batch waste', type: 'execution' },
    { code: 'shelf_life_pull', label: 'Shelf-life pull', type: 'forecast' },
  ],
  deli: [
    { code: 'portion_variance', label: 'Portion-control variance', type: 'execution' },
    { code: 'prepped_unsold', label: 'Prepped-but-unsold component waste', type: 'forecast' },
    { code: 'bread_staling', label: 'Bread staling', type: 'execution' },
    { code: 'holding_time', label: 'Temperature / holding-time discard', type: 'execution' },
    { code: 'markdown_to_clear', label: 'Markdown-to-clear', type: 'forecast' },
  ],
  produce: [
    { code: 'spoilage_wilt', label: 'Spoilage / wilt', type: 'execution' },
    { code: 'trim_yield_loss', label: 'Trim / yield loss', type: 'execution' },
    { code: 'ripeness_markdown', label: 'Ripeness markdown', type: 'forecast' },
    { code: 'receiving_rejection', label: 'Receiving / quality rejection', type: 'external' },
  ],
  seafood: [
    { code: 'spoilage_expiration', label: 'Spoilage / expiration', type: 'execution' },
    { code: 'trim_yield_loss', label: 'Trim / yield loss', type: 'execution' },
    { code: 'markdown_to_clear', label: 'Markdown-to-clear', type: 'forecast' },
    { code: 'receiving_rejection', label: 'Receiving / quality rejection', type: 'external' },
  ],
  center: [
    { code: 'expiration', label: 'Expired / near-expired pull', type: 'execution' },
    { code: 'damaged_packaging', label: 'Damaged packaging', type: 'execution' },
  ],
};

export const DEPARTMENTS: Department[] = [
  {
    id: 'meat',
    name: 'Meat / Butcher',
    short: 'Meat',
    categories: [...DEPT_CATEGORIES.meat, ...CROSS_DEPT_CATEGORIES],
  },
  {
    id: 'bakery',
    name: 'Bakery',
    short: 'Bakery',
    categories: [...DEPT_CATEGORIES.bakery, ...CROSS_DEPT_CATEGORIES],
  },
  {
    id: 'deli',
    name: 'Deli / Sub Counter',
    short: 'Deli',
    categories: [...DEPT_CATEGORIES.deli, ...CROSS_DEPT_CATEGORIES],
  },
  {
    id: 'produce',
    name: 'Produce',
    short: 'Produce',
    categories: [...DEPT_CATEGORIES.produce, ...CROSS_DEPT_CATEGORIES],
  },
  {
    id: 'seafood',
    name: 'Seafood',
    short: 'Seafood',
    categories: [...DEPT_CATEGORIES.seafood, ...CROSS_DEPT_CATEGORIES],
  },
];

// Center Store is a department for rollups/analytics, but it has NO prep or
// pace workflow — it's kept out of the fresh DEPARTMENTS list on purpose.
export const CENTER_STORE: Department = {
  id: 'center',
  name: 'Center Store',
  short: 'Center',
  categories: [...DEPT_CATEGORIES.center, ...CROSS_DEPT_CATEGORIES],
};

// All departments, including Center Store — used for storewide rollups.
export const ALL_DEPARTMENTS: Department[] = [...DEPARTMENTS, CENTER_STORE];

export const DEPT_BY_ID: Record<DepartmentId, Department> = Object.fromEntries(
  ALL_DEPARTMENTS.map((d) => [d.id, d])
) as Record<DepartmentId, Department>;

// Lookup label for any reason code (dept-specific or cross-dept).
const ALL_CATEGORIES: ShrinkCategory[] = [
  ...CROSS_DEPT_CATEGORIES,
  ...Object.values(DEPT_CATEGORIES).flat(),
];

export function categoryLabel(code: string): string {
  return ALL_CATEGORIES.find((c) => c.code === code)?.label ?? code;
}

export function categoryType(code: string): ShrinkCategory['type'] {
  return ALL_CATEGORIES.find((c) => c.code === code)?.type ?? 'execution';
}

// How each department frames its forecast windows (for glanceable grouping).
export const WINDOW_LABEL: Record<DepartmentId, string> = {
  meat: 'Suggested cut schedule',
  bakery: 'Bake / batch time',
  deli: 'Daypart',
  produce: 'Daily plan',
  seafood: 'Case-ready cut',
  center: 'n/a',
};
