import { DEPT_BY_ID, categoryType } from './departments';
import { entryDollars } from './mockData';
import { money, signedMoney, pct, signedPct, weekday } from './format';
import {
  filterEntries,
  filterForecastDays,
  makeRange,
  rankByCategory,
  rankByItem,
  summarizeForecast,
  totalDollars,
  type RangeKey,
} from './selectors';
import type { DepartmentId, ForecastDay, ShrinkEntry } from './types';

export interface ChatScope {
  department: DepartmentId | 'all';
  rangeKey: RangeKey;
  category?: string;
}

export interface ChatResult {
  text: string;
  scope: ChatScope;
  /** short tag describing the resolved scope, shown under the answer */
  scopeLabel: string;
}

interface EngineDeps {
  entries: ShrinkEntry[];
  forecastDays: ForecastDay[];
  storeId: string;
  /** when set (department lead), the chat is locked to this department */
  lockDept?: DepartmentId;
}

const DEPT_KEYWORDS: { id: DepartmentId; re: RegExp }[] = [
  { id: 'deli', re: /\b(deli|sub counter|sub-counter|subs?)\b/i },
  { id: 'bakery', re: /\b(bakery|bake|bread|cake)\b/i },
  { id: 'meat', re: /\b(meat|butcher|beef)\b/i },
  { id: 'seafood', re: /\b(seafood|fish|salmon|shrimp)\b/i },
  { id: 'produce', re: /\b(produce|fruit|veg|vegetable)\b/i },
];

function detectDepartment(q: string): DepartmentId | 'all' | undefined {
  for (const { id, re } of DEPT_KEYWORDS) if (re.test(q)) return id;
  if (/\b(all departments|storewide|store-wide|whole store|across)\b/i.test(q)) return 'all';
  return undefined;
}

function detectRanges(q: string): RangeKey[] {
  const defs: [RangeKey, RegExp][] = [
    ['last-week', /\blast week\b/i],
    ['this-week', /\bthis week\b|\bthis wk\b/i],
    ['last-month', /\blast month\b|\bprior month\b/i],
    ['this-month', /\bthis month\b/i],
    ['yesterday', /\byesterday\b/i],
    ['today', /\btoday\b/i],
  ];
  const hits: { k: RangeKey; idx: number }[] = [];
  for (const [k, re] of defs) {
    const m = re.exec(q);
    if (m) hits.push({ k, idx: m.index });
  }
  // Preserve the order the ranges appear in the question (so "this month to
  // last month" compares this-month → last-month, not the reverse).
  hits.sort((a, b) => a.idx - b.idx);
  return hits.map((h) => h.k);
}

function priorRange(key: RangeKey): RangeKey | null {
  switch (key) {
    case 'today':
      return 'yesterday';
    case 'this-week':
      return 'last-week';
    case 'this-month':
      return 'last-month';
    default:
      return null;
  }
}

function deptName(d: DepartmentId | 'all'): string {
  return d === 'all' ? 'storewide' : DEPT_BY_ID[d].name;
}

function scopeEntries(deps: EngineDeps, scope: ChatScope): ShrinkEntry[] {
  const range = makeRange(scope.rangeKey);
  return filterEntries(deps.entries, {
    store_id: deps.storeId,
    department_id: scope.department === 'all' ? undefined : scope.department,
    range,
    category: scope.category,
  });
}

function scopeForecast(deps: EngineDeps, scope: ChatScope) {
  const range = makeRange(scope.rangeKey);
  const days = filterForecastDays(deps.forecastDays, {
    store_id: deps.storeId,
    department_id: scope.department === 'all' ? undefined : scope.department,
    range,
  });
  return summarizeForecast(days);
}

// Top contributing days (by $) for a given category within the scope.
function topDaysForCategory(entries: ShrinkEntry[], category: string): { labels: string[]; dollars: number } {
  const byDay = new Map<string, { d: Date; dollars: number }>();
  for (const e of entries) {
    if (e.category !== category) continue;
    const d = new Date(e.timestamp);
    const key = d.toDateString();
    const cur = byDay.get(key) ?? { d, dollars: 0 };
    cur.dollars += entryDollars(e);
    byDay.set(key, cur);
  }
  const sorted = [...byDay.values()].sort((a, b) => b.dollars - a.dollars).slice(0, 2);
  return { labels: sorted.map((s) => weekday(s.d)), dollars: sorted.reduce((s, x) => s + x.dollars, 0) };
}

