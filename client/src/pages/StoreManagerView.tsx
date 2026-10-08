import { useMemo, useState } from 'react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  BarChart,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LineChart,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@databricks/appkit-ui/react';
import { AlertTriangle, Download, TrendingDown, TrendingUp } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { DEPARTMENTS, DEPT_BY_ID, categoryLabel } from '../lib/departments';
import { entryDollars } from '../lib/mockData';
import {
  dailyDollars,
  filterEntries,
  filterForecastDays,
  makeRange,
  rankByCategory,
  rankByDepartment,
  summarizeForecast,
  totalDollars,
  type RangeKey,
} from '../lib/selectors';
import { money, num, pct, signedMoney } from '../lib/format';
import type { DepartmentId } from '../lib/types';
import { KpiStat } from '../components/KpiStat';
import { DriverList } from '../components/DriverList';

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'this-week', label: 'This week' },
  { key: 'this-month', label: 'This month (28d)' },
];

interface Drill {
  type: 'dept' | 'category';
  key: string;
}

export function StoreManagerView() {
  const { entries, dataset, storeId, currentStore } = useAppStore();
  const [rangeKey, setRangeKey] = useState<RangeKey>('this-week');
  const [threshold, setThreshold] = useState(15);
  const [drill, setDrill] = useState<Drill | null>(null);

  const range = makeRange(rangeKey);

  const scoped = useMemo(
    () => filterEntries(entries, { store_id: storeId, range }),
    [entries, storeId, rangeKey] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const total = totalDollars(scoped);
  const byDept = rankByDepartment(scoped);
  const byCat = rankByCategory(scoped);
  const daily = dailyDollars(scoped, range);

  // Forecast accuracy + $ exposure per department over the range.
  const deptStats = DEPARTMENTS.map((d) => {
    const fcDays = filterForecastDays(dataset.forecastDays, { store_id: storeId, department_id: d.id, range });
    const fc = summarizeForecast(fcDays);
    const shrink = byDept.find((g) => g.key === d.id)?.dollars ?? 0;
    const shrinkPct = fc.forecastDollars > 0 ? shrink / fc.forecastDollars : 0;

    // Trailing 4-week baseline (per-equivalent-period) for comparison + alert.
    const trailDays = filterForecastDays(dataset.forecastDays, { store_id: storeId, department_id: d.id, range: makeRange('trailing-4w') });
    const trailFc = summarizeForecast(trailDays);
    const trailShrink = totalDollars(filterEntries(entries, { store_id: storeId, department_id: d.id, range: makeRange('trailing-4w') }));
    const trailShrinkPct = trailFc.forecastDollars > 0 ? trailShrink / trailFc.forecastDollars : 0;
    const periodsInTrailing = rangeKey === 'today' ? 28 : rangeKey === 'this-week' ? 4 : 1;
    const baselinePeriodShrink = trailShrink / periodsInTrailing;

    return {
      dept: d,
      fc,
      shrink,
      shrinkPct,
      trailShrinkPct,
      baselinePeriodShrink,
      deltaVsBaseline: shrink - baselinePeriodShrink,
      breach: trailShrinkPct > 0 && shrinkPct > trailShrinkPct * (1 + threshold / 100),
    };
  });

  const breaches = deptStats.filter((s) => s.breach);
  const avgAccuracy =
    deptStats.reduce((s, d) => s + d.fc.accuracy, 0) / (deptStats.length || 1);

  const deptChartData = byDept.map((g) => ({ department: DEPT_BY_ID[g.key as DepartmentId].short, dollars: Math.round(g.dollars) }));
  const trendData = daily.map((p) => ({ day: p.label, shrink: p.dollars }));

  // Drill-down entries
  const drillEntries = useMemo(() => {
    if (!drill) return [];
    return filterEntries(entries, {
      store_id: storeId,
      range,
      department_id: drill.type === 'dept' ? (drill.key as DepartmentId) : undefined,
      category: drill.type === 'category' ? drill.key : undefined,
    }).sort((a, b) => entryDollars(b) - entryDollars(a));
  }, [drill, entries, storeId, rangeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  function exportCsv() {
    const header = ['timestamp', 'store_id', 'department_id', 'category', 'sku', 'item_name', 'qty', 'unit_cost', 'shrink_dollars', 'notes'];
    const rows = scoped.map((e) => [
      e.timestamp,
      e.store_id,
      e.department_id,
      e.category,
      e.sku,
      `"${e.item_name}"`,
      e.qty,
      e.unit_cost,
      (e.qty * e.unit_cost).toFixed(2),
      e.notes ? `"${e.notes.replace(/"/g, "'")}"` : '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shrinksmart-${storeId}-${rangeKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const topCat = byCat[0];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">Store rollup</h2>
            <Badge variant="secondary">{currentStore.name}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Shrink across all perishable departments · {range.label}</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={rangeKey} onValueChange={(v) => setRangeKey(v as RangeKey)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RANGE_OPTIONS.map((o) => (
                <SelectItem key={o.key} value={o.key}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={exportCsv} className="gap-2">
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>
      </div>

      {/* Threshold alerts */}
      {breaches.length > 0 ? (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>
            {breaches.length} department{breaches.length > 1 ? 's' : ''} over the {threshold}% shrink threshold
          </AlertTitle>
          <AlertDescription>
            {breaches
              .map((b) => `${b.dept.short} (${pct(b.shrinkPct, 1)} vs. ${pct(b.trailShrinkPct, 1)} trailing)`)
              .join(' · ')}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiStat label="Total shrink $" value={money(total)} sub={`${scoped.length} entries · ${range.label}`} tone="destructive" />
        <KpiStat label="Forecast accuracy" value={pct(avgAccuracy)} sub="avg across departments" tone={avgAccuracy > 0.9 ? 'success' : 'warning'} />
        <KpiStat label="Top loss driver" value={topCat ? money(topCat.dollars) : '—'} sub={topCat ? topCat.label : 'no data'} tone="warning" />
        <KpiStat label="Threshold breaches" value={breaches.length} sub={`vs. trailing avg +${threshold}%`} tone={breaches.length ? 'destructive' : 'success'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Shrink $ by department */}
        <Card className="shadow-sm">
          <CardHeader className="pb-1">
            <CardTitle className="text-base">Shrink $ by department</CardTitle>
          </CardHeader>
          <CardContent>
            {deptChartData.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No shrink logged in this period.</p>
            ) : (
              <BarChart
                data={deptChartData}
                xKey="department"
                yKey="dollars"
                height={260}
                colorPalette="categorical"
                showLegend={false}
                valueFormatter={(v) => money(Number(v))}
                onDataClick={(d) => {
                  const dept = DEPARTMENTS.find((x) => x.short === d.name);
                  if (dept) setDrill({ type: 'dept', key: dept.id });
                }}
              />
            )}
            <p className="mt-1 text-xs text-muted-foreground">Tap a bar to drill into that department's entries.</p>
          </CardContent>
        </Card>

        {/* Daily trend */}
        <Card className="shadow-sm">
          <CardHeader className="pb-1">
            <CardTitle className="text-base">Daily shrink $ trend</CardTitle>
          </CardHeader>
          <CardContent>
            {trendData.length <= 1 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Pick a wider range to see the trend.</p>
            ) : (
              <LineChart
                data={trendData}
                xKey="day"
                yKey="shrink"
                height={260}
                showLegend={false}
                valueFormatter={(v) => money(Number(v))}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Ranked drivers storewide */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">What's driving loss (storewide)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <DriverList
              groups={byCat}
              interpretType
              onSelect={(key) => setDrill({ type: 'category', key })}
              selectedKey={drill?.type === 'category' ? drill.key : undefined}
            />
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warning" /> Forecast/planning</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Execution</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-destructive" /> External/loss</span>
            </div>
          </CardContent>
        </Card>

        {/* Department comparison */}
        <Card className="shadow-sm">
          <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base">Department comparison</CardTitle>
            <Select value={String(threshold)} onValueChange={(v) => setThreshold(Number(v))}>
              <SelectTrigger className="h-8 w-32 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 15, 20, 25].map((t) => (
                  <SelectItem key={t} value={String(t)}>
                    Alert at +{t}%
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {deptStats.map((s) => {
                const worse = s.deltaVsBaseline > 0;
                return (
                  <li key={s.dept.id} className="flex items-center justify-between gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => setDrill({ type: 'dept', key: s.dept.id })}
                      className="min-w-0 text-left"
                    >
                      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                        {s.dept.short}
                        {s.breach ? <AlertTriangle className="h-3.5 w-3.5 text-destructive" /> : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {money(s.shrink)} · {pct(s.shrinkPct, 1)} of forecast $ · {pct(s.fc.accuracy)} acc.
                      </p>
                    </button>
                    <span className={`flex shrink-0 items-center gap-1 text-sm font-medium ${worse ? 'text-destructive' : 'text-success'}`}>
                      {worse ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                      {signedMoney(s.deltaVsBaseline)}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Δ vs. trailing 4-week average for the same period length.</p>
          </CardContent>
        </Card>
      </div>

      {/* Drill-down */}
      {drill ? (
        <Card className="shadow-sm">
          <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base">
              Entries ·{' '}
              {drill.type === 'dept' ? DEPT_BY_ID[drill.key as DepartmentId].name : categoryLabel(drill.key)}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setDrill(null)}>
              Clear
            </Button>
          </CardHeader>
          <CardContent>
            {drillEntries.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No entries for this selection.</p>
            ) : (
              <ul className="divide-y">
                {drillEntries.slice(0, 40).map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{e.item_name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {DEPT_BY_ID[e.department_id].short} · {categoryLabel(e.category)} · {num(e.qty)} ×{' '}
                        {money(e.unit_cost, { cents: true })} ·{' '}
                        {new Date(e.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {e.notes ? ` · ${e.notes}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-destructive">
                      {money(entryDollars(e), { cents: true })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
