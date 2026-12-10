"use client";
import { useId, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, CircleAlert, CircleCheck, CircleDashed, CircleX, Clock, Lock, Play, RotateCcw, SkipForward, Users } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, toolClass } from "../patterns/Composer";
import { ASK, FAIL, SEC, SLOW, STEPS, TOTAL, doneCount, fmt, kept, live, report, total, type World } from "./model";

// Processing Steps (shadcn/ui): the stages of a longer task and where it is now. Codex and Claude Code keep a
// short plan as a checklist and tick it off; Claude and ChatGPT show the running step as one live line and
// fold the finished steps into one line that opens. Here: the plan is named up front; the step in progress
// says what it is doing, with a count and its time so far; a slow step says why and about how much longer;
// a failed step says what failed, keeps the finished steps, and offers Retry step or Skip and continue;
// finished steps keep their time; at the end the steps fold into one line above the result; Send becomes
// Stop while it works; and in a channel one message is updated in place, with one notification at the end.

export type Acts = { onAsk: () => void; onStop: () => void; onRetry: () => void; onSkip: () => void; onContinue: () => void };

type RowState = "done" | "skipped" | "running" | "failed" | "pending";
const rowState = (w: World, i: number): RowState =>
  w.skipped.includes(STEPS[i].id) ? "skipped" : w.took[i] !== null ? "done" : i === w.cur && w.phase === "running" ? "running" : i === w.cur && w.phase === "failed" ? "failed" : "pending";

function Mark({ s }: { s: RowState }) {
  if (s === "running") return <Spinner aria-hidden role="presentation" className="size-4" />;
  if (s === "done") return <CircleCheck aria-hidden className="size-4" />;
  if (s === "failed") return <CircleX aria-hidden className="size-4" />;
  if (s === "skipped") return <SkipForward aria-hidden className="size-4 text-muted-foreground" />;
  return <CircleDashed aria-hidden className="size-4 text-muted-foreground" />;
}
const SR: Record<RowState, string> = { done: "Done", skipped: "Skipped", running: "In progress", failed: "Failed", pending: "Not started" };

/** One step of the plan: its label, its state, and while it runs what it's doing now. */
function Row({ w, a, i }: { w: World; a: Acts; i: number }) {
  const s = rowState(w, i);
  const step = STEPS[i];
  return (
    <li data-step={step.id} data-state={s} tabIndex={-1} aria-current={s === "running" ? "step" : undefined} className="flex flex-col gap-1 rounded-lg py-1 outline-offset-2">
      <span className="flex items-start gap-2">
        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center"><Mark s={s} /></span>
        <span className="sr-only">{SR[s]}: </span>
        <span className={cn("flex-1 text-sm leading-5", s === "pending" && "text-muted-foreground", s === "skipped" && "text-muted-foreground line-through")}>{step.label}</span>
        {s === "done" && <span className="text-xs leading-5 tabular-nums text-muted-foreground">{fmt(w.took[i]!)}</span>}
        {s === "skipped" && <span className="text-xs leading-5 text-muted-foreground">Skipped</span>}
      </span>
      {s === "done" && <span className="pl-6 text-xs leading-4 text-muted-foreground">{step.result}</span>}
      {s === "running" && (
        <span className="flex flex-col gap-1 pl-6">
          <span data-live className="text-xs leading-4 tabular-nums">{live(w)} · {fmt(w.ticks * SEC)}</span>
          {step.id === "usage" && (
            <span aria-hidden className="h-1 w-full max-w-60 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary transition-[width]" style={{ width: `${(w.prog / TOTAL) * 100}%` }} /></span>
          )}
          {w.slow && <span data-slow className="flex items-start gap-1.5 text-xs leading-4"><Clock aria-hidden className="mt-px size-3.5 shrink-0" />{SLOW}</span>}
        </span>
      )}
      {s === "failed" && (
        <span data-failed className="flex flex-col gap-2 pl-6">
          <span className="flex items-start gap-1.5 text-xs leading-4"><CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />{FAIL} {kept(doneCount(w))}</span>
          <span className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" data-action="retry" onClick={a.onRetry}><RotateCcw aria-hidden />Retry step</Button>
            <Button type="button" size="sm" variant="outline" data-action="skip" onClick={a.onSkip}><SkipForward aria-hidden />Skip and continue</Button>
          </span>
          <span className="text-xs leading-4 text-muted-foreground">Skipping means the report won't compare with Q3.</span>
        </span>
      )}
    </li>
  );
}

/** The plan as a checklist, as Codex and Claude Code show it. */
function Plan({ w, a }: { w: World; a: Acts }) {
  return (
    <ol aria-label="Atlas's plan" className="flex flex-col gap-0.5">
      {STEPS.map((_, i) => <Row key={i} w={w} a={a} i={i} />)}
    </ol>
  );
}

