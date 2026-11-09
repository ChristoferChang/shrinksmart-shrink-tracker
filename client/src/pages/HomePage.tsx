import { Link } from 'react-router';
import { Card, CardContent } from '@databricks/appkit-ui/react';
import { Beef, Croissant, Sandwich, Carrot, Fish, Store, Building2, ChevronRight, Package, Truck, Repeat, Calculator, Thermometer, Sparkles } from 'lucide-react';
import { DEPARTMENTS } from '../lib/departments';
import { useAppStore } from '../store/AppStore';
import type { DepartmentId } from '../lib/types';

const DEPT_ICON: Partial<Record<DepartmentId, typeof Beef>> = {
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
        <h2 className="text-2xl font-bold text-foreground">Plan tight. Catch shrink early.</h2>
        <p className="text-sm text-muted-foreground">
          Ingredient-level prep, real-time pace, and markdown timing for {currentStore.name}. Choose a view.
        </p>
      </div>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Department Lead</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((d) => {
            const Icon = DEPT_ICON[d.id] ?? Package;
            return (
              <Link key={d.id} to={`/dept/${d.id}`} className="block h-full">
                <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
                  <CardContent className="flex items-center gap-3 p-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{d.name}</p>
                      <p className="text-xs text-muted-foreground">Prep plan · pace · markdowns</p>
                    </div>
                    <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
          {/* Center Store — expiration-walk logging, no prep/forecast cycle */}
          <Link to="/center" className="block h-full">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Package className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">Center Store</p>
                  <p className="text-xs text-muted-foreground">Expiration-walk pull logging</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Leadership</h3>
        <Link to="/action-center" className="block">
          <Card className="border-primary/30 bg-primary/5 transition-colors hover:border-primary/60 hover:bg-primary/10">
            <CardContent className="flex items-center gap-3 p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary"><Sparkles className="h-5 w-5" /></span>
              <div>
                <p className="font-semibold text-foreground">AI Action Center</p>
                <p className="text-xs text-muted-foreground">Every open shrink risk, and what the AI already did about it</p>
              </div>
              <ChevronRight className="ml-auto h-4 w-4 text-primary" />
            </CardContent>
          </Card>
        </Link>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/manager" className="block h-full">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Store className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-foreground">Store Manager</p>
                  <p className="text-xs text-muted-foreground">Rollup, markdowns, ShrinkChat</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/district" className="block h-full">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-foreground">District Leader</p>
                  <p className="text-xs text-muted-foreground">Compare across stores</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/suppliers" className="block h-full">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Truck className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-foreground">Supplier &amp; Brand</p>
                  <p className="text-xs text-muted-foreground">Shrink by supplier, storewide</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/markdown-trends" className="block h-full">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Repeat className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-foreground">Markdown Trends</p>
                  <p className="text-xs text-muted-foreground">What's chronically marked down</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/cold-chain" className="block h-full">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Thermometer className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-foreground">Cold Chain</p>
                  <p className="text-xs text-muted-foreground">Cooler temps &amp; spoilage alerts</p>
                </div>
                <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/roi" className="block h-full">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-accent/30">
              <CardContent className="flex items-center gap-3 p-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Calculator className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-foreground">Value &amp; ROI Calculator</p>
                  <p className="text-xs text-muted-foreground">Model the dollar impact</p>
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
