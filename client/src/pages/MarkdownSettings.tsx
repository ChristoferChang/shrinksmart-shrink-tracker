import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Separator,
  Switch,
} from '@databricks/appkit-ui/react';
import { ArrowLeft, Lightbulb, SlidersHorizontal } from 'lucide-react';
import { DEPARTMENTS, DEPT_BY_ID } from '../lib/departments';
import { MARKDOWN_ITEMS } from '../lib/catalog';
import { effectiveConfig, recalibrationsFor } from '../lib/markdownConfig';
import { useAppStore } from '../store/AppStore';
import type { DepartmentId, MarkdownConfigTier, MarkdownItem } from '../lib/types';

function timeAgo(iso: string): string {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Inline-editable hours value: tap to edit, Enter/blur to save.
function HoursField({ value, onCommit }: { value: number; onCommit: (v: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft(String(value));
          setEditing(true);
        }}
        className="rounded-md border border-dashed border-transparent px-2 py-1 text-sm font-semibold tabular-nums text-foreground hover:border-primary/50 hover:bg-accent/40"
      >
        {value} hr
      </button>
    );
  }
  const commit = () => {
    const n = Number(draft);
    if (!Number.isNaN(n) && n > 0) onCommit(Math.round(n * 10) / 10);
    setEditing(false);
  };
  return (
    <input
      autoFocus
      inputMode="decimal"
      value={draft}
      onChange={(e) => setDraft(e.target.value.replace(/[^0-9.]/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') setEditing(false);
      }}
      className="w-16 rounded-md border border-primary bg-card px-2 py-1 text-sm tabular-nums outline-none"
    />
  );
}

function TierTable({
  tiers,
  onEdit,
}: {
  tiers: MarkdownConfigTier[];
  onEdit: (pct: number, hours: number) => void;
}) {
  return (
    <div className="divide-y rounded-lg border">
      <div className="grid grid-cols-[1fr_auto_auto] gap-2 bg-muted/50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <span>Discount</span>
        <span className="text-right">Hours to sell through</span>
        <span className="text-right">Updated</span>
      </div>
      {tiers.map((t) => (
        <div key={t.markdown_pct} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 px-3 py-2">
          <span className="text-sm font-medium text-foreground">{t.markdown_pct}% off</span>
          <span className="text-right">
            <HoursField value={t.assumed_hours_to_sell} onCommit={(v) => onEdit(t.markdown_pct, v)} />
          </span>
          <span className="text-right text-xs text-muted-foreground">{timeAgo(t.last_updated)}</span>
        </div>
      ))}
    </div>
  );
}

function ItemRow({ item }: { item: MarkdownItem }) {
  const { markdownConfig, markdownOutcomes, updateItemTier, updateDeptTier, toggleItemUseDefault } = useAppStore();
  const { source } = effectiveConfig(item, markdownConfig);
  const override = markdownConfig.itemOverrides[item.id];
  const usingDefault = source === 'default';
  const recals = recalibrationsFor(item, markdownConfig, markdownOutcomes);

  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
          <p className="text-xs text-muted-foreground">{usingDefault ? 'Using department default' : 'Custom velocity curve'}</p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
          Use dept default
          <Switch checked={usingDefault} onCheckedChange={() => toggleItemUseDefault(item.id)} />
        </label>
      </div>

      {!usingDefault && override ? (
        <div className="mt-3">
          <TierTable tiers={override.tiers} onEdit={(pct, hours) => updateItemTier(item.id, pct, hours)} />
        </div>
      ) : null}

      {recals.map((r) => (
        <div key={r.markdown_pct} className="mt-2 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="flex-1 text-xs text-foreground">
            Your last {r.count} {r.markdown_pct}%-off markdowns sold through in an average of{' '}
            <span className="font-semibold">{r.observedHours} hr</span>, not {r.configuredHours} hr as configured.
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 shrink-0 text-xs"
            onClick={() =>
              usingDefault
                ? updateDeptTier(item.department_id, r.markdown_pct, r.observedHours)
                : updateItemTier(item.id, r.markdown_pct, r.observedHours)
            }
          >
            Update to {r.observedHours} hr
          </Button>
        </div>
      ))}
    </div>
  );
}

export function MarkdownSettings() {
  const { deptId } = useParams();
  const { markdownConfig, updateDeptTier } = useAppStore();
  const scopedDept = deptId ? DEPT_BY_ID[deptId as DepartmentId] : undefined;
  const depts = scopedDept ? [scopedDept] : DEPARTMENTS;

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-24">
      <div>
        <Link to={scopedDept ? `/dept/${scopedDept.id}` : '/manager'} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-foreground">
          <SlidersHorizontal className="h-6 w-6 text-primary" /> Markdown settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Calibrate assumed sell-through so the markdown engine matches real behavior. Changes apply to recommendations
          immediately. Set a department default, then override only the items that behave differently.
        </p>
      </div>

      {depts.map((dept) => {
        const items = MARKDOWN_ITEMS.filter((m) => m.department_id === dept.id);
        return (
          <Card key={dept.id} className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-base">
                {dept.name}
                <Badge variant="secondary">department default</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <TierTable
                tiers={markdownConfig.departmentDefaults[dept.id] ?? []}
                onEdit={(pct, hours) => updateDeptTier(dept.id, pct, hours)}
              />

              {items.length > 0 ? (
                <>
                  <div className="flex items-center gap-2">
                    <Separator className="flex-1" />
                    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Item overrides</span>
                    <Separator className="flex-1" />
                  </div>
                  <div className="space-y-2">
                    {items.map((item) => (
                      <ItemRow key={item.id} item={item} />
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">No shelf-life items configured for this department yet — department default applies.</p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
