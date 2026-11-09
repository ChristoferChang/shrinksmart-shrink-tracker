import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@databricks/appkit-ui/react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Gauge,
  PackageCheck,
  Repeat,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Thermometer,
  TrendingDown,
  Truck,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { DOMAIN_META, SEVERITY_META } from '../lib/agentic';
import { money } from '../lib/format';
import type { AgenticAlert } from '../lib/types';

const ACTION_ICONS: Record<string, LucideIcon> = {
  phone: Smartphone,
  wrench: Wrench,
  file: FileText,
  'trending-down': TrendingDown,
  flag: Flag,
  tag: Tag,
  clock: Clock,
  sparkles: Sparkles,
};

const DOMAIN_ICONS: Record<string, LucideIcon> = {
  thermometer: Thermometer,
  tag: Tag,
  truck: Truck,
  sparkles: Sparkles,
  repeat: Repeat,
  gauge: Gauge,
};

export function AgenticAlertCard({
  alert,
  onResolve,
  showDomainTag = false,
}: {
  alert: AgenticAlert;
  onResolve: (id: string) => void;
  showDomainTag?: boolean;
}) {
  const sev = SEVERITY_META[alert.severity];
  const domain = DOMAIN_META[alert.domain];
  const DomainIcon = DOMAIN_ICONS[domain.icon] ?? Sparkles;

  // Which recommended actions the employee has approved. Starts empty so the
  // AI never acts on its own — a human must opt into each step.
  const [approved, setApproved] = useState<Set<number>>(() => new Set());
  const toggle = (i: number) =>
    setApproved((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  const allApproved = alert.actions.length > 0 && approved.size === alert.actions.length;
  const canApply = approved.size > 0;

  if (alert.resolved) {
    return (
      <div className="rounded-xl border border-success/40 bg-success/5 p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 shrink-0 text-success" />
          <span className="text-sm font-bold text-success">Resolved · {alert.title}</span>
          {showDomainTag ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              <DomainIcon className="h-3 w-3" /> {domain.label}
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-sm text-foreground">{alert.resolutionNote}</p>
        <ul className="mt-3 space-y-2">
          {alert.actions.map((a) => (
            <li key={a.label} className="flex items-start gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              {a.label}
            </li>
          ))}
          <li className="flex items-start gap-2 text-sm font-medium text-foreground">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            Approved by you — {alert.confirmLabel}
          </li>
        </ul>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-xl border-2 bg-card ${sev.border}`}>
      <div className={`flex items-center gap-2 border-b px-4 py-2.5 ${sev.headerBg}`}>
        <AlertTriangle className={`h-4 w-4 shrink-0 ${sev.headerText}`} />
        <span className={`text-sm font-bold ${sev.headerText}`}>
          {sev.label} · {alert.title}
        </span>
        {alert.eta ? <span className={`ml-auto text-xs font-semibold ${sev.headerText}`}>{alert.eta}</span> : null}
      </div>
      <div className="space-y-4 p-4">
        {showDomainTag ? (
          <Link
            to={alert.linkTo ?? domain.route}
            className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <DomainIcon className="h-3 w-3" /> {domain.label}
          </Link>
        ) : null}

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Problem</p>
          <p className="mt-0.5 text-sm text-foreground">{alert.problem}</p>
        </div>

        <div className="rounded-lg bg-primary/5 p-3">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
            <Sparkles className="h-3.5 w-3.5" /> AI diagnosis
          </p>
          <p className="mt-1 text-sm text-foreground">{alert.diagnosis}</p>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Recommended actions</p>
            <span className="text-sm font-bold tabular-nums text-destructive">{money(alert.valueAtRisk)} at risk</span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">Review and approve each step — nothing runs until you say so.</p>
          <ul className="mt-2 space-y-1.5">
            {alert.actions.map((act, i) => {
              const Icon = act.icon ? ACTION_ICONS[act.icon] : undefined;
              const checked = approved.has(i);
              return (
                <li key={act.label}>
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    aria-pressed={checked}
                    className={`flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left text-sm transition-colors ${
                      checked ? 'border-primary/40 bg-primary/5 text-foreground' : 'border-border hover:bg-muted/60 text-foreground'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        checked ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40'
                      }`}
                    >
                      {checked ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {Icon ? <Icon className="h-3.5 w-3.5 text-muted-foreground" /> : null}
                      {act.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <Button className="w-full gap-2" disabled={!canApply} onClick={() => onResolve(alert.id)}>
            <PackageCheck className="h-4 w-4" />
            {alert.confirmLabel}
            {canApply && !allApproved ? ` (${approved.size} of ${alert.actions.length})` : ''}
          </Button>
          {!canApply ? (
            <p className="mt-1.5 text-center text-xs text-muted-foreground">Select at least one action to approve.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
