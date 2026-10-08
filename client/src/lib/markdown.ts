import { nowHourDecimal } from './clock';
import type { MarkdownItem, MarkdownTier } from './types';

export type MarkdownUrgency = 'ok' | 'soon' | 'now' | 'risk';

export interface MarkdownRec {
  item: MarkdownItem;
  needed: boolean; // is a markdown warranted at all before cutoff
  recommendedPct: number;
  recommendedStartHour: number; // latest safe start to clear by cutoff
  minutesUntilStart: number; // from NOW (negative = already past)
  hoursNeeded: number;
  cutoffHour: number;
  hoursLeft: number;
  expectedCleared: number;
  willClear: boolean;
  projectedSaved: number; // $ shrink cost avoided
  escalated: boolean; // had to skip a lower tier that can't clear in time
  urgency: MarkdownUrgency;
  rationale: string;
}

// Work backward from the sell-by cutoff: find the LOWEST discount tier whose
// typical sell-through velocity can still clear the remaining units in the
// time left, and the latest time that markdown must start.
export function recommendMarkdown(item: MarkdownItem, tiers: MarkdownTier[]): MarkdownRec {
  const now = nowHourDecimal();
  const cutoff = Math.min(item.shelf_life_cutoff_hour, item.close_hour);
  const hoursLeft = Math.max(0, cutoff - now);
  const qty = item.qty_remaining;

  const paid = tiers.find((t) => t.pct === 0);
  const discountTiers = tiers.filter((t) => t.pct > 0).sort((a, b) => a.pct - b.pct);

  // Will it clear at full price before cutoff? If so, no markdown needed yet.
  const fullVel = paid?.velocity ?? 0.1;
  const fullHoursNeeded = qty / fullVel;
  const needed = qty > 0 && fullHoursNeeded > hoursLeft;

  // Find lowest discount tier that still clears in the remaining window.
  let chosen = discountTiers[discountTiers.length - 1]; // default: deepest
  let chosenStart = cutoff - qty / chosen.velocity;
  let escalated = false;
  let willClear = false;
  let lowestViableIndex = -1;

  for (let i = 0; i < discountTiers.length; i++) {
    const tier = discountTiers[i];
    const hoursNeeded = qty / tier.velocity;
    const latestStart = cutoff - hoursNeeded;
    if (latestStart >= now) {
      chosen = tier;
      chosenStart = latestStart;
      willClear = true;
      lowestViableIndex = i;
      break;
    }
  }
  if (lowestViableIndex === -1) {
    // Even the deepest discount can't fully clear — recommend it now.
    chosen = discountTiers[discountTiers.length - 1];
    chosenStart = now;
    willClear = false;
  } else if (lowestViableIndex > 0) {
    // Had to skip a shallower tier that wouldn't clear in time.
    escalated = true;
  }

  const hoursNeeded = qty / chosen.velocity;
  const minutesUntilStart = Math.round((chosenStart - now) * 60);
  const expectedCleared = Math.min(qty, Math.round(chosen.velocity * Math.max(0, cutoff - Math.max(now, chosenStart))));
  const projectedSaved = Math.round(expectedCleared * item.unit_cost * 100) / 100;

  let urgency: MarkdownUrgency;
  if (!willClear) urgency = 'risk';
  else if (minutesUntilStart <= 0) urgency = 'now';
  else if (minutesUntilStart <= 45) urgency = 'soon';
  else urgency = 'ok';

  const rationale = buildRationale({
    qty,
    hoursNeeded,
    chosenPct: chosen.pct,
    minutesUntilStart,
    willClear,
    escalated,
    needed,
  });

  return {
    item,
    needed,
    recommendedPct: chosen.pct,
    recommendedStartHour: Math.max(now, chosenStart),
    minutesUntilStart,
    hoursNeeded,
    cutoffHour: cutoff,
    hoursLeft,
    expectedCleared,
    willClear,
    projectedSaved,
    escalated,
    urgency,
    rationale,
  };
}

function buildRationale(a: {
  qty: number;
  hoursNeeded: number;
  chosenPct: number;
  minutesUntilStart: number;
  willClear: boolean;
  escalated: boolean;
  needed: boolean;
}): string {
  const hrs = a.hoursNeeded >= 1 ? `${a.hoursNeeded.toFixed(1)} hr` : `${Math.round(a.hoursNeeded * 60)} min`;
  if (!a.willClear) {
    return `${a.qty} units can't fully clear even at ${a.chosenPct}% — mark down now and expect some shrink; pull aggressively.`;
  }
  if (a.escalated) {
    return `Time is tight — a shallower discount won't clear ${a.qty} units in time. Go straight to ${a.chosenPct}% to sell through by cutoff (~${hrs} at that velocity).`;
  }
  if (!a.needed) {
    return `On track to clear at full price, but if sales stall, ${a.chosenPct}% clears the last ${a.qty} units in ~${hrs}.`;
  }
  return `${a.qty} units need ~${hrs} to sell at ${a.chosenPct}%-off velocity, so markdown must start by the time below to clear by cutoff.`;
}

export function recommendAll(items: MarkdownItem[], resolve: (item: MarkdownItem) => MarkdownTier[]): MarkdownRec[] {
  return items
    .filter((i) => i.qty_remaining > 0)
    .map((i) => recommendMarkdown(i, resolve(i)))
    .sort((a, b) => urgencyRank(b.urgency) - urgencyRank(a.urgency) || a.minutesUntilStart - b.minutesUntilStart);
}

function urgencyRank(u: MarkdownUrgency): number {
  return u === 'risk' ? 3 : u === 'now' ? 2 : u === 'soon' ? 1 : 0;
}
