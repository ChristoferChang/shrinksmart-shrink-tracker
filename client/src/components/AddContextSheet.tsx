import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Label,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@databricks/appkit-ui/react';
import { Camera, Check, X } from 'lucide-react';
import { DEPT_BY_ID } from '../lib/departments';
import { money, num } from '../lib/format';
import { entryDollars } from '../lib/rollup';
import { useAppStore } from '../store/AppStore';
import type { DepartmentId, ShrinkEntry } from '../lib/types';
import { cn } from '../lib/utils';
import { CalculatedTag } from './CalculatedTag';

// The lead ADDS CONTEXT to an already-detected shrink event. The $ / qty are
// calculated from the feeds and shown read-only; only reason/notes/photo edit.
export function AddContextSheet({
  open,
  onOpenChange,
  entry,
  departmentId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  entry: ShrinkEntry | null;
  departmentId: DepartmentId;
}) {
  const { addContext } = useAppStore();
  const dept = DEPT_BY_ID[departmentId];
  const [category, setCategory] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (entry) {
      setCategory(entry.shrink_category);
      setNote(entry.notes ?? '');
      setPhoto(entry.photo);
    }
  }, [entry]);

  if (!entry) return null;
  const input = entry.produced_qty ?? entry.received_qty;
  const inputLabel = entry.produced_qty != null ? 'Produced' : 'Received';

  function save() {
    if (!entry) return;
    addContext(entry.id, { shrink_category: category, notes: note.trim() || null, photo });
    onOpenChange(false);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
        <SheetHeader className="px-4">
          <SheetTitle>Add context — {dept.name}</SheetTitle>
          <SheetDescription>
            This shrink was detected automatically. Add a reason so the team can act on it — the loss is already counted
            either way.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-6">
          {/* Detected (calculated) shrink — read-only */}
          <div className="rounded-xl border bg-muted/40 p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-base font-semibold text-foreground">{entry.item_name}</p>
              <CalculatedTag />
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2 text-center text-sm">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{inputLabel}</p>
                <p className="font-semibold tabular-nums">{num(input)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Sold</p>
                <p className="font-semibold tabular-nums">{num(entry.sold_qty)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">On hand</p>
                <p className="font-semibold tabular-nums">{num(entry.on_hand_qty)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Shrink</p>
                <p className="font-bold tabular-nums text-destructive">{num(entry.calculated_shrink_qty)}</p>
              </div>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              {num(input)} − {num(entry.sold_qty)} sold − {num(entry.on_hand_qty)} on hand ={' '}
              <span className="font-semibold text-destructive">{num(entry.calculated_shrink_qty)} units · {money(entryDollars(entry), { cents: true })}</span>
            </p>
          </div>

          {/* Reason (optional) */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Reason (optional)</Label>
            <div className="grid grid-cols-2 gap-2">
              {dept.categories.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCategory(category === c.code ? null : c.code)}
                  className={cn(
                    'min-h-12 rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors',
                    category === c.code
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent/40'
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
            {category ? (
              <button type="button" onClick={() => setCategory(null)} className="text-xs text-muted-foreground underline">
                Clear reason (leave uncategorized)
              </button>
            ) : null}
          </div>

          {/* Photo + note */}
          <div className="flex items-center gap-3">
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPhoto(URL.createObjectURL(f)); }} />
            {photo ? (
              <div className="relative">
                <img src={photo} alt="attachment" className="h-16 w-16 rounded-lg object-cover" />
                <button type="button" onClick={() => setPhoto(undefined)} className="absolute -right-2 -top-2 rounded-full bg-destructive p-0.5 text-destructive-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Button type="button" variant="outline" className="h-12" onClick={() => fileRef.current?.click()}>
                <Camera className="mr-2 h-4 w-4" /> Add photo
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="note" className="text-xs uppercase tracking-wide text-muted-foreground">Note (optional)</Label>
            <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything worth flagging…" />
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button className="flex-[2] gap-2" onClick={save}>
              <Check className="h-4 w-4" /> Save context
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
