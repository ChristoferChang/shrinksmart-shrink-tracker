import { useMemo, useState } from 'react';
import { Link } from 'react-router';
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
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@databricks/appkit-ui/react';
import { Check, ClipboardList, Info, Minus, Package, Plus, ScanLine, Truck } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { centerItemOptions } from '../lib/catalog';
import { entryDollars, filterEntries, makeRange, centerCategoryRollup, supplierRollup } from '../lib/rollup';
import { money, num } from '../lib/format';
import type { PullLocation } from '../lib/types';

const LOCATIONS: { value: PullLocation; label: string }[] = [
  { value: 'shelf', label: 'Shelf' },
  { value: 'cooler', label: 'Cooler' },
  { value: 'backroom', label: 'Backroom' },
];
const ASSOCIATES = ['A. Reyes', 'T. Nguyen', 'M. Patel', 'S. Cole'];

export function CenterStoreView() {
  const { shrinkEntries, storeId, currentStore } = useAppStore();
  const [open, setOpen] = useState(false);

  const centerToday = useMemo(
    () => filterEntries(shrinkEntries, { store_id: storeId, department_id: 'center', range: makeRange('today') }),
    [shrinkEntries, storeId]
  );
  const centerWeek = useMemo(
    () => filterEntries(shrinkEntries, { store_id: storeId, department_id: 'center', range: makeRange('this-week') }),
    [shrinkEntries, storeId]
  );
  const todayTotal = centerToday.reduce((s, e) => s + entryDollars(e), 0);
  const weekByCat = centerCategoryRollup(centerWeek);
  const weekBySupplier = supplierRollup(centerWeek).sort((a, b) => b.shrink - a.shrink);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-foreground">Center Store</h2>
            <Badge variant="secondary">{currentStore.name}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} · expiration-walk
            pull logging
          </p>
        </div>
        <Button size="lg" className="h-12 gap-2" onClick={() => setOpen(true)}>
          <ScanLine className="h-5 w-5" /> Log a pull
        </Button>
      </div>

      {/* Why this department works differently */}
      <div className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p className="text-sm text-foreground">
          Center Store shrink is <span className="font-semibold">logged from expiration walks</span>, not auto-calculated
          from POS + inventory like the fresh departments — packaged-goods turnover is too slow and decentralized for a
          received-minus-sold comparison to be meaningful. Each logged pull <span className="font-semibold">is</span> the
          shrink record.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pulled today</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-destructive">{money(todayTotal)}</p>
            <p className="text-xs text-muted-foreground">{centerToday.length} pulls</p>
          </CardContent>
        </Card>
        {weekByCat.slice(0, 3).map((c) => (
          <Card key={c.key} className="shadow-sm">
            <CardContent className="p-4">
              <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.label} · wk</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{money(c.dollars)}</p>
              <p className="text-xs text-muted-foreground">{num(c.units)} units</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Category breakdown */}
        <Card className="shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-base">Pulled by category · this week</CardTitle></CardHeader>
          <CardContent>
            {weekByCat.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No pulls logged this week.</p>
            ) : (
              <ul className="space-y-2">
                {weekByCat.map((c) => {
                  const max = Math.max(...weekByCat.map((x) => x.dollars), 1);
                  return (
                    <li key={c.key}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-medium text-foreground">{c.label}</span>
                        <span className="tabular-nums text-foreground">{money(c.dollars)}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(c.dollars / max) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Supplier within center + link to full analytics */}
        <Card className="shadow-sm">
          <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-base">Pulled by supplier · this week</CardTitle>
            <Link to="/suppliers" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              <Truck className="h-3.5 w-3.5" /> All suppliers
            </Link>
          </CardHeader>
          <CardContent>
            {weekBySupplier.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No pulls logged this week.</p>
            ) : (
              <ul className="divide-y">
                {weekBySupplier.map((s) => (
                  <li key={s.supplier_id} className="flex items-center justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{s.supplier_name}</p>
                      <p className="truncate text-xs text-muted-foreground">{s.brand_name} · {s.events} pulls</p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-destructive">{money(s.shrink)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent pulls */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><ClipboardList className="h-4 w-4" /> Recent pulls</CardTitle></CardHeader>
        <CardContent>
          {centerWeek.length === 0 ? (
            <Empty>
              <EmptyTitle>No pulls yet</EmptyTitle>
              <EmptyDescription>Tap “Log a pull” during an expiration walk to record expired/near-expired product.</EmptyDescription>
            </Empty>
          ) : (
            <ul className="divide-y">
              {[...centerWeek]
                .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp))
                .slice(0, 25)
                .map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{e.item_name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {e.pull_category} · {e.brand_name} · {e.pull_location} · {num(e.calculated_shrink_qty)} units
                        {e.logged_by ? ` · ${e.logged_by}` : ''}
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

      <CenterPullSheet open={open} onOpenChange={setOpen} />
    </div>
  );
}

function CenterPullSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { storeId, logCenterPull } = useAppStore();
  const items = centerItemOptions();
  const [query, setQuery] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [location, setLocation] = useState<PullLocation>('shelf');
  const [loggedBy, setLoggedBy] = useState<string>(ASSOCIATES[0]);
  const [note, setNote] = useState('');
  const [justLogged, setJustLogged] = useState<string | null>(null);

  const filtered = items.filter((i) => i.name.toLowerCase().includes(query.toLowerCase()) || i.pull_category.toLowerCase().includes(query.toLowerCase()));
  const selected = items.find((i) => i.id === productId);
  const total = selected ? qty * selected.unit_cost : 0;

  function reset() {
    setQuery('');
    setProductId('');
    setQty(1);
    setLocation('shelf');
    setNote('');
  }
  function submit() {
    if (!selected) return;
    logCenterPull({ store_id: storeId, center_product_id: selected.id, qty, pull_location: location, logged_by: loggedBy, notes: note.trim() || null });
    setJustLogged(`${qty} × ${selected.name} · ${money(total, { cents: true })}`);
    reset();
    window.setTimeout(() => setJustLogged(null), 4000);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
        <SheetHeader className="px-4">
          <SheetTitle>Log expired pull — Center Store</SheetTitle>
          <SheetDescription>Scan or search the item, confirm it's expired, and log the pull. Cost & supplier auto-fill.</SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-6">
          {justLogged ? (
            <div className="flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm font-medium text-success">
              <Check className="h-4 w-4" /> Logged {justLogged}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Scan / search item</Label>
            <div className="flex h-12 items-center rounded-md border bg-card px-3">
              <ScanLine className="h-4 w-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Scan barcode or type a name…"
                className="w-full bg-transparent px-2 text-base outline-none"
              />
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto">
              {filtered.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  onClick={() => setProductId(i.id)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm ${
                    productId === i.id ? 'border-primary bg-accent/50' : 'hover:bg-accent/40'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="font-medium text-foreground">{i.name}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{i.pull_category} · {i.brand_name}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{money(i.unit_cost, { cents: true })}</span>
                </button>
              ))}
            </div>
          </div>

          {selected ? (
            <>
              <div className="rounded-lg bg-muted/50 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">{selected.name}</span>
                  <Badge variant="secondary">auto: {selected.brand_name}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{selected.supplier_name} · {selected.pull_category} · {money(selected.unit_cost, { cents: true })}/unit</p>
              </div>

              <div className="flex items-center gap-3">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Qty</Label>
                <Button type="button" variant="outline" size="icon" className="h-11 w-11" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="h-5 w-5" /></Button>
                <span className="min-w-10 text-center text-xl font-bold tabular-nums">{qty}</span>
                <Button type="button" variant="outline" size="icon" className="h-11 w-11" onClick={() => setQty((q) => q + 1)}><Plus className="h-5 w-5" /></Button>
                <div className="ml-auto rounded-md bg-muted px-3 py-1.5 text-right">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Pull $</p>
                  <p className="text-lg font-bold tabular-nums text-destructive">{money(total, { cents: true })}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Location</Label>
                  <Select value={location} onValueChange={(v) => setLocation(v as PullLocation)}>
                    <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {LOCATIONS.map((l) => (<SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Logged by</Label>
                  <Select value={loggedBy} onValueChange={setLoggedBy}>
                    <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ASSOCIATES.map((a) => (<SelectItem key={a} value={a}>{a}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Note (optional)</Label>
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. end-cap display, past date by 2 weeks" />
              </div>

              <div className="flex gap-3 pt-1">
                <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Done</Button>
                <Button className="flex-[2] gap-2" onClick={submit}>
                  <Package className="h-4 w-4" /> Log pull · {money(total, { cents: true })}
                </Button>
              </div>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Select an item above to log a pull.</p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
