import { useMemo, useState } from 'react';
import {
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
import { AlertTriangle, ArrowLeft, Store as StoreIcon, Truck } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ActionCenter } from '../components/ActionCenter';
import { DEPT_BY_ID } from '../lib/departments';
import {
  departmentRate,
  filterEntries,
  makeRange,
  productGroupCompare,
  productGroupsWithMultipleSuppliers,
  rankSuppliersByRate,
  supplierRollup,
  supplierSkuBreakdown,
  weeklySupplierTrend,
  type RangeKey,
  type SupplierRollup,
} from '../lib/rollup';
import { money, pct } from '../lib/format';
import type { DepartmentId } from '../lib/types';
import { CalculatedTag } from '../components/CalculatedTag';

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'this-week', label: 'This week' },
  { key: 'this-month', label: 'This month (28d)' },
  { key: 'trailing-4w', label: 'Trailing 4 weeks' },
];

export function SupplierAnalytics() {
  const { shrinkEntries, stores, agenticAlerts, resolveAlert, storeId } = useAppStore();
  const supplierAlerts = agenticAlerts.filter((a) => a.domain === 'supplier' && a.store_id === storeId);
  const [rangeKey, setRangeKey] = useState<RangeKey>('this-month');
  const [selected, setSelected] = useState<string | null>(null);
  const range = makeRange(rangeKey);

  // Storewide + all-stores — a single supplier scorecard spanning the chain.
  const entries = useMemo(() => filterEntries(shrinkEntries, { range }), [shrinkEntries, rangeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const ranked = useMemo(() => rankSuppliersByRate(supplierRollup(entries)), [entries]);

  // Flag suppliers whose rate runs well above their primary department average.
  const flags = useMemo(() => {
    const out: Record<string, { multiple: number; dept: DepartmentId }> = {};
    for (const s of ranked) {
      if (s.rate == null || s.throughput < 50) continue;
      const dept = s.departments[0];
      const base = departmentRate(entries, dept, s.supplier_id);
      if (base && base > 0) {
        const m = s.rate / base;
        if (m >= 1.5) out[s.supplier_id] = { multiple: m, dept };
      }
    }
    return out;
  }, [ranked, entries]);

  const compareGroups = useMemo(() => productGroupsWithMultipleSuppliers(entries), [entries]);
  const maxRate = Math.max(...ranked.map((s) => s.rate ?? 0), 0.01);
  const topFlag = ranked.find((s) => flags[s.supplier_id]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground"><Truck className="h-6 w-6 text-primary" /> Supplier &amp; Brand Analytics</h2>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            Shrink by supplier across all departments &amp; all {stores.length} stores · {range.label} <CalculatedTag />
          </p>
        </div>
        <Select value={rangeKey} onValueChange={(v) => setRangeKey(v as RangeKey)}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((o) => (<SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>

      {supplierAlerts.length > 0 ? <ActionCenter alerts={supplierAlerts} onResolve={resolveAlert} /> : null}

      {topFlag ? (
        <div className="flex items-start gap-2.5 rounded-xl border-2 border-destructive bg-destructive/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <p className="text-sm text-foreground">
            <span className="font-semibold">{topFlag.brand_name ?? topFlag.supplier_name}</span> is shrinking at{' '}
            <span className="font-semibold">{pct(topFlag.rate ?? 0, 1)}</span> of handled $ —{' '}
            <span className="font-semibold">{flags[topFlag.supplier_id].multiple.toFixed(1)}×</span> the rest of{' '}
            {DEPT_BY_ID[flags[topFlag.supplier_id].dept].short}. Worth a sourcing conversation; drill in for the SKUs and stores to bring to the vendor.
          </p>
        </div>
      ) : null}

      {/* Supplier scorecard — ranked by RATE, not raw $ */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Supplier scorecard — ranked by shrink rate</CardTitle>
          <p className="text-xs text-muted-foreground">Rate = shrink $ ÷ handled $ (so high-volume suppliers aren't flagged just for size). Tap to drill in.</p>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {ranked.map((s, i) => (
              <li key={s.supplier_id}>
                <button type="button" onClick={() => setSelected(s.supplier_id)} className="w-full py-2.5 text-left hover:bg-accent/30">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${flags[s.supplier_id] ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground'}`}>{i + 1}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {s.supplier_name} <span className="font-normal text-muted-foreground">· {s.brand_name}</span>
                          {flags[s.supplier_id] ? (
                            <Badge variant="destructive" className="ml-2 align-middle">{flags[s.supplier_id].multiple.toFixed(1)}× rest of {DEPT_BY_ID[flags[s.supplier_id].dept].short}</Badge>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {s.departments.map((d) => DEPT_BY_ID[d].short).join(', ')} · {s.events} events · {money(s.shrink)} shrink
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`text-sm font-bold tabular-nums ${flags[s.supplier_id] ? 'text-destructive' : 'text-foreground'}`}>{s.rate != null ? pct(s.rate, 1) : '—'}</p>
                      <p className="text-[11px] text-muted-foreground">{s.rate != null ? 'shrink rate' : 'logged pulls'}</p>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className={`h-full rounded-full ${flags[s.supplier_id] ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${((s.rate ?? 0) / maxRate) * 100}%` }} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Cross-supplier comparison within a product group */}
      {compareGroups.length > 0 ? (
        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Compare suppliers in the same product</CardTitle>
            <p className="text-xs text-muted-foreground">Same product category, competing suppliers — to support sourcing &amp; negotiation.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {compareGroups.map((group) => {
              const rows = productGroupCompare(entries, group).filter((r) => r.rate != null);
              if (rows.length < 2) return null;
              const worst = Math.max(...rows.map((r) => r.rate ?? 0));
              return (
                <div key={group}>
                  <p className="mb-1.5 text-sm font-semibold text-foreground">{group}</p>
                  <div className="space-y-1.5">
                    {rows.map((r) => (
                      <div key={r.supplier_id} className="flex items-center gap-3">
                        <span className="w-40 shrink-0 truncate text-sm text-foreground">{r.brand_name ?? r.supplier_name}</span>
                        <div className="h-4 flex-1 overflow-hidden rounded bg-muted">
                          <div className={`h-full rounded ${(r.rate ?? 0) >= worst ? 'bg-destructive' : 'bg-success'}`} style={{ width: `${((r.rate ?? 0) / worst) * 100}%` }} />
                        </div>
                        <span className={`w-14 shrink-0 text-right text-sm font-semibold tabular-nums ${(r.rate ?? 0) >= worst ? 'text-destructive' : 'text-success'}`}>{pct(r.rate ?? 0, 1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      {selected ? <SupplierDrill supplierId={selected} entries={entries} ranked={ranked} onClose={() => setSelected(null)} /> : null}
    </div>
  );
}

function SupplierDrill({ supplierId, entries, ranked, onClose }: { supplierId: string; entries: ReturnType<typeof filterEntries>; ranked: SupplierRollup[]; onClose: () => void }) {
  const { stores, shrinkEntries } = useAppStore();
  const sup = ranked.find((r) => r.supplier_id === supplierId);
  const skus = supplierSkuBreakdown(entries, supplierId);
  const trend = useMemo(() => weeklySupplierTrend(shrinkEntries, supplierId), [shrinkEntries, supplierId]);
  if (!sup) return null;
  const storeName = (id: string) => stores.find((s) => s.id === id)?.name.replace(/^Store #/, '#') ?? id;

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-base">{sup.supplier_name} · {sup.brand_name}</CardTitle>
        <Button variant="ghost" size="sm" onClick={onClose} className="gap-1"><ArrowLeft className="h-4 w-4" /> Back</Button>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-muted/50 p-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Shrink</p><p className="text-lg font-bold tabular-nums text-destructive">{money(sup.shrink)}</p></div>
          <div className="rounded-lg bg-muted/50 p-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Shrink rate</p><p className="text-lg font-bold tabular-nums text-foreground">{sup.rate != null ? pct(sup.rate, 1) : '—'}</p></div>
          <div className="rounded-lg bg-muted/50 p-3"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">Events</p><p className="text-lg font-bold tabular-nums text-foreground">{sup.events}</p></div>
        </div>

        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">6-week trend</p>
          <LineChart data={trend} xKey="week" yKey="shrink" height={200} showLegend={false} valueFormatter={(v) => money(Number(v))} />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">SKUs & stores driving it</p>
          <ul className="divide-y">
            {skus.map((s) => (
              <li key={s.item_name} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{s.item_name}{s.product_group && s.product_group !== s.item_name ? <span className="text-muted-foreground"> · {s.product_group}</span> : null}</p>
                  <p className="flex items-center gap-1 truncate text-xs text-muted-foreground"><StoreIcon className="h-3 w-3" /> {s.stores.map(storeName).join(', ')}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums text-destructive">{money(s.shrink)}</p>
                  <p className="text-[11px] text-muted-foreground">{s.rate != null ? `${pct(s.rate, 1)} rate` : 'logged pulls'}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">Concrete detail to bring to the buyer / vendor: SKUs, stores, rate, and dollars for the selected period.</p>
      </CardContent>
    </Card>
  );
}
