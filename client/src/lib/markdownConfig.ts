import type {
  MarkdownConfigState,
  MarkdownConfigTier,
  MarkdownItem,
  MarkdownOutcome,
  MarkdownTier,
} from './types';

// Which configured tiers apply to this item, and from where.
export function effectiveConfig(
  item: MarkdownItem,
  config: MarkdownConfigState
): { tiers: MarkdownConfigTier[]; source: 'override' | 'default' } {
  const override = config.itemOverrides[item.id];
  if (override && !override.useDefault) return { tiers: override.tiers, source: 'override' };
  return { tiers: config.departmentDefaults[item.department_id] ?? [], source: 'default' };
}

// Resolve configured hours-to-sell-through into engine velocities (units/hr).
// velocity = reference_qty / assumed_hours_to_sell. Full-price velocity (pct 0)
// comes from the item itself and anchors the "is a markdown needed" check.
export function resolveTiers(item: MarkdownItem, config: MarkdownConfigState): MarkdownTier[] {
  const { tiers } = effectiveConfig(item, config);
  const discount = tiers
    .filter((t) => t.assumed_hours_to_sell > 0)
    .map((t) => ({ pct: t.markdown_pct, velocity: item.reference_qty / t.assumed_hours_to_sell }));
  return [{ pct: 0, velocity: item.full_price_velocity }, ...discount];
}

export interface Recalibration {
  markdown_pct: number;
  configuredHours: number;
  observedHours: number;
  count: number;
  delta: number; // observed - configured
}

// Suggest a recalibration when enough outcomes have been logged and the
// observed average diverges materially from the configured assumption.
export function recalibrationsFor(
  item: MarkdownItem,
  config: MarkdownConfigState,
  outcomes: MarkdownOutcome[],
  minCount = 3,
  minRelDelta = 0.2
): Recalibration[] {
  const { tiers } = effectiveConfig(item, config);
  const out: Recalibration[] = [];
  for (const tier of tiers) {
    const o = outcomes.find((x) => x.item_id === item.id && x.markdown_pct === tier.markdown_pct);
    if (!o || o.count < minCount) continue;
    const delta = o.observed_avg_hours - tier.assumed_hours_to_sell;
    if (Math.abs(delta) / tier.assumed_hours_to_sell < minRelDelta) continue;
    out.push({
      markdown_pct: tier.markdown_pct,
      configuredHours: tier.assumed_hours_to_sell,
      observedHours: o.observed_avg_hours,
      count: o.count,
      delta,
    });
  }
  return out;
}
