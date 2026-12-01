import { useState } from 'react';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import { ArrowDownRight, Calculator, Target, TrendingUp } from 'lucide-react';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { money } from '../lib/format';

/** Compact dollars for large chain-wide figures (e.g. $168.0M, $8.4B). */
function compactMoney(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return money(n);
}

/** A thick, tactile range slider with a live value readout. */
function AssumptionSlider({
  label,
  hint,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  const filled = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <span className="shrink-0 text-2xl font-bold tabular-nums text-primary">{format(value)}</span>
      </div>
      <input
        type="range"
        className="roi-slider mt-3"
        autoComplete="off"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ background: `linear-gradient(to right, var(--primary) ${filled}%, var(--muted) ${filled}%)` }}
        aria-label={label}
      />
      <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-muted-foreground">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

const fmtRevenue = (v: number) => `$${(v / 1_000_000_000).toFixed(1)}B`;
const fmtPct1 = (v: number) => `${v.toFixed(1)}%`;
const fmtPct0 = (v: number) => `${Math.round(v)}%`;

// Industry context: operating margin slipped ~0.9 pts year over year (6.9% →
// 6.0% of sales), with higher shrink cited as a driver. The operating-margin
// slider sets today's margin; recovered shrink lifts it back toward prior-year.
const OP_MARGIN_PRIOR = 6.9;