function listDrivers(entries: ShrinkEntry[], n = 3): string {
  const ranked = rankByCategory(entries).slice(0, n);
  return ranked.map((r) => `${r.label} (${money(r.dollars)})`).join(', ');
}

// ---- Answer templates --------------------------------------------------

function answerWhy(deps: EngineDeps, scope: ChatScope): string {
  const entries = scopeEntries(deps, scope);
  const total = totalDollars(entries);
  const rangeLabel = makeRange(scope.rangeKey).label.toLowerCase();
  const name = deptName(scope.department);

  if (entries.length === 0) {
    return `No shrink was logged ${name === 'storewide' ? 'storewide' : `in ${name}`} ${rangeLabel}. Nothing to explain yet — if you expected losses here, they may not have been entered.`;
  }

  const ranked = rankByCategory(entries);
  const top = ranked[0];
  const topShare = top.dollars / total;
  const fc = scopeForecast(deps, scope);

  // Trend context vs the prior comparable period.
  const prior = priorRange(scope.rangeKey);
  let trend = '';
  if (prior) {
    const priorEntries = scopeEntries(deps, { ...scope, rangeKey: prior });
    const priorTotal = totalDollars(priorEntries);
    const delta = total - priorTotal;
    trend =
      priorTotal > 0
        ? `Shrink ${delta >= 0 ? 'rose' : 'fell'} ${signedMoney(delta)} vs. ${makeRange(prior).label.toLowerCase()} (${money(priorTotal)} → ${money(total)}). `
        : `Shrink totaled ${money(total)} ${rangeLabel}. `;
  } else {
    trend = `Shrink totaled ${money(total)} ${rangeLabel}. `;
  }

  // No dominant cause → say so plainly.
  if (topShare < 0.34) {
    return `${trend}The logged entries don't point to one dominant cause — the top categories are ${listDrivers(entries)}. Worth checking with the team; no single driver explains the move.`;
  }

  // Dominant driver + forecast cross-reference.
  const days = topDaysForCategory(entries, top.key);
  const dayPhrase = days.labels.length ? ` on ${days.labels.join('/')}` : '';
  const type = categoryType(top.key);

  let crossRef = '';
  if (type === 'forecast' && fc.salesVsForecast < -0.04) {
    crossRef = ` This coincided with sales pacing ${signedPct(fc.salesVsForecast)} vs. forecast — a volume/overproduction gap more than an execution miss.`;
  } else if (type === 'forecast') {
    crossRef = ` Sales tracked roughly on forecast (${signedPct(fc.salesVsForecast)}), so this looks like a planning/markdown choice rather than a demand shortfall.`;
  } else if (type === 'execution') {
    crossRef = ` Sales were about on plan (${signedPct(fc.salesVsForecast)}), so this reads as an execution issue — not driven by forecast volume.`;
  } else {
    crossRef = ` This is an external/loss category, independent of the forecast.`;
  }

  const second = ranked[1] ? ` Second driver: ${ranked[1].label} (${money(ranked[1].dollars)}).` : '';

  return `${trend}The main driver was ${top.label.toLowerCase()} at ${money(top.dollars)}${dayPhrase} (${pct(topShare)} of the total).${crossRef}${second}`;
}

function answerCompare(deps: EngineDeps, scope: ChatScope, a: RangeKey, b: RangeKey): string {
  const name = deptName(scope.department);
  const eA = scopeEntries(deps, { ...scope, rangeKey: a });
  const eB = scopeEntries(deps, { ...scope, rangeKey: b });
  const tA = totalDollars(eA);
  const tB = totalDollars(eB);
  const delta = tA - tB;
  const la = makeRange(a).label.toLowerCase();
  const lb = makeRange(b).label.toLowerCase();

  if (tA === 0 && tB === 0) {
    return `No shrink logged ${name === 'storewide' ? 'storewide' : `in ${name}`} for either ${la} or ${lb}.`;
  }

  const topA = rankByCategory(eA)[0];
  const topB = rankByCategory(eB)[0];
  const direction = delta > 0 ? 'higher' : delta < 0 ? 'lower' : 'flat vs.';
  const changeNote =
    topA && topB && topA.key !== topB.key
      ? ` The mix shifted: ${lb} was led by ${topB.label.toLowerCase()}, ${la} by ${topA.label.toLowerCase()}.`
      : topA
        ? ` ${topA.label} led both periods.`
        : '';

  return `${name === 'storewide' ? 'Storewide shrink' : `${deptName(scope.department)} shrink`} was ${money(tA)} ${la} vs. ${money(tB)} ${lb} — ${signedMoney(delta)} (${direction}).${changeNote}`;
}

