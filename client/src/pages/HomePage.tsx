import { Link } from 'react-router';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import { Beef, Croissant, Sandwich, Carrot, Fish, Store, Building2, ChevronRight } from 'lucide-react';
import { DEPARTMENTS } from '../lib/departments';
import { useAppStore } from '../store/AppStore';
import type { DepartmentId } from '../lib/types';

const DEPT_ICON: Record<DepartmentId, typeof Beef> = {
  meat: Beef,
  bakery: Croissant,
  deli: Sandwich,
  produce: Carrot,
  seafood: Fish,
};

export function HomePage() {
  const { currentStore } = useAppStore();

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-24">
      <div className="pt-2">
        <h2 className="text-2xl font-bold text-foreground">What are you tracking today?</h2>
        <p className="text-sm text-muted-foreground">
          Forecast and shrink, side by side — for {currentStore.name}. Choose a view to start.
        </p>
      </div>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Department Lead</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((d) => {
            const Icon = DEPT_ICON[d.id];
            return (
              <Link key={d.id} to={`/dept/${d.id}`}>
                <Card className="transition-colors hover:border-primary/50 hover:bg-accent/30">
                  <CardContent className="flex items-center gap-3 p-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{d.name}</p>
                      <p className="text-xs text-muted-foreground">Forecast + quick logging</p>
                    </div>
                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Leadership</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/manager">
            <Card className="transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Store className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">Store Manager</p>
                  <p className="text-xs text-muted-foreground">Rollup, trends, $ impact, ShrinkChat</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/district">
            <Card className="transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">District</p>
                  <p className="text-xs text-muted-foreground">Compare across stores</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        </div>
      </section>
    </div>
  );
}
