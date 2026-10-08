import { useMemo, useState } from 'react';
import {
  BarChart,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@databricks/appkit-ui/react';
import { useAppStore } from '../store/AppStore';
import { DEPT_BY_ID } from '../lib/departments';
import {
  filterEntries,
  filterForecastDays,
  makeRange,
  rankByCategory,
  rankByDepartment,
  summarizeForecast,
  totalDollars,
  type RangeKey,
} from '../lib/selectors';
import { money, pct } from '../lib/format';
import type { DepartmentId } from '../lib/types';

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'this-week', label: 'This week' },
  { key: 'this-month', label: 'This month (28d)' },
];

export function DistrictView() {
  const { entries, dataset, setStoreId } = useAppStore();
  const [rangeKey, setRangeKey] = useState<RangeKey>('this-week');
  const range = makeRange(rangeKey);

  const perStore = useMemo(
    () =>
      dataset.stores.map((store) => {
        const scoped = filterEntries(entries, { store_id: store.id, range });
        const fc = summarizeForecast(filterForecastDays(dataset.forecastDays, { store_id: store.id, range }));
        const topCat = rankByCategory(scoped)[0];
        const topDept = rankByDepartment(scoped)[0];
        return {
          store,
          total: totalDollars(scoped),
          accuracy: fc.accuracy,
          shrinkPct: fc.forecastDollars > 0 ? totalDollars(scoped) / fc.forecastDollars : 0,
          topCat,
          topDept,
          entries: scoped.length,
        };
      }),
    [entries, dataset, rangeKey] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const ranked = [...perStore].sort((a, b) => b.total - a.total);
  const chartData = perStore.map((s) => ({ store: s.store.name.replace('Publix ', ''), dollars: Math.round(s.total) }));
  const districtTotal = perStore.reduce((s, x) => s + x.total, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">District rollup</h2>
          <p className="text-sm text-muted-foreground">
            {dataset.stores.length} stores · {money(districtTotal)} total shrink · {range.label}
          </p>
        </div>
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
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-1">
          <CardTitle className="text-base">Shrink $ by store</CardTitle>
        </CardHeader>
        <CardContent>
          <BarChart data={chartData} xKey="store" yKey="dollars" height={240} showLegend={false} colorPalette="categorical" valueFormatter={(v) => money(Number(v))} />
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Store leaderboard</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {ranked.map((s, i) => (
              <li key={s.store.id} className="flex items-center justify-between gap-3 py-3">
                <button type="button" className="flex min-w-0 items-center gap-3 text-left" onClick={() => setStoreId(s.store.id)}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {s.store.name} <span className="font-normal text-muted-foreground">· {s.store.city}</span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {pct(s.accuracy)} forecast acc. · top: {s.topDept ? DEPT_BY_ID[s.topDept.key as DepartmentId].short : '—'}
                      {s.topCat ? ` / ${s.topCat.label}` : ''}
                    </p>
                  </div>
                </button>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums text-destructive">{money(s.total)}</p>
                  <Badge variant={s.shrinkPct > 0.03 ? 'destructive' : 'secondary'}>{pct(s.shrinkPct, 1)} of fcst $</Badge>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Tap a store to switch the active store for Manager / Lead views.</p>
        </CardContent>
      </Card>
    </div>
  );
}
