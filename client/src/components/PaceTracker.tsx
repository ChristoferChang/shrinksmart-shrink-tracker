import { Alert, AlertDescription, AlertTitle, Card, CardContent, Progress } from '@databricks/appkit-ui/react';
import { TrendingDown, Gauge } from 'lucide-react';
import { num, pct, signedPct } from '../lib/format';
import { hourLabelLong } from '../lib/format';
import { NOW_HOUR } from '../lib/mockData';

// Forecast-to-actual tracker: "X% of forecasted units sold by 1pm, on pace".
export function PaceTracker({
  pctThrough,
  pace,
  soldSoFar,
  expectedByNow,
  unit,
}: {
  pctThrough: number;
  pace: number; // soldSoFar / expectedByNow
  soldSoFar: number;
  expectedByNow: number;
  unit: string;
}) {
  const behind = pace < 0.9;
  const ahead = pace > 1.1;
  const status = behind ? 'Behind pace' : ahead ? 'Ahead of pace' : 'On pace';
  const tone = behind ? 'text-destructive' : ahead ? 'text-success' : 'text-success';

  return (
    <Card className="shadow-sm">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Gauge className="h-4 w-4" />
              Forecast-to-actual
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              As of {hourLabelLong(NOW_HOUR)} · {num(soldSoFar)} of {num(expectedByNow)} expected {unit} sold
            </p>
          </div>
          <span className={`shrink-0 text-sm font-semibold ${tone}`}>{status}</span>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>{pct(pctThrough)} of day's forecast sold</span>
            <span className={tone}>{signedPct(pace - 1)} vs. expected</span>
          </div>
          <Progress value={Math.min(100, pctThrough * 100)} />
        </div>

        {behind ? (
          <Alert variant="destructive">
            <TrendingDown className="h-4 w-4" />
            <AlertTitle>Sales pacing below forecast</AlertTitle>
            <AlertDescription>
              Running {signedPct(pace - 1)} vs. the expected pace at this checkpoint. Consider slowing the next prep/bake
              cycle and lining up markdown candidates before close to avoid end-of-day shrink.
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  );
}
