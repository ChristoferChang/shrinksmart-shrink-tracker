import { cn } from '../lib/utils';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import type { ReactNode } from 'react';

type Tone = 'default' | 'success' | 'warning' | 'destructive';

const toneText: Record<Tone, string> = {
  default: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  destructive: 'text-destructive',
};

export function KpiStat({
  label,
  value,
  sub,
  tone = 'default',
  icon,
  className,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('shadow-sm', className)}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          {icon ? <span className="text-muted-foreground">{icon}</span> : null}
        </div>
        <p className={cn('mt-1 text-2xl font-bold tabular-nums', toneText[tone])}>{value}</p>
        {sub ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
      </CardContent>
    </Card>
  );
}
