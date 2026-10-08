import { categoryLabel, categoryType } from './departments';
import { DEPT_LEADS } from './catalog';
import type { DepartmentId, MarkdownEvent, ShrinkEntry } from './types';

export const UNCATEGORIZED = 'uncategorized';

export function entryDollars(e: Pick<ShrinkEntry, 'calculated_shrink_value' | 'shrink_qty' | 'unit_cost'>): number {
  return e.calculated_shrink_value ?? e.shrink_qty * e.unit_cost;
}

export function isCategorized(e: ShrinkEntry): boolean {
  return e.shrink_category != null;
}

function catKey(e: ShrinkEntry): string {
  return e.shrink_category ?? UNCATEGORIZED;
}
function catLabel(e: ShrinkEntry): string {
  return e.shrink_category ? categoryLabel(e.shrink_category) : 'Uncategorized';
}
function catType(e: ShrinkEntry): string {
  return e.shrink_category ? categoryType(e.shrink_category) : UNCATEGORIZED;
}

export type RangeKey = 'today' | 'yesterday' | 'this-week' | 'last-week' | 'this-month' | 'last-month' | 'trailing-4w';

export interface DateRange {
  key: RangeKey;
  label: string;
  start: Date;
  end: Date;
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function makeRange(key: RangeKey, now = new Date()): DateRange {
  const today = startOfDay(now);
  switch (key) {
    case 'today':
      return { key, label: 'Today', start: today, end: endOfDay(today) };
    case 'yesterday': {
      const y = addDays(today, -1);
      return { key, label: 'Yesterday', start: y, end: endOfDay(y) };
    }
    case 'this-week':
      return { key, label: 'This week', start: addDays(today, -6), end: endOfDay(today) };
    case 'last-week':
      return { key, label: 'Last week', start: addDays(today, -13), end: endOfDay(addDays(today, -7)) };
    case 'this-month':
      return { key, label: 'This month (28d)', start: addDays(today, -27), end: endOfDay(today) };
    case 'last-month':
      return { key, label: 'Prior 28 days', start: addDays(today, -55), end: endOfDay(addDays(today, -28)) };
    case 'trailing-4w':
      return { key, label: 'Trailing 4 weeks', start: addDays(today, -27), end: endOfDay(today) };
  }
}

export interface EntryFilter {
  store_id?: string;
  department_id?: DepartmentId;
  range?: DateRange;
  category?: string;
}

export function filterEntries(entries: ShrinkEntry[], f: EntryFilter): ShrinkEntry[] {
  const s = f.range ? f.range.start.getTime() : -Infinity;
  const e = f.range ? f.range.end.getTime() : Infinity;
  return entries.filter((x) => {
    if (f.store_id && x.store_id !== f.store_id) return false;
    if (f.department_id && x.department_id !== f.department_id) return false;
    if (f.category) {
      const key = x.shrink_category ?? UNCATEGORIZED;
      if (key !== f.category) return false;
    }
    const t = new Date(x.timestamp).getTime();
    return t >= s && t <= e;
  });
}

export function totalDollars(entries: ShrinkEntry[]): number {
  return entries.reduce((s, e) => s + entryDollars(e), 0);
}

export interface RankedGroup {
  key: string;
  label: string;
  dollars: number;
  units: number;
  count: number;
  type?: string;
}

function rankBy(
  entries: ShrinkEntry[],
  keyOf: (e: ShrinkEntry) => string,
  labelOf: (e: ShrinkEntry) => string,
  typeOf?: (e: ShrinkEntry) => string
): RankedGroup[] {
  const map = new Map<string, RankedGroup>();
  for (const e of entries) {
    const k = keyOf(e);
    const g = map.get(k) ?? { key: k, label: labelOf(e), dollars: 0, units: 0, count: 0, type: typeOf ? typeOf(e) : undefined };
    g.dollars += entryDollars(e);
    g.units += e.calculated_shrink_qty;
    g.count += 1;
    map.set(k, g);
  }
  return [...map.values()].sort((a, b) => b.dollars - a.dollars);
}

export const rankByCategory = (e: ShrinkEntry[]) => rankBy(e, catKey, catLabel, catType);
export const rankByItem = (e: ShrinkEntry[]) => rankBy(e, (x) => x.item_name, (x) => x.item_name);
export const rankByDepartment = (e: ShrinkEntry[]) => rankBy(e, (x) => x.department_id, (x) => x.department_id);

// Categorized vs. uncategorized $ split — engagement visibility that never
// changes the underlying (calculated) shrink total.
export interface CategorizedSplit {
  total: number;
  categorized: number;
  uncategorized: number;
  pctCategorized: number;
  countTotal: number;
  countUncategorized: number;
}
export function categorizedSplit(entries: ShrinkEntry[]): CategorizedSplit {
  let categorized = 0;
  let uncategorized = 0;
  let countUncategorized = 0;
  for (const e of entries) {
    const d = entryDollars(e);
    if (isCategorized(e)) categorized += d;
    else {
      uncategorized += d;
      countUncategorized += 1;
    }
  }
  const total = categorized + uncategorized;
  return {
    total,
    categorized,
    uncategorized,
    pctCategorized: total > 0 ? categorized / total : 1,
    countTotal: entries.length,
    countUncategorized,
  };
}

export interface LeadSplit extends CategorizedSplit {
  lead: string;
  departments: DepartmentId[];
}
export function splitByLead(entries: ShrinkEntry[]): LeadSplit[] {
  const byLead = new Map<string, ShrinkEntry[]>();
  const depts = new Map<string, Set<DepartmentId>>();
  for (const e of entries) {
    const lead = DEPT_LEADS[e.department_id];
    (byLead.get(lead) ?? byLead.set(lead, []).get(lead)!).push(e);
    (depts.get(lead) ?? depts.set(lead, new Set()).get(lead)!).add(e.department_id);
  }
  return [...byLead.entries()]
    .map(([lead, es]) => ({ lead, departments: [...(depts.get(lead) ?? [])], ...categorizedSplit(es) }))
    .sort((a, b) => a.pctCategorized - b.pctCategorized);
}

export interface DayPoint {
  date: string;
  label: string;
  dollars: number;
}
export function dailyDollars(entries: ShrinkEntry[], range: DateRange): DayPoint[] {
  const byDay = new Map<string, number>();
  for (const e of entries) {
    const d = new Date(e.timestamp);
    const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    byDay.set(k, (byDay.get(k) ?? 0) + entryDollars(e));
  }
  const out: DayPoint[] = [];
  const cursor = new Date(range.start);
  while (cursor <= range.end) {
    const k = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    out.push({
      date: cursor.toISOString(),
      label: cursor.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }),
      dollars: Math.round((byDay.get(k) ?? 0) * 100) / 100,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

// Trailing weekly buckets (most recent last) for multi-week trend charts.
export interface WeekBucket {
  label: string;
  start: Date;
  end: Date;
}
export function lastNWeeks(n: number, now = new Date()): WeekBucket[] {
  const today = startOfDay(now);
  const buckets: WeekBucket[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const end = endOfDay(addDays(today, -i * 7));
    const start = startOfDay(addDays(end, -6));
    buckets.push({ label: start.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }), start, end });
  }
  return buckets;
}

export function dollarsInRange(entries: ShrinkEntry[], start: Date, end: Date): number {
  const s = start.getTime();
  const e = end.getTime();
  let sum = 0;
  for (const x of entries) {
    const t = new Date(x.timestamp).getTime();
    if (t >= s && t <= e) sum += entryDollars(x);
  }
  return sum;
}

// ---- Supplier / brand analytics ---------------------------------------
// Throughput = cost of goods handled (received × unit cost). 0 for logged
// Center Store pulls, which have no received/sold feed.
export function throughputValue(e: ShrinkEntry): number {
  return (e.received_qty ?? 0) * e.unit_cost;
}

export interface SupplierRollup {
  supplier_id: string;
  supplier_name: string;
  brand_name?: string;
  shrink: number;
  throughput: number;
  rate: number | null; // shrink$ / throughput$ — null when no throughput (center-only)
  events: number;
  units: number;
  departments: DepartmentId[];
}

export function supplierRollup(entries: ShrinkEntry[]): SupplierRollup[] {
  const map = new Map<string, SupplierRollup & { _depts: Set<DepartmentId> }>();
  for (const e of entries) {
    if (!e.supplier_id) continue;
    const g =
      map.get(e.supplier_id) ??
      ({
        supplier_id: e.supplier_id,
        supplier_name: e.supplier_name ?? e.supplier_id,
        brand_name: e.brand_name,
        shrink: 0,
        throughput: 0,
        rate: null,
        events: 0,
        units: 0,
        departments: [],
        _depts: new Set<DepartmentId>(),
      } as SupplierRollup & { _depts: Set<DepartmentId> });
    g.shrink += entryDollars(e);
    g.throughput += throughputValue(e);
    g.units += e.calculated_shrink_qty;
    g.events += 1;
    g._depts.add(e.department_id);
    map.set(e.supplier_id, g);
  }
  return [...map.values()].map((g) => ({
    supplier_id: g.supplier_id,
    supplier_name: g.supplier_name,
    brand_name: g.brand_name,
    shrink: Math.round(g.shrink * 100) / 100,
    throughput: Math.round(g.throughput),
    rate: g.throughput > 0 ? g.shrink / g.throughput : null,
    events: g.events,
    units: g.units,
    departments: [...g._depts],
  }));
}

// Rank by shrink RATE (worst first) among suppliers with enough volume, so a
// big supplier isn't flagged just for having more raw $.
export function rankSuppliersByRate(rollups: SupplierRollup[], minThroughput = 50): SupplierRollup[] {
  return [...rollups].sort((a, b) => {
    const ar = a.rate != null && a.throughput >= minThroughput ? a.rate : -1;
    const br = b.rate != null && b.throughput >= minThroughput ? b.rate : -1;
    if (br !== ar) return br - ar;
    return b.shrink - a.shrink;
  });
}

// Blended shrink rate for a department (fresh). Pass excludeSupplierId to get
// the "rest of department" baseline — so a dominant supplier isn't compared
// against an average it's itself inflating.
export function departmentRate(
  entries: ShrinkEntry[],
  department_id: DepartmentId,
  excludeSupplierId?: string
): number | null {
  let shrink = 0;
  let thru = 0;
  for (const e of entries) {
    if (e.department_id !== department_id) continue;
    if (excludeSupplierId && e.supplier_id === excludeSupplierId) continue;
    shrink += entryDollars(e);
    thru += throughputValue(e);
  }
  return thru > 0 ? shrink / thru : null;
}

export function weeklySupplierTrend(entries: ShrinkEntry[], supplierId: string, weeks = 6): { week: string; shrink: number }[] {
  const his = entries.filter((e) => e.supplier_id === supplierId);
  return lastNWeeks(weeks).map((w) => ({ week: w.label, shrink: Math.round(dollarsInRange(his, w.start, w.end)) }));
}

export interface SupplierSku {
  item_name: string;
  product_group?: string;
  shrink: number;
  rate: number | null;
  stores: string[];
}
export function supplierSkuBreakdown(entries: ShrinkEntry[], supplierId: string): SupplierSku[] {
  const map = new Map<string, { shrink: number; thru: number; stores: Set<string>; group?: string }>();
  for (const e of entries) {
    if (e.supplier_id !== supplierId) continue;
    const g = map.get(e.item_name) ?? { shrink: 0, thru: 0, stores: new Set<string>(), group: e.product_group };
    g.shrink += entryDollars(e);
    g.thru += throughputValue(e);
    g.stores.add(e.store_id);
    map.set(e.item_name, g);
  }
  return [...map.entries()]
    .map(([item_name, g]) => ({
      item_name,
      product_group: g.group,
      shrink: Math.round(g.shrink * 100) / 100,
      rate: g.thru > 0 ? g.shrink / g.thru : null,
      stores: [...g.stores],
    }))
    .sort((a, b) => b.shrink - a.shrink);
}

export interface GroupSupplier {
  supplier_id: string;
  supplier_name: string;
  brand_name?: string;
  shrink: number;
  rate: number | null;
}
// Compare competing suppliers within one product group (e.g. Shredded Lettuce).
export function productGroupCompare(entries: ShrinkEntry[], group: string): GroupSupplier[] {
  const rolls = supplierRollup(entries.filter((e) => e.product_group === group));
  return rolls
    .map((r) => ({ supplier_id: r.supplier_id, supplier_name: r.supplier_name, brand_name: r.brand_name, shrink: r.shrink, rate: r.rate }))
    .sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0));
}

