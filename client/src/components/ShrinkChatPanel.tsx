import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Spinner,
  useIsMobile,
  useServingInvoke,
} from '@databricks/appkit-ui/react';
import { MessageSquareText, Send, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { DEPARTMENTS, DEPT_BY_ID } from '../lib/departments';
import { buildContext, buildMessages, starterQuestions, type ChatMessage } from '../lib/shrinkChat';
import type { DepartmentId } from '../lib/types';

interface UiMsg {
  role: 'user' | 'assistant';
  content: string;
}

function deptFromPath(pathname: string): DepartmentId | undefined {
  if (pathname.startsWith('/center')) return 'center';
  const m = pathname.match(/^\/dept\/([^/]+)/);
  return m ? DEPARTMENTS.find((d) => d.id === m[1])?.id : undefined;
}

function answerText(data: unknown): string {
  const d = data as { choices?: { message?: { content?: string } }[] } | null;
  return d?.choices?.[0]?.message?.content?.trim() || "I couldn't generate an answer from the data for that one.";
}

export function ShrinkChatPanel() {
  const { shrinkEntries, markdownItems, markdownConfig, markdownEvents, storeId, currentStore } = useAppStore();
  const location = useLocation();
  const lockDept = deptFromPath(location.pathname);
  const isMobile = useIsMobile();

  const { invoke, loading, error } = useServingInvoke({}, { alias: 'llm' });

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<UiMsg[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const starters = starterQuestions(lockDept);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading, open]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || loading) return;
    setInput('');
    const history: ChatMessage[] = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: q }]);

    const context = buildContext({
      entries: shrinkEntries,
      markdownItems,
      markdownConfig,
      markdownEvents,
      storeId,
      storeName: `${currentStore.name} (${currentStore.city})`,
      lockDept,
    });
    const payload = buildMessages(history, q, context);

    const data = await invoke({ messages: payload, max_tokens: 700, temperature: 0.2 });
    setMessages((prev) => [...prev, { role: 'assistant', content: answerText(data) }]);
  }

  const scopeNote = lockDept
    ? `Scoped to ${DEPT_BY_ID[lockDept].name} · ${currentStore.name}`
    : `All departments · ${currentStore.name}`;

  // ShrinkChat is grounded in shrink/markdown data — not relevant on the
  // cold-chain IoT page, where it would also cover the resolve CTA.
  if (location.pathname.startsWith('/cold-chain')) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 h-14 gap-2 rounded-full px-5 shadow-lg" size="lg">
        <MessageSquareText className="h-5 w-5" />
        ShrinkChat
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={isMobile ? 'bottom' : 'right'} className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> ShrinkChat
            </SheetTitle>
            <SheetDescription>{scopeNote} · powered by Claude</SheetDescription>
          </SheetHeader>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Ask about shrink, pace, or markdown risk in plain language. Answers are reasoned by Claude over the
                  live forecast, pace, markdown status, and logged shrink for this scope.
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
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                  </div>
                </div>
              ))
            )}
            {loading ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-muted px-3.5 py-2.5 text-sm text-muted-foreground">
                  <Spinner className="h-4 w-4" /> Reasoning over the data…
                </div>
              </div>
            ) : null}
            {error ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                ShrinkChat couldn't reach the model: {error}
              </div>
            ) : null}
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

          <form className="flex items-end gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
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
              placeholder="Ask about shrink, pace, or markdowns…"
              className="max-h-28 flex-1 resize-none rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <Button type="submit" size="icon" className="h-10 w-10 shrink-0" disabled={!input.trim() || loading}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <p className="px-4 pb-3 text-[11px] text-muted-foreground">
            Grounded in this store's forecast + logged data and generated by Claude via Databricks Model Serving. Verify
            before acting.
          </p>
        </SheetContent>
      </Sheet>
    </>
  );
}
