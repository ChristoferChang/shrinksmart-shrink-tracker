import { ShieldCheck, Sparkles } from 'lucide-react';
import { sortAlerts } from '../lib/agentic';
import type { AgenticAlert } from '../lib/types';
import { AgenticAlertCard } from './AgenticAlertCard';

/**
 * Reusable "Agentic AI Action Center" — the same surface used on Cold Chain,
 * embedded per-domain across the app and aggregated on the hub page.
 */
export function ActionCenter({
  alerts,
  onResolve,
  title = 'Agentic AI Action Center',
  emptyHint = "The AI is monitoring for shrink risk. You'll see actions here the moment something needs attention.",
  showDomainTag = false,
}: {
  alerts: AgenticAlert[];
  onResolve: (id: string) => void;
  title?: string;
  emptyHint?: string;
  showDomainTag?: boolean;
}) {
  const active = sortAlerts(alerts.filter((a) => !a.resolved));
  const resolved = alerts.filter((a) => a.resolved);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-border p-4">
        <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </span>
          {title}
        </h3>
        {active.length > 0 ? (
          <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-bold text-destructive">{active.length} active</span>
        ) : (
          <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-bold text-success">All clear</span>
        )}
      </div>

      <div className="space-y-4 p-4">
        {active.map((a) => (
          <AgenticAlertCard key={a.id} alert={a} onResolve={onResolve} showDomainTag={showDomainTag} />
        ))}
        {resolved.map((a) => (
          <AgenticAlertCard key={a.id} alert={a} onResolve={onResolve} showDomainTag={showDomainTag} />
        ))}
        {active.length === 0 && resolved.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <ShieldCheck className="h-8 w-8 text-success" />
            <p className="text-sm font-medium text-foreground">All clear</p>
            <p className="max-w-xs text-xs text-muted-foreground">{emptyHint}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
