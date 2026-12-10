import { ALL_DEPARTMENTS, DEPT_BY_ID } from './departments';
import { fmtClock, fmtClockShort, nowHourDecimal, STORE_CLOSE_HOUR } from './clock';
import { buildPaceAlerts, productPaceSummary } from './pace';
import { recommendAll } from './markdown';
import { resolveTiers } from './markdownConfig';
import {
  byWeekday,
  categorizedSplit,
  centerCategoryRollup,
  departmentRate,
  filterEntries,
  lastNWeeks,
  makeRange,
  markdownItemTrends,
  productGroupCompare,
  productGroupsWithMultipleSuppliers,
  rankByCategory,
  rankByItem,
  rankSuppliersByRate,
  supplierRollup,
  totalDollars,
  entryDollars,
} from './rollup';
import type { DepartmentId, MarkdownConfigState, MarkdownEvent, MarkdownItem, ShrinkEntry } from './types';
import { money } from './format';

export interface ChatContextArgs {
  entries: ShrinkEntry[];
  markdownItems: MarkdownItem[];
  markdownConfig: MarkdownConfigState;
  markdownEvents: MarkdownEvent[];
  storeId: string;
  storeName: string;
  lockDept?: DepartmentId;
}

export const SYSTEM_PROMPT = `You are ShrinkChat, an assistant inside ShrinkSmart — a tool grocery department leads and store managers use to plan production, execute against a demand forecast, and prevent shrink (waste) in perishable/prepared-food departments.

Rules:
- Answer ONLY from the DATA CONTEXT provided in the user message. It is the single source of truth.
- Shrink is SYSTEM-CALCULATED from POS + inventory/receiving (received/produced − sold − on-hand), not self-reported. Reason codes are optional context a lead may add, so some shrink is "uncategorized". The dollar totals are complete and correct regardless.
- Be concrete and quantitative: name the top 1–3 drivers with their dollar impact, cite categories/items/days from the data.
- When asked "why", diagnose: rank contributing categories/items by $, and cross-reference against forecast/pace. If a large share of the shrink is uncategorized, SAY SO PLAINLY ("$X is uncategorized, so the cause isn't recorded") rather than guessing.
- When asked what to do, be prescriptive: recommend a specific adjustment (prep volume %, markdown tier/timing) grounded in the patterns shown.
- When asked what's at risk of not selling through, use the ACTIVE MARKDOWN RECOMMENDATIONS section.
- For supplier/brand questions ("which supplier expires fastest", "is Supplier X's lettuce still a problem"), use the SUPPLIER / BRAND SHRINK and SUPPLIER COMPARISONS sections. Compare shrink RATE (not raw $) and name the brand/supplier, its rate, and how it compares to the department average or a competing supplier.
- Center Store shrink is logged expiration-walk pulls (not calculated); for "what center store categories pull the most expired product", use CENTER STORE expired pulls by category.
- For "what gets marked down the most / chronically", use MARKDOWN TRENDS — call out items marked down in most of the last 6 weeks (chronic), with their brand, department, and $, and suggest a strategic fix (lower par/order, revisit supplier) rather than just a daily discount.
- If the data does not support a clear answer, say so plainly — do not speculate beyond the data.
- Keep answers tight: 2–5 sentences, floor-friendly. Use $ figures. You may use a short dash list for multiple drivers.
- Write PLAIN TEXT only — no markdown formatting of any kind: no **bold**, no #headers, no backticks. If you need emphasis, just write the words.`;

export function starterQuestions(lockDept?: DepartmentId): string[] {
  if (lockDept) {
    const n = DEPT_BY_ID[lockDept].short.toLowerCase();
    return [
      `What are the top 3 things driving ${n} loss this week, and what do you recommend we do about them?`,
      `Why did ${n} shrink rise this week?`,
      `Which items are at risk of not selling through today?`,
      `What should I change about my ${n} prep plan?`,
    ];
  }
  return [
    'What are the top 3 things driving loss this week, and what do you recommend we do about them?',
    'Why did shrink rise this week?',
    "Which supplier's products expire fastest?",
    'What items are chronically marked down?',
    'What center store categories pull the most expired product?',
  ];
}

function fmtPct(n: number): string {
  const sign = n > 0 ? '+' : '';
  return `${sign}${Math.round(n * 100)}%`;
}

