import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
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
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ALL_DEPARTMENTS, DEPT_BY_ID } from '../lib/departments';
import {
  categorizedSplit,
  dollarsInRange,
  filterEntries,
  lastNWeeks,
  makeRange,
  rankByCategory,
  rankByDepartment,
  totalDollars,
  type RangeKey,
} from '../lib/rollup';
import { money, pct } from '../lib/format';
import type { DepartmentId } from '../lib/types';
import { KpiStat } from '../components/KpiStat';
import { DriverList } from '../components/DriverList';
import { CalculatedTag } from '../components/CalculatedTag';

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'this-week', label: 'This week' },
  { key: 'this-month', label: 'This month (28d)' },
];

export function DistrictStoreDetail() {
  const { storeId } = useParams();
  const { shrinkEntries, stores, setStoreId } = useAppStore();
  const [rangeKey, setRangeKey] = useState<RangeKey>('this-week');
  const range = makeRange(rangeKey);

  const store = stores.find((s) => s.id === storeId);

  const scoped = useMemo(
    () => (store ? filterEntries(shrinkEntries, { store_id: store.id, range }) : []),
    [shrinkEntries, store, rangeKey] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const trend = useMemo(() => {
    if (!store) return [];
    const all = filterEntries(shrinkEntries, { store_id: store.id });
    return lastNWeeks(6).map((w) => ({ week: w.label, shrink: Math.round(dollarsInRange(all, w.start, w.end)) }));
  }, [shrinkEntries, store]);

  if (!store) return <Navigate to="/district" replace />;

  const total = totalDollars(scoped);
  const byDept = rankByDepartment(scoped);
  const byCat = rankByCategory(scoped);
  const split = categorizedSplit(scoped);
  const topCat = byCat[0];
  const deptChart = byDept.map((g) => ({ department: DEPT_BY_ID[g.key as DepartmentId].short, dollars: Math.round(g.dollars) }));
  const deptSplits = ALL_DEPARTMENTS.map((d) => ({ dept: d, split: categorizedSplit(scoped.filter((e) => e.department_id === d.id)) }));

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/district" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> District
          </Link>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">{store.name}</h2>
            <Badge variant="secondary">{store.city}</Badge>
          </div>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            Store drill-down · {range.label} <CalculatedTag />
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={rangeKey} onValueChange={(v) => setRangeKey(v as RangeKey)}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RANGE_OPTIONS.map((o) => (
                <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Link to="/manager" onClick={() => setStoreId(store.id)}>
            <Button variant="outline" className="gap-2"><ExternalLink className="h-4 w-4" /> Open full manager view</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiStat label="Total shrink $" value={money(total)} sub={<CalculatedTag />} tone="destructive" />
        <KpiStat label="Top loss driver" value={topCat ? money(topCat.dollars) : '—'} sub={topCat ? topCat.label : 'no data'} tone="warning" />
        <KpiStat label="Shrink categorized" value={pct(split.pctCategorized)} sub={`${money(split.uncategorized)} uncategorized`} tone={split.pctCategorized >= 0.8 ? 'success' : 'warning'} />
        <KpiStat label="Shrink events" value={scoped.length} sub={range.label} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="pb-1"><CardTitle className="flex items-center justify-between gap-2 text-base">Shrink $ by department <CalculatedTag /></CardTitle></CardHeader>
          <CardContent>
            {deptChart.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No shrink in this period.</p>
            ) : (
              <BarChart data={deptChart} xKey="department" yKey="dollars" height={240} showLegend={false} colorPalette="categorical" valueFormatter={(v) => money(Number(v))} />
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-1"><CardTitle className="flex items-center justify-between gap-2 text-base">6-week trend <CalculatedTag /></CardTitle></CardHeader>
          <CardContent>
            <LineChart data={trend} xKey="week" yKey="shrink" height={240} showLegend={false} valueFormatter={(v) => money(Number(v))} />
            <p className="mt-1 text-xs text-muted-foreground">Weekly total shrink $. Lower is better.</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-base">What's driving loss</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <DriverList groups={byCat} interpretType />
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warning" /> Forecast/planning</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Execution</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-destructive" /> External/loss</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-muted-foreground/40" /> Uncategorized</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              Categorized vs. uncategorized
              <Badge variant={split.pctCategorized >= 0.8 ? 'secondary' : 'destructive'}>{pct(split.pctCategorized)}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5">
              {deptSplits.map(({ dept, split: s }) => (
                <li key={dept.id}>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-foreground">{dept.short}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {s.total > 0 ? pct(s.pctCategorized) : '—'}
                      {s.uncategorized > 0 ? <span className="text-warning"> · {money(s.uncategorized)} uncat.</span> : null}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-success" style={{ width: `${(s.total > 0 ? s.pctCategorized : 0) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
