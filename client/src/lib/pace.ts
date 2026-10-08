import { PREP_WINDOWS, PRODUCTS, YIELD_TRACKS } from './catalog';
import { fmtClock, nowHourDecimal } from './clock';
import type { DepartmentId } from './types';

export interface PaceAlert {
  id: string;
  department_id: DepartmentId;
  kind: 'pace-under' | 'pace-over' | 'yield';
  severity: 'info' | 'warn' | 'high';
  title: string;
  detail: string;
  action: string;
  dollarImpact: number;
  product_id?: string;
}

// Fraction of a product's daily forecast that "should" have sold by now,
// counting elapsed windows fully and the current window prorated.
function expectedByNow(productId: string): { expected: number; sold: number } {
  const now = nowHourDecimal();
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return { expected: 0, sold: 0 };
  let expected = 0;
  let sold = 0;
  for (const dp of product.dayparts) {
    const w = PREP_WINDOWS.find((x) => x.key === dp.windowKey);
    if (!w) continue;
    sold += dp.sold_qty;
    if (now >= w.endHour) expected += dp.forecasted_qty;
    else if (now > w.startHour) {
      const frac = (now - w.startHour) / (w.endHour - w.startHour);
      expected += dp.forecasted_qty * frac;
    }
  }
  return { expected, sold };
}

export interface ProductPace {
  product_id: string;
  name: string;
  forecastTotal: number;
  soldSoFar: number;
  expected: number;
  pace: number;
}

export function productPaceSummary(deptId: DepartmentId): ProductPace[] {
  return PRODUCTS.filter((p) => p.department_id === deptId).map((p) => {
    const { expected, sold } = expectedByNow(p.id);
    return {
      product_id: p.id,
      name: p.name,
      forecastTotal: p.dayparts.reduce((s, d) => s + d.forecasted_qty, 0),
      soldSoFar: sold,
      expected: Math.round(expected),
      pace: expected > 0 ? sold / expected : 1,
    };
  });
}

export function buildPaceAlerts(deptId: DepartmentId): PaceAlert[] {
  const alerts: PaceAlert[] = [];
  const products = PRODUCTS.filter((p) => p.department_id === deptId);

  for (const product of products) {
    const { expected, sold } = expectedByNow(product.id);
    if (expected < 4) continue;
    const pace = sold / expected;

    if (pace <= 0.8) {
      const over = expected - sold;
      // units prepped beyond likely need → cost exposure
      const impact = Math.round(over * product.unit_cost);
      alerts.push({
        id: `pace-${product.id}`,
        department_id: deptId,
        kind: 'pace-under',
        severity: pace <= 0.7 ? 'high' : 'warn',
        title: `${product.name} pacing ${Math.round((1 - pace) * 100)}% below forecast`,
        detail: `${Math.round(sold)} sold vs. ${Math.round(expected)} expected by ${fmtClock(nowHourDecimal())}. ~${Math.round(over)} units' worth prepped beyond likely need.`,
        action: `Hold the next prep batch; feature ${product.name.replace(' Sub', '')} in tomorrow's sub-of-the-day to pull demand forward.`,
        dollarImpact: impact,
        product_id: product.id,
      });
    } else if (pace >= 1.15) {
      alerts.push({
        id: `pace-${product.id}`,
        department_id: deptId,
        kind: 'pace-over',
        severity: 'info',
        title: `${product.name} demand pacing ${Math.round((pace - 1) * 100)}% above forecast`,
        detail: `${Math.round(sold)} sold vs. ${Math.round(expected)} expected — projected to sell out the remaining prep early.`,
        action: `Start the next batch now to avoid an out-of-stock during the evening rush.`,
        dollarImpact: 0,
        product_id: product.id,
      });
    }
  }

  // Yield tracking (cut departments)
  for (const y of YIELD_TRACKS.filter((t) => t.department_id === deptId)) {
    if (y.actual_pct < y.target_pct) {
      const lostLb = y.processed_lb * (y.target_pct - y.actual_pct);
      alerts.push({
        id: `yield-${y.item}`,
        department_id: deptId,
        kind: 'yield',
        severity: y.target_pct - y.actual_pct >= 0.04 ? 'high' : 'warn',
        title: `${y.item} trim yield ${Math.round(y.actual_pct * 100)}% vs. ${Math.round(y.target_pct * 100)}% target`,
        detail: `Running ${Math.round((y.target_pct - y.actual_pct) * 100)} pts below target across ${y.processed_lb} lb processed — ~${lostLb.toFixed(1)} lb of avoidable trim loss.`,
        action: `Flag for a cutting-technique / blade-sharpness check before the next ${y.item.toLowerCase()} case.`,
        dollarImpact: Math.round(lostLb * y.unit_cost),
      });
    }
  }

  return alerts.sort((a, b) => sev(b.severity) - sev(a.severity) || b.dollarImpact - a.dollarImpact);
}

function sev(s: PaceAlert['severity']): number {
  return s === 'high' ? 2 : s === 'warn' ? 1 : 0;
}
