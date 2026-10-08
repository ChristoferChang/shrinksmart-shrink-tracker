import { categoryLabel, categoryType } from './departments';
import { entryDollars, NOW_HOUR } from './mockData';
import type { DepartmentId, ForecastDay, ShrinkEntry, TodayForecastItem } from './types';

export interface DateRange {
  start: Date;
  end: Date;
  label: string;
  key: RangeKey;
}

export type RangeKey =
  | 'today'
  | 'yesterday'
  | 'this-week'
  | 'last-week'
  | 'this-month'
  | 'last-month'
  | 'trailing-4w';

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function makeRange(key: RangeKey, now = new Date()): DateRange {
  const today = startOfDay(now);
  const addDays = (d: Date, n: number) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  };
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
  const startMs = f.range ? f.range.start.getTime() : -Infinity;
  const endMs = f.range ? f.range.end.getTime() : Infinity;
  return entries.filter((e) => {
    if (f.store_id && e.store_id !== f.store_id) return false;
    if (f.department_id && e.department_id !== f.department_id) return false;
    if (f.category && e.category !== f.category) return false;
    const t = new Date(e.timestamp).getTime();
    return t >= startMs && t <= endMs;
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
}

export function rankByCategory(entries: ShrinkEntry[]): RankedGroup[] {
  const map = new Map<string, RankedGroup>();
  for (const e of entries) {
    const g = map.get(e.category) ?? { key: e.category, label: categoryLabel(e.category), dollars: 0, units: 0, count: 0 };
    g.dollars += entryDollars(e);
    g.units += e.qty;
    g.count += 1;
    map.set(e.category, g);
  }
  return [...map.values()].sort((a, b) => b.dollars - a.dollars);
}

export function rankByItem(entries: ShrinkEntry[]): RankedGroup[] {
  const map = new Map<string, RankedGroup>();
  for (const e of entries) {
    const g = map.get(e.sku) ?? { key: e.sku, label: e.item_name, dollars: 0, units: 0, count: 0 };
    g.dollars += entryDollars(e);
    g.units += e.qty;
    g.count += 1;
    map.set(e.sku, g);
  }
  return [...map.values()].sort((a, b) => b.dollars - a.dollars);
}

export function rankByDepartment(entries: ShrinkEntry[]): RankedGroup[] {
  const map = new Map<string, RankedGroup>();
  for (const e of entries) {
    const g = map.get(e.department_id) ?? { key: e.department_id, label: e.department_id, dollars: 0, units: 0, count: 0 };
    g.dollars += entryDollars(e);
    g.units += e.qty;
    g.count += 1;
    map.set(e.department_id, g);
  }
  return [...map.values()].sort((a, b) => b.dollars - a.dollars);
}

// Daily shrink $ series within a range.
export interface DayPoint {
  date: string;
  label: string;
  dollars: number;
}
export function dailyDollars(entries: ShrinkEntry[], range: DateRange): DayPoint[] {
  const byDay = new Map<string, number>();
  for (const e of entries) {
    const d = new Date(e.timestamp);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    byDay.set(key, (byDay.get(key) ?? 0) + entryDollars(e));
  }
  const out: DayPoint[] = [];
  const cursor = new Date(range.start);
  while (cursor <= range.end) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    out.push({
      date: key,
      label: cursor.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }),
      dollars: Math.round((byDay.get(key) ?? 0) * 100) / 100,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

// ---- Forecast aggregates ----------------------------------------------
export interface ForecastFilter {
  store_id?: string;
  department_id?: DepartmentId;
  range?: DateRange;
}

export function filterForecastDays(days: ForecastDay[], f: ForecastFilter): ForecastDay[] {
  const startMs = f.range ? f.range.start.getTime() : -Infinity;
  const endMs = f.range ? f.range.end.getTime() : Infinity;
  return days.filter((d) => {
    if (f.store_id && d.store_id !== f.store_id) return false;
    if (f.department_id && d.department_id !== f.department_id) return false;
    const t = new Date(`${d.date}T12:00:00`).getTime();
    return t >= startMs && t <= endMs;
  });
}

export interface ForecastSummary {
  forecastUnits: number;
  producedUnits: number;
  soldUnits: number;
  forecastDollars: number;
  accuracy: number; // 1 - |forecast - sold| / forecast  (clamped 0..1)
  salesVsForecast: number; // sold/forecast - 1 (negative = under)
}

export function summarizeForecast(days: ForecastDay[]): ForecastSummary {
  const f = days.reduce((s, d) => s + d.forecast_units, 0);
  const p = days.reduce((s, d) => s + d.produced_units, 0);
  const sold = days.reduce((s, d) => s + d.sold_units, 0);
  const dollars = days.reduce((s, d) => s + d.forecast_dollars, 0);
  const accuracy = f > 0 ? Math.max(0, 1 - Math.abs(f - sold) / f) : 0;
  const salesVsForecast = f > 0 ? sold / f - 1 : 0;
  return { forecastUnits: f, producedUnits: p, soldUnits: sold, forecastDollars: dollars, accuracy, salesVsForecast };
}

// ---- Today pacing ------------------------------------------------------
export interface TodayPace {
  forecast: number;
  produced: number;
  soldSoFar: number;
  expectedByNow: number;
  pace: number; // soldSoFar / expectedByNow
}
export function paceForItems(items: TodayForecastItem[]): TodayPace {
  const forecast = items.reduce((s, i) => s + i.forecast_qty, 0);
  const produced = items.reduce((s, i) => s + i.produced_qty, 0);
  const soldSoFar = items.reduce((s, i) => s + i.sold_so_far, 0);
  const expectedByNow = items.reduce((s, i) => s + i.expected_by_now, 0);
  return { forecast, produced, soldSoFar, expectedByNow, pace: expectedByNow > 0 ? soldSoFar / expectedByNow : 1 };
}

export function pctThroughForecast(items: TodayForecastItem[]): number {
  const forecast = items.reduce((s, i) => s + i.forecast_qty, 0);
  const sold = items.reduce((s, i) => s + i.sold_so_far, 0);
  return forecast > 0 ? sold / forecast : 0;
}

export { categoryType, categoryLabel, NOW_HOUR };
