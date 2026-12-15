"use client";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  Check, ChevronDown, ChevronUp, CircleAlert, CircleDashed, Clock, FileText, Hand, LayoutDashboard, Link2, LoaderCircle, Lock, Mail,
  MessageSquare, MessageSquareReply, MoreHorizontal, Play, Plug, Plus, Square, Trash2, Users, X, Zap,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSwitchItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  ADDABLE, ASK, DEFS, EARLIER, EARLIER_TOOLS, FAIL, NAME, REPLY, SCHEDULES, TOOL_LABEL, issues, scheduleOf, usesText,
  type Issue, type Schedule, type StepId, type Tool, type World,
} from "./model";

// Chained Action (shadcn/ui): a workflow the person builds from steps, where each step's result feeds
// the next, as Claude, ChatGPT and Codex chain tools, tasks and commands. Made from the chat ("turn this
// into a workflow"): a trigger, then numbered steps joined by a line, each with its tool and what it uses
// from the steps before it. Steps are added from a menu, moved, removed or set to "Ask me first" in each
// step's menu; a step that needs a later step's result says so, and Run waits until the order is fixed.
// Run lights each step in turn with its output; an "Ask me first" step pauses for the person; a step
// that fails stops the chain there and keeps what was done. Save names it and picks when it runs.

export type Acts = {
  onAdd: (id: StepId) => void;
  onAsk: (i: number, v: boolean) => void;
  onMove: (i: number, d: -1 | 1) => void;
  onRemove: (i: number) => void;
  onRun: () => void;
  onStop: () => void;
  onApprove: () => void;
  onStopHere: () => void;
  onRetry: () => void;
  onSave: (name: string, schedule: Schedule) => void;
  onSay: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const TOOL_ICON: Record<Tool, typeof Mail> = { salesforce: LayoutDashboard, zendesk: MessageSquareReply, gmail: Mail, slack: MessageSquare, sheets: FileText };

type Status = "idle" | "running" | "asking" | "failed" | "done" | "not-run";
export function statusOf(w: World, i: number): Status {
  const r = w.run;
  const id = w.steps[i].id;
  if (r.done.includes(id)) return "done";
  if (i === r.at && (r.status === "running" || r.status === "asking" || r.status === "failed")) return r.status;
  if ((r.status === "failed" && i > r.at) || (r.status === "stopped" && i >= r.at)) return "not-run";
  return "idle";
}
const busy = (w: World) => w.run.status === "running" || w.run.status === "asking";

/** The dot on the line: the step's number, or how it went. */
function Marker({ s, n }: { s: Status; n: number }) {
  const base = "relative z-10 grid size-7 shrink-0 place-items-center rounded-full border bg-background text-xs font-medium leading-4";
  if (s === "done") return <span aria-hidden className={cn(base, "border-foreground bg-foreground text-background")}><Check className="size-3.5" /></span>;
  if (s === "running") return <span aria-hidden className={cn(base, "border-foreground")}><LoaderCircle className="size-3.5 animate-spin" /></span>;
  if (s === "asking") return <span aria-hidden className={cn(base, "border-foreground")}><Hand className="size-3.5" /></span>;
  if (s === "failed") return <span aria-hidden className={cn(base, "border-destructive text-destructive")}><X className="size-3.5" /></span>;
  if (s === "not-run") return <span aria-hidden className={cn(base, "border-dashed text-muted-foreground")}>{n}</span>;
  return <span aria-hidden className={base}>{n}</span>;
}

const STATUS_WORD: Record<Status, string> = { idle: "", running: "Running", asking: "Waiting for you", failed: "Failed", done: "Done", "not-run": "Not run" };

/** Each step's own menu: Ask me first, move, remove. */
function StepMenu({ w, i, a, box }: { w: World; i: number; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const s = w.steps[i];
  const d = DEFS[s.id];
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} side="bottom" width={280} label={`Step ${i + 1}: ${d.title}`}
      trigger={<Button type="button" size="icon-xs" variant="ghost" aria-label={`Step ${i + 1} options`} data-step-menu={s.id} disabled={busy(w)} className={toolClass}><MoreHorizontal aria-hidden /></Button>}>
      <DropdownMenuLabel>Step {i + 1}</DropdownMenuLabel>
      <DropdownMenuSwitchItem checked={s.ask} data-menu-ask onCheckedChange={(v) => a.onAsk(i, v)} onSelect={(e) => e.preventDefault()} className="items-start py-1.5">
        <span className="flex flex-col gap-0.5"><span>Ask me first</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">Pause before this step until you say go.</span></span>
      </DropdownMenuSwitchItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem data-move="up" disabled={i === 0} onSelect={() => a.onMove(i, -1)}><ChevronUp aria-hidden />Move up</DropdownMenuItem>
      <DropdownMenuItem data-move="down" disabled={i === w.steps.length - 1} onSelect={() => a.onMove(i, 1)}><ChevronDown aria-hidden />Move down</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" data-remove onSelect={() => a.onRemove(i)}><Trash2 aria-hidden />Remove step</DropdownMenuItem>
    </FlyoutMenu>
  );
}

