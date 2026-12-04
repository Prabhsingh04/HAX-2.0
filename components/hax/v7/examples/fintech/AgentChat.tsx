"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, SendHorizontal } from "lucide-react";
import { Check, Lock } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { RecordLine } from "@/components/hax/v7/activity/ActivityRecord";
import { CitedAnswer, SourcesList } from "@/components/hax/v7/attribution/SourceAttribution";
import { RunLines } from "@/components/hax/v7/certainty-boundary/CertaintyBoundary";
import { DecisionList, Question } from "@/components/hax/v7/deferred-detail/DeferredDetail";
import { FindingList } from "@/components/hax/v7/finding/StructuredFinding";
import { Ask, type Answer } from "@/components/hax/v7/handshake/PreActionHandshake";
import { InlineRationale } from "@/components/hax/v7/rationale/InlineRationale";
import { CHAT, CLARIFY, MODES, type ChatAnswer, type ModeId } from "@/components/hax/v7/examples/fintech/model";
import { AgentWork, Pattern, UserBubble } from "@/components/hax/v7/examples/fintech/shared";

// The Agent page: ask the disputes agent about anything across the cases, customers and merchants.
// Each answer is the same patterns as a case: live work, what remains, a cited answer, findings,
// decisions, and any action it proposes, which follows the agent's mode. The mode sits in the
// message box, as in Claude and Codex (Presence Boundary). A question it can't place gets one
// clarifying question back (Follow Up).

type Msg = { id: number; q: string; answer?: ChatAnswer };

const match = (q: string): ChatAnswer | undefined => {
  const s = q.toLowerCase();
  if (/merchant|most disputes|bluebird|terminal/.test(s)) return CHAT[0];
  if (/waiting|today|on me|my queue|need me/.test(s)) return CHAT[1];
  if (/1039|escalat|chargeback/.test(s)) return CHAT[2];
  return undefined;
};

function Turn({ msg, mode, onRefund, go, onAsk }: { msg: Msg; mode: ModeId; onRefund: (n: number) => void; go: (v: string) => void; onAsk: (q: string) => void }) {
  const c = msg.answer;
  const [done, setDone] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordOutput, setRecordOutput] = useState<string | null>(null);
  const [cite, setCite] = useState<number | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [whyOpen, setWhyOpen] = useState(false);
  const [finding, setFinding] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const counted = useRef(false);
  const approved = answer?.index === 0;
  useEffect(() => { if (approved && c?.id === "merchant" && !counted.current) { counted.current = true; onRefund(518.4); } }, [approved]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!c) {
    return (
      <div className="flex flex-col gap-3">
        <UserBubble>{msg.q}</UserBubble>
        <Pattern id="follow-up">
          <Question text={CLARIFY.text} options={CLARIFY.options.map((o, i) => ({ label: o, note: i === 0 ? "A merchant" : i === 1 ? "Your queue" : "A case", recommended: false }))} onAnswer={onAsk} onLater={() => undefined} />
        </Pattern>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <UserBubble>{msg.q}</UserBubble>
      {!done ? <AgentWork script={c.script} onDone={() => setDone(true)} /> : (
        <>
          <Pattern id="activity-record"><RecordLine record={c.record} open={recordOpen} onOpenChange={(o) => { setRecordOpen(o); if (!o) setRecordOutput(null); }} output={recordOutput} onOutputChange={setRecordOutput} /></Pattern>
          <Pattern id="source-attribution">
            <div className="flex flex-col gap-2">
              <CitedAnswer parts={c.answer} sources={c.sources} open={cite} onOpenChange={(i) => { setCite(i); if (i !== null) setPreview(null); }} />
              <SourcesList sources={c.sources} open={sourcesOpen} onOpenChange={(o) => { setSourcesOpen(o); if (!o) setPreview(null); }} preview={preview} onPreviewChange={(id) => { setPreview(id); if (id) setCite(null); }} />
            </div>
          </Pattern>
          {c.why && <Pattern id="inline-rationale"><InlineRationale reason={c.why} open={whyOpen} onOpenChange={setWhyOpen} /></Pattern>}
          {c.findings && (
            <Pattern id="structured-finding">
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium leading-4 text-muted-foreground">What I found · {c.findingsLine}</p>
                <FindingList label="What the agent found" findings={c.findings} openId={finding} onOpenChange={setFinding} />
              </div>
            </Pattern>
          )}
          {c.decisions && <Pattern id="deferred-detail"><DecisionList decisions={c.decisions} /></Pattern>}
          {c.links && (
            <div className="flex flex-wrap gap-2">
              {c.links.map((id) => <Button key={id} type="button" size="sm" variant="outline" onClick={() => go(id)}>Open {id}</Button>)}
            </div>
          )}
          {c.action && mode === "read" && (
            <p className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm leading-5 text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-4 shrink-0" />The agent is read only, so it can&apos;t issue these refunds. Switch its mode in the message box below.</p>
          )}
          {c.action && mode !== "read" && (
            <Pattern id="pre-action-handshake">
              <Ask kind={c.action.kind} question={c.action.question}
                options={[{ label: c.action.yes, detail: c.action.yesDetail + (c.action.overLimit && mode === "small" ? " Over $500, so it needs you even in 'Refunds under $100' mode." : "") }, { label: "No, and tell the agent what to do instead", typed: true }]}
                answer={answer} onAnswer={setAnswer}
                summary={(x) => x.index === 0 ? <>Approved by you · {c.action!.summary}</> : <>Declined · &ldquo;{x.text}&rdquo;</>} />
            </Pattern>
          )}
          {approved && c.action && (
            <Pattern id="certainty-boundary">
              <div className="flex flex-col gap-2">
                <p className="text-sm leading-5">{c.action.done}</p>
                <RunLines lines={c.action.after} reviewLabel="Review before they're sent" />
              </div>
            </Pattern>
          )}
          {answer?.index === 1 && <p className="text-sm leading-5">Understood. I&apos;ll follow your note: &ldquo;{answer.text}&rdquo;.</p>}
        </>
      )}
    </div>
  );
}