export function productGroupsWithMultipleSuppliers(entries: ShrinkEntry[]): string[] {
  const groups = new Map<string, Set<string>>();
  for (const e of entries) {
    if (!e.product_group || !e.supplier_id) continue;
    (groups.get(e.product_group) ?? groups.set(e.product_group, new Set()).get(e.product_group)!).add(e.supplier_id);
  }
  return [...groups.entries()].filter(([, s]) => s.size >= 2).map(([g]) => g);
}

// Center Store category rollup ($ pulled by pull_category).
export function centerCategoryRollup(entries: ShrinkEntry[]): RankedGroup[] {
  const map = new Map<string, RankedGroup>();
  for (const e of entries) {
    if (e.department_id !== 'center' || !e.pull_category) continue;
    const g = map.get(e.pull_category) ?? { key: e.pull_category, label: e.pull_category, dollars: 0, units: 0, count: 0 };
    g.dollars += entryDollars(e);
    g.units += e.calculated_shrink_qty;
    g.count += 1;
    map.set(e.pull_category, g);
  }
  return [...map.values()].sort((a, b) => b.dollars - a.dollars);
}

// ---- Markdown trends (recurring markdowns = strategic signal) ----------
export interface MarkdownItemTrend {
  key: string;
  item_name: string;
  brand_name?: string;
  supplier_name?: string;
  department_id: DepartmentId;
  product_group?: string;
  reason: string;
  count: number;
  dollars: number; // cost basis marked down
  qty: number;
  weeksActive: number; // distinct weeks (of `weeks`) with a markdown
  chronic: boolean;
}
export function markdownItemTrends(events: MarkdownEvent[], weeks = 6): MarkdownItemTrend[] {
  const buckets = lastNWeeks(weeks);
  const map = new Map<string, MarkdownEvent[]>();
  for (const e of events) {
    const key = `${e.item_name}|${e.brand_name ?? ''}`;
    (map.get(key) ?? map.set(key, []).get(key)!).push(e);
  }
  const out: MarkdownItemTrend[] = [];
  for (const [key, ev] of map) {
    const first = ev[0];
    const weeksActive = buckets.filter((b) =>
      ev.some((e) => {
        const t = new Date(e.timestamp).getTime();
        return t >= b.start.getTime() && t <= b.end.getTime();
      })
    ).length;
    out.push({
      key,
      item_name: first.item_name,
      brand_name: first.brand_name,
      supplier_name: first.supplier_name,
      department_id: first.department_id,
      product_group: first.product_group,
      reason: first.reason,
      count: ev.length,
      dollars: Math.round(ev.reduce((s, e) => s + e.cost_value, 0)),
      qty: ev.reduce((s, e) => s + e.qty, 0),
      weeksActive,
      chronic: weeksActive >= Math.ceil(weeks * 0.67),
    });
  }
  return out.sort((a, b) => b.weeksActive - a.weeksActive || b.dollars - a.dollars);
}

