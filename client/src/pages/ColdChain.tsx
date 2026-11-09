import { useMemo } from 'react';
import { PackageCheck, Refrigerator, Snowflake, Thermometer, TrendingUp } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ActionCenter } from '../components/ActionCenter';
import { money } from '../lib/format';
import type { Cooler, CoolerStatus } from '../lib/types';

const STATUS_META: Record<CoolerStatus, { label: string; dot: string; pill: string; temp: string; border: string }> = {
  optimal: { label: 'Optimal', dot: 'bg-success', pill: 'bg-success/15 text-success', temp: 'text-foreground', border: 'border-border' },
  warning: { label: 'Warning', dot: 'bg-warning', pill: 'bg-warning/25 text-warning-foreground', temp: 'text-warning-foreground', border: 'border-warning/50' },
  critical: { label: 'Critical', dot: 'bg-destructive', pill: 'bg-destructive/15 text-destructive', temp: 'text-destructive', border: 'border-destructive/50' },
};

function StatusPill({ status }: { status: CoolerStatus }) {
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

export function ColdChain() {
  const { coolers: allCoolers, agenticAlerts, resolveAlert, storeId } = useAppStore();
  const coolers = useMemo(() => allCoolers.filter((c) => c.store_id === storeId), [allCoolers, storeId]);
  const coldAlerts = agenticAlerts.filter((a) => a.domain === 'cold-chain' && a.store_id === storeId);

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

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Thermometer className="h-6 w-6 text-primary" /> Cold Chain &amp; Spoilage Prevention
        </h2>
        <p className="text-sm text-muted-foreground">
          Real-time IoT temperatures across every refrigeration unit — with an agentic AI that recommends the next move the moment a cooler starts to fail.
        </p>
      </div>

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

        <div className="lg:sticky lg:top-4 lg:self-start">
          <ActionCenter alerts={coldAlerts} onResolve={resolveAlert} emptyHint="Every cooler is in range. The AI is watching temperatures in real time." />
        </div>
      </div>
    </div>
  );
}
