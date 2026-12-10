import { createBrowserRouter, RouterProvider, NavLink, Outlet } from 'react-router';
import { useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Spinner,
  useIsMobile,
} from '@databricks/appkit-ui/react';
import { Leaf, Menu } from 'lucide-react';
import { AppStoreProvider, useAppStore } from './store/AppStore';
import { useDeltaData } from './store/DeltaData';
import { ShrinkChatPanel } from './components/ShrinkChatPanel';
import { HomePage } from './pages/HomePage';
import { DeptLeadView } from './pages/DeptLeadView';
import { StoreManagerView } from './pages/StoreManagerView';
import { DistrictView } from './pages/DistrictView';
import { DistrictStoreDetail } from './pages/DistrictStoreDetail';
import { MarkdownSettings } from './pages/MarkdownSettings';
import { CenterStoreView } from './pages/CenterStoreView';
import { SupplierAnalytics } from './pages/SupplierAnalytics';
import { MarkdownTrends } from './pages/MarkdownTrends';
import { RoiCalculator } from './pages/RoiCalculator';
import { ColdChain } from './pages/ColdChain';
import { ActionCenterHub } from './pages/ActionCenterHub';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { LeadershipPage } from './pages/LeadershipPage';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/action-center', label: 'AI Action Center', end: false },
  { to: '/departments', label: 'Departments', end: false },
  { to: '/leadership', label: 'Leadership', end: false },
  { to: '/markdown-trends', label: 'Markdown Trends', end: false },
  { to: '/cold-chain', label: 'Cold Chain', end: false },
  { to: '/settings', label: 'Markdown Settings', end: false },
  { to: '/roi', label: 'ROI Calculator', end: false },
];

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-primary text-primary-foreground shadow-sm'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`;

const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block px-3 py-2.5 rounded-md text-base font-medium transition-colors ${
    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`;

function StorePicker({ className }: { className?: string }) {
  const { stores, storeId, setStoreId } = useAppStore();
  return (
    <Select value={storeId} onValueChange={setStoreId}>
      <SelectTrigger className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {stores.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {s.name} · {s.city}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Layout() {
  const isMobile = useIsMobile();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3 md:px-6">
          <NavLink to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Shrink<span className="text-primary">Smart</span>
            </span>
          </NavLink>

          <div className="ml-auto hidden md:block">
            <StorePicker className="w-56" />
          </div>

          <div className="ml-auto md:hidden">
            <Sheet open={mobileNavOpen && isMobile} onOpenChange={setMobileNavOpen}>
              <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
                <Menu className="h-5 w-5" />
                <span className="sr-only">Open navigation</span>
              </Button>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>ShrinkSmart</SheetTitle>
                </SheetHeader>
                <div className="space-y-4 px-4">
                  <nav className="flex flex-col gap-1">
                    {NAV.map((n) => (
                      <NavLink
                        key={n.to}
                        to={n.to}
                        end={n.end}
                        className={mobileNavLinkClass}
                        onClick={() => setMobileNavOpen(false)}
                      >
                        {n.label}
                      </NavLink>
                    ))}
                  </nav>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Active store
                    </p>
                    <StorePicker className="w-full" />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <nav className="hidden items-center gap-1 overflow-x-auto border-t px-4 py-2 md:flex md:px-6">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={navLinkClass}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1 p-4 md:p-6">
        <Outlet />
      </main>

      <ShrinkChatPanel />
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/departments', element: <DepartmentsPage /> },
      { path: '/dept/:deptId', element: <DeptLeadView /> },
      { path: '/center', element: <CenterStoreView /> },
      { path: '/suppliers', element: <SupplierAnalytics /> },
      { path: '/markdown-trends', element: <MarkdownTrends /> },
      { path: '/roi', element: <RoiCalculator /> },
      { path: '/cold-chain', element: <ColdChain /> },
      { path: '/action-center', element: <ActionCenterHub /> },
      { path: '/leadership', element: <LeadershipPage /> },
      { path: '/manager', element: <StoreManagerView /> },
      { path: '/district', element: <DistrictView /> },
      { path: '/district/:storeId', element: <DistrictStoreDetail /> },
      { path: '/settings', element: <MarkdownSettings /> },
      { path: '/settings/:deptId', element: <MarkdownSettings /> },
    ],
  },
]);

// Loads all data from the cchang_demo.shrinksmart Delta tables before rendering
// the app. The store was built around synchronous data, so we gate the whole
// tree on the analytics queries resolving rather than threading loading
// states through every page.
function DeltaGate() {
  const { data, loading, error } = useDeltaData();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <Spinner className="h-8 w-8" />
        <div className="text-center">
          <p className="text-sm font-medium text-foreground">Loading store data</p>
          <p className="text-xs text-muted-foreground">Querying cchang_demo.shrinksmart Delta tables…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle>Couldn&apos;t load store data</CardTitle>
            <CardDescription>
              The cchang_demo.shrinksmart Delta tables could not be queried. Verify the SQL warehouse is running and the
              app has SELECT access, then retry.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4 rounded-md bg-muted p-3 font-mono text-xs text-muted-foreground">
              {error ?? 'Unknown error'}
            </p>
            <Button onClick={() => window.location.reload()}>Retry</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <AppStoreProvider initial={data}>
      <RouterProvider router={router} />
    </AppStoreProvider>
  );
}

export default function App() {
  return <DeltaGate />;
}
