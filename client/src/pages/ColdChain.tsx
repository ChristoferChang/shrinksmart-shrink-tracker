import { useMemo, useState } from 'react';
import { Button } from '@databricks/appkit-ui/react';
import {
  AlertTriangle,
  CheckCircle2,
  PackageCheck,
  Refrigerator,
  ShieldCheck,
  Smartphone,
  Snowflake,
  Sparkles,
  Thermometer,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { money } from '../lib/format';

type Status = 'optimal' | 'warning' | 'critical';
type Zone = 'sales' | 'backroom';

interface Cooler {
  id: string;
  name: string;
  zone: Zone;
  type: 'fridge' | 'freezer';
  low: number;
  high: number;
  temp: number;
  status: Status;
  valueAtRisk: number;
  rising?: boolean;
  note?: string;
}

interface Alert {
  id: string;
  coolerId: string;
  coolerName: string;
  etaHours: number;
  problem: string;
  diagnosis: string;
  actions: { label: string; icon: 'phone' | 'wrench' }[];
  movedToId: string;
  movedToName: string;
  resolved: boolean;
}

const INITIAL_COOLERS: Cooler[] = [
  // Sales floor
  { id: 'meat-4', name: 'Meat Dept Display #4', zone: 'sales', type: 'fridge', low: 32, high: 36, temp: 41, status: 'critical', valueAtRisk: 8450, rising: true },
  { id: 'dairy-1', name: 'Dairy Aisle #1', zone: 'sales', type: 'fridge', low: 34, high: 38, temp: 37, status: 'optimal', valueAtRisk: 5200 },
  { id: 'frozen-2', name: 'Frozen Foods #2', zone: 'sales', type: 'freezer', low: -10, high: 0, temp: 3, status: 'warning', valueAtRisk: 12300, rising: true },
  { id: 'produce-3', name: 'Produce Rack #3', zone: 'sales', type: 'fridge', low: 36, high: 41, temp: 39, status: 'optimal', valueAtRisk: 3100 },
  { id: 'deli-1', name: 'Deli Case #1', zone: 'sales', type: 'fridge', low: 34, high: 38, temp: 36, status: 'optimal', valueAtRisk: 4600 },
  // Back room
  { id: 'walkin-2', name: 'Backroom Walk-in #2', zone: 'backroom', type: 'fridge', low: 34, high: 38, temp: 35, status: 'optimal', valueAtRisk: 18900 },
  { id: 'freezer-1', name: 'Backroom Freezer #1', zone: 'backroom', type: 'freezer', low: -10, high: 0, temp: -6, status: 'optimal', valueAtRisk: 22400 },
  { id: 'backdairy-1', name: 'Backroom Dairy Cooler', zone: 'backroom', type: 'fridge', low: 34, high: 38, temp: 40, status: 'warning', valueAtRisk: 7800, rising: true },
];

const INITIAL_ALERTS: Alert[] = [
  {
    id: 'alert-meat-4',
    coolerId: 'meat-4',
    coolerName: 'Meat Dept Display #4',
    etaHours: 4,
    problem: 'Meat Dept Display #4 temperature rising. Estimated time to spoilage: 4 hours.',
    diagnosis:
      'Cross-referenced inventory: $8,450 of Premium Beef at risk. Backroom Walk-in #2 has sufficient space to receive product.',
    actions: [
      { label: 'Dispatched alert to Meat Manager handheld', icon: 'phone' },
      { label: 'Submitted priority work order to refrigeration vendor', icon: 'wrench' },
    ],
    movedToId: 'walkin-2',
    movedToName: 'Backroom Walk-in #2',
    resolved: false,
  },
];

const STATUS_META: Record<Status, { label: string; dot: string; pill: string; temp: string; border: string }> = {
  optimal: { label: 'Optimal', dot: 'bg-success', pill: 'bg-success/15 text-success', temp: 'text-foreground', border: 'border-border' },
  warning: { label: 'Warning', dot: 'bg-warning', pill: 'bg-warning/25 text-warning-foreground', temp: 'text-warning-foreground', border: 'border-warning/50' },
  critical: { label: 'Critical', dot: 'bg-destructive', pill: 'bg-destructive/15 text-destructive', temp: 'text-destructive', border: 'border-destructive/50' },
};

function StatusPill({ status }: { status: Status }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${m.pill}`}>
      <span className={`h-2 w-2 rounded-full ${m.dot} ${status === 'critical' ? 'animate-pulse' : ''}`} />
      {m.label}
    </span>
  );
}

function CoolerCard({ cooler }: { cooler: Cooler }) {
  const m = STATUS_META[cooler.status];
  const Icon = cooler.type === 'freezer' ? Snowflake : Refrigerator;
  return (
    <div className={`rounded-xl border bg-card p-4 shadow-sm transition-colors ${m.border}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{cooler.name}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Icon className="h-3.5 w-3.5" /> {cooler.type === 'freezer' ? 'Freezer' : 'Refrigerator'}
          </p>
        </div>
        <StatusPill status={cooler.status} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className={`text-3xl font-bold leading-none tabular-nums ${m.temp}`}>{cooler.temp}°F</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            Target {cooler.low}–{cooler.high}°F
            {cooler.rising ? <span className="flex items-center gap-0.5 font-medium text-warning-foreground"><TrendingUp className="h-3 w-3" /> rising</span> : null}
          </p>
        </div>
        <div className="shrink-0 text-right">
          {cooler.valueAtRisk > 0 ? (
            <>
              <p className={`text-base font-bold tabular-nums ${cooler.status === 'critical' ? 'text-destructive' : 'text-foreground'}`}>
                {money(cooler.valueAtRisk)}
              </p>
              <p className="text-[11px] text-muted-foreground">at risk</p>
            </>
          ) : (
            <p className="flex items-center gap-1 text-xs font-medium text-success">
              <PackageCheck className="h-4 w-4" /> protected
            </p>
          )}
        </div>
      </div>
      {cooler.note ? <p className="mt-3 rounded-lg bg-success/10 px-2.5 py-1.5 text-xs font-medium text-success">{cooler.note}</p> : null}
    </div>
  );
}