function IssueLine({ x }: { x: Issue }) {
  const need = DEFS[x.need];
  return (
    <p data-issue className="flex items-start gap-1.5 text-xs leading-4 text-destructive">
      <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
      <span>{x.kind === "later"
        ? `Needs ${need.passes} from step ${x.needAt + 1}, which runs after it. Move this step below step ${x.needAt + 1}.`
        : `Needs ${need.passes} from "${need.title}", which was removed. Add it back or remove this step.`}</span>
    </p>
  );
}

function StepNode({ w, i, a, box, last }: { w: World; i: number; a: Acts; box: RefObject<HTMLDivElement | null>; last: boolean }) {
  const s = w.steps[i];
  const d = DEFS[s.id];
  const st = statusOf(w, i);
  const Icon = TOOL_ICON[d.tool];
  const uses = usesText(w.steps, i);
  const probs = issues(w.steps).filter((x) => x.at === i);
  const lit = st === "running" || st === "asking" || st === "failed";
  return (
    <li data-step={s.id} data-status={st} aria-label={`Step ${i + 1}: ${d.title}${STATUS_WORD[st] ? `. ${STATUS_WORD[st]}` : ""}`} className="relative flex gap-3">
      {!last && <span aria-hidden className={cn("absolute left-[13px] top-7 -bottom-1 w-px", st === "done" ? "bg-foreground" : "bg-border")} />}
      <Marker s={st} n={i + 1} />
      <div className={cn("mb-2 flex min-w-0 flex-1 flex-col gap-1 rounded-lg px-2.5 py-1.5 transition-colors", lit && "bg-muted/60", st === "failed" && "bg-destructive/5", st === "not-run" && "opacity-60")}>
        <div className="flex items-center gap-1.5">
          <span className="min-w-0 text-sm font-medium leading-5">{d.title}</span>
          {s.ask && <Badge variant="outline" data-ask-badge className="shrink-0 gap-1 font-normal"><Hand aria-hidden className="size-3" />Asks you first</Badge>}
          <span className="ml-auto flex shrink-0 items-center gap-1">
            {STATUS_WORD[st] && st !== "done" && <span className={cn(quiet, st === "failed" && "text-destructive")}>{STATUS_WORD[st]}</span>}
            <StepMenu w={w} i={i} a={a} box={box} />
          </span>
        </div>
        <p className={cn(quiet, "flex flex-wrap items-center gap-x-1.5")}>
          <span className="flex items-center gap-1"><Icon aria-hidden className="size-3.5" />{TOOL_LABEL[d.tool]}</span>
          <span aria-hidden>·</span>
          {uses ? <span className="flex items-center gap-1"><Link2 aria-hidden className="size-3" />uses {uses}</span> : <span>{d.detail}</span>}
        </p>
        {probs.map((x) => <IssueLine key={x.need} x={x} />)}
        {st === "done" && <p data-output className="flex items-start gap-1.5 text-xs leading-4"><Check aria-hidden className="mt-px size-3.5 shrink-0" />{d.output}</p>}
        {st === "asking" && (
          <div data-asking role="group" aria-label={`Atlas asks before step ${i + 1}`} className="flex flex-col gap-2 pt-1">
            <p className="text-sm leading-5">Ready to {d.title.charAt(0).toLowerCase() + d.title.slice(1)}{s.id === "post" ? " with the 5 accounts and drafts" : ""}. Go ahead?</p>
            <div className="flex flex-wrap gap-1.5">
              <Button type="button" size="xs" data-action="approve" onClick={a.onApprove}><Play aria-hidden />Run this step</Button>
              <Button type="button" size="xs" variant="ghost" data-action="stop-here" onClick={a.onStopHere}>Stop here</Button>
            </div>
          </div>
        )}
        {st === "failed" && (
          <div data-failed className="flex flex-col gap-2 pt-1">
            <p className="text-sm leading-5">{FAIL.why} Nothing after this step ran.</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="xs" variant="outline" data-action="retry" onClick={a.onRetry}><Plug aria-hidden />Reconnect and retry from step {i + 1}</Button>
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] leading-4 text-muted-foreground">{FAIL.code}</code>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

/** Add step: a menu of steps Atlas can do with the connected tools, under the last step. */
function AddStepMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const all: StepId[] = [...ADDABLE, ...(["find", "tickets", "draft", "post"] as StepId[]).filter((id) => !w.steps.some((s) => s.id === id))];
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={340} label="Add a step" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="ghost" data-action="add-step" disabled={busy(w)} className={toolClass}><Plus aria-hidden />Add step</Button>}>
      <DropdownMenuLabel>Add a step</DropdownMenuLabel>
      {all.map((id) => {
        const d = DEFS[id];
        const Icon = TOOL_ICON[d.tool];
        const inChain = w.steps.some((s) => s.id === id);
        return (
          <DropdownMenuItem key={id} data-add={id} disabled={inChain} className="items-start py-1.5" onSelect={() => a.onAdd(id)}>
            <Icon aria-hidden className="mt-0.5" />
            <span className="flex flex-col gap-0.5"><span>{d.title}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{inChain ? "Already in the chain" : `${TOOL_LABEL[d.tool]} · ${d.detail}`}</span></span>
          </DropdownMenuItem>
        );
      })}
    </FlyoutMenu>
  );
}