export function RoiCalculator() {
  // Slider state is held in human units (dollars / percentage points).
  const [revenue, setRevenue] = useState(65_000_000_000);
  const [shrinkRate, setShrinkRate] = useState(2.0);
  const [reduction, setReduction] = useState(15);
  const [opMargin, setOpMargin] = useState(6.0);

  // Business-wide calculations.
  const totalShrink = revenue * (shrinkRate / 100);
  const savings = totalShrink * (reduction / 100);
  const shrinkAfter = totalShrink - savings;
  const equivSales = savings / (opMargin / 100);

  // Animated display values for a responsive feel.
  const aSavings = useAnimatedNumber(savings);
  const aEquiv = useAnimatedNumber(equivSales);
  const aTotalShrink = useAnimatedNumber(totalShrink);
  const aShrinkAfter = useAnimatedNumber(shrinkAfter);

  const afterPct = totalShrink > 0 ? (shrinkAfter / totalShrink) * 100 : 0;

  // How much operating margin the modeled savings add back (points of sales),
  // and how far that moves today's margin toward the prior-year level.
  const recoveredPts = revenue > 0 ? (savings / revenue) * 100 : 0;
  const newMargin = opMargin + recoveredPts;
  const gapPts = Math.max(0, OP_MARGIN_PRIOR - opMargin);
  const gapClosedPct = gapPts > 0 ? Math.min(100, (recoveredPts / gapPts) * 100) : 100;
  const aRecovered = useAnimatedNumber(recoveredPts);
  const aGapClosed = useAnimatedNumber(gapClosedPct);
  const aNewMargin = useAnimatedNumber(newMargin);
  const aMarginToday = useAnimatedNumber(opMargin);

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Calculator className="h-6 w-6 text-primary" /> Value &amp; ROI Calculator
        </h2>
        <p className="text-sm text-muted-foreground">
          Model the dollar impact of catching shrink earlier across the whole business. Set the assumptions on the left and see the value it returns on the right.
        </p>
      </div>

      {/* ---- Closing the operating-margin gap --------------------------- */}
      <Card className="shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Target className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold text-foreground">Closing the operating-margin gap</h3>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Operating profit margin slipped about <span className="font-semibold text-foreground">0.9 points</span> year over year — from{' '}
                <span className="font-semibold text-foreground">{fmtPct1(OP_MARGIN_PRIOR)}</span> to{' '}
                <span className="font-semibold text-foreground">6.0%</span> of sales. Gross margin tightened to 25.0% from 25.3%,
                with <span className="font-semibold text-foreground">higher shrink</span> named as a driver alongside higher fuel costs and faster
                growth in lower-margin pharmacy. Of those, shrink is the lever most within the stores&apos; control.
              </p>

              <div className="mt-5 max-w-3xl">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span>Today {fmtPct1(aMarginToday)}</span>
                  <span>Prior-year {fmtPct1(OP_MARGIN_PRIOR)}</span>
                </div>
                <div className="relative mt-1.5 h-3 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-500 ease-out"
                    style={{ width: `${aGapClosed}%` }}
                  />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-foreground">
                  The <span className="font-bold text-primary">{compactMoney(aSavings)}</span> recovered by catching shrink earlier (modeled below) adds back about{' '}
                  <span className="font-bold text-primary">{aRecovered.toFixed(2)} pts</span> of operating margin — lifting it from{' '}
                  <span className="font-semibold text-foreground">{fmtPct1(aMarginToday)}</span> toward{' '}
                  <span className="font-bold text-primary">{fmtPct1(aNewMargin)}</span> and closing{' '}
                  <span className="font-bold text-primary">{Math.round(aGapClosed)}%</span> of the gap to the prior-year {fmtPct1(OP_MARGIN_PRIOR)}, with no new sales required.
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  Source: Publix Super Markets, Inc. Form 10-Q for the quarterly period ended September 26, 2026.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ---- Assumptions ---------------------------------------------- */}
        <Card className="shadow-sm">
          <CardContent className="space-y-7 p-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">Assumptions</h3>
              <p className="text-xs text-muted-foreground">Business-wide inputs. Everything updates live.</p>
            </div>
            <AssumptionSlider
              label="Total annual revenue"
              hint="Grocery sales across the entire business"
              value={revenue}
              min={1_000_000_000}
              max={100_000_000_000}
              step={100_000_000}
              onChange={setRevenue}
              format={fmtRevenue}
            />
            <AssumptionSlider
              label="Current shrink rate"
              hint="Shrink as a share of revenue"
              value={shrinkRate}
              min={0.5}
              max={5.0}
              step={0.1}
              onChange={setShrinkRate}
              format={fmtPct1}
            />
            <AssumptionSlider
              label="Expected shrink reduction"
              hint="Improvement from catching shrink earlier"
              value={reduction}
              min={5}
              max={50}
              step={1}
              onChange={setReduction}
              format={fmtPct0}
            />
            <AssumptionSlider
              label="Operating profit margin"
              hint="Operating profit as a share of sales — today's level"
              value={opMargin}
              min={1.0}
              max={10.0}
              step={0.1}
              onChange={setOpMargin}
              format={fmtPct1}
            />
          </CardContent>
        </Card>

        {/* ---- Value realized ------------------------------------------- */}
        <div className="space-y-5">
          {/* Hero metric */}
          <Card className="overflow-hidden border-primary/30 bg-primary/5 shadow-sm">
            <CardContent className="p-6">
              <p className="text-xs font-medium uppercase tracking-wide text-primary/80">Annual savings across the business</p>
              <p className="mt-1 text-5xl font-extrabold tabular-nums leading-none text-primary sm:text-6xl">
                {compactMoney(aSavings)}
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                A {fmtPct0(reduction)} reduction on {compactMoney(aTotalShrink)} of annual shrink — recovered straight to operating profit.
              </p>
            </CardContent>
          </Card>

          {/* Insight card */}
          <Card className="shadow-sm">
            <CardContent className="flex gap-3 p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <TrendingUp className="h-5 w-5" />
              </span>
              <p className="text-sm leading-relaxed text-foreground">
                To generate this same profit through top-line revenue, the business would need to sell{' '}
                <span className="font-bold text-primary">{compactMoney(aEquiv)}</span> more in groceries this year.
              </p>
            </CardContent>
          </Card>

          {/* Before / after comparison */}
          <Card className="shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-baseline justify-between">
                <h3 className="text-base font-semibold text-foreground">Annual shrink: before vs. after</h3>
                <span className="flex items-center gap-1 text-sm font-semibold text-primary">
                  <ArrowDownRight className="h-4 w-4" /> {compactMoney(aSavings)} saved
                </span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-8">
                {/* Before */}
                <div className="flex flex-col items-center">
                  <span className="mb-2 text-lg font-bold tabular-nums text-foreground">{compactMoney(aTotalShrink)}</span>
                  <div className="flex h-44 w-full items-end">
                    <div className="w-full rounded-t-lg bg-destructive/80" style={{ height: '100%' }} />
                  </div>
                  <span className="mt-2 text-xs text-muted-foreground">Before app</span>
                </div>
                {/* After */}
                <div className="flex flex-col items-center">
                  <span className="mb-2 text-lg font-bold tabular-nums text-foreground">{compactMoney(aShrinkAfter)}</span>
                  <div className="flex h-44 w-full items-end">
                    <div
                      className="w-full rounded-t-lg bg-primary transition-[height] duration-500 ease-out"
                      style={{ height: `${afterPct}%` }}
                    />
                  </div>
                  <span className="mt-2 text-xs text-muted-foreground">After app</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <p className="px-1 text-xs text-muted-foreground">
            Illustrative model for planning. Savings = total revenue × shrink rate × reduction. Equivalent sales = savings ÷ operating margin.
          </p>
        </div>
      </div>
    </div>
  );
}
