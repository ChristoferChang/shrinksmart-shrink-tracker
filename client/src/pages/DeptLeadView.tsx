import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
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
} from '@databricks/appkit-ui/react';
import { ClipboardList, ListChecks, Plus, TicketPercent, TriangleAlert, CalendarClock, SlidersHorizontal } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { DEPT_BY_ID, categoryLabel } from '../lib/departments';
import { PRODUCTS, SCHEDULES, YIELD_TRACKS } from '../lib/catalog';
import { fmtClock } from '../lib/clock';
import { buildPrepPlan } from '../lib/prep';
import { buildPaceAlerts } from '../lib/pace';
import { recommendAll } from '../lib/markdown';
import { resolveTiers } from '../lib/markdownConfig';
import { entryDollars, filterEntries, makeRange, rankByCategory, totalDollars } from '../lib/rollup';
import { money, num, pct } from '../lib/format';
import type { DepartmentId } from '../lib/types';
import { PrepChecklist } from '../components/PrepChecklist';
import { PaceAlertCard } from '../components/PaceAlertCard';
import { MarkdownCard } from '../components/MarkdownCard';
import { ShrinkLogSheet } from '../components/ShrinkLogSheet';

export function DeptLeadView() {
  const { deptId } = useParams();
  const { shrinkEntries, storeId, currentStore, markdownItemsForStore, markdownConfig } = useAppStore();
  const [logOpen, setLogOpen] = useState(false);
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

  if (!dept) return <Navigate to="/" replace />;

  // Plan vs produced vs sold vs lost (BOM departments have unit-level data)
  const forecast = products.reduce((s, p) => s + p.dayparts.reduce((a, d) => a + d.forecasted_qty, 0), 0);
  const sold = products.reduce((s, p) => s + p.dayparts.reduce((a, d) => a + d.sold_qty, 0), 0);
  const lost = totalDollars(todayShrink);
  const topCat = rankByCategory(todayShrink)[0];
  const schedule = SCHEDULES.filter((s) => s.department_id === (dept.id as 'meat' | 'seafood' | 'produce'));
  const yields = YIELD_TRACKS.filter((y) => y.department_id === dept.id);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">{dept.name}</h2>
            <Badge variant="secondary">{currentStore.name}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · prep plan,
            pace & markdowns
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/settings/${dept.id}`}>
            <Button variant="outline" size="lg" className="h-12 gap-2">
              <SlidersHorizontal className="h-4 w-4" /> Markdown settings
            </Button>
          </Link>
          <Button size="lg" className="h-12 gap-2" onClick={() => setLogOpen(true)}>
            <Plus className="h-5 w-5" /> Log shrink
          </Button>
        </div>
      </div>

      {/* Plan vs produced vs sold vs lost */}
      {products.length > 0 ? (
        <Card className="shadow-sm">
          <CardContent className="grid grid-cols-2 gap-0 divide-x divide-y p-0 sm:grid-cols-4 sm:divide-y-0">
            {[
              { label: 'Planned', value: num(forecast), sub: 'units today', dot: 'bg-muted-foreground/40' },
              { label: 'Produced', value: num(forecast), sub: 'to plan', dot: 'bg-primary/70' },
              { label: 'Sold so far', value: num(sold), sub: `${pct(forecast ? sold / forecast : 0)} of plan`, dot: 'bg-success' },
              { label: 'Lost', value: money(lost), sub: `${todayShrink.length} entries`, dot: 'bg-destructive' },
            ].map((c) => (
              <div key={c.label} className="p-4">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.label}</p>
                </div>
                <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{c.value}</p>
                <p className="text-xs text-muted-foreground">{c.sub}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Markdown recommendations — time-critical, surfaced first */}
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
                  <Badge variant="secondary" className="shrink-0">
                    by {fmtClock(t.readyByHour)}
                  </Badge>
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

      {/* End-of-day reconciliation + today's logged shrink */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4" /> Today's logged shrink
          </CardTitle>
        </CardHeader>
        <CardContent>
          {products.length > 0 ? (
            <p className="mb-3 text-sm text-muted-foreground">
              {topCat ? (
                <>Largest driver so far: <span className="font-medium text-foreground">{topCat.label}</span> ({money(topCat.dollars)}).</>
              ) : (
                'No shrink logged yet today — reconcile produced vs. sold as the shift closes.'
              )}
            </p>
          ) : null}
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
                        {categoryLabel(e.shrink_category)} · {num(e.shrink_qty)} × {money(e.unit_cost, { cents: true })} ·{' '}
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
