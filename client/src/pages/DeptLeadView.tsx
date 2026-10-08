import { useMemo, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  EmptyDescription,
  EmptyTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@databricks/appkit-ui/react';
import { ClipboardList, Clock, Plus } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { DEPT_BY_ID, WINDOW_LABEL, categoryLabel } from '../lib/departments';
import { DAYPARTS, STORE_OPEN, NOW_HOUR } from '../lib/mockData';
import {
  filterEntries,
  filterForecastDays,
  makeRange,
  paceForItems,
  pctThroughForecast,
  rankByCategory,
  summarizeForecast,
  totalDollars,
} from '../lib/selectors';
import { entryDollars } from '../lib/mockData';
import { hourLabel, money, num, signedPct, pct } from '../lib/format';
import type { DepartmentId, TodayForecastItem } from '../lib/types';
import { PlanStrip } from '../components/PlanStrip';
import { PaceTracker } from '../components/PaceTracker';
import { ShrinkLogSheet } from '../components/ShrinkLogSheet';

export function DeptLeadView() {
  const { deptId } = useParams();
  const { entries, dataset, storeId, todayForStore, currentStore } = useAppStore();
  const [logOpen, setLogOpen] = useState(false);

  const dept = deptId ? DEPT_BY_ID[deptId as DepartmentId] : undefined;
  const todayItems = useMemo(
    () => (dept ? todayForStore(dept.id) : []),
    [dept, todayForStore]
  );

  const todayShrink = useMemo(() => {
    if (!dept) return [];
    return filterEntries(entries, { store_id: storeId, department_id: dept.id, range: makeRange('today') });
  }, [entries, storeId, dept]);

  if (!dept) return <Navigate to="/" replace />;

  const pace = paceForItems(todayItems);
  const pctThrough = pctThroughForecast(todayItems);
  const unit = todayItems[0]?.unit ?? 'units';
  const lostToday = totalDollars(todayShrink);

  // Rolling comparison: today's forecast vs same weekday last week vs trailing avg.
  const sameDayLastWeek = filterForecastDays(dataset.forecastDays, {
    store_id: storeId,
    department_id: dept.id,
    range: (() => {
      const r = makeRange('today');
      const start = new Date(r.start);
      start.setDate(start.getDate() - 7);
      const end = new Date(start);
      end.setHours(23, 59, 59, 999);
      return { ...r, start, end, label: 'LW' };
    })(),
  });
  const trailing = summarizeForecast(filterForecastDays(dataset.forecastDays, { store_id: storeId, department_id: dept.id, range: makeRange('trailing-4w') }));
  const trailingDailySold = trailing.soldUnits / 28;
  const lwSold = sameDayLastWeek.reduce((s, d) => s + d.sold_units, 0);

  const topCat = rankByCategory(todayShrink)[0];

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">{dept.name}</h2>
            <Badge variant="secondary">{currentStore.name}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · forecast &
            shrink, side by side
          </p>
        </div>
        <Button size="lg" className="h-12 gap-2" onClick={() => setLogOpen(true)}>
          <Plus className="h-5 w-5" /> Log shrink
        </Button>
      </div>

      {/* Connective strip: plan vs produced vs sold vs lost */}
      <PlanStrip forecast={pace.forecast} produced={pace.produced} sold={pace.soldSoFar} lostDollars={lostToday} unit={unit} />

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <PaceTracker
          pctThrough={pctThrough}
          pace={pace.pace}
          soldSoFar={pace.soldSoFar}
          expectedByNow={pace.expectedByNow}
          unit={unit}
        />

        {/* Rolling comparison */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Rolling comparison</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Today forecast</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{num(pace.forecast)}</p>
              <p className="text-xs text-muted-foreground">{unit}</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Last wk, same day</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{num(lwSold)}</p>
              <p className={`text-xs ${pace.forecast >= lwSold ? 'text-success' : 'text-destructive'}`}>
                {lwSold > 0 ? signedPct(pace.forecast / lwSold - 1) : '—'}
              </p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Trailing avg/day</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{num(trailingDailySold)}</p>
              <p className={`text-xs ${pace.forecast >= trailingDailySold ? 'text-success' : 'text-destructive'}`}>
                {trailingDailySold > 0 ? signedPct(pace.forecast / trailingDailySold - 1) : '—'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Forecast detail — department-specific layout */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4" />
            {dept.id === 'deli' ? 'Hour-by-hour forecast by item' : `Forecast by ${WINDOW_LABEL[dept.id].toLowerCase()}`}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dept.id === 'deli' ? <DeliGrid items={todayItems} /> : <WindowList items={todayItems} deptId={dept.id} />}
        </CardContent>
      </Card>

      {/* End-of-day reconciliation (projected at this checkpoint) */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">End-of-day reconciliation (projected)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ReconCell label="Forecast" value={num(pace.forecast)} sub={unit} />
            <ReconCell label="Produced" value={num(pace.produced)} sub={unit} />
            <ReconCell label="Sold so far" value={num(pace.soldSoFar)} sub={`${pct(pctThrough)} of plan`} />
            <ReconCell label="Shrink today" value={money(lostToday)} sub={`${todayShrink.length} entries`} tone />
          </div>
          <p className="text-sm text-muted-foreground">
            {topCat ? (
              <>
                Largest gap attributed to <span className="font-medium text-foreground">{topCat.label}</span> (
                {money(topCat.dollars)} today).
              </>
            ) : (
              'No shrink logged yet today — reconcile against produced vs. sold as the shift closes.'
            )}
          </p>
        </CardContent>
      </Card>

      {/* Today's logged entries */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4" /> Today's logged shrink
          </CardTitle>
        </CardHeader>
        <CardContent>
          {todayShrink.length === 0 ? (
            <Empty>
              <EmptyTitle>Nothing logged yet</EmptyTitle>
              <EmptyDescription>Tap “Log shrink” to record a loss — it takes seconds.</EmptyDescription>
            </Empty>
          ) : (
            <ul className="divide-y">
              {[...todayShrink]
                .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))
                .map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{e.item_name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {categoryLabel(e.category)} · {num(e.qty)} × {money(e.unit_cost, { cents: true })} ·{' '}
                        {new Date(e.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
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

      <ShrinkLogSheet open={logOpen} onOpenChange={setLogOpen} departmentId={dept.id} />
    </div>
  );
}

function ReconCell({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: boolean }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 text-lg font-bold tabular-nums ${tone ? 'text-destructive' : 'text-foreground'}`}>{value}</p>
      {sub ? <p className="text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
}

// Deli hour-by-hour grid grouped into dayparts.
function DeliGrid({ items }: { items: TodayForecastItem[] }) {
  const daypartForecast = (it: TodayForecastItem, hours: number[]) =>
    hours.reduce((s, h) => s + (it.hourly?.[h - STORE_OPEN] ?? 0), 0);

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-40">Item</TableHead>
            {DAYPARTS.map((dp) => (
              <TableHead key={dp.key} className="text-right">
                <div>{dp.label}</div>
                <div className="text-[11px] font-normal text-muted-foreground">
                  {hourLabel(dp.hours[0])}–{hourLabel(dp.hours[dp.hours.length - 1] + 1)}
                </div>
              </TableHead>
            ))}
            <TableHead className="text-right">Day total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((it) => (
            <TableRow key={it.sku}>
              <TableCell className="font-medium">{it.item_name}</TableCell>
              {DAYPARTS.map((dp) => {
                const v = daypartForecast(it, dp.hours);
                const isNow = dp.hours.includes(NOW_HOUR);
                return (
                  <TableCell key={dp.key} className={`text-right tabular-nums ${isNow ? 'font-semibold text-primary' : ''}`}>
                    {num(v)}
                  </TableCell>
                );
              })}
              <TableCell className="text-right font-semibold tabular-nums">{num(it.forecast_qty)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-2 text-xs text-muted-foreground">
        Highlighted column = current daypart. Pre-prep to the curve, not a flat daily number.
      </p>
    </div>
  );
}

// Non-deli: forecast grouped by bake/cut window with per-item pacing bars.
function WindowList({ items, deptId }: { items: TodayForecastItem[]; deptId: DepartmentId }) {
  const groups = new Map<string, TodayForecastItem[]>();
  for (const it of items) {
    const arr = groups.get(it.window) ?? [];
    arr.push(it);
    groups.set(it.window, arr);
  }
  return (
    <div className="space-y-4">
      {[...groups.entries()].map(([win, list]) => (
        <div key={win}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{win}</p>
          <div className="space-y-2">
            {list.map((it) => {
              const sellThrough = it.forecast_qty > 0 ? it.sold_so_far / it.forecast_qty : 0;
              return (
                <div key={it.sku} className="rounded-lg border p-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-foreground">{it.item_name}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {num(it.sold_so_far)}/{num(it.forecast_qty)} {it.unit}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-success" style={{ width: `${Math.min(100, sellThrough * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        {deptId === 'bakery'
          ? 'Bake to the batch window; flag evening markdown candidates early.'
          : 'Cut to the schedule; case-ready items staged for the AM rush.'}
      </p>
    </div>
  );
}
