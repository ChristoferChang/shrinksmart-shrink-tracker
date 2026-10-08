import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  useIsMobile,
} from '@databricks/appkit-ui/react';
import { MessageSquareText, Send, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { generateAnswer, starterQuestions, type ChatScope } from '../lib/shrinkChat';
import type { DepartmentId } from '../lib/types';
import { DEPARTMENTS } from '../lib/departments';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  scopeLabel?: string;
}

function deptFromPath(pathname: string): DepartmentId | undefined {
  const m = pathname.match(/^\/dept\/([^/]+)/);
  if (!m) return undefined;
  return DEPARTMENTS.find((d) => d.id === m[1])?.id;
}

export function ShrinkChatPanel() {
  const { entries, dataset, storeId, currentStore } = useAppStore();
  const location = useLocation();
  const lockDept = deptFromPath(location.pathname);
  const isMobile = useIsMobile();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [scope, setScope] = useState<ChatScope | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const starters = starterQuestions(lockDept);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    const result = generateAnswer(q, scope, { entries, forecastDays: dataset.forecastDays, storeId, lockDept });
    setScope(result.scope);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: q },
      { role: 'assistant', text: result.text, scopeLabel: result.scopeLabel },
    ]);
    setInput('');
  }

  const scopeNote = lockDept ? `Scoped to ${DEPARTMENTS.find((d) => d.id === lockDept)?.name} · ${currentStore.name}` : `All departments · ${currentStore.name}`;

  return (
    <>
      {/* Floating entry point — persistent across navigation */}
      <Button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 h-14 gap-2 rounded-full px-5 shadow-lg"
        size="lg"
      >
        <MessageSquareText className="h-5 w-5" />
        ShrinkChat
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={isMobile ? 'bottom' : 'right'} className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> ShrinkChat
            </SheetTitle>
            <SheetDescription>{scopeNote}</SheetDescription>
          </SheetHeader>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Ask about shrink in plain language — I'll pull the logged entries for the scope, rank what drove the
                  dollars, and cross-check against the forecast.
                </p>
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Try asking</p>
                  {starters.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => ask(s)}
                      className="block w-full rounded-lg border px-3 py-2 text-left text-sm text-foreground transition-colors hover:border-primary/50 hover:bg-accent/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                  <div
                    className={
                      m.role === 'user'
                        ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground'
                        : 'max-w-[90%] rounded-2xl rounded-bl-sm bg-muted px-3.5 py-2.5 text-sm text-foreground'
                    }
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                    {m.scopeLabel ? (
                      <p className="mt-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {m.scopeLabel}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </div>

          {messages.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 border-t px-4 pt-2">
              {starters.slice(0, 3).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          ) : null}

          <form
            className="flex items-end gap-2 border-t p-3"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  ask(input);
                }
              }}
              rows={1}
              placeholder="Ask about shrink…"
              className="max-h-28 flex-1 resize-none rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <Button type="submit" size="icon" className="h-10 w-10 shrink-0" disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <p className="px-4 pb-3 text-[11px] text-muted-foreground">
            Answers are grounded only in logged shrink + forecast data for this store. Prototype reasoning — verify
            before acting.
          </p>
        </SheetContent>
      </Sheet>
    </>
  );
}
