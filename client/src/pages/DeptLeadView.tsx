import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import {
  Badge,
  BarChart,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  EmptyDescription,
  EmptyTitle,
  LineChart,
} from '@databricks/appkit-ui/react';
import { ClipboardList, ListChecks, Inbox, TicketPercent, TriangleAlert, CalendarClock, SlidersHorizontal, Plus, Check, TrendingDown, TrendingUp, LineChart as LineChartIcon } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ActionCenter } from '../components/ActionCenter';
import { DEPT_BY_ID, categoryLabel } from '../lib/departments';
import { PRODUCTS, SCHEDULES, YIELD_TRACKS } from '../lib/catalog';
import { fmtClock } from '../lib/clock';
import { buildPrepPlan } from '../lib/prep';
import { buildPaceAlerts } from '../lib/pace';
import { recommendAll } from '../lib/markdown';
import { resolveTiers } from '../lib/markdownConfig';
import { categorizedSplit, dailyDollars, dollarsInRange, entryDollars, filterEntries, isCategorized, lastNWeeks, makeRange, totalDollars } from '../lib/rollup';
import { money, num, pct, signedMoney } from '../lib/format';
import type { DepartmentId, ShrinkEntry } from '../lib/types';
import { PrepChecklist } from '../components/PrepChecklist';
import { PaceAlertCard } from '../components/PaceAlertCard';
import { MarkdownCard } from '../components/MarkdownCard';
import { AddContextSheet } from '../components/AddContextSheet';
import { CalculatedTag } from '../components/CalculatedTag';

