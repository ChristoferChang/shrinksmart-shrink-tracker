import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { MARKDOWN_ITEMS, MARKDOWN_OUTCOMES, STORES, initialMarkdownConfig, seedShrinkEntries } from '../lib/catalog';
import type {
  DepartmentId,
  MarkdownAction,
  MarkdownConfigState,
  MarkdownItem,
  MarkdownOutcome,
  ShrinkEntry,
  Store,
} from '../lib/types';

// Lead-added context on an already-detected (calculated) shrink event.
interface ShrinkContext {
  shrink_category: string | null;
  notes?: string | null;
  photo?: string;
}

interface AppStore {
  storeId: string;
  setStoreId: (id: string) => void;
  stores: Store[];
  currentStore: Store;

  shrinkEntries: ShrinkEntry[];
  // Shrink is calculated from feeds — the lead only adds optional context.
  addContext: (entryId: string, ctx: ShrinkContext) => void;

  markdownItems: MarkdownItem[]; // live, all stores
  markdownActions: MarkdownAction[];
  markDown: (itemId: string, pct: number) => void;
  recordSale: (itemId: string, n?: number) => void;
  markdownTakenFor: (itemId: string) => MarkdownAction | undefined;

  checkedTasks: Set<string>;
  toggleTask: (id: string) => void;

  markdownItemsForStore: (dept?: DepartmentId) => MarkdownItem[];

  // Configurable markdown settings (live — edits affect recommendations now)
  markdownConfig: MarkdownConfigState;
  markdownOutcomes: MarkdownOutcome[];
  updateDeptTier: (dept: DepartmentId, pct: number, hours: number) => void;
  updateItemTier: (itemId: string, pct: number, hours: number) => void;
  toggleItemUseDefault: (itemId: string) => void;
}

const Ctx = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [storeId, setStoreId] = useState<string>(STORES[0].id);
  const [shrinkEntries, setShrinkEntries] = useState<ShrinkEntry[]>(() => seedShrinkEntries());
  const [markdownItems, setMarkdownItems] = useState<MarkdownItem[]>(() => MARKDOWN_ITEMS.map((m) => ({ ...m })));
  const [markdownActions, setMarkdownActions] = useState<MarkdownAction[]>([]);
  const [checkedTasks, setCheckedTasks] = useState<Set<string>>(() => new Set());
  const [markdownConfig, setMarkdownConfig] = useState<MarkdownConfigState>(() => initialMarkdownConfig());

  const value = useMemo<AppStore>(() => {
    const currentStore = STORES.find((s) => s.id === storeId) ?? STORES[0];

    const addContext = (entryId: string, ctx: ShrinkContext) => {
      setShrinkEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? { ...e, shrink_category: ctx.shrink_category, reason_code: ctx.shrink_category, notes: ctx.notes ?? e.notes, photo: ctx.photo ?? e.photo }
            : e
        )
      );
    };

    const markDown = (itemId: string, pct: number) => {
      const item = markdownItems.find((m) => m.id === itemId);
      setMarkdownActions((prev) => [
        ...prev.filter((a) => a.markdown_item_id !== itemId),
        { markdown_item_id: itemId, markdown_pct_applied: pct, qty_at_markdown: item?.qty_remaining ?? 0, timestamp: new Date().toISOString() },
      ]);
    };

    const recordSale = (itemId: string, n = 1) => {
      setMarkdownItems((prev) => prev.map((m) => (m.id === itemId ? { ...m, qty_remaining: Math.max(0, m.qty_remaining - n) } : m)));
    };

    const toggleTask = (id: string) => {
      setCheckedTasks((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    };

    const stamp = () => new Date().toISOString();

    const updateDeptTier = (dept: DepartmentId, pct: number, hours: number) => {
      setMarkdownConfig((prev) => ({
        ...prev,
        departmentDefaults: {
          ...prev.departmentDefaults,
          [dept]: (prev.departmentDefaults[dept] ?? []).map((t) =>
            t.markdown_pct === pct ? { ...t, assumed_hours_to_sell: hours, last_updated: stamp() } : t
          ),
        },
      }));
    };

    const updateItemTier = (itemId: string, pct: number, hours: number) => {
      setMarkdownConfig((prev) => {
        const ov = prev.itemOverrides[itemId];
        if (!ov) return prev;
        return {
          ...prev,
          itemOverrides: {
            ...prev.itemOverrides,
            [itemId]: {
              ...ov,
              tiers: ov.tiers.map((t) =>
                t.markdown_pct === pct ? { ...t, assumed_hours_to_sell: hours, last_updated: stamp() } : t
              ),
            },
          },
        };
      });
    };

    const toggleItemUseDefault = (itemId: string) => {
      setMarkdownConfig((prev) => {
        const existing = prev.itemOverrides[itemId];
        if (existing) {
          return { ...prev, itemOverrides: { ...prev.itemOverrides, [itemId]: { ...existing, useDefault: !existing.useDefault } } };
        }
        const item = MARKDOWN_ITEMS.find((m) => m.id === itemId);
        if (!item) return prev;
        const base = (prev.departmentDefaults[item.department_id] ?? []).map((t) => ({ ...t, last_updated: stamp() }));
        return { ...prev, itemOverrides: { ...prev.itemOverrides, [itemId]: { useDefault: false, tiers: base } } };
      });
    };

    return {
      storeId,
      setStoreId,
      stores: STORES,
      currentStore,
      shrinkEntries,
      addContext,
      markdownItems,
      markdownActions,
      markDown,
      recordSale,
      markdownTakenFor: (itemId: string) => markdownActions.find((a) => a.markdown_item_id === itemId),
      checkedTasks,
      toggleTask,
      markdownItemsForStore: (dept?: DepartmentId) =>
        markdownItems.filter((m) => m.store_id === storeId && (!dept || m.department_id === dept)),
      markdownConfig,
      markdownOutcomes: MARKDOWN_OUTCOMES,
      updateDeptTier,
      updateItemTier,
      toggleItemUseDefault,
    };
  }, [storeId, shrinkEntries, markdownItems, markdownActions, checkedTasks, markdownConfig]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore(): AppStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppStore must be used within AppStoreProvider');
  return v;
}
