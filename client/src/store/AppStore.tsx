import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { buildDataset } from '../lib/mockData';
import type { Dataset, DepartmentId, ShrinkEntry, Store, TodayForecastItem } from '../lib/types';

interface NewEntryInput {
  store_id: string;
  department_id: DepartmentId;
  category: string;
  sku: string;
  item_name: string;
  qty: number;
  unit_cost: number;
  notes?: string;
  photo?: string;
}

interface AppStore {
  dataset: Dataset;
  entries: ShrinkEntry[];
  addEntry: (input: NewEntryInput) => void;
  storeId: string;
  setStoreId: (id: string) => void;
  currentStore: Store;
  stores: Store[];
  /** today's forecast lines for the selected store, by department */
  todayForStore: (dept?: DepartmentId) => TodayForecastItem[];
}

const Ctx = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const dataset = useMemo(() => buildDataset(), []);
  const [entries, setEntries] = useState<ShrinkEntry[]>(dataset.entries);
  const [storeId, setStoreId] = useState<string>(dataset.stores[0].id);

  const addEntry = (input: NewEntryInput) => {
    const entry: ShrinkEntry = {
      ...input,
      id: `sk-user-${Date.now().toString(36)}`,
      reason_code: input.category,
      timestamp: new Date().toISOString(),
    };
    setEntries((prev) => [entry, ...prev]);
  };

  const value = useMemo<AppStore>(() => {
    const currentStore = dataset.stores.find((s) => s.id === storeId) ?? dataset.stores[0];
    return {
      dataset,
      entries,
      addEntry,
      storeId,
      setStoreId,
      currentStore,
      stores: dataset.stores,
      todayForStore: (dept?: DepartmentId) =>
        dataset.today.filter(
          (t) => t.sku.startsWith(`${storeId}:`) && (!dept || t.department_id === dept)
        ),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset, entries, storeId]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore(): AppStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppStore must be used within AppStoreProvider');
  return v;
}
