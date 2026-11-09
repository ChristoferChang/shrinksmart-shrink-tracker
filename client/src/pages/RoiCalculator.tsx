import { useState } from 'react';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import { ArrowDownRight, Calculator, TrendingUp } from 'lucide-react';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { money, num } from '../lib/format';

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

const fmtRevenue = (v: number) => `$${Math.round(v / 1_000_000)}M`;
const fmtPct1 = (v: number) => `${v.toFixed(1)}%`;
const fmtPct0 = (v: number) => `${Math.round(v)}%`;

export function RoiCalculator() {
  // Slider state is held in human units (dollars / percentage points / count).
  const [revenue, setRevenue] = useState(40_000_000);
  const [stores, setStores] = useState(1400);
  const [shrinkRate, setShrinkRate] = useState(2.0);
  const [reduction, setReduction] = useState(15);
  const [margin, setMargin] = useState(2.0);

  // Per-store economics, then scaled across the whole business.
  const perStoreShrink = revenue * (shrinkRate / 100);
  const perStoreSavings = perStoreShrink * (reduction / 100);
  const totalShrink = perStoreShrink * stores;
  const savings = perStoreSavings * stores;
  const shrinkAfter = totalShrink - savings;
  const equivSales = savings / (margin / 100);

  // Animated display values for a responsive feel.
  const aSavings = useAnimatedNumber(savings);
  const aEquiv = useAnimatedNumber(equivSales);
  const aTotalShrink = useAnimatedNumber(totalShrink);
  const aShrinkAfter = useAnimatedNumber(shrinkAfter);
  const aPerStore = useAnimatedNumber(perStoreSavings);

  const afterPct = totalShrink > 0 ? (shrinkAfter / totalShrink) * 100 : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-24">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <Calculator className="h-6 w-6 text-primary" /> Value &amp; ROI Calculator
        </h2>
        <p className="text-sm text-muted-foreground">
          Model the dollar impact of catching shrink earlier across the whole business. Set the per-store assumptions and store count on the left and see the value it returns on the right.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ---- Assumptions ---------------------------------------------- */}
        <Card className="shadow-sm">
          <CardContent className="space-y-7 p-6">
            <div>
              <h3 className="text-base font-semibold text-foreground">Assumptions</h3>
              <p className="text-xs text-muted-foreground">Per-store economics, scaled across the business. Everything updates live.</p>
            </div>
            <AssumptionSlider
              label="Average revenue per store"
              hint="Typical annual grocery sales"
              value={revenue}
              min={10_000_000}
              max={100_000_000}
              step={1_000_000}
              onChange={setRevenue}
              format={fmtRevenue}
            />
            <AssumptionSlider
              label="Number of stores"
              hint="Stores in scope across the business"
              value={stores}
              min={100}
              max={1600}
              step={10}
              onChange={setStores}
              format={(v) => num(v)}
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
              label="Store net profit margin"
              hint="Used to translate savings into sales"
              value={margin}
              min={1.0}
              max={5.0}
              step={0.1}
              onChange={setMargin}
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
                A {fmtPct0(reduction)} reduction on {compactMoney(aTotalShrink)} of annual shrink across {num(stores)} stores — about {money(Math.round(aPerStore))} per store, recovered straight to the bottom line.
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
            Illustrative model for planning. Savings = revenue per store × shrink rate × reduction × number of stores. Equivalent sales = savings ÷ net margin.
          </p>
        </div>
      </div>
    </div>
  );
}
