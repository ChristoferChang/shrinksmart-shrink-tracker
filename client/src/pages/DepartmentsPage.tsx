import { useMemo } from 'react';
import { Link } from 'react-router';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import { Beef, Croissant, Sandwich, Carrot, Fish, Package, ChevronRight, type LucideIcon } from 'lucide-react';
import { ALL_DEPARTMENTS } from '../lib/departments';
import { filterEntries, makeRange, totalDollars } from '../lib/rollup';
import { money } from '../lib/format';
import { CalculatedTag } from '../components/CalculatedTag';
import { useAppStore } from '../store/AppStore';
import type { DepartmentId } from '../lib/types';

const DEPT_ICON: Record<DepartmentId, LucideIcon> = {
  meat: Beef,
  bakery: Croissant,
  deli: Sandwich,
  produce: Carrot,
  seafood: Fish,
  center: Package,
};

const DEPT_DESC: Record<DepartmentId, string> = {
  meat: 'Prep plan · pace · markdowns',
  bakery: 'Prep plan · pace · markdowns',
  deli: 'Prep plan · pace · markdowns',
  produce: 'Prep plan · pace · markdowns',
  seafood: 'Prep plan · pace · markdowns',
  center: 'Expiration-walk pull logging',
};

export function DepartmentsPage() {
  const { currentStore, shrinkEntries, storeId } = useAppStore();

  // This-week shrink per department, so each tile shows where losses sit now.
  const weekByDept = useMemo(() => {
    const range = makeRange('this-week');
    const out: Partial<Record<DepartmentId, number>> = {};
    for (const d of ALL_DEPARTMENTS) {
      out[d.id] = totalDollars(filterEntries(shrinkEntries, { store_id: storeId, department_id: d.id, range }));
    }
    return out;
  }, [shrinkEntries, storeId]);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Departments</h2>
        <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          Choose a department to drill into its prep plan, pace, markdowns and shrink · {currentStore.name} · shrink this week <CalculatedTag />
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ALL_DEPARTMENTS.map((d) => {
          const Icon = DEPT_ICON[d.id];
          const to = d.id === 'center' ? '/center' : `/dept/${d.id}`;
          const week = weekByDept[d.id] ?? 0;
          return (
            <Link key={d.id} to={to} className="block h-full">
              <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
                <CardContent className="flex h-full flex-col p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{d.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{DEPT_DESC[d.id]}</p>
                    </div>
                    <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground">Shrink this week</span>
                    <span className="text-lg font-bold tabular-nums text-foreground">{money(week)}</span>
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