/** Just the current step, as one live line (as Claude and ChatGPT show it), opening to the whole plan. */
function CurrentOnly({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const failed = w.phase === "failed";
  return (
    <div className="flex flex-col gap-1.5">
      <Button type="button" size="sm" variant="ghost" className={`h-auto min-h-8 self-start py-1 text-left whitespace-normal ${toolClass}`} aria-expanded={open} aria-controls={`${uid}-p`} data-action="show-plan" onClick={() => setOpen(!open)}>
        {failed ? <CircleX aria-hidden /> : <Spinner aria-hidden role="presentation" className="size-4" />}
        <span className="tabular-nums">Step {w.cur + 1} of {STEPS.length}: {failed ? `${STEPS[w.cur].label} failed` : `${live(w)} · ${fmt(w.ticks * SEC)}`}</span>
        {open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
      </Button>
      {open ? (
        <div id={`${uid}-p`} className="ml-3 border-l pl-3"><Plan w={w} a={a} /></div>
      ) : failed ? (
        <div className="ml-3 border-l pl-3"><ol aria-label="Current step"><Row w={w} a={a} i={w.cur} /></ol></div>
      ) : w.slow ? (
        <p data-slow className="ml-3 flex items-start gap-1.5 border-l pl-3 text-xs leading-4"><Clock aria-hidden className="mt-px size-3.5 shrink-0" />{SLOW}</p>
      ) : null}
    </div>
  );
}

/** The finished steps folded into one line above the result, as Claude folds a finished turn. */
function Folded({ w, a }: { w: World; a: Acts }) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const skipped = w.skipped.length;
  return (
    <div className="flex flex-col gap-1.5">
      <Button type="button" size="sm" variant="ghost" className={`self-start ${toolClass}`} aria-expanded={open} aria-controls={`${uid}-s`} data-action="steps" onClick={() => setOpen(!open)}>
        <CircleCheck aria-hidden />Done in {fmt(total(w))} · {STEPS.length} steps{skipped ? ` · ${skipped} skipped` : ""}
        {open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
      </Button>
      {open && <div id={`${uid}-s`} className="ml-3 border-l pl-3"><Plan w={w} a={a} /></div>}
    </div>
  );
}

/** Chat: the plan, the step in progress, and the result once the steps fold; Stop in the prompt box. */
export function StepsChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(ASK);
  const [reply, setReply] = useState("");
  const busy = w.phase === "planning" || w.phase === "running";
  const r = report(w);
  return (
    <div data-pattern="processing-steps" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3"><AgentMark agent={AGENTS.atlas} /><span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span></div>
      <ChatShell minHeight={480}
        composer={w.asked ? (
          <Composer box={box} value={reply} onChange={setReply} onSend={() => {}} canSend={false} placeholder="Reply to Atlas" busy={busy} onStop={a.onStop} stopLabel="Stop the report"
            note={busy && w.notify ? "You can leave this chat. Atlas will notify you once when the report is done." : undefined} />
        ) : (
          <Composer box={box} value={text} onChange={setText} onSend={a.onAsk} sendAction="ask" />
        )}>
        {w.asked ? (
          <>
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{ASK}</p>
            <section data-run tabIndex={-1} aria-label="Atlas's work on the report" className="flex flex-col gap-3 outline-offset-2">
              {w.phase === "planning" ? (
                <p className="flex items-center gap-2 text-sm leading-5 text-muted-foreground"><Spinner aria-hidden role="presentation" className="size-4" />Planning the steps…</p>
              ) : w.phase === "done" ? (
                <>
                  <Folded w={w} a={a} />
                  <div data-result className="flex flex-col gap-2">
                    <p className="text-sm font-medium leading-5">{r.lead}</p>
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-5">{r.points.map((p) => <li key={p}>{p}</li>)}</ul>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm leading-5">{w.phase === "stopped" ? "Here's where the report got to:" : w.show === "current" ? `I'm working through a ${STEPS.length}-step plan.` : "Here's my plan. I'll tick off each step as it finishes."}</p>
                  {w.show === "current" && w.phase !== "stopped" ? <CurrentOnly w={w} a={a} /> : <Plan w={w} a={a} />}
                  {w.phase === "stopped" && (
                    <div data-stopped tabIndex={-1} className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5 outline-offset-2">
                      <p className="text-sm leading-5">Stopped by you during step {w.cur + 1}. {doneCount(w) ? `${kept(doneCount(w))} ` : ""}The report wasn't written.</p>
                      <Button type="button" size="sm" variant="outline" className="self-start" data-action="continue" onClick={a.onContinue}><Play aria-hidden />Continue from step {w.cur + 1}</Button>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        ) : (
          <p className="text-sm leading-5 text-muted-foreground">What should I work on?</p>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: in #cs-leads, one message updated in place, and one notification when it's done. */
export function StepsShared({ w, onFollow }: { w: World; onFollow: () => void }) {
  const uid = useId();
  const steps = doneCount(w) + w.skipped.length;
  const pct = w.phase === "done" ? 100 : Math.round(((steps + (STEPS[w.cur]?.id === "usage" ? w.prog / TOTAL : 0)) / STEPS.length) * 100);
  const status = !w.asked ? "Hasn't started yet." : w.phase === "planning" ? "Planning the steps…" : w.phase === "done" ? "" : w.phase === "failed" ? `Step ${w.cur + 1} of ${STEPS.length} failed: ${FAIL} Waiting for Maya.` : w.phase === "stopped" ? `Stopped by Maya during step ${w.cur + 1}.` : `Step ${w.cur + 1} of ${STEPS.length}: ${live(w)}`;
  return (
    <Card size="sm" data-pattern="processing-steps" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#cs-leads</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />7 people</p>
      </div>
      <ul className="flex flex-col gap-3 border-t pt-3">
        <li className="flex flex-col gap-0.5"><span className="text-xs font-medium leading-4">Maya Chen</span><span className="text-sm leading-5">@Atlas build the Q4 churn report for Friday's review</span></li>
        <li data-shared-status className="flex flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-xs font-medium leading-4">Atlas<Badge variant="secondary">AI</Badge><span className="font-normal text-muted-foreground">· edited just now</span></span>
          {w.phase === "done" ? (
            <>
              <span className="flex items-center gap-1.5 text-sm leading-5"><CircleCheck aria-hidden className="size-4 shrink-0" />The Q4 churn report is ready. Done in {fmt(total(w))}.</span>
              <span className="text-sm leading-5">{report(w).lead}</span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1.5 text-sm leading-5 tabular-nums">{w.asked && (w.phase === "running" || w.phase === "planning") && <Spinner aria-hidden role="presentation" className="size-4 shrink-0" />}{w.phase === "failed" && <CircleX aria-hidden className="size-4 shrink-0" />}Working on the Q4 churn report. {status}</span>
              {w.asked && <span aria-hidden className="h-1 w-full max-w-72 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></span>}
            </>
          )}
          <span className="text-xs leading-4 text-muted-foreground">Atlas updates this one message as it works, instead of posting each step.</span>
        </li>
      </ul>
      <div className="flex flex-col gap-2 border-t pt-3">
        {w.follow ? (
          <p data-following tabIndex={-1} className="flex items-start gap-1.5 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />{w.phase === "done" ? "Jordan got one notification: the report is ready." : "Jordan will get one notification when the report is ready, not one per step."}</p>
        ) : w.phase === "done" ? (
          <p className="flex items-start gap-1.5 text-xs leading-4"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Maya got one notification when the report was ready, not one per step.</p>
        ) : (
          <Button type="button" size="sm" variant="outline" className="self-start" data-action="follow" onClick={onFollow}>Notify me when it's done</Button>
        )}
      </div>
    </Card>
  );
}

/** Settings panel: how much of the work to show while Atlas works, and one notification at the end. */
export function StepsSettings({ w, onShow, onNotify }: { w: World; onShow: (v: World["show"]) => void; onNotify: (v: boolean) => void }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="processing-steps" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">While Atlas works, show</p>
      <RadioGroup value={w.show} onValueChange={(v) => onShow(v as World["show"])} aria-labelledby={`${uid}-h`} className="gap-2">
        <label htmlFor={`${uid}-all`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-all`} value="all" data-setting="show-all" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Every step</span><span className="text-xs leading-4 text-muted-foreground">The whole plan, ticked off as it goes, with the current step open.</span></span></label>
        <label htmlFor={`${uid}-cur`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-cur`} value="current" data-setting="show-current" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Just the current step</span><span className="text-xs leading-4 text-muted-foreground">One line that opens to the plan. Slow and failed steps always show.</span></span></label>
      </RadioGroup>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <label htmlFor={`${uid}-n`} className="flex flex-col gap-0.5"><span className="text-sm leading-5">Notify me when a long task finishes</span><span className="text-xs leading-4 text-muted-foreground">{w.notify ? "One notification for tasks over a minute, not one per step." : "Off: check back in the chat."}</span></label>
        <Switch id={`${uid}-n`} data-setting="notify" checked={w.notify} onCheckedChange={onNotify} />
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Show how long each step took</span><span className="text-xs leading-4 text-muted-foreground">And why, when a step is slow.</span></div>
        <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
    </Card>
  );
}
