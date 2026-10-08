import { money, num } from '../lib/format';
import { categoryType } from '../lib/departments';
import type { RankedGroup } from '../lib/selectors';
import { cn } from '../lib/utils';

const TYPE_BAR: Record<string, string> = {
  forecast: 'bg-warning',
  execution: 'bg-primary',
  external: 'bg-destructive',
};

// Ranked list with proportional bars. `interpretType` colors bars by the
// shrink category's nature (forecast / execution / external).
export function DriverList({
  groups,
  interpretType = false,
  onSelect,
  selectedKey,
  emptyLabel = 'No shrink logged for this scope.',
}: {
  groups: RankedGroup[];
  interpretType?: boolean;
  onSelect?: (key: string) => void;
  selectedKey?: string;
  emptyLabel?: string;
}) {
  if (groups.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  const max = Math.max(...groups.map((g) => g.dollars), 1);
  return (
    <ul className="space-y-2">
      {groups.map((g) => {
        const bar = interpretType ? TYPE_BAR[categoryType(g.key)] : 'bg-primary';
        const active = selectedKey === g.key;
        const Row = onSelect ? 'button' : 'div';
        return (
          <li key={g.key}>
            <Row
              {...(onSelect ? { onClick: () => onSelect(g.key), type: 'button' as const } : {})}
              className={cn(
                'w-full rounded-lg border px-3 py-2 text-left transition-colors',
                onSelect && 'hover:border-primary/50 hover:bg-accent/40',
                active && 'border-primary bg-accent/50'
              )}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-medium text-foreground">{g.label}</span>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{money(g.dollars)}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className={cn('h-full rounded-full', bar)} style={{ width: `${(g.dollars / max) * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {num(g.units)} units · {g.count} {g.count === 1 ? 'entry' : 'entries'}
              </p>
            </Row>
          </li>
        );
      })}
    </ul>
  );
}
