import type { AgenticAlert, AlertDomain, AlertSeverity, Cooler } from './types';

// ---- Cold Chain coolers (IoT-monitored refrigeration units) ------------
export function seedCoolers(): Cooler[] {
  return [
    { id: 'meat-4', name: 'Meat Dept Display #4', zone: 'sales', type: 'fridge', low: 32, high: 36, temp: 41, status: 'critical', valueAtRisk: 8450, rising: true },
    { id: 'dairy-1', name: 'Dairy Aisle #1', zone: 'sales', type: 'fridge', low: 34, high: 38, temp: 37, status: 'optimal', valueAtRisk: 5200 },
    { id: 'frozen-2', name: 'Frozen Foods #2', zone: 'sales', type: 'freezer', low: -10, high: 0, temp: 3, status: 'warning', valueAtRisk: 12300, rising: true },
    { id: 'produce-3', name: 'Produce Rack #3', zone: 'sales', type: 'fridge', low: 36, high: 41, temp: 39, status: 'optimal', valueAtRisk: 3100 },
    { id: 'deli-1', name: 'Deli Case #1', zone: 'sales', type: 'fridge', low: 34, high: 38, temp: 36, status: 'optimal', valueAtRisk: 4600 },
    { id: 'walkin-2', name: 'Backroom Walk-in #2', zone: 'backroom', type: 'fridge', low: 34, high: 38, temp: 35, status: 'optimal', valueAtRisk: 18900 },
    { id: 'freezer-1', name: 'Backroom Freezer #1', zone: 'backroom', type: 'freezer', low: -10, high: 0, temp: -6, status: 'optimal', valueAtRisk: 22400 },
    { id: 'backdairy-1', name: 'Backroom Dairy Cooler', zone: 'backroom', type: 'fridge', low: 34, high: 38, temp: 40, status: 'warning', valueAtRisk: 7800, rising: true },
  ];
}

// ---- Agentic alerts across every domain --------------------------------
export function seedAgenticAlerts(): AgenticAlert[] {
  return [
    {
      id: 'ac-coldchain-meat4',
      domain: 'cold-chain',
      severity: 'critical',
      title: 'Meat Dept Display #4',
      eta: '~4h to spoilage',
      problem: 'Meat Dept Display #4 temperature rising. Estimated time to spoilage: 4 hours.',
      diagnosis:
        'Cross-referenced inventory: $8,450 of Premium Beef at risk. Backroom Walk-in #2 has sufficient space to receive product.',
      actions: [
        { label: 'Dispatched alert to Meat Manager handheld', icon: 'phone' },
        { label: 'Submitted priority work order to refrigeration vendor', icon: 'wrench' },
      ],
      valueAtRisk: 8450,
      confirmLabel: 'Confirm Product Moved to Backroom',
      resolutionNote: 'Premium Beef moved to Backroom Walk-in #2. Shrink prevented while the vendor repairs the unit.',
      department_id: 'meat',
      linkTo: '/cold-chain',
      meta: { coolerId: 'meat-4', movedToId: 'walkin-2', movedToName: 'Backroom Walk-in #2' },
    },
    {
      id: 'ac-supplier-greenline',
      domain: 'supplier',
      severity: 'critical',
      title: 'GreenLine · Shredded Lettuce',
      eta: '6-week pattern',
      problem: "GreenLine's shrink rate is 22.7% vs. the 11.8% produce average — $939 lost in the last 6 weeks.",
      diagnosis:
        'Recurring short code dates on delivery. FreshCo supplies the same product group at roughly half the shrink rate.',
      actions: [
        { label: 'Drafted vendor credit claim for $939', icon: 'file' },
        { label: 'Lowered next GreenLine order par by 15%', icon: 'trending-down' },
        { label: 'Flagged the produce buyer to review sourcing', icon: 'flag' },
      ],
      valueAtRisk: 939,
      confirmLabel: 'Submit claim & par change',
      resolutionNote: 'Credit claim submitted and next order reduced. Buyer notified to evaluate FreshCo.',
      department_id: 'produce',
      linkTo: '/suppliers',
    },
    {
      id: 'ac-markdown-sourdough',
      domain: 'markdown',
      severity: 'warning',
      title: 'Bakery · Artisan Sourdough',
      eta: 'by close today',
      problem: '14 Artisan Sourdough loaves are pacing to miss sell-through before close.',
      diagnosis:
        'At current velocity, ~11 loaves go unsold. A 30% markdown now clears the shelf and recovers most of the cost.',
      actions: [
        { label: 'Queued shelf-tag reprints at 30% off', icon: 'tag' },
        { label: 'Posted the markdown list to the bakery handheld', icon: 'phone' },
        { label: 'Scheduled a 6 PM escalation to 50% if needed', icon: 'clock' },
      ],
      valueAtRisk: 210,
      confirmLabel: 'Apply markdowns',
      resolutionNote: 'Markdowns applied and tags printing. The bakery lead has the clear-out list.',
      department_id: 'bakery',
      linkTo: '/dept/bakery',
    },
    {
      id: 'ac-pace-chicken',
      domain: 'pace',
      severity: 'warning',
      title: 'Deli · Fried Chicken (8pc)',
      eta: 'mid-shift',
      problem: 'Fried chicken production is pacing 35% above today\u2019s sell-through trend.',
      diagnosis:
        'Holding-time waste is likely in ~2 hours. Trimming the next batch avoids overproduction without risking out-of-stocks.',
      actions: [
        { label: 'Cut the next batch by 2 trays', icon: 'trending-down' },
        { label: 'Rerouted surplus to the markdown queue', icon: 'tag' },
        { label: 'Notified the deli lead', icon: 'phone' },
      ],
      valueAtRisk: 165,
      confirmLabel: 'Approve batch cut',
      resolutionNote: 'Next batch trimmed and surplus routed to markdown. Deli lead confirmed.',
      department_id: 'deli',
      linkTo: '/dept/deli',
    },
    {
      id: 'ac-uncat-triage',
      domain: 'uncategorized',
      severity: 'info',
      title: 'Store · Uncategorized shrink',
      eta: 'this week',
      problem: '$319 of shrink across 24 events has no reason code, so root-cause reporting is incomplete.',
      diagnosis:
        'AI matched POS + inventory patterns to likely reason codes for most events; a few need a human call.',
      actions: [
        { label: 'Auto-categorized 18 of 24 events with high confidence', icon: 'sparkles' },
        { label: 'Routed the remaining 6 to the right department leads', icon: 'phone' },
      ],
      valueAtRisk: 319,
      confirmLabel: 'Accept categorizations',
      resolutionNote: '18 events categorized; 6 routed to leads for a quick confirm.',
      linkTo: '/manager',
    },
    {
      id: 'ac-chronic-italiansub',
      domain: 'chronic',
      severity: 'warning',
      title: 'Deli · Italian Sub (grab & go)',
      eta: '6 of 6 weeks',
      problem: 'Italian Sub has been marked down in 6 of the last 6 weeks — $471 of product, a standing over-production.',
      diagnosis:
        'This is structural, not a one-off. A standing par reduction plus a sourcing review addresses the root cause.',
      actions: [
        { label: 'Drafted a 20% par-level reduction for grab & go', icon: 'trending-down' },
        { label: 'Opened a sourcing review with Boar\u2019s Choice', icon: 'file' },
      ],
      valueAtRisk: 471,
      confirmLabel: 'Approve par change',
      resolutionNote: 'Par reduction queued and sourcing review opened with the buyer.',
      department_id: 'deli',
      linkTo: '/markdown-trends',
    },
  ];
}

