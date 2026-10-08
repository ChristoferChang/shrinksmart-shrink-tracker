import { Button } from '@databricks/appkit-ui/react';
import { AlertTriangle, Check, Clock, Minus, TicketPercent } from 'lucide-react';
import { fmtClock, fmtDuration } from '../lib/clock';
import { money } from '../lib/format';
import type { MarkdownRec } from '../lib/markdown';
import { useAppStore } from '../store/AppStore';
import { cn } from '../lib/utils';
import { CalculatedTag } from './CalculatedTag';

const URGENCY: Record<string, { ring: string; chip: string; label: string }> = {
  risk: { ring: 'border-destructive bg-destructive/5', chip: 'bg-destructive text-destructive-foreground', label: 'At risk' },
  now: { ring: 'border-destructive bg-destructive/5', chip: 'bg-destructive text-destructive-foreground', label: 'Mark down now' },
  soon: { ring: 'border-warning bg-warning/10', chip: 'bg-warning text-warning-foreground', label: 'Within 45 min' },
  ok: { ring: 'border-primary/40 bg-card', chip: 'bg-primary/10 text-primary', label: 'Plan ahead' },
};

export function MarkdownCard({ rec }: { rec: MarkdownRec }) {
  const { markDown, recordSale, markdownTakenFor } = useAppStore();
  const taken = markdownTakenFor(rec.item.id);
  const u = URGENCY[rec.urgency];

  return (
    <div className={cn('rounded-xl border-2 p-4 shadow-sm', taken ? 'border-success bg-success/5' : u.ring)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <TicketPercent className="h-4 w-4 text-primary" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Markdown</span>
        </div>
        {taken ? (
          <span className="flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-xs font-semibold text-success-foreground">
            <Check className="h-3 w-3" /> {taken.markdown_pct_applied}% applied
          </span>
        ) : (
          <span className={cn('flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', u.chip)}>
            {rec.urgency === 'risk' ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
            {u.label}
          </span>
        )}
      </div>

      <p className="mt-2 text-base font-semibold text-foreground">{rec.item.name}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="tabular-nums">{rec.item.qty_remaining} left</span>
        <CalculatedTag label="live POS count" />
        <span>·</span>
        <span>sell-by {fmtClock(rec.cutoffHour)}</span>
        <span>·</span>
        <span>{fmtDuration(rec.hoursLeft)} left</span>
        <button
          type="button"
          onClick={() => recordSale(rec.item.id, 1)}
          className="ml-auto flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs text-foreground hover:bg-accent/40"
          title="Simulate a POS sale — the live count and recommendation recompute automatically"
        >
          <Minus className="h-3 w-3" /> POS −1
        </button>
      </div>

      {!taken ? (
        <>
          <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-muted/60 p-2.5 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Discount</p>
              <p className="text-lg font-bold tabular-nums text-foreground">{rec.recommendedPct}%</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Start by</p>
              <p className={cn('text-lg font-bold tabular-nums', rec.urgency === 'ok' ? 'text-foreground' : 'text-destructive')}>
                {rec.minutesUntilStart <= 0 ? 'Now' : fmtClock(rec.recommendedStartHour)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Saves</p>
              <p className="text-lg font-bold tabular-nums text-success">{money(rec.projectedSaved)}</p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{rec.rationale}</p>
          {rec.item.note ? <p className="mt-1 text-xs italic text-muted-foreground">{rec.item.note}</p> : null}

          <div className="mt-3 flex gap-2">
            <Button className="h-11 flex-[2]" variant={rec.urgency === 'ok' ? 'outline' : 'default'} onClick={() => markDown(rec.item.id, rec.recommendedPct)}>
              Mark down {rec.recommendedPct}% now
            </Button>
            {rec.recommendedPct !== 50 ? (
              <Button className="h-11 flex-1" variant="outline" onClick={() => markDown(rec.item.id, 50)}>
                50%
              </Button>
            ) : null}
          </div>
        </>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          Applied at {new Date(taken.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} on{' '}
          {taken.qty_at_markdown} units. POS now auto-tracks actual sell-through — no manual outcome entry needed — to
          sharpen future recommendations.
        </p>
      )}
    </div>
  );
}