export function DeptLeadView() {
  const { deptId } = useParams();
  const { shrinkEntries, storeId, currentStore, markdownItemsForStore, markdownConfig, agenticAlerts, resolveAlert } = useAppStore();
  const [contextEntry, setContextEntry] = useState<ShrinkEntry | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const dept = deptId ? DEPT_BY_ID[deptId as DepartmentId] : undefined;

  const products = useMemo(() => (dept ? PRODUCTS.filter((p) => p.department_id === dept.id) : []), [dept]);
  const prepPlan = useMemo(() => (dept ? buildPrepPlan(dept.id) : []), [dept]);
  const paceAlerts = useMemo(() => (dept ? buildPaceAlerts(dept.id) : []), [dept]);
  const markdownRecs = useMemo(
    () => (dept ? recommendAll(markdownItemsForStore(dept.id), (it) => resolveTiers(it, markdownConfig)) : []),
    [dept, markdownItemsForStore, markdownConfig]
  );
  const todayShrink = useMemo(
    () => (dept ? filterEntries(shrinkEntries, { store_id: storeId, department_id: dept.id, range: makeRange('today') }) : []),
    [shrinkEntries, storeId, dept]
  );

  // How this lead's department shrink is tracking: last 7 days + last 6 weeks.
  const trend = useMemo(() => {
    if (!dept) return { seven: [], weekly: [], sevenTotal: 0, sevenDelta: 0, weekDelta: 0 };
    const deptEntries = filterEntries(shrinkEntries, { store_id: storeId, department_id: dept.id });
    const week = makeRange('this-week');
    const seven = dailyDollars(filterEntries(deptEntries, { range: week }), week).map((p) => ({
      day: new Date(p.date).toLocaleDateString('en-US', { weekday: 'short' }),
      shrink: p.dollars,
    }));
    const sevenTotal = totalDollars(filterEntries(deptEntries, { range: week }));
    const priorSeven = totalDollars(filterEntries(deptEntries, { range: makeRange('last-week') }));
    const weeks = lastNWeeks(6);
    const weekly = weeks.map((w) => ({ week: w.label, shrink: Math.round(dollarsInRange(deptEntries, w.start, w.end)) }));
    const weekDelta = weekly.length >= 2 ? weekly[weekly.length - 1].shrink - weekly[weekly.length - 2].shrink : 0;
    return { seven, weekly, sevenTotal, sevenDelta: sevenTotal - priorSeven, weekDelta };
  }, [shrinkEntries, storeId, dept]);

  if (!dept) return <Navigate to="/" replace />;

  function openContext(entry: ShrinkEntry) {
    setContextEntry(entry);
    setSheetOpen(true);
  }

  const forecast = products.reduce((s, p) => s + p.dayparts.reduce((a, d) => a + d.forecasted_qty, 0), 0);
  const sold = products.reduce((s, p) => s + p.dayparts.reduce((a, d) => a + d.sold_qty, 0), 0);
  const lost = totalDollars(todayShrink);
  const split = categorizedSplit(todayShrink);
  const needsReview = [...todayShrink].filter((e) => !isCategorized(e)).sort((a, b) => entryDollars(b) - entryDollars(a));
  const schedule = SCHEDULES.filter((s) => s.department_id === (dept.id as 'meat' | 'seafood' | 'produce'));
  const yields = YIELD_TRACKS.filter((y) => y.department_id === dept.id);
  const deptAlerts = agenticAlerts.filter((a) => ['markdown', 'pace'].includes(a.domain) && a.department_id === dept.id && a.store_id === storeId);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">{dept.name}</h2>
            <Badge variant="secondary">{currentStore.name}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · prep,
            pace, markdowns & auto-detected shrink
          </p>
        </div>
        <Link to={`/settings/${dept.id}`}>
          <Button variant="outline" size="lg" className="h-12 gap-2">
            <SlidersHorizontal className="h-4 w-4" /> Markdown settings
          </Button>
        </Link>
      </div>

      {deptAlerts.length > 0 ? <ActionCenter alerts={deptAlerts} onResolve={resolveAlert} showDomainTag /> : null}

      {/* Plan vs produced vs sold vs lost */}
      {products.length > 0 ? (
        <Card className="shadow-sm">
          <CardContent className="grid grid-cols-2 gap-0 divide-x divide-y p-0 sm:grid-cols-4 sm:divide-y-0">
            {[
              { label: 'Planned', value: num(forecast), sub: 'units today', dot: 'bg-muted-foreground/40' },
              { label: 'Produced', value: num(forecast), sub: 'to plan', dot: 'bg-primary/70' },
              { label: 'Sold so far', value: num(sold), sub: `${pct(forecast ? sold / forecast : 0)} of plan`, dot: 'bg-success' },
              { label: 'Lost (shrink)', value: money(lost), sub: 'calculated', dot: 'bg-destructive', calc: true },
            ].map((c) => (
              <div key={c.label} className="p-4">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.label}</p>
                </div>
                <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{c.value}</p>
                {c.calc ? <CalculatedTag className="mt-1" /> : <p className="text-xs text-muted-foreground">{c.sub}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* How this lead's shrink is tracking — last 7 days & last 6 weeks */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <LineChartIcon className="h-4 w-4 text-primary" /> Your shrink trend
            <CalculatedTag className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Last 7 days</p>
                <span className="flex items-center gap-2 text-sm">
                  <span className="font-semibold tabular-nums text-foreground">{money(trend.sevenTotal)}</span>
                  <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${trend.sevenDelta <= 0 ? 'text-success' : 'text-destructive'}`}>
                    {trend.sevenDelta <= 0 ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
                    {signedMoney(trend.sevenDelta)} vs. prior 7d
                  </span>
                </span>
              </div>
              <BarChart data={trend.seven} xKey="day" yKey="shrink" height={180} showLegend={false} colorPalette="categorical" valueFormatter={(v) => money(Number(v))} />
            </div>
            <div>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Last 6 weeks</p>
                <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${trend.weekDelta <= 0 ? 'text-success' : 'text-destructive'}`}>
                  {trend.weekDelta <= 0 ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
                  {trend.weekDelta <= 0 ? 'down' : 'up'} {money(Math.abs(trend.weekDelta))} vs. prior week
                </span>
              </div>
              <LineChart data={trend.weekly} xKey="week" yKey="shrink" height={180} showLegend={false} valueFormatter={(v) => money(Number(v))} />
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Calculated shrink $ for {dept.name}. Lower is better.</p>
        </CardContent>
      </Card>

      {/* Needs Review — auto-detected, already-quantified shrink awaiting context */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <Inbox className="h-4 w-4 text-primary" /> Needs review
            {needsReview.length > 0 ? <Badge variant="secondary">{needsReview.length}</Badge> : null}
            <CalculatedTag className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-sm text-muted-foreground">
            Shrink detected automatically from POS + inventory. Add a reason so the team can act — it's counted either
            way.
          </p>
          {needsReview.length === 0 ? (
            <Empty>
              <EmptyTitle>All caught up</EmptyTitle>
              <EmptyDescription>Every detected shrink event today has context. Uncategorized items would appear here.</EmptyDescription>
            </Empty>
          ) : (
            <ul className="space-y-2">
              {needsReview.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 rounded-lg border border-dashed p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{e.item_name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {num(e.produced_qty ?? e.received_qty)} in − {num(e.sold_qty)} sold − {num(e.on_hand_qty)} on hand ={' '}
                      <span className="font-semibold text-destructive">
                        {num(e.calculated_shrink_qty)} units · {money(entryDollars(e), { cents: true })}
                      </span>
                    </p>
                  </div>
                  <Button size="sm" className="h-9 shrink-0 gap-1" onClick={() => openContext(e)}>
                    <Plus className="h-4 w-4" /> Add context
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Markdown recommendations */}
      {markdownRecs.length > 0 ? (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <TicketPercent className="h-4 w-4 text-primary" /> Markdown recommendations
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {markdownRecs.map((r) => (
              <MarkdownCard key={r.item.id} rec={r} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Prescriptive pace / yield alerts */}
      {paceAlerts.length > 0 ? (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <TriangleAlert className="h-4 w-4 text-warning" /> Pace & execution alerts
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {paceAlerts.map((a) => (
              <PaceAlertCard key={a.id} alert={a} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Ingredient-level prep plan (Deli / Bakery) */}
      {prepPlan.length > 0 ? (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <ListChecks className="h-4 w-4 text-primary" /> Ingredient-level prep plan
          </h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {prepPlan.map((plan) => (
              <PrepChecklist key={plan.window.key} plan={plan} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Cut / replenishment schedule (Meat / Seafood / Produce) */}
      {schedule.length > 0 ? (
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4" /> Cut &amp; replenishment schedule
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {schedule.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-foreground">{t.label}</p>
                    <p className="text-xs text-muted-foreground">{t.detail}</p>
                  </div>
                  <Badge variant="secondary" className="shrink-0">by {fmtClock(t.readyByHour)}</Badge>
                </li>
              ))}
            </ul>
            {yields.length > 0 ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {yields.map((y) => {
                  const ok = y.actual_pct >= y.target_pct;
                  return (
                    <div key={y.item} className="rounded-lg border p-3">
                      <p className="text-sm font-medium text-foreground">{y.item} yield</p>
                      <p className={`text-xl font-bold tabular-nums ${ok ? 'text-success' : 'text-destructive'}`}>
                        {pct(y.actual_pct)} <span className="text-sm font-normal text-muted-foreground">/ {pct(y.target_pct)} target</span>
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Full calculated shrink ledger for today */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4" /> Shrink ledger — today
            <CalculatedTag className="ml-auto" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-sm text-muted-foreground">
            {money(lost)} total · {pct(split.pctCategorized)} categorized · {split.countUncategorized} uncategorized still
            counted in full.
          </p>
          {todayShrink.length === 0 ? (
            <Empty>
              <EmptyTitle>No shrink detected today</EmptyTitle>
              <EmptyDescription>Calculated events will appear here as POS + inventory data comes in.</EmptyDescription>
            </Empty>
          ) : (
            <ul className="divide-y">
              {[...todayShrink]
                .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))
                .map((e) => {
                  const categorized = isCategorized(e);
                  return (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => openContext(e)}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-accent/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">{e.item_name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {categorized ? (
                              <span className="inline-flex items-center gap-1 text-success"><Check className="h-3 w-3" /> {categoryLabel(e.shrink_category!)}</span>
                            ) : (
                              <span className="text-warning">Uncategorized — tap to add context</span>
                            )}
                            {' · '}
                            {new Date(e.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-destructive">
                          {money(entryDollars(e), { cents: true })}
                        </span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          )}
        </CardContent>
      </Card>

      <AddContextSheet open={sheetOpen} onOpenChange={setSheetOpen} entry={contextEntry} departmentId={dept.id} />
    </div>
  );
}
