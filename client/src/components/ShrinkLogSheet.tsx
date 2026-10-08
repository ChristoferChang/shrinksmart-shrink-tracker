import { useMemo, useRef, useState } from 'react';
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@databricks/appkit-ui/react';
import { Camera, Check, Minus, Plus, X } from 'lucide-react';
import { DEPT_BY_ID } from '../lib/departments';
import { money } from '../lib/format';
import { useAppStore } from '../store/AppStore';
import type { DepartmentId } from '../lib/types';
import { cn } from '../lib/utils';

const QTY_PRESETS = [1, 2, 3, 5, 10];

export function ShrinkLogSheet({
  open,
  onOpenChange,
  departmentId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  departmentId: DepartmentId;
}) {
  const { dataset, storeId, addEntry } = useAppStore();
  const dept = DEPT_BY_ID[departmentId];
  const items = useMemo(() => dataset.items.filter((i) => i.department_id === departmentId), [dataset.items, departmentId]);

  const [category, setCategory] = useState<string>('');
  const [sku, setSku] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [cost, setCost] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [photo, setPhoto] = useState<string | undefined>();
  const [justLogged, setJustLogged] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedItem = items.find((i) => i.sku === sku);
  const effectiveCost = cost !== '' ? Number(cost) : (selectedItem?.unit_cost ?? 0);
  const total = qty * effectiveCost;
  const canSubmit = category && sku && qty > 0 && effectiveCost >= 0;

  function reset() {
    setCategory('');
    setSku('');
    setQty(1);
    setCost('');
    setNote('');
    setPhoto(undefined);
  }

  function submit() {
    if (!canSubmit || !selectedItem) return;
    addEntry({
      store_id: storeId,
      department_id: departmentId,
      category,
      sku: selectedItem.sku,
      item_name: selectedItem.name,
      qty,
      unit_cost: effectiveCost,
      notes: note.trim() || undefined,
      photo,
    });
    setJustLogged(`${qty} × ${selectedItem.name} · ${money(total, { cents: true })}`);
    reset();
    window.setTimeout(() => setJustLogged(null), 4000);
  }

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) setPhoto(URL.createObjectURL(f));
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto">
        <SheetHeader className="px-4">
          <SheetTitle>Log shrink — {dept.name}</SheetTitle>
          <SheetDescription>Pick a reason, item, and quantity. Takes seconds.</SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-6">
          {justLogged ? (
            <div className="flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm font-medium text-success">
              <Check className="h-4 w-4" /> Logged {justLogged}
            </div>
          ) : null}

          {/* Reason category — large tap targets */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Reason</Label>
            <div className="grid grid-cols-2 gap-2">
              {dept.categories.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCategory(c.code)}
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
          </div>

          {/* Item */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Item / SKU</Label>
            <Select
              value={sku}
              onValueChange={(v) => {
                setSku(v);
                setCost('');
              }}
            >
              <SelectTrigger className="h-12 w-full">
                <SelectValue placeholder="Select an item" />
              </SelectTrigger>
              <SelectContent>
                {items.map((i) => (
                  <SelectItem key={i.sku} value={i.sku}>
                    {i.name} · {money(i.unit_cost, { cents: true })}/{i.unit}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quantity stepper */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              Quantity{selectedItem ? ` (${selectedItem.unit})` : ''}
            </Label>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-12 w-12 shrink-0"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Minus className="h-5 w-5" />
              </Button>
              <span className="min-w-14 text-center text-2xl font-bold tabular-nums">{qty}</span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-12 w-12 shrink-0"
                onClick={() => setQty((q) => q + 1)}
              >
                <Plus className="h-5 w-5" />
              </Button>
              <div className="ml-auto flex gap-1.5">
                {QTY_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setQty(p)}
                    className="min-w-10 rounded-md border px-2 py-1.5 text-sm font-medium text-foreground hover:bg-accent/40"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Unit cost + live total */}
          <div className="flex items-end gap-3">
            <div className="flex-1 space-y-2">
              <Label htmlFor="cost" className="text-xs uppercase tracking-wide text-muted-foreground">
                Unit cost
              </Label>
              <div className="flex h-12 items-center rounded-md border bg-card px-3">
                <span className="text-muted-foreground">$</span>
                <input
                  id="cost"
                  inputMode="decimal"
                  value={cost !== '' ? cost : (selectedItem ? String(selectedItem.unit_cost) : '')}
                  onChange={(e) => setCost(e.target.value.replace(/[^0-9.]/g, ''))}
                  placeholder="0.00"
                  className="w-full bg-transparent px-2 text-base outline-none"
                />
              </div>
            </div>
            <div className="flex-1 rounded-md bg-muted px-3 py-2 text-right">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Shrink $</p>
              <p className="text-xl font-bold tabular-nums text-destructive">{money(total, { cents: true })}</p>
            </div>
          </div>

          {/* Photo + note */}
          <div className="flex items-center gap-3">
            <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />
            {photo ? (
              <div className="relative">
                <img src={photo} alt="attachment" className="h-16 w-16 rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => setPhoto(undefined)}
                  className="absolute -right-2 -top-2 rounded-full bg-destructive p-0.5 text-destructive-foreground"
                >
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
            <Label htmlFor="note" className="text-xs uppercase tracking-wide text-muted-foreground">
              Note (optional)
            </Label>
            <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything worth flagging…" />
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Done
            </Button>
            <Button className="flex-[2]" disabled={!canSubmit} onClick={submit}>
              Log shrink{total > 0 ? ` · ${money(total, { cents: true })}` : ''}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
