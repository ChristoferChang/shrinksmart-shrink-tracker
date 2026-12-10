import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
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
import { ChevronRight, TrendingDown, TrendingUp, Truck } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { DEPT_BY_ID } from '../lib/departments';
import {
  dollarsInRange,
  filterEntries,
  lastNWeeks,
  makeRange,
  rankByCategory,
  rankByDepartment,
  totalDollars,
  type RangeKey,
} from '../lib/rollup';
import { money } from '../lib/format';
import type { DepartmentId } from '../lib/types';
import { CalculatedTag } from '../components/CalculatedTag';

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'this-week', label: 'This week' },
  { key: 'this-month', label: 'This month (28d)' },
];

const shortName = (name: string) => name.replace(/^Store #/, '#');

export function DistrictView() {
  const { shrinkEntries, stores } = useAppStore();
  const [rangeKey, setRangeKey] = useState<RangeKey>('this-week');
  const range = makeRange(rangeKey);

  const perStore = useMemo(
    () =>
      stores.map((store) => {
        const scoped = filterEntries(shrinkEntries, { store_id: store.id, range });
        return {
          store,
          total: totalDollars(scoped),
          topCat: rankByCategory(scoped)[0],
          topDept: rankByDepartment(scoped)[0],
          entries: scoped.length,
        };
      }),
    [shrinkEntries, stores, rangeKey] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // 6-week trend, one line per store (always 6 weeks regardless of range).
  const trend = useMemo(() => {
    const weeks = lastNWeeks(6);
    const byStore = stores.map((s) => ({ store: s, entries: filterEntries(shrinkEntries, { store_id: s.id }) }));
    return weeks.map((w) => {
      const row: Record<string, string | number> = { week: w.label };
      for (const { store, entries } of byStore) row[shortName(store.name)] = Math.round(dollarsInRange(entries, w.start, w.end));
      return row;
    });
  }, [shrinkEntries, stores]);
  const trendDelta = useMemo(() => {
    if (trend.length < 2) return 0;
    const sum = (r: Record<string, string | number>) => stores.reduce((a, s) => a + (Number(r[shortName(s.name)]) || 0), 0);
    return sum(trend[trend.length - 1]) - sum(trend[trend.length - 2]);
  }, [trend, stores]);

  const ranked = [...perStore].sort((a, b) => b.total - a.total);
  const worst = ranked[0]?.total ?? 1;
  const chartData = perStore.map((s) => ({ store: shortName(s.store.name), dollars: Math.round(s.total) }));
  const districtTotal = perStore.reduce((s, x) => s + x.total, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">District rollup</h2>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            {stores.length} stores · {money(districtTotal)} total shrink · {range.label} <CalculatedTag />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/suppliers">
            <Button variant="outline" className="gap-2"><Truck className="h-4 w-4" /> Suppliers</Button>
          </Link>
          <Select value={rangeKey} onValueChange={(v) => setRangeKey(v as RangeKey)}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RANGE_OPTIONS.map((o) => (
                <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 6-week district trend */}
      <Card className="shadow-sm">
        <CardHeader className="pb-1">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            Shrink $ — 6-week trend by store
            <span className={`inline-flex items-center gap-1 text-xs font-medium ${trendDelta <= 0 ? 'text-success' : 'text-destructive'}`}>
              {trendDelta <= 0 ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
              {trendDelta <= 0 ? 'down' : 'up'} {money(Math.abs(trendDelta))} vs. prior week
            </span>
            <CalculatedTag className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <LineChart
            data={trend}
            xKey="week"
            yKey={stores.map((s) => shortName(s.name))}
            height={260}
            showLegend
            colorPalette="categorical"
            valueFormatter={(v) => money(Number(v))}
          />
          <p className="mt-1 text-xs text-muted-foreground">Weekly total shrink $ per store over the last 6 weeks. Lower is better.</p>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-1"><CardTitle className="flex items-center justify-between gap-2 text-base">Shrink $ by store · {range.label} <CalculatedTag /></CardTitle></CardHeader>
        <CardContent>
          <BarChart data={chartData} xKey="store" yKey="dollars" height={240} showLegend={false} colorPalette="categorical" valueFormatter={(v) => money(Number(v))} />
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Shrink by store — highest to lowest</CardTitle>
          <p className="text-xs text-muted-foreground">Most loss at the top. Tap a store to drill in.</p>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {ranked.map((s, i) => (
              <li key={s.store.id}>
                <Link to={`/district/${s.store.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-accent/30">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {s.store.name} <span className="font-normal text-muted-foreground">· {s.store.city}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {s.entries} events · top: {s.topDept ? DEPT_BY_ID[s.topDept.key as DepartmentId].short : '—'}
                        {s.topCat ? ` / ${s.topCat.label}` : ''}
                      </p>
                      <div className="mt-1 h-1.5 w-full max-w-56 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-destructive" style={{ width: `${(s.total / worst) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-right">
                    <div>
                      <p className="text-sm font-bold tabular-nums text-destructive">{money(s.total)}</p>
                      <Badge variant={i === 0 ? 'destructive' : 'secondary'}>{i === 0 ? 'most shrink' : range.label}</Badge>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
