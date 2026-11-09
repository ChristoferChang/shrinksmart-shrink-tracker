import type { AgenticAlert, AlertDomain, AlertSeverity, Cooler } from './types';

// ---- Cold Chain coolers (IoT-monitored refrigeration units) ------------
interface CoolerSpec {
  id: string;
  name: string;
  zone: 'sales' | 'backroom';
  type: 'fridge' | 'freezer';
  low: number;
  high: number;
  mid: number; // normal in-range temperature
  value: number;
}
const COOLER_LAYOUT: CoolerSpec[] = [
  { id: 'meat-4', name: 'Meat Dept Display #4', zone: 'sales', type: 'fridge', low: 32, high: 36, mid: 34, value: 8450 },
  { id: 'dairy-1', name: 'Dairy Aisle #1', zone: 'sales', type: 'fridge', low: 34, high: 38, mid: 37, value: 5200 },
  { id: 'frozen-2', name: 'Frozen Foods #2', zone: 'sales', type: 'freezer', low: -10, high: 0, mid: -5, value: 12300 },
  { id: 'produce-3', name: 'Produce Rack #3', zone: 'sales', type: 'fridge', low: 36, high: 41, mid: 39, value: 3100 },
  { id: 'deli-1', name: 'Deli Case #1', zone: 'sales', type: 'fridge', low: 34, high: 38, mid: 36, value: 4600 },
  { id: 'walkin-2', name: 'Backroom Walk-in #2', zone: 'backroom', type: 'fridge', low: 34, high: 38, mid: 35, value: 18900 },
  { id: 'freezer-1', name: 'Backroom Freezer #1', zone: 'backroom', type: 'freezer', low: -10, high: 0, mid: -6, value: 22400 },
  { id: 'backdairy-1', name: 'Backroom Dairy Cooler', zone: 'backroom', type: 'fridge', low: 34, high: 38, mid: 36, value: 7800 },
];

type Incident = { status: 'warning' | 'critical'; temp: number; rising?: boolean };
// Which coolers are out of range, per store — everything else reads optimal.
const COOLER_INCIDENTS: Record<string, Record<string, Incident>> = {
  'store-1288': {
    'meat-4': { status: 'critical', temp: 41, rising: true },
    'frozen-2': { status: 'warning', temp: 3, rising: true },
    'backdairy-1': { status: 'warning', temp: 40, rising: true },
  },
  'store-0642': {
    'frozen-2': { status: 'critical', temp: 8, rising: true },
    'deli-1': { status: 'warning', temp: 41, rising: true },
  },
  'store-1455': {
    'backdairy-1': { status: 'warning', temp: 39, rising: true },
  },
};

export function seedCoolers(): Cooler[] {
  const out: Cooler[] = [];
  for (const storeId of Object.keys(COOLER_INCIDENTS)) {
    const incidents = COOLER_INCIDENTS[storeId];
    for (const c of COOLER_LAYOUT) {
      const inc = incidents[c.id];
      out.push({
        id: c.id,
        store_id: storeId,
        name: c.name,
        zone: c.zone,
        type: c.type,
        low: c.low,
        high: c.high,
        temp: inc?.temp ?? c.mid,
        status: inc?.status ?? 'optimal',
        rising: inc?.rising,
        valueAtRisk: c.value,
      });
    }
  }
  return out;
}