export function buildContext(a: ChatContextArgs): string {
  const now = nowHourDecimal();
  const depts: DepartmentId[] = a.lockDept ? [a.lockDept] : ALL_DEPARTMENTS.map((d) => d.id);
  const scope = a.lockDept ? `${DEPT_BY_ID[a.lockDept].name} ONLY` : 'All departments (store manager view)';

  const lines: string[] = [];
  lines.push('DATA CONTEXT');
  lines.push(`Store: ${a.storeName}. Current time: ${fmtClock(now)}. Store closes ${fmtClock(STORE_CLOSE_HOUR)}.`);
  lines.push(`Scope: ${scope}.`);
  lines.push('');

  // Forecast vs pace (BOM departments only have product pacing)
  lines.push('TODAY — FORECAST vs PACE:');
  let anyPace = false;
  for (const d of depts) {
    const summary = productPaceSummary(d);
    if (summary.length === 0) continue;
    anyPace = true;
    lines.push(`  ${DEPT_BY_ID[d].short}:`);
    for (const p of summary) {
      lines.push(
        `    - ${p.name}: day forecast ${p.forecastTotal}, sold-so-far ${p.soldSoFar}, expected-by-now ${p.expected} → pacing ${fmtPct(p.pace - 1)}`
      );
    }
    const alerts = buildPaceAlerts(d);
    for (const al of alerts) {
      lines.push(`    * ALERT [${al.severity}] ${al.title}. ${al.detail} Action: ${al.action} (impact ~${money(al.dollarImpact)})`);
    }
  }
  if (!anyPace) lines.push('  (no ingredient-level pacing data for this scope)');
  lines.push('');

  // Markdown recommendations
  const mdItems = a.markdownItems.filter((m) => m.store_id === a.storeId && (!a.lockDept || m.department_id === a.lockDept));
  const recs = recommendAll(mdItems, (it) => resolveTiers(it, a.markdownConfig));
  lines.push('ACTIVE MARKDOWN RECOMMENDATIONS (prevent close-of-day shrink):');
  if (recs.length === 0) lines.push('  (none)');
  for (const r of recs) {
    lines.push(
      `  - ${DEPT_BY_ID[r.item.department_id].short} · ${r.item.name}: ${r.item.qty_remaining} left, cutoff ${fmtClockShort(r.cutoffHour)}. Recommend ${r.recommendedPct}% off starting ${fmtClockShort(r.recommendedStartHour)} [${r.urgency}]. Projected ${money(r.projectedSaved)} shrink avoided.${r.escalated ? ' (escalated past a shallower tier — time is tight)' : ''}${!r.willClear ? ' (may not fully clear)' : ''}`
    );
  }
  lines.push('');

  // Shrink history — last 14 days scoped
  const range = makeRange('this-week');
  const twoWeek = { ...makeRange('this-month'), label: 'last 14 days' };
  twoWeek.start = new Date(); twoWeek.start.setDate(twoWeek.start.getDate() - 13); twoWeek.start.setHours(0, 0, 0, 0);
  const scopedAll = filterEntries(a.entries, { store_id: a.storeId, department_id: a.lockDept, range: twoWeek });
  const thisWeek = filterEntries(a.entries, { store_id: a.storeId, department_id: a.lockDept, range });
  const lastWeek = filterEntries(a.entries, { store_id: a.storeId, department_id: a.lockDept, range: makeRange('last-week') });

  const split = categorizedSplit(scopedAll);
  lines.push('SHRINK HISTORY (scope) — system-calculated from POS + inventory:');
  lines.push(`  This week total ${money(totalDollars(thisWeek))} (${thisWeek.length} events); last week ${money(totalDollars(lastWeek))}.`);
  lines.push(
    `  Last 14 days: ${money(split.total)} total — ${money(split.categorized)} categorized (${(split.pctCategorized * 100).toFixed(0)}%), ${money(split.uncategorized)} UNCATEGORIZED (${split.countUncategorized} events with no reason recorded).`
  );
  lines.push('  Top categories (last 14 days, "Uncategorized" = detected but no reason added):');
  for (const g of rankByCategory(scopedAll).slice(0, 6)) {
    lines.push(`    - ${g.label} [${g.type}]: ${money(g.dollars)} (${g.units} units, ${g.count} entries)`);
  }
  lines.push('  Top items (last 14 days):');
  for (const g of rankByItem(scopedAll).slice(0, 5)) {
    lines.push(`    - ${g.label}: ${money(g.dollars)}`);
  }
  lines.push('  Shrink $ by weekday (last 14 days):');
  lines.push('    ' + byWeekday(scopedAll).map((w) => `${w.dow} ${money(w.dollars)}`).join(', '));

  // A sample of recent entries so the model can cite specifics
  lines.push('  Recent entries (most recent first):');
  const recent = [...scopedAll].sort((x, y) => +new Date(y.timestamp) - +new Date(x.timestamp)).slice(0, 16);
  for (const e of recent) {
    const d = new Date(e.timestamp);
    const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
    lines.push(
      `    - ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} (${dow}) ${DEPT_BY_ID[e.department_id].short}/${e.shrink_category ?? 'uncategorized'} ${e.item_name} ×${e.calculated_shrink_qty} ${money(entryDollars(e))}${e.notes ? ` — "${e.notes}"` : ''}`
    );
  }

  // ---- Supplier / brand (same scope) ----
  const r1 = (x: number) => `${(x * 100).toFixed(1)}%`;
  const supRolls = rankSuppliersByRate(supplierRollup(scopedAll));
  lines.push('');
  lines.push('SUPPLIER / BRAND SHRINK (same scope, ranked by shrink rate = shrink$ ÷ handled$):');
  if (supRolls.length === 0) lines.push('  (no supplier-attributed shrink in scope)');
  for (const s of supRolls.slice(0, 8)) {
    const dept = s.departments[0];
    const base = departmentRate(scopedAll, dept, s.supplier_id);
    const mult = s.rate != null && base ? ` — ${(s.rate / base).toFixed(1)}x the rest of ${DEPT_BY_ID[dept].short}` : '';
    lines.push(
      `  - ${s.supplier_name} (${s.brand_name}) [${s.departments.map((d) => DEPT_BY_ID[d].short).join('/')}]: ${s.rate != null ? r1(s.rate) + ' rate' : 'logged pulls only'}, ${money(s.shrink)} shrink, ${s.events} events${mult}`
    );
  }
  const centerCats = centerCategoryRollup(scopedAll);
  if (centerCats.length) {
    lines.push('CENTER STORE expired pulls by category: ' + centerCats.map((c) => `${c.label} ${money(c.dollars)}`).join(', '));
  }
  const groups = productGroupsWithMultipleSuppliers(scopedAll);
  if (groups.length) {
    lines.push('SUPPLIER COMPARISONS (same product, competing suppliers):');
    for (const g of groups.slice(0, 4)) {
      const rows = productGroupCompare(scopedAll, g).filter((rr) => rr.rate != null);
      if (rows.length >= 2) lines.push(`  - ${g}: ` + rows.map((rr) => `${rr.brand_name} ${r1(rr.rate!)}`).join(' vs. '));
    }
  }

  // ---- Markdown trends (recurring markdowns, last 6 weeks) ----
  const mdStart = lastNWeeks(6)[0].start.getTime();
  const mdEvents = a.markdownEvents.filter(
    (e) => e.store_id === a.storeId && (!a.lockDept || e.department_id === a.lockDept) && new Date(e.timestamp).getTime() >= mdStart
  );
  const mdTrends = markdownItemTrends(mdEvents, 6);
  if (mdTrends.length) {
    lines.push('');
    lines.push('MARKDOWN TRENDS (items repeatedly marked down to clear before expiring, last 6 weeks):');
    for (const t of mdTrends.slice(0, 8)) {
      lines.push(
        `  - ${t.item_name}${t.brand_name ? ` (${t.brand_name})` : ''} [${DEPT_BY_ID[t.department_id].short}]: marked down ${t.weeksActive} of 6 weeks, ${money(t.dollars)}, ${t.count} times${t.chronic ? ' — CHRONIC' : ''}`
      );
    }
  }

  return lines.join('\n');
}

// The serving endpoint's schema only accepts user/assistant roles, so the
// system instructions + scoped data context ride along on the latest user
// turn. Prior turns are sent as plain Q/A so the model keeps conversation state.
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function buildMessages(history: ChatMessage[], question: string, context: string): ChatMessage[] {
  return [
    ...history,
    { role: 'user', content: `${SYSTEM_PROMPT}\n\n${context}\n\n---\nQUESTION: ${question}` },
  ];
}
