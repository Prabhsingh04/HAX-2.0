"use client";
import { useId, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Clock, Copy, LoaderCircle, Lock, MessageSquare, Play, RotateCcw, Square, Users, X } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer } from "../patterns/Composer";
import { ASK, ROWS, SHARED_ASK, SHARED_REPLY, TOTAL, WORDS, reply2For, shown, type World } from "./model";

// Streaming (shadcn/ui): an answer shown while it's being written. As in Claude, ChatGPT and Codex the
// words appear as they're written and Send turns into Stop; a table waits behind a labelled placeholder
// until it's whole; Stop keeps the words so far and says so, with Continue and Retry; a message typed
// meanwhile waits, as Codex and Claude Code queue it, and goes when the answer ends; screen readers hear
// it once, when it's finished; and in a channel others watch it form but get one notification.

export type Acts = {
  onAsk: () => void; onStop: () => void; onContinue: () => void; onRetry: () => void;
  onDraft: (t: string) => void; onSend: () => void; onUnqueue: () => void; onView: (v: World["view"]) => void;
};

/** The blinking end of the text while it's being written (still, when motion is reduced). */
const Caret = () => <span aria-hidden data-caret className="ml-0.5 inline-block h-4 w-1.5 rounded-[1px] bg-foreground align-[-3px] motion-safe:animate-pulse" />;

/** The table, only once every row is in; until then a placeholder that says what's coming. */
function AnswerTable({ state, writing }: { state: "none" | "forming" | "whole"; writing: boolean }) {
  if (state === "none") return null;
  if (state === "forming") return (
    <div data-table-forming className="flex items-center gap-2 rounded-lg border border-dashed p-3 text-xs leading-4 text-muted-foreground">
      {writing ? <LoaderCircle aria-hidden className="size-4 shrink-0 motion-safe:animate-spin" /> : <CircleStop />}
      {writing ? "Building the table… It appears when all 3 rows are complete." : "The table wasn't finished, so it isn't shown."}
    </div>
  );
  return (
    <Table data-table aria-label="Q1 churn risk by account">
      <TableHeader><TableRow><TableHead>Account</TableHead><TableHead>At risk</TableHead><TableHead>Signal</TableHead><TableHead>Renewal</TableHead></TableRow></TableHeader>
      <TableBody>{ROWS.map((r) => <TableRow key={r.account}><TableCell className="font-medium">{r.account}</TableCell><TableCell>{r.revenue}</TableCell><TableCell>{r.signal}</TableCell><TableCell>{r.renewal}</TableCell></TableRow>)}</TableBody>
    </Table>
  );
}
const CircleStop = () => <Square aria-hidden className="size-3 shrink-0 fill-current" />;

/** The first answer at `pos`, with the caret at the end of whatever is being written. */
function Answer({ pos, writing, display }: { pos: number; writing: boolean; display: World["display"] }) {
  const s = shown(pos);
  if (writing && display === "finished") return (
    <div data-writing className="flex flex-col gap-2">
      <p className="flex items-center gap-1.5 text-sm leading-5 text-muted-foreground"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Atlas is writing… {s.words} words so far</p>
      <div aria-hidden className="h-1 overflow-hidden rounded-full bg-muted"><div className="h-full bg-foreground/60" style={{ width: `${Math.round((pos / TOTAL) * 100)}%` }} /></div>
    </div>
  );
  const at = !writing ? 0 : s.p3 ? 3 : s.table !== "none" ? 0 : s.p2 ? 2 : 1;
  return (
    <div className="flex flex-col gap-3 text-sm leading-6">
      {s.p1 && <p>{s.p1}{at === 1 && <Caret />}</p>}
      {s.p2 && <p>{s.p2}{at === 2 && <Caret />}</p>}
      <AnswerTable state={s.table} writing={writing} />
      {s.p3 && <p>{s.p3}{at === 3 && <Caret />}</p>}
    </div>
  );
}

/** Copy and Retry under a finished answer, as Claude and ChatGPT put them. */
function AnswerActions({ a }: { a: Acts }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button type="button" size="sm" variant="ghost" className="gap-1 px-2 font-normal text-muted-foreground hover:text-foreground" data-action="copy"
        onClick={() => { navigator.clipboard?.writeText(document.querySelector("[data-answer]")?.textContent ?? "").catch(() => {}); setCopied(true); }}>
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? "Copied" : "Copy"}
      </Button>
      <Button type="button" size="sm" variant="ghost" className="gap-1 px-2 font-normal text-muted-foreground hover:text-foreground" data-action="retry" onClick={a.onRetry}><RotateCcw aria-hidden />Retry</Button>
      <span className="ml-1 text-xs leading-4 text-muted-foreground">{WORDS} words · 1 table</span>
    </div>
  );
}