// the agent's mode, in the message box (Presence Boundary)
function ModeMenu({ mode, setMode }: { mode: ModeId; setMode: (m: ModeId) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const m = MODES.find((x) => x.id === mode)!;
  return (
    <div ref={ref} className="relative">
      <Button type="button" variant="ghost" size="sm" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className="gap-1 px-2 font-normal text-muted-foreground">
        {m.label}<ChevronDown aria-hidden className="size-3.5" />
      </Button>
      {open && (
        <div role="menu" aria-label="What the agent may do" className="absolute bottom-full left-0 z-20 mb-1 w-[300px] rounded-xl border bg-popover p-1 text-popover-foreground shadow-md">
          {MODES.map((x) => (
            <button key={x.id} type="button" role="menuitemradio" aria-checked={mode === x.id} onClick={() => { setMode(x.id); setOpen(false); }}
              className="flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-accent">
              <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm leading-5">{x.label}</span><span className="text-xs leading-4 text-muted-foreground">{x.line}</span></span>
              {mode === x.id && <Check aria-hidden className="mt-0.5 size-4 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AgentChat({ mode, setMode, onRefund, go, pending, clearPending }: {
  mode: ModeId; setMode: (m: ModeId) => void; onRefund: (n: number) => void; go: (v: string) => void;
  /** A question another page asked to start with. */
  pending: string | null; clearPending: () => void;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const next = useRef(0);
  const ask = (q: string) => { setMsgs((m) => [...m, { id: next.current++, q, answer: match(q) }]); setText(""); };
  useEffect(() => { if (pending) { const c = CHAT.find((x) => x.id === pending); if (c) ask(c.q); clearPending(); } }, [pending]); // eslint-disable-line react-hooks/exhaustive-deps
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs.length]);

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold leading-8">Disputes agent</h1>
        <p className="text-sm leading-5 text-muted-foreground">Ask about any case, customer or merchant. It reads the same data you can.</p>
      </div>

      <div className="flex min-h-[320px] flex-col gap-6 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-6">
        {msgs.length === 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-5 text-muted-foreground">Try one of these:</p>
            <div className="flex flex-col gap-2">
              {CHAT.map((c) => (
                <button key={c.id} type="button" onClick={() => ask(c.q)} className="rounded-lg border px-3 py-2 text-left text-sm leading-5 hover:bg-muted">{c.q}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m) => <Turn key={m.id} msg={m} mode={mode} onRefund={onRefund} go={go} onAsk={ask} />)}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) ask(text.trim()); }} className={cn("sticky bottom-4 flex flex-col gap-1 rounded-2xl border bg-background p-2 shadow-md")}>
        <label htmlFor="agent-ask" className="sr-only">Message the disputes agent</label>
        <textarea id="agent-ask" rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (text.trim()) ask(text.trim()); } }}
          placeholder="Ask about a case, customer or merchant…" className="min-h-10 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground" />
        <div className="flex items-center gap-1">
          <Pattern id="presence-boundary"><ModeMenu mode={mode} setMode={setMode} /></Pattern>
          <Button type="submit" size="icon-sm" className="ml-auto rounded-full" aria-label="Send" disabled={!text.trim()}><SendHorizontal aria-hidden /></Button>
        </div>
      </form>
    </div>
  );
}
