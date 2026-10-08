import { ArrowDownRight, ArrowUpRight, Wrench } from 'lucide-react';
import { money } from '../lib/format';
import type { PaceAlert } from '../lib/pace';
import { cn } from '../lib/utils';

const SEV: Record<string, string> = {
  high: 'border-l-destructive',
  warn: 'border-l-warning',
  info: 'border-l-primary',
};

export function PaceAlertCard({ alert }: { alert: PaceAlert }) {
  const Icon = alert.kind === 'pace-over' ? ArrowUpRight : alert.kind === 'yield' ? Wrench : ArrowDownRight;
  const iconTone = alert.kind === 'pace-over' ? 'text-success' : alert.severity === 'high' ? 'text-destructive' : 'text-warning';
  return (
    <div className={cn('rounded-lg border border-l-4 bg-card p-3.5 shadow-sm', SEV[alert.severity])}>
      <div className="flex items-start gap-2.5">
        <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', iconTone)} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{alert.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{alert.detail}</p>
          <div className="mt-2 rounded-md bg-muted/60 px-2.5 py-1.5">
            <p className="text-xs font-medium text-foreground">
              <span className="text-primary">Recommended: </span>
              {alert.action}
            </p>
          </div>
          {alert.dollarImpact > 0 ? (
            <p className="mt-1.5 text-xs text-muted-foreground">
              Shrink exposure if unaddressed: <span className="font-semibold text-destructive">{money(alert.dollarImpact)}</span>
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