// ---- Agentic alerts across every domain, per store --------------------
export function seedAgenticAlerts(): AgenticAlert[] {
  return [
    // ===== Publix #1288 · Lakeland =====
    {
      id: 'ac-1288-coldchain-meat4',
      store_id: 'store-1288',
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
      id: 'ac-1288-supplier-greenline',
      store_id: 'store-1288',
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
      id: 'ac-1288-markdown-sourdough',
      store_id: 'store-1288',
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
      id: 'ac-1288-pace-chicken',
      store_id: 'store-1288',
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
      id: 'ac-1288-uncat-triage',
      store_id: 'store-1288',
      domain: 'uncategorized',
      severity: 'info',
      title: 'Store · Uncategorized shrink',
      eta: 'this week',
      problem: '$319 of shrink across 24 events has no reason code, so root-cause reporting is incomplete.',
      diagnosis: 'AI matched POS + inventory patterns to likely reason codes for most events; a few need a human call.',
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
      id: 'ac-1288-chronic-italiansub',
      store_id: 'store-1288',
      domain: 'chronic',
      severity: 'warning',
      title: 'Deli · Italian Sub (grab & go)',
      eta: '6 of 6 weeks',
      problem: 'Italian Sub has been marked down in 6 of the last 6 weeks — $471 of product, a standing over-production.',
      diagnosis: 'This is structural, not a one-off. A standing par reduction plus a sourcing review addresses the root cause.',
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

    // ===== Publix #0642 · Tampa =====
    {
      id: 'ac-0642-coldchain-frozen2',
      store_id: 'store-0642',
      domain: 'cold-chain',
      severity: 'critical',
      title: 'Frozen Foods #2',
      eta: '~3h to spoilage',
      problem: 'Frozen Foods #2 is warming on a compressor fault. Estimated time to spoilage: 3 hours.',
      diagnosis:
        'Cross-referenced inventory: $12,300 of frozen product at risk. Backroom Freezer #1 has capacity to receive it.',
      actions: [
        { label: 'Dispatched alert to the Frozen lead handheld', icon: 'phone' },
        { label: 'Submitted priority work order to refrigeration vendor', icon: 'wrench' },
      ],
      valueAtRisk: 12300,
      confirmLabel: 'Confirm Product Moved to Backroom Freezer',
      resolutionNote: 'Frozen product moved to Backroom Freezer #1. Shrink prevented while the vendor repairs the unit.',
      linkTo: '/cold-chain',
      meta: { coolerId: 'frozen-2', movedToId: 'freezer-1', movedToName: 'Backroom Freezer #1' },
    },
    {
      id: 'ac-0642-supplier-oceanbest',
      store_id: 'store-0642',
      domain: 'supplier',
      severity: 'critical',
      title: 'OceanBest · Atlantic Salmon',
      eta: '6-week pattern',
      problem: 'OceanBest salmon shrink is running well above the seafood average — $1,240 lost in the last 6 weeks.',
      diagnosis: 'Deliveries arriving with short sell-by windows. Gulf Catch Co offers the same cut with longer dating.',
      actions: [
        { label: 'Drafted vendor credit claim for $1,240', icon: 'file' },
        { label: 'Lowered next OceanBest order par by 15%', icon: 'trending-down' },
        { label: 'Flagged the seafood buyer to review sourcing', icon: 'flag' },
      ],
      valueAtRisk: 1240,
      confirmLabel: 'Submit claim & par change',
      resolutionNote: 'Credit claim submitted and next order reduced. Buyer notified to evaluate Gulf Catch Co.',
      department_id: 'seafood',
      linkTo: '/suppliers',
    },
    {
      id: 'ac-0642-markdown-strawberries',
      store_id: 'store-0642',
      domain: 'markdown',
      severity: 'warning',
      title: 'Produce · Strawberries',
      eta: 'by close today',
      problem: '18 clamshells of strawberries are pacing to miss sell-through before close.',
      diagnosis: 'At current velocity, ~13 go unsold. A 30% markdown now clears them and recovers most of the cost.',
      actions: [
        { label: 'Queued shelf-tag reprints at 30% off', icon: 'tag' },
        { label: 'Posted the markdown list to the produce handheld', icon: 'phone' },
        { label: 'Scheduled a 6 PM escalation to 50% if needed', icon: 'clock' },
      ],
      valueAtRisk: 155,
      confirmLabel: 'Apply markdowns',
      resolutionNote: 'Markdowns applied and tags printing. The produce lead has the clear-out list.',
      department_id: 'produce',
      linkTo: '/dept/produce',
    },
    {
      id: 'ac-0642-uncat-triage',
      store_id: 'store-0642',
      domain: 'uncategorized',
      severity: 'info',
      title: 'Store · Uncategorized shrink',
      eta: 'this week',
      problem: '$452 of shrink across 31 events has no reason code, so root-cause reporting is incomplete.',
      diagnosis: 'AI matched POS + inventory patterns to likely reason codes for most events; a few need a human call.',
      actions: [
        { label: 'Auto-categorized 24 of 31 events with high confidence', icon: 'sparkles' },
        { label: 'Routed the remaining 7 to the right department leads', icon: 'phone' },
      ],
      valueAtRisk: 452,
      confirmLabel: 'Accept categorizations',
      resolutionNote: '24 events categorized; 7 routed to leads for a quick confirm.',
      linkTo: '/manager',
    },

    // ===== Publix #1455 · Orlando (quieter) =====
    {
      id: 'ac-1455-coldchain-backdairy',
      store_id: 'store-1455',
      domain: 'cold-chain',
      severity: 'warning',
      title: 'Backroom Dairy Cooler',
      eta: 'trending up',
      problem: 'Backroom Dairy Cooler is drifting above range (39°F) — not yet critical.',
      diagnosis: 'Likely a door-seal issue. Product is still in a safe range, so no move is needed yet; the AI will escalate at 42°F.',
      actions: [
        { label: 'Notified the dairy lead to check the door seal', icon: 'phone' },
        { label: 'Logged a routine refrigeration work order', icon: 'wrench' },
      ],
      valueAtRisk: 7800,
      confirmLabel: 'Acknowledge & monitor',
      resolutionNote: 'Dairy lead checked the seal and the work order is logged. The AI continues monitoring.',
      linkTo: '/cold-chain',
    },
    {
      id: 'ac-1455-supplier-freshco',
      store_id: 'store-1455',
      domain: 'supplier',
      severity: 'info',
      title: 'FreshCo · Packaged Salads',
      eta: 'watch',
      problem: 'FreshCo packaged salads are trending slightly above the produce average this month.',
      diagnosis: 'Still within normal range, but worth watching before it becomes a pattern. No action required yet.',
      actions: [{ label: 'Added FreshCo to the weekly supplier watch list', icon: 'flag' }],
      valueAtRisk: 240,
      confirmLabel: 'Acknowledge',
      resolutionNote: 'FreshCo added to the weekly supplier watch list.',
      department_id: 'produce',
      linkTo: '/suppliers',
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
