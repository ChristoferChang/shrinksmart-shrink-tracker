import { useMemo, useState } from 'react';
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
import { Check, Download, TicketPercent, TrendingDown, TrendingUp, Truck } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ActionCenter } from '../components/ActionCenter';
import { ALL_DEPARTMENTS, DEPT_BY_ID, categoryLabel } from '../lib/departments';
import { Link } from 'react-router';
import { fmtClockShort } from '../lib/clock';
import { recommendAll } from '../lib/markdown';
import { resolveTiers } from '../lib/markdownConfig';
import {
  categorizedSplit,
  dailyDollars,
  entryDollars,
  filterEntries,
  makeRange,
  rankByCategory,
  rankByDepartment,
  splitByLead,
  totalDollars,
  type RangeKey,
} from '../lib/rollup';
import { money, num, pct, signedMoney } from '../lib/format';
import type { DepartmentId } from '../lib/types';
import { KpiStat } from '../components/KpiStat';
import { DriverList } from '../components/DriverList';
import { CalculatedTag } from '../components/CalculatedTag';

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
  const { shrinkEntries, storeId, currentStore, markdownItemsForStore, markdownTakenFor, markdownConfig, agenticAlerts, resolveAlert } = useAppStore();
  const triageAlerts = agenticAlerts.filter((a) => a.domain === 'uncategorized' && a.store_id === storeId);
  const [rangeKey, setRangeKey] = useState<RangeKey>('this-week');
  const [drill, setDrill] = useState<Drill | null>(null);
  const range = makeRange(rangeKey);

  const scoped = useMemo(
    () => filterEntries(shrinkEntries, { store_id: storeId, range }),
    [shrinkEntries, storeId, rangeKey] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const total = totalDollars(scoped);
  const byDept = rankByDepartment(scoped);
  const byCat = rankByCategory(scoped);
  const daily = dailyDollars(scoped, range);

  const mdRecs = recommendAll(markdownItemsForStore(), (it) => resolveTiers(it, markdownConfig));
  const recoverable = mdRecs.filter((r) => !markdownTakenFor(r.item.id)).reduce((s, r) => s + r.projectedSaved, 0);
  const actedCount = mdRecs.filter((r) => markdownTakenFor(r.item.id)).length;

  // Categorization engagement — never changes the (calculated) shrink total.
  const split = categorizedSplit(scoped);
  const deptSplits = ALL_DEPARTMENTS.map((d) => ({ dept: d, split: categorizedSplit(scoped.filter((e) => e.department_id === d.id)) }));
  const leadSplits = splitByLead(scoped);

  const topCat = byCat[0];

  const deptChartData = byDept.map((g) => ({ department: DEPT_BY_ID[g.key as DepartmentId].short, dollars: Math.round(g.dollars) }));
  const trendData = daily.map((p) => ({ day: p.label, shrink: p.dollars }));

  // Department comparison vs trailing 4-week average
  const deptStats = ALL_DEPARTMENTS.map((d) => {
    const cur = byDept.find((g) => g.key === d.id)?.dollars ?? 0;
    const trailing = totalDollars(filterEntries(shrinkEntries, { store_id: storeId, department_id: d.id, range: makeRange('trailing-4w') }));
    const periods = rangeKey === 'today' ? 28 : rangeKey === 'this-week' ? 4 : 1;
    const baseline = trailing / periods;
    return { dept: d, cur, baseline, delta: cur - baseline };
  });

  const drillEntries = useMemo(() => {
    if (!drill) return [];
    return filterEntries(shrinkEntries, {
      store_id: storeId,
      range,
      department_id: drill.type === 'dept' ? (drill.key as DepartmentId) : undefined,
      category: drill.type === 'category' ? drill.key : undefined,
    }).sort((a, b) => entryDollars(b) - entryDollars(a));
  }, [drill, shrinkEntries, storeId, rangeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  function exportCsv() {
    const header = ['timestamp', 'store_id', 'department_id', 'shrink_category', 'item_name', 'product_id', 'shrink_qty', 'unit_cost', 'shrink_dollars', 'notes'];
    const rows = scoped.map((e) => [
      e.timestamp, e.store_id, e.department_id, e.shrink_category, `"${e.item_name}"`, e.product_id ?? '', e.shrink_qty, e.unit_cost, (e.shrink_qty * e.unit_cost).toFixed(2), e.notes ? `"${e.notes.replace(/"/g, "'")}"` : '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `shrinksmart-${storeId}-${rangeKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">Store rollup</h2>
            <Badge variant="secondary">{currentStore.name}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">Shrink, markdowns & forecast execution across all departments · {range.label}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:inline">Period</span>
          <Select value={rangeKey} onValueChange={(v) => setRangeKey(v as RangeKey)}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              {RANGE_OPTIONS.map((o) => (
                <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Link to="/suppliers">
            <Button variant="outline" className="gap-2"><Truck className="h-4 w-4" /> Suppliers</Button>
          </Link>
          <Button variant="outline" onClick={exportCsv} className="gap-2">
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>
      </div>

      <p className="-mt-2 text-xs text-muted-foreground">
        Boxes and charts below cover <span className="font-medium text-foreground">{range.label}</span> unless noted. Markdown
        recommendations reflect live status right now.</p>

      {triageAlerts.length > 0 ? <ActionCenter alerts={triageAlerts} onResolve={resolveAlert} /> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiStat label={`Total shrink $ · ${range.label}`} value={money(total)} sub={<span className="flex items-center gap-1.5">{scoped.length} events <CalculatedTag /></span>} tone="destructive" />
        <KpiStat label={`Top loss driver · ${range.label}`} value={topCat ? money(topCat.dollars) : '—'} sub={topCat ? topCat.label : 'no data'} tone="warning" />
        <KpiStat label="Markdown $ recoverable" value={money(recoverable)} sub="live · not yet taken" tone="success" icon={<TicketPercent className="h-4 w-4" />} />
        <KpiStat label="Markdowns acted" value={`${actedCount}/${mdRecs.length}`} sub="live · today's recs" tone={actedCount >= mdRecs.length && mdRecs.length > 0 ? 'success' : 'default'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="pb-1"><CardTitle className="flex items-center justify-between gap-2 text-base"><span>Shrink $ by department <span className="text-xs font-normal text-muted-foreground">· {range.label}</span></span> <CalculatedTag /></CardTitle></CardHeader>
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
                  const dept = ALL_DEPARTMENTS.find((x) => x.short === d.name);
                  if (dept) setDrill({ type: 'dept', key: dept.id });
                }}
              />
            )}
            <p className="mt-1 text-xs text-muted-foreground">Tap a bar to drill into that department's entries.</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-1"><CardTitle className="text-base">Daily shrink $ trend <span className="text-xs font-normal text-muted-foreground">· {range.label}</span></CardTitle></CardHeader>
          <CardContent>
            {trendData.length <= 1 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Pick a wider range to see the trend.</p>
            ) : (
              <LineChart data={trendData} xKey="day" yKey="shrink" height={260} showLegend={false} valueFormatter={(v) => money(Number(v))} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-base">What's driving loss (storewide) <span className="text-xs font-normal text-muted-foreground">· {range.label}</span></CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <DriverList groups={byCat} interpretType onSelect={(key) => setDrill({ type: 'category', key })} selectedKey={drill?.type === 'category' ? drill.key : undefined} />
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warning" /> Forecast/planning</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Execution</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-destructive" /> External/loss</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-base">Department comparison <span className="text-xs font-normal text-muted-foreground">· {range.label} vs. 4-wk avg</span></CardTitle></CardHeader>
          <CardContent>
            <ul className="divide-y">
              {deptStats.map((s) => {
                const worse = s.delta > 0;
                return (
                  <li key={s.dept.id} className="flex items-center justify-between gap-3 py-2.5">
                    <button type="button" onClick={() => setDrill({ type: 'dept', key: s.dept.id })} className="min-w-0 text-left">
                      <p className="text-sm font-medium text-foreground">{s.dept.short}</p>
                      <p className="text-xs text-muted-foreground">{money(s.cur)} {range.label.toLowerCase()} · {money(s.baseline)} baseline</p>
                    </button>
                    <span className={`flex shrink-0 items-center gap-1 text-sm font-medium ${worse ? 'text-destructive' : 'text-success'}`}>
                      {worse ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                      {signedMoney(s.delta)}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Δ vs. trailing 4-week average for the same period length.</p>
          </CardContent>
        </Card>
      </div>

      {/* Shrink categorization engagement (never changes the shrink total) */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            Shrink categorized vs. uncategorized <span className="text-xs font-normal text-muted-foreground">· {range.label}</span>
            <Badge variant={split.pctCategorized >= 0.8 ? 'secondary' : 'destructive'}>{pct(split.pctCategorized)} categorized</Badge>
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {money(split.uncategorized)} uncategorized — still counted in full
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">By department</p>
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
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">By lead</p>
            <ul className="space-y-2.5">
              {leadSplits.map((l) => (
                <li key={l.lead}>
                  <div className="mb-1 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {l.lead} <span className="text-xs font-normal text-muted-foreground">· {l.departments.map((d) => DEPT_BY_ID[d].short).join(', ')}</span>
                    </span>
                    <span className="tabular-nums text-muted-foreground">{pct(l.pctCategorized)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${l.pctCategorized * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Markdown follow-through */}
      <Card className="shadow-sm">
        <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="flex items-center gap-2 text-base"><TicketPercent className="h-4 w-4" /> Markdown follow-through <span className="text-xs font-normal text-muted-foreground">· live, right now</span></CardTitle>
          <Link to="/markdown-trends" className="text-sm font-medium text-primary hover:underline">Markdown trends →</Link>
        </CardHeader>
        <CardContent>
          {mdRecs.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">No active markdown recommendations for this store.</p>
          ) : (
            <ul className="divide-y">
              {mdRecs.map((r) => {
                const taken = markdownTakenFor(r.item.id);
                return (
                  <li key={r.item.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{DEPT_BY_ID[r.item.department_id].short} · {r.item.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {r.item.qty_remaining} left · rec {r.recommendedPct}% by {fmtClockShort(r.recommendedStartHour)} · saves {money(r.projectedSaved)}
                      </p>
                    </div>
                    {taken ? (
                      <Badge className="shrink-0 gap-1 bg-success text-success-foreground"><Check className="h-3 w-3" /> {taken.markdown_pct_applied}% taken</Badge>
                    ) : (
                      <Badge variant="secondary" className="shrink-0 capitalize">{r.urgency}</Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {drill ? (
        <Card className="shadow-sm">
          <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base">
              Entries · {drill.type === 'dept' ? DEPT_BY_ID[drill.key as DepartmentId].name : categoryLabel(drill.key)}{' '}
              <span className="text-xs font-normal text-muted-foreground">· {range.label}</span>
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setDrill(null)}>Clear</Button>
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
                        {DEPT_BY_ID[e.department_id].short} · {e.shrink_category ? categoryLabel(e.shrink_category) : 'Uncategorized'} · {num(e.calculated_shrink_qty)} × {money(e.unit_cost, { cents: true })} · {new Date(e.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {e.notes ? ` · ${e.notes}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-destructive">{money(entryDollars(e), { cents: true })}</span>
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