function answerClassify(deps: EngineDeps, scope: ChatScope): string {
  const entries = scopeEntries(deps, scope);
  const total = totalDollars(entries);
  if (total === 0) return `There's no logged shrink in that scope to classify.`;

  let forecastD = 0;
  let executionD = 0;
  let externalD = 0;
  for (const e of entries) {
    const t = categoryType(e.category);
    const d = entryDollars(e);
    if (t === 'forecast') forecastD += d;
    else if (t === 'execution') executionD += d;
    else externalD += d;
  }
  const fc = scopeForecast(deps, scope);
  const parts = [
    { label: 'forecast/planning', d: forecastD },
    { label: 'execution', d: executionD },
    { label: 'external/loss', d: externalD },
  ].sort((a, b) => b.d - a.d);
  const lead = parts[0];
  const share = lead.d / total;

  const paceNote =
    fc.salesVsForecast < -0.04
      ? ` Sales also paced ${signedPct(fc.salesVsForecast)} vs. forecast that period, consistent with a volume-driven overage.`
      : ` Sales were close to forecast (${signedPct(fc.salesVsForecast)}).`;

  return `Mostly a ${lead.label} issue: ${money(forecastD)} forecast/planning, ${money(executionD)} execution, ${money(externalD)} external — ${pct(share)} of the ${money(total)} total sits in ${lead.label}.${paceNote}`;
}

function answerSummary(deps: EngineDeps, scope: ChatScope): string {
  const entries = scopeEntries(deps, scope);
  const total = totalDollars(entries);
  const name = deptName(scope.department);
  const rangeLabel = makeRange(scope.rangeKey).label.toLowerCase();
  if (total === 0) return `No shrink logged ${name === 'storewide' ? 'storewide' : `in ${name}`} ${rangeLabel}.`;
  const topItem = rankByItem(entries)[0];
  return `${name === 'storewide' ? 'Storewide' : deptName(scope.department)} shrink is ${money(total)} ${rangeLabel} across ${entries.length} logged entries. Top categories: ${listDrivers(entries)}. Biggest single item: ${topItem.label} (${money(topItem.dollars)}).`;
}

// ---- Main entry point --------------------------------------------------

export function generateAnswer(question: string, prev: ChatScope | null, deps: EngineDeps): ChatResult {
  const q = question.trim();

  // Resolve department (lock wins; else detected; else inherited; else all).
  let department: DepartmentId | 'all';
  if (deps.lockDept) department = deps.lockDept;
  else department = detectDepartment(q) ?? prev?.department ?? 'all';

  // Resolve range(s).
  const ranges = detectRanges(q);
  const isCompare = /\bcompare\b|\bvs\.?\b|\bversus\b/i.test(q) && ranges.length >= 2;
  const rangeKey: RangeKey = ranges[0] ?? prev?.rangeKey ?? 'this-week';

  const scope: ChatScope = { department, rangeKey };
  const scopeLabel = `${deptName(department)} · ${makeRange(rangeKey).label}`;

  let text: string;
  if (isCompare) {
    text = answerCompare(deps, scope, ranges[0], ranges[1]);
  } else if (/forecast.*execution|execution.*forecast|forecasting issue|execution issue/i.test(q)) {
    text = answerClassify(deps, scope);
  } else if (/\bwhy\b|driving|drove|cause|caus|go(ing)? up|went up|rose|rise|spike|increas|higher|up this/i.test(q)) {
    text = answerWhy(deps, scope);
  } else if (/compare|vs\.?|versus/i.test(q) && ranges.length >= 1) {
    const other = priorRange(rangeKey) ?? 'last-week';
    text = answerCompare(deps, scope, rangeKey, other);
  } else {
    text = answerSummary(deps, scope);
  }

  return { text, scope, scopeLabel: isCompare ? `${deptName(department)} · comparison` : scopeLabel };
}

export function starterQuestions(lockDept?: DepartmentId): string[] {
  if (lockDept) {
    const n = DEPT_BY_ID[lockDept].short.toLowerCase();
    return [
      `Why did ${n} shrink go up this week?`,
      `What's driving ${n} shrink today?`,
      `Was that a forecasting issue or an execution issue?`,
    ];
  }
  return [
    'Why did shrink go up this week?',
    "What's driving bakery shrink today?",
    'Compare deli shrink this month to last month',
    'Which category is driving the most loss storewide?',
  ];
}