const ACTION_ICON = { phone: Smartphone, wrench: Wrench };

export function ColdChain() {
  const [coolers, setCoolers] = useState<Cooler[]>(INITIAL_COOLERS);
  const [alerts, setAlerts] = useState<Alert[]>(INITIAL_ALERTS);

  const resolve = (alertId: string) => {
    const alert = alerts.find((a) => a.id === alertId);
    if (!alert) return;
    setCoolers((prev) => {
      const source = prev.find((c) => c.id === alert.coolerId);
      const moved = source?.valueAtRisk ?? 0;
      return prev.map((c) => {
        if (c.id === alert.coolerId) return { ...c, valueAtRisk: 0, note: `Product moved to ${alert.movedToName}` };
        if (c.id === alert.movedToId) return { ...c, valueAtRisk: c.valueAtRisk + moved };
        return c;
      });
    });
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, resolved: true } : a)));
  };

  const totals = useMemo(() => {
    const atRisk = coolers.filter((c) => c.status !== 'optimal').reduce((s, c) => s + c.valueAtRisk, 0);
    return {
      atRisk,
      critical: coolers.filter((c) => c.status === 'critical').length,
      warning: coolers.filter((c) => c.status === 'warning').length,
      optimal: coolers.filter((c) => c.status === 'optimal').length,
    };
  }, [coolers]);

  const salesCoolers = coolers.filter((c) => c.zone === 'sales');
  const backCoolers = coolers.filter((c) => c.zone === 'backroom');
  const activeAlerts = alerts.filter((a) => !a.resolved);
  const resolvedAlerts = alerts.filter((a) => a.resolved);

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Thermometer className="h-6 w-6 text-primary" /> Cold Chain &amp; Spoilage Prevention
        </h2>
        <p className="text-sm text-muted-foreground">
          Real-time IoT temperatures across every refrigeration unit — with an agentic AI that acts the moment a cooler starts to fail.
        </p>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Value at risk</p>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${totals.atRisk > 0 ? 'text-destructive' : 'text-success'}`}>{money(totals.atRisk)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Critical</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-destructive">{totals.critical}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Warning</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-warning-foreground">{totals.warning}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Optimal</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-success">{totals.optimal}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        {/* ---- Left: refrigeration zones ------------------------------- */}
        <div className="space-y-5 lg:max-h-[calc(100vh-13rem)] lg:overflow-y-auto lg:pr-1.5">
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Sales Floor</h3>
              <span className="text-xs text-muted-foreground">{salesCoolers.length} units</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {salesCoolers.map((c) => (
                <CoolerCard key={c.id} cooler={c} />
              ))}
            </div>
          </section>
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Back Room</h3>
              <span className="text-xs text-muted-foreground">{backCoolers.length} units</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {backCoolers.map((c) => (
                <CoolerCard key={c.id} cooler={c} />
              ))}
            </div>
          </section>
        </div>

        {/* ---- Right: Agentic AI Action Center ------------------------- */}
        <div className="lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-2xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-border p-4">
              <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </span>
                Agentic AI Action Center
              </h3>
              {activeAlerts.length > 0 ? (
                <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-bold text-destructive">{activeAlerts.length} active</span>
              ) : (
                <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-bold text-success">All clear</span>
              )}
            </div>

            <div className="space-y-4 p-4">
              {activeAlerts.map((a) => (
                <div key={a.id} className="overflow-hidden rounded-xl border-2 border-destructive/60 bg-destructive/5">
                  <div className="flex items-center gap-2 border-b border-destructive/20 bg-destructive/10 px-4 py-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                    <span className="text-sm font-bold text-destructive">Critical · {a.coolerName}</span>
                    <span className="ml-auto text-xs font-semibold text-destructive">~{a.etaHours}h to spoilage</span>
                  </div>
                  <div className="space-y-4 p-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Problem</p>
                      <p className="mt-0.5 text-sm text-foreground">{a.problem}</p>
                    </div>
                    <div className="rounded-lg bg-primary/5 p-3">
                      <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
                        <Sparkles className="h-3.5 w-3.5" /> AI diagnosis
                      </p>
                      <p className="mt-1 text-sm text-foreground">{a.diagnosis}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Autonomous actions taken</p>
                      <ul className="mt-2 space-y-2">
                        {a.actions.map((act) => {
                          const Icon = ACTION_ICON[act.icon];
                          return (
                            <li key={act.label} className="flex items-start gap-2 text-sm text-foreground">
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                              <span className="flex items-center gap-1.5">
                                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                                {act.label}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <Button className="w-full gap-2" onClick={() => resolve(a.id)}>
                      <PackageCheck className="h-4 w-4" /> Confirm Product Moved to Backroom
                    </Button>
                  </div>
                </div>
              ))}

              {resolvedAlerts.map((a) => (
                <div key={a.id} className="rounded-xl border border-success/40 bg-success/5 p-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-success" />
                    <span className="text-sm font-bold text-success">Resolved · {a.coolerName}</span>
                  </div>
                  <p className="mt-2 text-sm text-foreground">
                    Premium Beef moved to {a.movedToName}. Shrink prevented — the product is protected while the vendor repairs the unit.
                  </p>
                  <ul className="mt-3 space-y-2">
                    {[...a.actions.map((x) => x.label), `Product confirmed moved to ${a.movedToName}`].map((label) => (
                      <li key={label} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {activeAlerts.length === 0 && resolvedAlerts.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <ShieldCheck className="h-8 w-8 text-success" />
                  <p className="text-sm font-medium text-foreground">All units in range</p>
                  <p className="text-xs text-muted-foreground">The AI is monitoring every cooler. You'll see actions here the moment one starts to fail.</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