export function markdownBySupplier(events: MarkdownEvent[]): RankedGroup[] {
  const map = new Map<string, RankedGroup>();
  for (const e of events) {
    const key = e.supplier_id ?? 'unknown';
    const g = map.get(key) ?? { key, label: e.supplier_name ?? 'Unknown', dollars: 0, units: 0, count: 0, type: e.brand_name };
    g.dollars += e.cost_value;
    g.units += e.qty;
    g.count += 1;
    map.set(key, g);
  }
  return [...map.values()].map((g) => ({ ...g, dollars: Math.round(g.dollars) })).sort((a, b) => b.dollars - a.dollars);
}

export function markdownByDepartment(events: MarkdownEvent[]): RankedGroup[] {
  const map = new Map<string, RankedGroup>();
  for (const e of events) {
    const g = map.get(e.department_id) ?? { key: e.department_id, label: e.department_id, dollars: 0, units: 0, count: 0 };
    g.dollars += e.cost_value;
    g.units += e.qty;
    g.count += 1;
    map.set(e.department_id, g);
  }
  return [...map.values()].map((g) => ({ ...g, dollars: Math.round(g.dollars) })).sort((a, b) => b.dollars - a.dollars);
}

export function markdownWeeklyTrend(events: MarkdownEvent[], weeks = 6): { week: string; markdown: number }[] {
  return lastNWeeks(weeks).map((w) => {
    const s = w.start.getTime();
    const e = w.end.getTime();
    let sum = 0;
    for (const ev of events) {
      const t = new Date(ev.timestamp).getTime();
      if (t >= s && t <= e) sum += ev.cost_value;
    }
    return { week: w.label, markdown: Math.round(sum) };
  });
}

export function filterMarkdownEvents(events: MarkdownEvent[], opts: { store_id?: string; range?: DateRange }): MarkdownEvent[] {
  const s = opts.range ? opts.range.start.getTime() : -Infinity;
  const e = opts.range ? opts.range.end.getTime() : Infinity;
  return events.filter((x) => {
    if (opts.store_id && x.store_id !== opts.store_id) return false;
    const t = new Date(x.timestamp).getTime();
    return t >= s && t <= e;
  });
}

// Day-of-week breakdown (for "waste on Sundays" style questions).
export function byWeekday(entries: ShrinkEntry[]): { dow: string; dollars: number }[] {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sums = new Array(7).fill(0);
  for (const e of entries) sums[new Date(e.timestamp).getDay()] += entryDollars(e);
  return names.map((dow, i) => ({ dow, dollars: Math.round(sums[i]) }));
}
