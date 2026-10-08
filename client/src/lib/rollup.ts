import { categoryLabel, categoryType } from './departments';
import { DEPT_LEADS } from './catalog';
import type { DepartmentId, ShrinkEntry } from './types';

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

// Day-of-week breakdown (for "waste on Sundays" style questions).
export function byWeekday(entries: ShrinkEntry[]): { dow: string; dollars: number }[] {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sums = new Array(7).fill(0);
  for (const e of entries) sums[new Date(e.timestamp).getDay()] += entryDollars(e);
  return names.map((dow, i) => ({ dow, dollars: Math.round(sums[i]) }));
}
