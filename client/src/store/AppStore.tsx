import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { CENTER_PRODUCT_BY_ID, MARKDOWN_ITEMS, MARKDOWN_OUTCOMES, PRODUCT_BY_ID, STORES, initialMarkdownConfig, seedMarkdownEvents, seedShrinkEntries } from '../lib/catalog';
import { seedAgenticAlerts, seedCoolers } from '../lib/agentic';
import type {
  AgenticAlert,
  Cooler,
  DepartmentId,
  MarkdownAction,
  MarkdownConfigState,
  MarkdownEvent,
  MarkdownItem,
  MarkdownOutcome,
  PullLocation,
  ShrinkEntry,
  Store,
} from '../lib/types';

// Lead-added context on an already-detected (calculated) shrink event.
interface ShrinkContext {
  shrink_category: string | null;
  notes?: string | null;
  photo?: string;
}

// A Center Store expiration-walk pull being logged by an associate.
interface CenterPullInput {
  store_id: string;
  center_product_id: string;
  qty: number;
  pull_location: PullLocation;
  logged_by?: string;
  notes?: string | null;
}

interface AppStore {
  storeId: string;
  setStoreId: (id: string) => void;
  stores: Store[];
  currentStore: Store;

  shrinkEntries: ShrinkEntry[];
  // Shrink is calculated from feeds — the lead only adds optional context.
  addContext: (entryId: string, ctx: ShrinkContext) => void;
  // Center Store: the logged expiration-walk pull IS the shrink record.
  logCenterPull: (input: CenterPullInput) => void;

  markdownItems: MarkdownItem[]; // live, all stores
  markdownActions: MarkdownAction[];
  markdownEvents: MarkdownEvent[]; // historical markdown ledger (trends)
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

  // Agentic AI Action Center — shared across pages.
  coolers: Cooler[];
  agenticAlerts: AgenticAlert[];
  resolveAlert: (id: string) => void;
}

const Ctx = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [storeId, setStoreId] = useState<string>(STORES[0].id);
  const [shrinkEntries, setShrinkEntries] = useState<ShrinkEntry[]>(() => seedShrinkEntries());
  const [markdownItems, setMarkdownItems] = useState<MarkdownItem[]>(() => MARKDOWN_ITEMS.map((m) => ({ ...m })));
  const [markdownActions, setMarkdownActions] = useState<MarkdownAction[]>([]);
  const [markdownEvents, setMarkdownEvents] = useState<MarkdownEvent[]>(() => seedMarkdownEvents());
  const [checkedTasks, setCheckedTasks] = useState<Set<string>>(() => new Set());
  const [markdownConfig, setMarkdownConfig] = useState<MarkdownConfigState>(() => initialMarkdownConfig());
  const [coolers, setCoolers] = useState<Cooler[]>(() => seedCoolers());
  const [agenticAlerts, setAgenticAlerts] = useState<AgenticAlert[]>(() => seedAgenticAlerts());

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

    const logCenterPull = (input: CenterPullInput) => {
      const p = CENTER_PRODUCT_BY_ID[input.center_product_id];
      if (!p) return;
      const value = Math.round(input.qty * p.unit_cost * 100) / 100;
      const entry: ShrinkEntry = {
        id: `cs-${Date.now().toString(36)}`,
        store_id: input.store_id,
        department_id: 'center',
        item_name: p.name,
        supplier_id: p.supplier_id,
        supplier_name: p.supplier_name,
        brand_name: p.brand_name,
        product_group: p.product_group,
        detection: 'logged',
        pull_location: input.pull_location,
        pull_category: p.pull_category,
        logged_by: input.logged_by,
        received_qty: 0,
        sold_qty: 0,
        on_hand_qty: 0,
        calculated_shrink_qty: input.qty,
        unit_cost: p.unit_cost,
        calculated_shrink_value: value,
        shrink_qty: input.qty,
        shrink_category: 'expiration',
        reason_code: 'expiration',
        notes: input.notes ?? null,
        timestamp: new Date().toISOString(),
      };
      setShrinkEntries((prev) => [entry, ...prev]);
    };

    const markDown = (itemId: string, pct: number) => {
      const item = markdownItems.find((m) => m.id === itemId);
      const ts = new Date().toISOString();
      setMarkdownActions((prev) => [
        ...prev.filter((a) => a.markdown_item_id !== itemId),
        { markdown_item_id: itemId, markdown_pct_applied: pct, qty_at_markdown: item?.qty_remaining ?? 0, timestamp: ts },
      ]);
      // Also record it in the markdown-trends ledger.
      if (item) {
        const prod = item.product_id ? PRODUCT_BY_ID[item.product_id] : undefined;
        const qty = item.qty_remaining;
        setMarkdownEvents((prev) => [
          {
            id: `mde-${Date.now().toString(36)}`,
            store_id: item.store_id,
            department_id: item.department_id,
            item_name: item.name,
            product_id: item.product_id,
            supplier_id: prod?.supplier_id,
            supplier_name: prod?.supplier_name,
            brand_name: prod?.brand_name,
            product_group: prod?.product_group ?? item.name,
            markdown_pct: pct,
            qty,
            unit_cost: item.unit_cost,
            cost_value: Math.round(qty * item.unit_cost * 100) / 100,
            reason: 'close-of-day',
            timestamp: ts,
          },
          ...prev,
        ]);
      }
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

    const resolveAlert = (id: string) => {
      const alert = agenticAlerts.find((a) => a.id === id);
      if (!alert || alert.resolved) return;
      // Cold-chain alerts physically move product between coolers.
      if (alert.domain === 'cold-chain' && alert.meta?.coolerId) {
        const { coolerId, movedToId, movedToName } = alert.meta;
        setCoolers((prev) => {
          const moved = prev.find((c) => c.store_id === alert.store_id && c.id === coolerId)?.valueAtRisk ?? 0;
          return prev.map((c) => {
            if (c.store_id !== alert.store_id) return c;
            if (c.id === coolerId) return { ...c, valueAtRisk: 0, note: movedToName ? `Product moved to ${movedToName}` : 'Product moved' };
            if (movedToId && c.id === movedToId) return { ...c, valueAtRisk: c.valueAtRisk + moved };
            return c;
          });
        });
      }
      setAgenticAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
    };

    return {
      storeId,
      setStoreId,
      stores: STORES,
      currentStore,
      coolers,
      agenticAlerts,
      resolveAlert,
      shrinkEntries,
      addContext,
      logCenterPull,
      markdownItems,
      markdownActions,
      markdownEvents,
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
  }, [storeId, shrinkEntries, markdownItems, markdownActions, markdownEvents, checkedTasks, markdownConfig, coolers, agenticAlerts]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore(): AppStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppStore must be used within AppStoreProvider');
  return v;
}
