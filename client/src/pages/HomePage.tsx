import { useMemo } from 'react';
import { Link } from 'react-router';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import {
  Beef,
  Croissant,
  Sandwich,
  Carrot,
  Fish,
  Store,
  Building2,
  ChevronRight,
  Package,
  Truck,
  Repeat,
  Calculator,
  Thermometer,
  Sparkles,
  SlidersHorizontal,
  TrendingUp,
  TrendingDown,
  type LucideIcon,
} from 'lucide-react';
import { DEPARTMENTS } from '../lib/departments';
import { filterEntries, lastNWeeks, dollarsInRange } from '../lib/rollup';
import { money, signedPct } from '../lib/format';
import { useAppStore } from '../store/AppStore';
import type { DepartmentId } from '../lib/types';

const DEPT_ICON: Partial<Record<DepartmentId, LucideIcon>> = {
  meat: Beef,
  bakery: Croissant,
  deli: Sandwich,
  produce: Carrot,
  seafood: Fish,
};

// A single compact navigation tile. One shape for every card on the home
// screen so the grid reads cleanly and stays small.
function Tile({
  to,
  icon: Icon,
  title,
  subtitle,
  accent = false,
}: {
  to: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  accent?: boolean;
}) {
  return (
    <Link to={to} className="block h-full">
      <Card
        className={`h-full transition-colors ${
          accent
            ? 'border-primary/30 bg-primary/5 hover:border-primary/60 hover:bg-primary/10'
            : 'hover:border-primary/50 hover:bg-accent/30'
        }`}
      >
        <CardContent className="flex items-center gap-2.5 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{title}</p>
            <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
          </div>
          <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
        </CardContent>
      </Card>
    </Link>
  );
}

// Tiny inline sparkline for the 6-week shrink trend.
function Sparkline({ points }: { points: number[] }) {
  const w = 200;
  const h = 52;
  const pad = 4;
  if (points.length < 2) return null;
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const range = max - min || 1;
  const step = (w - pad * 2) / (points.length - 1);
  const coords = points.map((v, i) => [pad + i * step, h - pad - ((v - min) / range) * (h - pad * 2)] as const);
  const line = coords.map((c, i) => `${i ? 'L' : 'M'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
  const area = `${line} L${coords[coords.length - 1][0].toFixed(1)},${h - pad} L${coords[0][0].toFixed(1)},${h - pad} Z`;
  const last = coords[coords.length - 1];
  return (
    <svg width={w} height={h} role="img" aria-label="Six-week shrink trend">
      <path d={area} fill="var(--primary)" opacity={0.12} />
      <path d={line} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r={3} fill="var(--primary)" />
    </svg>
  );
}

// Leadership tiles mirror the top navigation, in the same order.
const LEADERSHIP: { to: string; icon: LucideIcon; title: string; subtitle: string; accent?: boolean }[] = [
  { to: '/action-center', icon: Sparkles, title: 'AI Action Center', subtitle: 'Open risks & recommended actions', accent: true },
  { to: '/manager', icon: Store, title: 'Store Manager', subtitle: 'Store rollup, markdowns & chat' },
  { to: '/suppliers', icon: Truck, title: 'Suppliers', subtitle: 'Shrink by supplier & brand' },
  { to: '/markdown-trends', icon: Repeat, title: 'Markdown Trends', subtitle: "What's chronically marked down" },
  { to: '/cold-chain', icon: Thermometer, title: 'Cold Chain', subtitle: 'Cooler temps & spoilage alerts' },
  { to: '/district', icon: Building2, title: 'District', subtitle: 'Compare across stores' },
  { to: '/settings', icon: SlidersHorizontal, title: 'Markdown Settings', subtitle: 'Discount tiers & timing' },
  { to: '/roi', icon: Calculator, title: 'ROI Calculator', subtitle: 'Model the dollar impact' },
];

export function HomePage() {
  const { currentStore, shrinkEntries, storeId } = useAppStore();

  // High-level trend: shrink $ per week across the last 6 weeks for this store.
  const trend = useMemo(() => {
    const scoped = filterEntries(shrinkEntries, { store_id: storeId });
    const weeks = lastNWeeks(6);
    const series = weeks.map((w) => Math.round(dollarsInRange(scoped, w.start, w.end)));
    const thisWeek = series[series.length - 1] ?? 0;
    const lastWeek = series[series.length - 2] ?? 0;
    const deltaPct = lastWeek > 0 ? (thisWeek - lastWeek) / lastWeek : 0;
    const total = series.reduce((s, v) => s + v, 0);
    return { series, thisWeek, lastWeek, deltaPct, total };
  }, [shrinkEntries, storeId]);

  const down = trend.deltaPct <= 0; // less shrink week-over-week is good
  const DeltaIcon = down ? TrendingDown : TrendingUp;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-24">
      <div className="pt-2">
        <h2 className="text-2xl font-bold text-foreground">Plan tight. Catch shrink early.</h2>
        <p className="text-sm text-muted-foreground">
          Ingredient-level prep, real-time pace, and markdown timing for {currentStore.name}. Choose a view.
        </p>
      </div>

      {/* ---- Shrink trend snapshot ------------------------------------- */}
      <Card className="shadow-sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-5 p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Shrink this week · {currentStore.name}
            </p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-3xl font-bold tabular-nums text-foreground">{money(trend.thisWeek)}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  down ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'
                }`}
              >
                <DeltaIcon className="h-3.5 w-3.5" />
                {signedPct(trend.deltaPct)} vs last week
              </span>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {down ? 'Trending down week over week — fewer losses.' : 'Trending up week over week — worth a look.'} 6-week total{' '}
              {money(trend.total)}, calculated from POS + inventory.
            </p>
          </div>
          <div className="flex flex-col items-end">
            <Sparkline points={trend.series} />
            <span className="mt-1 text-[11px] text-muted-foreground">Last 6 weeks</span>
          </div>
        </CardContent>
      </Card>

      {/* ---- Department Lead ------------------------------------------- */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Department Lead</h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((d) => (
            <Tile
              key={d.id}
              to={`/dept/${d.id}`}
              icon={DEPT_ICON[d.id] ?? Package}
              title={d.name}
              subtitle="Prep · pace · markdowns"
            />
          ))}
          <Tile to="/center" icon={Package} title="Center Store" subtitle="Expiration-walk pull logging" />
        </div>
      </section>

      {/* ---- Leadership (mirrors the top nav) -------------------------- */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Leadership</h3>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {LEADERSHIP.map((t) => (
            <Tile key={t.to} to={t.to} icon={t.icon} title={t.title} subtitle={t.subtitle} accent={t.accent} />
          ))}
        </div>
      </section>
    </div>
  );
}
