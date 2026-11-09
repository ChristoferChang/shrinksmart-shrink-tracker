import { useMemo } from 'react';
import { Lightbulb, ShieldCheck, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { AgenticAlertCard } from '../components/AgenticAlertCard';
import { crossCategoryInsights, sortAlerts } from '../lib/agentic';
import { money } from '../lib/format';

export function ActionCenterHub() {
  const { agenticAlerts, resolveAlert, storeId } = useAppStore();
  const scoped = useMemo(() => agenticAlerts.filter((a) => a.store_id === storeId), [agenticAlerts, storeId]);

  const open = useMemo(() => sortAlerts(scoped.filter((a) => !a.resolved)), [scoped]);
  const resolved = scoped.filter((a) => a.resolved);
  const insights = useMemo(() => crossCategoryInsights(open), [open]);

  const totalAtRisk = open.reduce((s, a) => s + a.valueAtRisk, 0);
  const actionsTaken = open.reduce((s, a) => s + a.actions.length, 0);
  const critical = open.filter((a) => a.severity === 'critical').length;

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Sparkles className="h-6 w-6 text-primary" /> AI Action Center
        </h2>
        <p className="text-sm text-muted-foreground">
          Every open shrink risk across the store — cold chain, suppliers, markdowns, pace, and triage — with the actions the AI recommends, ready for your approval.
        </p>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Total at risk</p>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${totalAtRisk > 0 ? 'text-destructive' : 'text-success'}`}>{money(totalAtRisk)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Open alerts</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">{open.length}</p>
          <p className="text-xs text-muted-foreground">{critical} critical</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Recommended actions</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-primary">{actionsTaken}</p>
          <p className="text-xs text-muted-foreground">awaiting approval</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Resolved</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-success">{resolved.length}</p>
        </div>
      </div>

      {/* Cross-category insights */}
      {insights.length > 0 ? (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
            <Lightbulb className="h-4 w-4" /> What the AI is seeing across categories
          </p>
          <ul className="mt-2 space-y-1.5">
            {insights.map((line) => (
              <li key={line} className="flex items-start gap-2 text-sm text-foreground">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Active alerts */}
      {open.length > 0 ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {open.map((a) => (
            <AgenticAlertCard key={a.id} alert={a} onResolve={resolveAlert} showDomainTag />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card py-14 text-center shadow-sm">
          <ShieldCheck className="h-10 w-10 text-success" />
          <p className="text-base font-semibold text-foreground">All clear — every risk resolved</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            The AI is monitoring cold chain, suppliers, markdowns, and pace in real time. New actions will appear here the moment something needs a decision.
          </p>
        </div>
      )}

      {/* Resolved */}
      {resolved.length > 0 ? (
        <div>
          <h3 className="mb-2.5 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Resolved today</h3>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {resolved.map((a) => (
              <AgenticAlertCard key={a.id} alert={a} onResolve={resolveAlert} showDomainTag />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
