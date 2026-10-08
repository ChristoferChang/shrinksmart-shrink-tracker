import { Card, CardContent } from '@databricks/appkit-ui/react';
import { num, money } from '../lib/format';

// "Plan vs. produced vs. sold vs. lost" — the connective strip shown on
// every department view, tying the forecast to execution and shrink.
export function PlanStrip({
  forecast,
  produced,
  sold,
  lostDollars,
  unit,
}: {
  forecast: number;
  produced: number;
  sold: number;
  lostDollars: number;
  unit: string;
}) {
  const cells = [
    { label: 'Planned', value: num(forecast), sub: unit, bar: 'bg-muted-foreground/30' },
    { label: 'Produced', value: num(produced), sub: unit, bar: 'bg-primary/70' },
    { label: 'Sold so far', value: num(sold), sub: unit, bar: 'bg-success' },
    { label: 'Lost', value: money(lostDollars), sub: 'shrink $', bar: 'bg-destructive' },
  ];
  return (
    <Card className="shadow-sm">
      <CardContent className="p-0">
        <div className="grid grid-cols-2 divide-x divide-y sm:grid-cols-4 sm:divide-y-0">
          {cells.map((c) => (
            <div key={c.label} className="p-4">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${c.bar}`} />
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.label}</p>
              </div>
              <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{c.value}</p>
              <p className="text-xs text-muted-foreground">{c.sub}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
