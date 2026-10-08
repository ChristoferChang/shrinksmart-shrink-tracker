import { Cpu } from 'lucide-react';
import { cn } from '../lib/utils';

// Marks a figure as system-calculated from the data feeds (not self-reported).
export function CalculatedTag({ className, label = 'from POS + inventory' }: { className?: string; label?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground',
        className
      )}
      title="Calculated automatically from POS + inventory/receiving data — not self-reported"
    >
      <Cpu className="h-3 w-3" />
      {label}
    </span>
  );
}