/** Save: a name and when it runs (ChatGPT's scheduled tasks), in a panel from the Save button. */
function SavePanel({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(w.saved?.name ?? NAME);
  const [when, setWhen] = useState<Schedule>(w.saved?.schedule ?? "monday");
  const uid = useId();
  return (
    <FlyoutPanel open={open} onOpenChange={(o) => { setOpen(o); if (o) { setName(w.saved?.name ?? NAME); setWhen(w.saved?.schedule ?? "monday"); } }} box={box} width={320} label="Save workflow" returnFocus={false}
      trigger={<Button type="button" size="sm" variant="outline" data-action="save" disabled={busy(w)}>{w.saved ? "Schedule" : "Save"}<ChevronDown aria-hidden /></Button>}>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { setOpen(false); a.onSave(name.trim(), when); } }}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-n`} className="text-sm font-medium leading-5">Name</label>
          <Input id={`${uid}-n`} data-save-name value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <p id={`${uid}-w`} className="text-sm font-medium leading-5">Runs</p>
          <RadioGroup value={when} onValueChange={(v) => setWhen(v as Schedule)} aria-labelledby={`${uid}-w`} className="gap-2">
            {SCHEDULES.map((s) => (
              <label key={s.id} htmlFor={`${uid}-${s.id}`} className="flex cursor-pointer items-center gap-2.5">
                <RadioGroupItem id={`${uid}-${s.id}`} value={s.id} data-schedule={s.id} /><span className="text-sm leading-5">{s.label}</span>
              </label>
            ))}
          </RadioGroup>
        </div>
        <p className={quiet}>{when === "manual" ? "Saved to your workflows. Run it from there or from any chat." : "Steps that ask first wait for you, and Atlas lets you know."}</p>
        <div className="flex gap-1.5">
          <Button type="submit" size="sm" data-action="save-confirm" disabled={!name.trim()}>Save</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </form>
    </FlyoutPanel>
  );
}

/** One line under the steps: how the run went, and what was kept. */
function RunLine({ w }: { w: World }) {
  const r = w.run;
  const n = w.steps.length;
  const probs = issues(w.steps);
  let text: ReactNode = null;
  if (probs.length && r.status === "idle") text = <span className="text-destructive">{probs[0].kind === "later" ? `Fix the order before running: step ${probs[0].at + 1} needs a result it won't have yet.` : `Can't run yet: step ${probs[0].at + 1} needs a result from a removed step. Add it back from Add step.`}</span>;
  else if (r.status === "running") text = `Running step ${r.at + 1} of ${n}…`;
  else if (r.status === "asking") text = `Waiting for you at step ${r.at + 1} of ${n}.`;
  else if (r.status === "failed") text = `Stopped at step ${r.at + 1}. ${r.done.length ? `Kept what step${r.done.length > 1 ? `s 1–${r.done.length}` : " 1"} did` : "Nothing ran"}; the rest didn't run.`;
  else if (r.status === "stopped") text = `Stopped before step ${r.at + 1}. ${r.done.length ? `What step${r.done.length > 1 ? `s 1–${r.done.length}` : " 1"} did is kept.` : "Nothing ran."}`;
  else if (r.status === "done") text = `Ran all ${n} steps in ${n * 2 + 1}s.${w.saved ? "" : " Save it to run again."}`;
  if (!text) return null;
  return <p data-run-line tabIndex={-1} className={cn(quiet, "outline-offset-2")}>{text}</p>;
}