/** Said under an answer you stopped: how far it got, and what you can do next. */
function Stopped({ words, last, onContinue, onRetry }: { words: number; last: boolean; onContinue?: () => void; onRetry?: () => void }) {
  return (
    <div data-stopped tabIndex={-1} className="flex flex-col gap-2 outline-offset-2">
      <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><CircleStop />Stopped by you · {words} words</p>
      {last && (
        <div className="flex flex-wrap gap-1.5">
          {onContinue && <Button type="button" size="sm" variant="outline" data-action="continue" onClick={onContinue}><Play aria-hidden />Continue</Button>}
          {onRetry && <Button type="button" size="sm" variant="ghost" data-action="retry-stopped" onClick={onRetry}><RotateCcw aria-hidden />Retry</Button>}
        </div>
      )}
    </div>
  );
}

/** Chat: the answer forming, Stop in the box, a waiting message, and what Stop leaves behind. */
export function StreamChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const writing1 = w.phase === "streaming" && !w.turn2;
  const writing2 = w.phase === "streaming" && !!w.turn2;
  const busy = w.phase === "streaming";
  const viewEarlier = w.view === "earlier" && w.earlier !== null;
  const pos = viewEarlier ? w.earlier! : w.pos;
  const r2 = w.turn2 ? reply2For(w.turn2) : [];
  const stopped1 = !writing1 && w.pos < TOTAL;
  return (
    <div data-pattern="streaming" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} status={busy ? "working" : "idle"} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={480}
        composer={w.asked ? (
          <Composer box={box} value={w.draft} onChange={a.onDraft} onSend={a.onSend} busy={busy} onStop={a.onStop} stopLabel="Stop writing"
            sendLabel={busy ? "Queue message" : "Send"} sendAction={busy ? "queue" : "send"} canSend={!w.turn2 && !!w.draft.trim()}
            placeholder={w.turn2 ? "Reply to Atlas" : busy ? "Type to queue a message for when Atlas finishes" : "Reply to Atlas"}
            top={w.queued ? (
              <span data-queued className="flex max-w-full items-center gap-1.5 rounded-lg border bg-muted/50 py-1 pl-2.5 pr-1 text-xs leading-4">
                <Clock aria-hidden className="size-3.5 shrink-0" /><span className="min-w-0"><span className="font-medium">Sends when Atlas finishes:</span> {w.queued}</span>
                <Button type="button" size="icon-sm" variant="ghost" className="size-6 shrink-0 rounded-full" aria-label="Don't send this message" data-action="unqueue" onClick={a.onUnqueue}><X aria-hidden /></Button>
              </span>
            ) : undefined}
            note={busy ? "Atlas is writing. Stop keeps what's written so far." : undefined} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={a.onAsk} sendAction="ask" />
        )}>
        {w.asked ? (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <article data-answer tabIndex={-1} aria-label={viewEarlier ? "Atlas's first answer" : "Atlas's answer"} aria-busy={writing1 && !viewEarlier} className="flex flex-col gap-3 outline-offset-2">
              <Answer pos={pos} writing={writing1 && !viewEarlier} display={w.display} />
              {viewEarlier ? (pos < TOTAL ? <Stopped words={shown(pos).words} last={false} /> : null)
                : stopped1 ? <Stopped words={shown(w.pos).words} last={!w.turn2} onContinue={a.onContinue} onRetry={a.onRetry} />
                : !writing1 && !w.turn2 && <AnswerActions a={a} />}
              {w.earlier !== null && (
                <span role="group" aria-label="Answers" className="flex items-center text-xs leading-4 text-muted-foreground">
                  <Button type="button" size="icon-sm" variant="ghost" aria-label="First answer" data-attempt-nav="prev" disabled={viewEarlier} onClick={() => a.onView("earlier")}><ChevronLeft aria-hidden /></Button>
                  <span data-attempt>{viewEarlier ? 1 : 2} / 2</span>
                  <Button type="button" size="icon-sm" variant="ghost" aria-label="Latest answer" data-attempt-nav="next" disabled={!viewEarlier} onClick={() => a.onView("now")}><ChevronRight aria-hidden /></Button>
                </span>
              )}
            </article>
            {w.turn2 && (
              <>
                <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{w.turn2}</p>
                <article data-answer2 tabIndex={-1} aria-label="Atlas's answer" aria-busy={writing2} className="flex flex-col gap-3 text-sm leading-6 outline-offset-2">
                  {w.display === "finished" && writing2
                    ? <p className="flex items-center gap-1.5 text-sm leading-5 text-muted-foreground"><LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />Atlas is writing… {w.pos2} words so far</p>
                    : <p>{r2.slice(0, w.pos2).join(" ")}{writing2 && <Caret />}</p>}
                  {!writing2 && w.pos2 < r2.length && <Stopped words={w.pos2} last onContinue={a.onContinue} />}
                </article>
              </>
            )}
          </>
        ) : (
          <p className="text-sm leading-5 text-muted-foreground">What should I look into?</p>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: in #cs-leads everyone sees Atlas's answer forming in the thread; the channel is notified once. */
export function StreamShared({ w, onReplay }: { w: World; onReplay: () => void }) {
  const uid = useId();
  const done = w.sharedPos >= SHARED_REPLY.length;
  return (
    <Card size="sm" data-pattern="streaming" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#cs-leads</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Jordan Lee <span className="font-normal text-muted-foreground">10:41</span></span><span className="text-sm leading-5">{SHARED_ASK}</span></li>
        <li data-shared-reply tabIndex={-1} aria-busy={!done} className="flex flex-col gap-1 outline-offset-2">
          <span className="flex items-center gap-1.5 text-xs font-medium leading-4">
            <AgentMark agent={AGENTS.atlas} size={16} status={done ? "idle" : "working"} />Atlas
            <span className="font-normal text-muted-foreground">{done ? "10:42" : "is writing…"}</span>
          </span>
          <span className="text-sm leading-5">{SHARED_REPLY.slice(0, w.sharedPos).join(" ")}{!done && <Caret />}</span>
        </li>
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p data-notify className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
          <MessageSquare aria-hidden className="size-3.5" />{done ? "Posted. #cs-leads got one notification, now that it's finished." : "Everyone here can watch it form. #cs-leads is notified once, when it's finished."}
        </p>
        {done && <Button type="button" size="sm" variant="ghost" data-action="replay" onClick={onReplay}><RotateCcw aria-hidden />Watch again</Button>}
      </div>
    </Card>
  );
}

/** Settings panel: show answers as they're written or when finished, and what screen readers hear. */
export function StreamSettings({ w, reduce, onDisplay, onSpeak }: { w: World; reduce: boolean; onDisplay: (v: World["display"]) => void; onSpeak: (v: World["speak"]) => void }) {
  const uid = useId();
  const opt = (group: string, id: string, title: string, note: string) => (
    <label htmlFor={`${uid}-${group}-${id}`} className="flex cursor-pointer items-start gap-2.5">
      <RadioGroupItem id={`${uid}-${group}-${id}`} value={id} data-setting={`${group}-${id}`} className="mt-0.5" />
      <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{title}</span><span className="text-xs leading-4 text-muted-foreground">{note}</span></span>
    </label>
  );
  return (
    <Card size="sm" data-pattern="streaming" className="gap-3 px-4">
      <p id={`${uid}-d`} className="text-sm font-medium leading-5">Show answers</p>
      <RadioGroup value={w.display} onValueChange={(v) => onDisplay(v as World["display"])} aria-labelledby={`${uid}-d`} className="gap-2">
        {opt("display", "live", "As they're written", "Words appear as Atlas writes them. You can read along and stop at any point.")}
        {opt("display", "finished", "When they're finished", "A progress line while Atlas writes; the answer appears whole. Stop still works.")}
      </RadioGroup>
      <p id={`${uid}-s`} className="border-t pt-3 text-sm font-medium leading-5">Screen readers hear</p>
      <RadioGroup value={w.speak} onValueChange={(v) => onSpeak(v as World["speak"])} aria-labelledby={`${uid}-s`} className="gap-2">
        {opt("speak", "finished", "The answer once, when it's finished", "Nothing is read out word by word.")}
        {opt("speak", "paragraph", "Each paragraph as it's done", "For long answers you want to follow as they arrive.")}
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm leading-5">Less motion</span>
          <span className="text-xs leading-4 text-muted-foreground">{reduce ? "On, from your system setting: text appears a sentence at a time, with no blinking." : "Off, from your system setting. When it's on, text appears a sentence at a time."}</span>
        </div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />System</span>
      </div>
    </Card>
  );
}