// ---- Presentation metadata ---------------------------------------------
export const DOMAIN_META: Record<AlertDomain, { label: string; icon: string; route: string }> = {
  'cold-chain': { label: 'Cold Chain', icon: 'thermometer', route: '/cold-chain' },
  markdown: { label: 'Markdown execution', icon: 'tag', route: '/dept/bakery' },
  supplier: { label: 'Supplier accountability', icon: 'truck', route: '/suppliers' },
  uncategorized: { label: 'Shrink triage', icon: 'sparkles', route: '/manager' },
  chronic: { label: 'Chronic markdown', icon: 'repeat', route: '/markdown-trends' },
  pace: { label: 'Pace & yield', icon: 'gauge', route: '/dept/deli' },
};

export const SEVERITY_META: Record<
  AlertSeverity,
  { label: string; border: string; headerBg: string; headerText: string; dot: string; pill: string }
> = {
  critical: {
    label: 'Critical',
    border: 'border-destructive/60',
    headerBg: 'bg-destructive/10 border-destructive/20',
    headerText: 'text-destructive',
    dot: 'bg-destructive',
    pill: 'bg-destructive/15 text-destructive',
  },
  warning: {
    label: 'Warning',
    border: 'border-warning/60',
    headerBg: 'bg-warning/15 border-warning/25',
    headerText: 'text-warning-foreground',
    dot: 'bg-warning',
    pill: 'bg-warning/25 text-warning-foreground',
  },
  info: {
    label: 'Advisory',
    border: 'border-primary/50',
    headerBg: 'bg-primary/10 border-primary/20',
    headerText: 'text-primary',
    dot: 'bg-primary',
    pill: 'bg-primary/15 text-primary',
  },
};

const SEVERITY_RANK: Record<AlertSeverity, number> = { critical: 0, warning: 1, info: 2 };

export function sortAlerts(alerts: AgenticAlert[]): AgenticAlert[] {
  return [...alerts].sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.valueAtRisk - a.valueAtRisk
  );
}

// Connecting insight across every open alert — the "surfacing across
// categories" view the business asked for.
export function crossCategoryInsights(open: AgenticAlert[]): string[] {
  if (open.length === 0) return [];
  const out: string[] = [];
  const total = open.reduce((s, a) => s + a.valueAtRisk, 0);
  out.push(`${open.length} open issues totaling ${usd(total)} at risk — the AI has already taken ${open.reduce((s, a) => s + a.actions.length, 0)} autonomous actions awaiting your confirmation.`);

  // Shared root cause: short code dates / expiry shows up across domains.
  const expiryDomains = open.filter((a) => ['cold-chain', 'supplier', 'markdown', 'chronic'].includes(a.domain));
  if (expiryDomains.length >= 2) {
    out.push(
      `${expiryDomains.length} of them trace back to product nearing its code date — from the meat case to GreenLine deliveries to day-old bakery — pointing at order pars, not just daily execution.`
    );
  }

  // Department concentration.
  const byDept = new Map<string, number>();
  for (const a of open) if (a.department_id) byDept.set(a.department_id, (byDept.get(a.department_id) ?? 0) + a.valueAtRisk);
  const topDept = [...byDept.entries()].sort((x, y) => y[1] - x[1])[0];
  if (topDept && byDept.size > 1) out.push(`${cap(topDept[0])} carries the most exposure right now (${usd(topDept[1])}).`);

  return out;
}

function usd(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}
function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
