import { useMemo } from 'react';
import { Link } from 'react-router';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LineChart,
} from '@databricks/appkit-ui/react';
import { AlertTriangle, Repeat, SlidersHorizontal, TicketPercent, Truck } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ActionCenter } from '../components/ActionCenter';
import { DEPT_BY_ID } from '../lib/departments';
import {
  lastNWeeks,
  markdownByDepartment,
  markdownBySupplier,
  markdownItemTrends,
  markdownWeeklyTrend,
} from '../lib/rollup';
import { money, num } from '../lib/format';
import type { DepartmentId } from '../lib/types';

const WEEKS = 6;

export function MarkdownTrends() {
  const { markdownEvents, storeId, currentStore, agenticAlerts, resolveAlert } = useAppStore();
  const chronicAlerts = agenticAlerts.filter((a) => a.domain === 'chronic' && a.store_id === storeId);

  const scoped = useMemo(() => {
    const weeks = lastNWeeks(WEEKS);
    const start = weeks[0].start.getTime();
    const end = weeks[weeks.length - 1].end.getTime();
    return markdownEvents.filter((e) => {
      if (e.store_id !== storeId) return false;
      const t = new Date(e.timestamp).getTime();
      return t >= start && t <= end;
    });
  }, [markdownEvents, storeId]);

  const trends = useMemo(() => markdownItemTrends(scoped, WEEKS), [scoped]);
  const bySupplier = useMemo(() => markdownBySupplier(scoped), [scoped]);
  const byDept = useMemo(() => markdownByDepartment(scoped), [scoped]);
  const weekly = useMemo(() => markdownWeeklyTrend(scoped, WEEKS), [scoped]);

  const total = scoped.reduce((s, e) => s + e.cost_value, 0);
  const chronic = trends.filter((t) => t.chronic);
  const topChronic = chronic[0];
  const maxWeeks = WEEKS;

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <Repeat className="h-6 w-6 text-primary" /> Markdown Trends
          </h2>
          <p className="text-sm text-muted-foreground">
            What keeps getting marked down to clear before it expires — {currentStore.name}, last {WEEKS} weeks. Switch stores from the header.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/suppliers"><Button variant="outline" className="gap-2"><Truck className="h-4 w-4" /> Suppliers</Button></Link>
          <Link to="/settings"><Button variant="outline" className="gap-2"><SlidersHorizontal className="h-4 w-4" /> Markdown settings</Button></Link>
        </div>
      </div>

      {chronicAlerts.length > 0 ? <ActionCenter alerts={chronicAlerts} onResolve={resolveAlert} /> : null}

      {topChronic ? (
        <div className="flex items-start gap-2.5 rounded-xl border-2 border-warning bg-warning/10 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          <p className="text-sm text-foreground">
            <span className="font-semibold">{topChronic.item_name}{topChronic.brand_name ? ` (${topChronic.brand_name})` : ''}</span> has been marked down in{' '}
            <span className="font-semibold">{topChronic.weeksActive} of the last {WEEKS} weeks</span> — {money(topChronic.dollars)} of product in {DEPT_BY_ID[topChronic.department_id].short}. A chronic, recurring markdown like this is worth a strategic fix: lower the standing order / par, or revisit the supplier &amp; code dates — not just a daily discount.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="shadow-sm"><CardContent className="p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Marked down · {WEEKS}wk</p><p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{money(total)}</p><p className="text-xs text-muted-foreground">{scoped.length} markdowns</p></CardContent></Card>
        <Card className="shadow-sm"><CardContent className="p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Distinct items</p><p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{trends.length}</p><p className="text-xs text-muted-foreground">getting marked down</p></CardContent></Card>
        <Card className="shadow-sm"><CardContent className="p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Chronic items</p><p className="mt-1 text-2xl font-bold tabular-nums text-warning">{chronic.length}</p><p className="text-xs text-muted-foreground">≥ {Math.ceil(WEEKS * 0.67)} of {WEEKS} weeks</p></CardContent></Card>
        <Card className="shadow-sm"><CardContent className="p-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Top category</p><p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{byDept[0] ? DEPT_BY_ID[byDept[0].key as DepartmentId].short : '—'}</p><p className="text-xs text-muted-foreground">{byDept[0] ? money(byDept[0].dollars) : ''}</p></CardContent></Card>
      </div>

      {/* Most-marked-down items with recurrence */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base"><TicketPercent className="h-4 w-4 text-primary" /> Most-marked-down items</CardTitle>
          <p className="text-xs text-muted-foreground">Ranked by how many of the last {WEEKS} weeks they were marked down — recurrence is the strategic signal, not a single bad day.</p>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {trends.slice(0, 12).map((t) => (
              <li key={t.key} className="py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {t.item_name}
                      {t.brand_name ? <span className="font-normal text-muted-foreground"> · {t.brand_name}</span> : null}
                      {t.chronic ? <Badge variant="destructive" className="ml-2 align-middle">chronic</Badge> : null}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {DEPT_BY_ID[t.department_id].short} · {t.reason} · {t.count} markdowns · {num(t.qty)} units
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold tabular-nums text-foreground">{money(t.dollars)}</p>
                    <p className="text-[11px] text-muted-foreground">{t.weeksActive} of {WEEKS} wks</p>
                  </div>
                </div>
                {/* recurrence dots */}
                <div className="mt-1.5 flex gap-1">
                  {Array.from({ length: maxWeeks }).map((_, i) => (
                    <span key={i} className={`h-1.5 flex-1 rounded-full ${i < t.weeksActive ? (t.chronic ? 'bg-destructive' : 'bg-primary') : 'bg-muted'}`} />
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* By brand / supplier */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-base">Marked down by brand / supplier</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {bySupplier.map((g) => {
                const max = Math.max(...bySupplier.map((x) => x.dollars), 1);
                return (
                  <li key={g.key}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium text-foreground">{g.label}{g.type ? <span className="font-normal text-muted-foreground"> · {g.type}</span> : null}</span>
                      <span className="tabular-nums text-foreground">{money(g.dollars)}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${(g.dollars / max) * 100}%` }} />
                    </div>
                    <p className="text-[11px] text-muted-foreground">{g.count} markdowns</p>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        {/* By category + 6-week trend */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-base">By category &amp; {WEEKS}-week trend</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-1.5">
              {byDept.map((g) => {
                const max = Math.max(...byDept.map((x) => x.dollars), 1);
                return (
                  <li key={g.key}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium text-foreground">{DEPT_BY_ID[g.key as DepartmentId].short}</span>
                      <span className="tabular-nums text-foreground">{money(g.dollars)}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-warning" style={{ width: `${(g.dollars / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <LineChart data={weekly} xKey="week" yKey="markdown" height={180} showLegend={false} valueFormatter={(v) => money(Number(v))} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
