import { useMemo } from 'react';
import { Link } from 'react-router';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import { Store, Building2, Truck, ChevronRight, type LucideIcon } from 'lucide-react';
import { filterEntries, makeRange, totalDollars } from '../lib/rollup';
import { money, num } from '../lib/format';
import { CalculatedTag } from '../components/CalculatedTag';
import { useAppStore } from '../store/AppStore';

export function LeadershipPage() {
  const { currentStore, stores, shrinkEntries, storeId } = useAppStore();

  const stats = useMemo(() => {
    const storeWeek = totalDollars(
      filterEntries(shrinkEntries, { store_id: storeId, range: makeRange('this-week') })
    );
    const suppliers = new Set(shrinkEntries.filter((e) => e.supplier_id).map((e) => e.supplier_id)).size;
    return { storeWeek, suppliers, storeCount: stores.length };
  }, [shrinkEntries, storeId, stores.length]);

  const cards: { to: string; icon: LucideIcon; title: string; subtitle: string; statLabel: string; statValue: string }[] = [
    {
      to: '/manager',
      icon: Store,
      title: 'Store Manager',
      subtitle: 'Store rollup, markdowns & ShrinkChat',
      statLabel: `Shrink this week · ${currentStore.name}`,
      statValue: money(stats.storeWeek),
    },
    {
      to: '/district',
      icon: Building2,
      title: 'District',
      subtitle: 'Compare shrink across stores',
      statLabel: 'Stores compared',
      statValue: num(stats.storeCount),
    },
    {
      to: '/suppliers',
      icon: Truck,
      title: 'Suppliers',
      subtitle: 'Shrink by supplier & brand, chain-wide',
      statLabel: 'Suppliers tracked',
      statValue: num(stats.suppliers),
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Leadership</h2>
        <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          Store, district and supplier views for managers &amp; leaders. <CalculatedTag />
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.to} to={c.to} className="block h-full">
              <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
                <CardContent className="flex h-full flex-col p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{c.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{c.subtitle}</p>
                    </div>
                    <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between border-t border-border pt-3">
                    <span className="truncate text-xs text-muted-foreground">{c.statLabel}</span>
                    <span className="shrink-0 text-lg font-bold tabular-nums text-foreground">{c.statValue}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