/** The chain: header, trigger, steps, and Add step / Save / Run. */
export function Chain({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const sched = w.saved ? scheduleOf(w.saved.schedule) : null;
  const running = busy(w);
  const blocked = issues(w.steps).length > 0 || w.steps.length === 0;
  return (
    <section data-chain tabIndex={-1} aria-labelledby={`${uid}-t`} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b px-3 py-2">
        <Zap aria-hidden className="size-4" />
        <h3 id={`${uid}-t`} className="text-sm font-medium leading-5">{w.saved?.name ?? NAME}</h3>
        <Badge variant={w.saved ? "secondary" : "outline"} data-saved-badge className="font-normal">{w.saved ? "Saved" : "Not saved"}</Badge>
        <span className={cn(quiet, "ml-auto")}>{w.steps.length} steps</span>
      </div>
      <div className="flex flex-col px-3 pt-3">
        <div className="relative flex gap-3 pb-2">
          <span aria-hidden className="absolute left-[13px] top-7 -bottom-0 w-px bg-border" />
          <span aria-hidden className="relative z-10 grid size-7 shrink-0 place-items-center rounded-full bg-muted"><Clock className="size-3.5" /></span>
          <p data-trigger className="flex flex-col px-2.5 py-0.5">
            <span className={quiet}>Trigger</span>
            <span className="text-sm leading-5">{sched ? sched.trigger : "When you press Run"}{sched?.next && <span className="text-muted-foreground"> · next {sched.next}</span>}</span>
          </p>
        </div>
        <ol aria-label="Steps" className="flex flex-col">
          {w.steps.map((s, i) => <StepNode key={s.id} w={w} i={i} a={a} box={box} last={i === w.steps.length - 1} />)}
        </ol>
        {w.steps.length === 0 && <p className={cn(quiet, "pb-2 pl-10")}>No steps. Add one to start the chain.</p>}
      </div>
      <div className="flex flex-col gap-2 border-t px-3 py-2">
        <RunLine w={w} />
        <div className="flex flex-wrap items-center gap-1.5">
          <AddStepMenu w={w} a={a} box={box} />
          <span className="ml-auto flex items-center gap-1.5">
            <SavePanel w={w} a={a} box={box} />
            {running
              ? <Button type="button" size="sm" data-action="run" onClick={a.onStop}><Square aria-hidden className="fill-current" />Stop</Button>
              : <Button type="button" size="sm" data-action="run" disabled={blocked} onClick={a.onRun}><Play aria-hidden />{w.run.status === "idle" ? "Run" : "Run again"}</Button>}
          </span>
        </div>
      </div>
    </section>
  );
}

const User = ({ children }: { children: ReactNode }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** Chat: the chain made from what Atlas just did, and the prompt box to describe more steps. */
export function ChainedActionChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  return (
    <div ref={frame} data-pattern="chained-action" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={200}
        composer={
          <Composer box={box} value={text} onChange={setText} busy={busy(w)} onStop={a.onStop} stopLabel="Stop the run"
            onSend={() => { a.onSay(text.trim()); setText(""); }}
            placeholder="Describe a step to add, or reply to Atlas" />
        }>
        <User>{EARLIER}</User>
        <p className={cn(quiet, "flex flex-wrap items-center gap-x-1.5 gap-y-1")}>
          {EARLIER_TOOLS.map((t, i) => <span key={t} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden>→</span>}{t}</span>)}
        </p>
        <User>{ASK}</User>
        <div className="flex flex-col gap-3">
          <p className="text-sm leading-6">{REPLY}</p>
          <Chain w={w} a={a} box={frame} />
        </div>
        {w.said && (
          <>
            <User>{w.said.you}</User>
            <p data-said tabIndex={-1} className="text-sm leading-6 outline-offset-2">{w.said.atlas}</p>
          </>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: #renewals, where the workflow posts; teammates see its steps and can save their own copy. */
export function ChainedActionShared({ w, onCopy }: { w: World; onCopy: () => void }) {
  const uid = useId();
  const sched = w.saved ? scheduleOf(w.saved.schedule) : null;
  return (
    <Card size="sm" data-pattern="chained-action" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">#renewals · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />6 people · you&apos;re Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2">
        <p className={quiet}>From Maya Chen&apos;s workflow “{w.saved?.name ?? NAME}” · {sched && sched.id !== "manual" ? sched.trigger : "run by Maya today"}</p>
        <p className="text-sm leading-5">5 renewals at risk this week: Northwind, Kestrel, Brightline, Halcyon and Orca. 3 P1 tickets are open, 2 of them at Northwind. Check-in drafts are ready in Maya&apos;s Gmail.</p>
        <ol aria-label="Workflow steps" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-lg border px-2.5 py-1.5">
          {w.steps.map((s, i) => {
            const Icon = TOOL_ICON[DEFS[s.id].tool];
            return (
              <li key={s.id} className="flex items-center gap-1.5 text-xs leading-4">
                {i > 0 && <span aria-hidden className="text-muted-foreground">→</span>}
                <Icon aria-hidden className="size-3.5" /><span>{DEFS[s.id].title}</span>
              </li>
            );
          })}
        </ol>
      </div>
      {w.shared.copied ? (
        <p data-shared-copied tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Saved a copy to your workflows. It uses your own Salesforce, Zendesk, Gmail and Slack, and won&apos;t run until you press Run or schedule it.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can edit or run her workflow.</span>
          <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="shared-copy" onClick={onCopy}>Save a copy for me</Button>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: asking first, what a failure does, run notifications, and saved workflows. */
export function ChainedActionSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  const sched = w.saved ? scheduleOf(w.saved.schedule) : null;
  return (
    <Card size="sm" data-pattern="chained-action" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Workflows</p>
      <label htmlFor={`${uid}-a`} className="flex cursor-pointer items-start justify-between gap-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Ask me first before steps that send, post or update</span><span className={quiet}>New steps like these start set to Ask me first. You can change each step in its menu.</span></span>
        <Switch id={`${uid}-a`} data-setting="ask" checked={w.settings.askActs} onCheckedChange={(v) => onSet({ askActs: v })} />
      </label>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">When a step fails</span><span className={quiet}>The chain stops there and keeps what the earlier steps did.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always</span>
      </div>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-n`} className="text-sm leading-5">Tell me about scheduled runs</p>
        <RadioGroup value={w.settings.notify} onValueChange={(v) => onSet({ notify: v as World["settings"]["notify"] })} aria-labelledby={`${uid}-n`} className="gap-2">
          <label htmlFor={`${uid}-ne`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-ne`} value="every" data-setting="notify-every" /><span className="text-sm leading-5">After every run</span></label>
          <label htmlFor={`${uid}-nn`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-nn`} value="needs" data-setting="notify-needs" /><span className="text-sm leading-5">Only when a run stops or needs me</span></label>
        </RadioGroup>
      </div>
      <div className="flex flex-col gap-1.5 border-t pt-3">
        <p className="text-sm leading-5">Saved workflows</p>
        {w.saved ? (
          <p data-saved-row className="flex items-center gap-2 text-sm leading-5"><Zap aria-hidden className="size-4 shrink-0" />{w.saved.name}<span className={cn(quiet, "ml-auto")}>{sched!.label}{sched!.next ? ` · next ${sched!.next}` : ""}</span></p>
        ) : (
          <p className={cn(quiet, "flex items-center gap-1.5")}><CircleDashed aria-hidden className="size-3.5" />None yet. Save a chain from a chat to see it here.</p>
        )}
      </div>
    </Card>
  );
}
