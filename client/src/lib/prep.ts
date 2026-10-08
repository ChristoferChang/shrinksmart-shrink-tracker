import { INGREDIENT_BY_ID, PREP_WINDOWS, PRODUCTS } from './catalog';
import { nowHourDecimal } from './clock';
import type { DepartmentId, PrepWindow } from './types';

export interface PrepTask {
  id: string;
  ingredient_id: string;
  name: string;
  prep_action: string;
  qty: number;
  unit: string;
}

export interface FinishedLine {
  product_id: string;
  name: string;
  forecasted_qty: number;
  sold_qty: number;
}

export interface PrepWindowPlan {
  window: PrepWindow;
  status: 'done' | 'active' | 'upcoming';
  finished: FinishedLine[]; // top-line forecast rolled into this window
  tasks: PrepTask[]; // ingredient-level checklist
}

function roundQty(qty: number, unit: string): number {
  if (unit === 'lb' || unit === 'head') return Math.round(qty * 10) / 10;
  return Math.ceil(qty); // whole counts (slices, rolls, portions, eggs)
}

// Explode the top-line forecast for a department into an ingredient-level,
// time-stamped prep plan grouped by prep window.
export function buildPrepPlan(deptId: DepartmentId): PrepWindowPlan[] {
  const now = nowHourDecimal();
  const windows = PREP_WINDOWS.filter((w) => w.department_id === deptId);
  const products = PRODUCTS.filter((p) => p.department_id === deptId);

  return windows.map((window) => {
    const finished: FinishedLine[] = [];
    // ingredient_id + action → qty
    const agg = new Map<string, PrepTask>();

    for (const product of products) {
      const dp = product.dayparts.find((d) => d.windowKey === window.key);
      if (!dp || dp.forecasted_qty === 0) continue;
      finished.push({
        product_id: product.id,
        name: product.name,
        forecasted_qty: dp.forecasted_qty,
        sold_qty: dp.sold_qty,
      });
      for (const line of product.bom) {
        const ing = INGREDIENT_BY_ID[line.ingredient_id];
        if (!ing) continue;
        const key = `${line.ingredient_id}|${line.prep_action}`;
        const add = dp.forecasted_qty * line.recipe_spec_qty;
        const existing = agg.get(key);
        if (existing) existing.qty += add;
        else
          agg.set(key, {
            id: `${window.key}:${key}`,
            ingredient_id: line.ingredient_id,
            name: ing.name,
            prep_action: line.prep_action,
            qty: add,
            unit: ing.unit,
          });
      }
    }

    const tasks = [...agg.values()]
      .map((t) => ({ ...t, qty: roundQty(t.qty, t.unit) }))
      .sort((a, b) => b.qty * (b.unit === 'lb' ? 10 : 1) - a.qty * (a.unit === 'lb' ? 10 : 1));

    const status: PrepWindowPlan['status'] =
      now >= window.endHour ? 'done' : now >= window.readyByHour ? 'active' : 'upcoming';

    return { window, status, finished, tasks };
  });
}

export function describeTask(t: PrepTask): string {
  const qty = t.unit === 'lb' || t.unit === 'head' ? t.qty.toFixed(1) : String(t.qty);
  const unit = t.unit === 'ea' ? '' : ` ${t.unit}`;
  return `${qty}${unit} ${t.name.toLowerCase()} ${t.prep_action}`;
}
