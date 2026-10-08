import { Check, Circle } from 'lucide-react';
import { fmtClock } from '../lib/clock';
import { describeTask, type PrepWindowPlan } from '../lib/prep';
import { useAppStore } from '../store/AppStore';
import { cn } from '../lib/utils';

const STATUS: Record<string, { label: string; chip: string }> = {
  done: { label: 'Window closed', chip: 'bg-muted text-muted-foreground' },
  active: { label: 'In progress', chip: 'bg-success text-success-foreground' },
  upcoming: { label: 'Upcoming', chip: 'bg-primary/10 text-primary' },
};

export function PrepChecklist({ plan }: { plan: PrepWindowPlan }) {
  const { checkedTasks, toggleTask } = useAppStore();
  const s = STATUS[plan.status];
  const doneCount = plan.tasks.filter((t) => checkedTasks.has(t.id)).length;

  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-base font-semibold text-foreground">{plan.window.label}</p>
          <p className="text-xs text-muted-foreground">Have ready by {fmtClock(plan.window.readyByHour)}</p>
        </div>
        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', s.chip)}>{s.label}</span>
      </div>

      {/* Top-line forecast rolled into this window */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {plan.finished.map((f) => (
          <span key={f.product_id} className="rounded-md bg-muted px-2 py-1 text-xs text-foreground">
            <span className="font-semibold tabular-nums">{f.forecasted_qty}</span> {f.name}
          </span>
        ))}
      </div>

      {/* Ingredient-level checklist — large tap targets */}
      <ul className="mt-3 space-y-1.5">
        {plan.tasks.map((t) => {
          const done = checkedTasks.has(t.id);
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => toggleTask(t.id)}
                className={cn(
                  'flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors',
                  done ? 'border-success/40 bg-success/5' : 'border-border hover:bg-accent/40'
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2',
                    done ? 'border-success bg-success text-success-foreground' : 'border-muted-foreground/40 text-transparent'
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : <Circle className="h-0 w-0" />}
                </span>
                <span className="flex-1">
                  <span className={cn('text-sm font-medium capitalize', done && 'text-muted-foreground line-through')}>
                    {describeTask(t)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 text-right text-xs text-muted-foreground">
        {doneCount}/{plan.tasks.length} prep tasks done
      </p>
    </div>
  );
}
