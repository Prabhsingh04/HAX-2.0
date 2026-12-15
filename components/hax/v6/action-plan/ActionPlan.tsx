"use client";
import { useId, useRef, useState, type RefObject } from "react";
import {
  Check, ChevronDown, ChevronUp, CircleCheck, CircleDashed, FileText, Globe, Hand, HardDrive, ListTodo, LoaderCircle, Lock, Mail,
  MessageSquare, Pencil, Play, Plus, SkipForward, Sparkle, Trash2, Users,
} from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { AgentMark } from "../avatar/Avatar";
import { AGENTS } from "../avatar/model";
import { ChatShell, Composer, FlyoutMenu, FlyoutPanel, toolClass } from "../patterns/Composer";
import {
  APP_LABEL, APPROVE, ASK, CHANNEL, COUNTDOWN, EFFECT_LABEL, INTRO, REVISE, REVISED_REPLY, SUGGESTION, ADD_HINT,
  appsOf, approveLabel, asking, asks, inferStep, type App, type Approve, type Step, type World,
} from "./model";

// Action Plan (shadcn/ui): the plan Atlas proposes before any work starts, as Claude Code and Codex do
// in plan mode and ChatGPT does for deep research. A short numbered list; each step says what it
// touches (the app or file, and whether it reads, edits, sends or updates) and whether it will stop to
// ask. The person can reword, remove, reorder or add steps inline (Edit), or say what to change in a
// message (Keep planning); the run's approval level is picked in the Start flyout ("auto-accept edits"
// or "approve each change"). Nothing runs until Start, or until deep research's countdown ends. Once
// started, the same list becomes the progress checklist and pauses on the steps that ask.

export type Acts = {
  onStart: () => void;
  onApprove: (a: Approve) => void;
  onEdit: () => void;
  onSave: (steps: Step[]) => void;
  onCancelEdit: () => void;
  onKeepPlanning: () => void;
  onDraft: (v: string) => void;
  onSend: (text: string) => void;
  onAllow: () => void;
  onSkip: () => void;
  onStop: () => void;
  onResume: () => void;
  onWhen: (v: World["settings"]["when"]) => void;
  onAddSuggested: () => void;
  onSay: (text: string) => void;
};

const quiet = "text-xs leading-4 text-muted-foreground";
const APP_ICON: Record<App, typeof Globe> = { salesforce: Globe, drive: HardDrive, sheets: FileText, gmail: Mail, slack: MessageSquare, none: Sparkle };

/** What a step touches, and whether it stops to ask. */
function Touches({ s, approve }: { s: Step; approve: Approve }) {
  const Icon = APP_ICON[s.app];
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-4 text-muted-foreground">
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span>{APP_LABEL[s.app]}{s.app !== "none" && <> · {s.target}</>}</span>
      <span aria-hidden>·</span>
      <span data-effect={s.effect} className={cn(s.effect !== "reads" && "font-medium text-foreground")}>{EFFECT_LABEL[s.effect]}</span>
      {asks(s, approve) && <Badge variant="outline" data-asks className="font-medium"><Hand aria-hidden />Asks you first</Badge>}
      {s.edited && <Badge variant="secondary">Edited by you</Badge>}
      {s.added && <Badge variant="secondary">Added by you</Badge>}
      {s.changed && <Badge variant="secondary">Changed</Badge>}
    </span>
  );
}

/** The approval a step waits on, inline under it: what exactly it will do, then yes or skip. */
function Ask({ s, a }: { s: Step; a: Acts }) {
  return (
    <div data-ask role="group" aria-label={s.ask.q} className="mt-1.5 flex flex-col gap-2 rounded-lg border bg-muted/50 px-3 py-2.5">
      <p className="text-sm font-medium leading-5">{s.ask.q}</p>
      <p className={quiet}>{s.ask.detail}</p>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" data-action="allow" onClick={a.onAllow}><Check aria-hidden />{s.ask.yes}</Button>
        <Button type="button" size="sm" variant="ghost" data-action="skip" onClick={a.onSkip}><SkipForward aria-hidden />Skip this step</Button>
      </div>
    </div>
  );
}

/** A step's marker: its number while it's a plan, then its progress once it runs. */
function Marker({ w, s, i }: { w: World; s: Step; i: number }) {
  const ran = w.phase !== "ready" && w.phase !== "editing";
  if (!ran) return <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium leading-4">{i + 1}</span>;
  if (w.done.includes(s.id)) return <CircleCheck aria-label="Done" className="size-5 shrink-0" />;
  if (w.skipped.includes(s.id)) return <SkipForward aria-label="Skipped" className="size-5 shrink-0 p-0.5 text-muted-foreground" />;
  if (i === w.current && w.phase === "running") return <LoaderCircle aria-label="Running" className="size-5 shrink-0 animate-spin" />;
  if (i === w.current && w.phase === "approval") return <Hand aria-label="Waiting for you" className="size-5 shrink-0 p-0.5" />;
  return <CircleDashed aria-label="Not started" className="size-5 shrink-0 text-muted-foreground" />;
}

/** Edit: reword, remove, reorder and add steps in place. Saved as a whole; Cancel keeps the plan as it was. */
function EditList({ w, a }: { w: World; a: Acts }) {
  const [steps, setSteps] = useState<Step[]>(w.steps);
  const [add, setAdd] = useState(ADD_HINT);
  const uid = useId();
  const list = useRef<HTMLOListElement>(null);
  const focusRow = (i: number) => window.setTimeout(() => (list.current?.querySelectorAll<HTMLInputElement>("[data-step-input]")[i])?.focus(), 0);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    setSteps(next);
    a.onSay(`Moved "${steps[i].text}" to step ${j + 1}.`);
  };
  const remove = (i: number) => {
    a.onSay(`Removed step ${i + 1}: ${steps[i].text}.`);
    setSteps(steps.filter((_, k) => k !== i));
    focusRow(Math.min(i, steps.length - 2));
  };
  const save = () => a.onSave(steps.filter((s) => s.text.trim()).map((s) => {
    const was = w.steps.find((x) => x.id === s.id);
    return was && was.text !== s.text ? { ...s, edited: true } : s;
  }));
  return (
    <div data-editing className="flex flex-col gap-2 px-3 py-3">
      <ol ref={list} aria-label="Steps, editable" className="flex flex-col gap-1.5">
        {steps.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <span aria-hidden className="w-4 shrink-0 text-center text-xs leading-4 text-muted-foreground">{i + 1}</span>
            <label htmlFor={`${uid}-${s.id}`} className="sr-only">Step {i + 1}</label>
            <Input id={`${uid}-${s.id}`} data-step-input value={s.text} onChange={(e) => setSteps(steps.map((x) => x.id === s.id ? { ...x, text: e.target.value } : x))} className="h-8" />
            <Button type="button" size="icon-sm" variant="ghost" aria-label={`Move step ${i + 1} up`} data-action="up" disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp aria-hidden /></Button>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={`Move step ${i + 1} down`} data-action="down" disabled={i === steps.length - 1} onClick={() => move(i, 1)}><ChevronDown aria-hidden /></Button>
            <Button type="button" size="icon-sm" variant="ghost" aria-label={`Remove step ${i + 1}`} data-action="remove" onClick={() => remove(i)}><Trash2 aria-hidden /></Button>
          </li>
        ))}
      </ol>
      <form className="flex items-center gap-1.5 pl-[22px]" onSubmit={(e) => {
        e.preventDefault();
        if (!add.trim()) return;
        const n = steps.filter((s) => s.added).length + 1;
        setSteps([...steps, inferStep(add.trim(), n)]);
        a.onSay(`Added step ${steps.length + 1}: ${add.trim()}.`);
        setAdd("");
      }}>
        <label htmlFor={`${uid}-add`} className="sr-only">New step</label>
        <Input id={`${uid}-add`} data-add-input value={add} onChange={(e) => setAdd(e.target.value)} placeholder="Add a step" className="h-8" />
        <Button type="submit" size="sm" variant="outline" data-action="add-step" disabled={!add.trim()}><Plus aria-hidden />Add</Button>
      </form>
      <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
        <Button type="button" size="sm" data-action="save" onClick={save}>Save plan</Button>
        <Button type="button" size="sm" variant="ghost" data-action="cancel-edit" onClick={a.onCancelEdit}>Cancel</Button>
        <span className={cn(quiet, "ml-auto")}>{w.settings.autoStart ? "Auto-start waits while you edit." : "Atlas works out what an added step touches."}</span>
      </div>
    </div>
  );
}

/** The Start flyout: how the run asks, Claude Code's "auto-accept edits" or "approve each change". */
function ApproveMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={320} label="How the plan asks"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="approve-menu" className={toolClass}>{approveLabel(w.approve)}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>When it runs</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.approve} onValueChange={(v) => a.onApprove(v as Approve)}>
        {APPROVE.map((x) => (
          <DropdownMenuRadioItem key={x.id} value={x.id} data-approve={x.id} className="items-start py-1.5">
            <span className="flex flex-col gap-0.5"><span>{x.label}</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">{x.note}</span></span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

function Footer({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const n = w.steps.length;
  if (w.phase === "ready") {
    if (w.countdown !== null) return (
      <div data-countdown className="flex flex-wrap items-center gap-1.5 border-t px-3 py-2.5">
        <span role="timer" aria-live="off" className="text-sm leading-5">Starts in <span className="tabular-nums">{w.countdown}</span> s</span>
        <span className={quiet}>unless you edit it</span>
        <span className="ml-auto flex gap-1.5">
          <Button type="button" size="sm" variant="outline" data-action="edit" onClick={a.onEdit}><Pencil aria-hidden />Edit</Button>
          <Button type="button" size="sm" data-action="start" onClick={a.onStart}><Play aria-hidden />Start now</Button>
        </span>
      </div>
    );
    return (
      <div className="flex flex-col gap-2 border-t px-3 py-2.5">
        <p className="text-sm leading-5">Would you like to start?</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" data-action="start" onClick={a.onStart}><Play aria-hidden />Start</Button>
          <ApproveMenu w={w} a={a} box={box} />
          <span className="ml-auto flex gap-1.5">
            <Button type="button" size="sm" variant="outline" data-action="edit" onClick={a.onEdit}><Pencil aria-hidden />Edit</Button>
            <Button type="button" size="sm" variant="ghost" data-action="keep-planning" onClick={a.onKeepPlanning}>Keep planning</Button>
          </span>
        </div>
      </div>
    );
  }
  if (w.phase === "stopped") return (
    <div className="flex flex-wrap items-center gap-2 border-t px-3 py-2.5">
      <span className="text-sm leading-5">Stopped before step {w.current + 1}. {n - w.current === 1 ? `Step ${n} didn't run.` : `Steps ${w.current + 1}–${n} didn't run.`}</span>
      <Button type="button" size="sm" variant="outline" className="ml-auto" data-action="resume" onClick={a.onResume}><Play aria-hidden />Resume</Button>
    </div>
  );
  if (w.phase === "done") return (
    <p data-done-line className={cn(quiet, "flex items-center gap-1.5 border-t px-3 py-2.5")}><Check aria-hidden className="size-3.5" />Done · {w.done.length} of {n} ran{w.skipped.length ? `, ${w.skipped.length} skipped by you` : ""} · {approveLabel(w.approve)}</p>
  );
  if (w.phase === "editing") return null;
  return (
    <p className={cn(quiet, "border-t px-3 py-2.5")}>{w.phase === "approval" ? `Waiting for you on step ${w.current + 1}` : `Running step ${w.current + 1} of ${n}`} · {approveLabel(w.approve)} · Stop in the box</p>
  );
}

/** The plan: proposed, edited, then the progress checklist, in one card. */
function PlanCard({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const n = w.steps.length;
  const ran = !["ready", "editing"].includes(w.phase);
  const nAsk = asking(w).length;
  return (
    <section data-plan tabIndex={-1} aria-label={`Plan: Northwind renewal, ${n} steps`} className="flex flex-col overflow-hidden rounded-xl border outline-offset-2">
      <div className="flex items-start gap-2 border-b px-3 py-2.5">
        <ListTodo aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium leading-5">Plan · Northwind renewal{w.version === 2 && <span className="font-normal text-muted-foreground"> · revised</span>}</span>
          <span className={quiet}>{ran ? `${w.done.length + w.skipped.length} of ${n} done` : `${n} steps · touches ${appsOf(w.steps).join(", ") || "no apps"} · ${nAsk === 0 ? "none ask you" : nAsk === 1 ? "1 asks you first" : `${nAsk} ask you first`}`}</span>
        </span>
        <Badge variant={w.phase === "done" ? "secondary" : "outline"} className="ml-auto">
          {{ ready: "Not started", editing: "Editing", running: "Running", approval: "Needs you", stopped: "Stopped", done: "Done" }[w.phase]}
        </Badge>
      </div>
      {w.phase === "editing" ? <EditList w={w} a={a} /> : (
        <ol aria-label="Steps" className="flex flex-col gap-2.5 px-3 py-3">
          {w.steps.map((s, i) => (
            <li key={s.id} data-step={s.id} aria-current={ran && i === w.current && w.phase !== "done" ? "step" : undefined} className="flex items-start gap-2.5">
              <Marker w={w} s={s} i={i} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className={cn("text-sm leading-5", w.skipped.includes(s.id) && "text-muted-foreground line-through")}>{ran && <span className="sr-only">Step {i + 1}: </span>}{s.text}</span>
                <Touches s={s} approve={w.approve} />
                {w.phase === "approval" && i === w.current && <Ask s={s} a={a} />}
              </span>
            </li>
          ))}
        </ol>
      )}
      <Footer w={w} a={a} box={box} />
    </section>
  );
}

/** The plan-mode flyout in the prompt box, as Codex's and Claude Code's plan toggle. */
function PlanModeMenu({ w, a, box }: { w: World; a: Acts; box: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  return (
    <FlyoutMenu open={open} onOpenChange={setOpen} box={box} width={300} label="Plan mode"
      trigger={<Button type="button" size="sm" variant="ghost" data-action="plan-mode" className={toolClass}><ListTodo aria-hidden />{w.settings.when === "always" ? "Plan first" : "Plan big tasks"}<ChevronDown aria-hidden /></Button>}>
      <DropdownMenuLabel>Before Atlas acts</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={w.settings.when} onValueChange={(v) => a.onWhen(v as World["settings"]["when"])}>
        <DropdownMenuRadioItem value="always" data-when="always" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>Always plan first</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">Every task starts with a plan to review.</span></span>
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="big" data-when="big" className="items-start py-1.5">
          <span className="flex flex-col gap-0.5"><span>Only for big tasks</span><span data-menu-note className="text-xs leading-4 text-muted-foreground">3 or more steps, or anything that sends or updates. Small asks just run.</span></span>
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </FlyoutMenu>
  );
}

const User = ({ children }: { children: string }) => <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-sm leading-5">{children}</p>;

/** Chat: the ask, the plan for review, and the prompt box (Send becomes Stop while it runs). */
export function ActionPlanChat({ w, a }: { w: World; a: Acts }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const busy = w.phase === "running" || w.phase === "approval";
  const planning = w.phase === "ready" || w.phase === "editing";
  const suggested = w.shared.suggested && planning && !w.steps.some((s) => s.added && s.app === "slack");
  return (
    <div ref={frame} data-pattern="action-plan" className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b pb-3">
        <AgentMark agent={AGENTS.atlas} />
        <span className="flex items-center gap-1.5 text-sm font-medium leading-5">Atlas<Badge variant="secondary">AI</Badge></span>
      </div>
      <ChatShell minHeight={200}
        composer={
          <Composer box={box} value={w.draft} onChange={a.onDraft} busy={busy} onStop={a.onStop}
            onSend={() => a.onSend(w.draft)}
            placeholder={planning ? "Tell Atlas what to change in the plan" : busy ? "Add a note while Atlas works" : "Reply to Atlas"}
            tools={<PlanModeMenu w={w} a={a} box={box} />} />
        }>
        <User>{ASK}</User>
        {w.version === 2 ? (
          <>
            <p className={cn(quiet, "flex items-center gap-1.5")}><ListTodo aria-hidden className="size-3.5" />First plan · 5 steps · replaced by the plan below</p>
            <User>{REVISE}</User>
            <p className="text-sm leading-6">{REVISED_REPLY}</p>
          </>
        ) : <p className="text-sm leading-6">{INTRO}</p>}
        <PlanCard w={w} a={a} box={frame} />
        {suggested && (
          <div data-suggested className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2">
            <span className="text-sm leading-5"><span className="font-medium">Jordan suggested:</span> {SUGGESTION}</span>
            <Button type="button" size="xs" variant="outline" className="ml-auto" data-action="add-suggested" onClick={a.onAddSuggested}><Plus aria-hidden />Add step</Button>
          </div>
        )}
        {w.phase === "done" && (
          <p data-answer tabIndex={-1} className="text-sm leading-6 outline-offset-2">
            Done. {w.skipped.length ? `${w.done.length} of ${w.steps.length} steps ran; you skipped ${w.skipped.length}.` : `All ${w.done.length} steps ran.`} Nothing outside the plan was touched.
          </p>
        )}
      </ChatShell>
    </div>
  );
}

/** Shared UI: the plan in #deals as Jordan sees it; only Maya can change or start it, Jordan can suggest. */
export function ActionPlanShared({ w, onSuggest }: { w: World; onSuggest: () => void }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(SUGGESTION);
  const ran = !["ready", "editing"].includes(w.phase);
  const status = !ran ? "Waiting for Maya to start" : w.phase === "done" ? "Done" : w.phase === "stopped" ? "Stopped by Maya" : w.phase === "approval" ? "Waiting for Maya's approval" : `Running · ${w.done.length + w.skipped.length} of ${w.steps.length}`;
  return (
    <Card ref={box} size="sm" data-pattern="action-plan" aria-labelledby={`${uid}-t`} className="gap-3 px-3">
      <div className="flex flex-col gap-0.5">
        <p id={`${uid}-t`} className="text-sm font-medium leading-5">{CHANNEL} · Atlas</p>
        <p className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Users aria-hidden className="size-3.5" />8 people · you&apos;re Jordan Lee</p>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border px-3 py-2.5">
        <p className="flex flex-wrap items-center gap-1.5 text-sm leading-5"><span className="font-medium">Maya Chen shared Atlas&apos;s plan: Northwind renewal</span><Badge variant="outline">{status}</Badge></p>
        <ol aria-label="Steps" className="flex flex-col gap-1.5">
          {w.steps.map((s, i) => (
            <li key={s.id} className="flex items-start gap-2 text-sm leading-5">
              <Marker w={w} s={s} i={i} />
              <span className="flex min-w-0 flex-col">
                <span className={cn(w.skipped.includes(s.id) && "text-muted-foreground line-through")}>{s.text}</span>
                <span className={quiet}>{APP_LABEL[s.app]} · {EFFECT_LABEL[s.effect]}{asks(s, w.approve) ? " · asks Maya first" : ""}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      {w.shared.suggested ? (
        <p data-shared-suggested tabIndex={-1} className="flex items-start gap-1.5 border-t pt-3 text-xs leading-4 outline-offset-2"><Check aria-hidden className="mt-px size-3.5 shrink-0" />Suggested to Maya. It shows under her plan; she decides whether to add it.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="flex items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Only Maya can change or start this plan.</span>
          <span className="ml-auto">
            <FlyoutPanel open={open} onOpenChange={setOpen} box={box} side="top" width={320} label="Suggest a change to Maya" returnFocus={false}
              trigger={<Button type="button" size="sm" variant="outline" data-action="shared-suggest">Suggest a change</Button>}>
              <form className="flex flex-col gap-2.5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { setOpen(false); onSuggest(); } }}>
                <label htmlFor={`${uid}-s`} className="text-sm font-medium leading-5">Suggest a change</label>
                <Input id={`${uid}-s`} data-suggest-input value={text} onChange={(e) => setText(e.target.value)} />
                <p className={quiet}>Maya sees it under her plan. Nothing changes unless she adds it.</p>
                <div className="flex flex-wrap gap-1.5">
                  <Button type="submit" size="sm" data-action="send-suggestion" disabled={!text.trim()}>Send to Maya</Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                </div>
              </form>
            </FlyoutPanel>
          </span>
        </div>
      )}
    </Card>
  );
}

type SetS = (p: Partial<World["settings"]>) => void;

/** Settings panel: when Atlas plans first, whether plans start by themselves, and how a run asks. */
export function ActionPlanSettings({ w, onSet }: { w: World; onSet: SetS }) {
  const uid = useId();
  return (
    <Card size="sm" data-pattern="action-plan" aria-labelledby={`${uid}-h`} className="gap-3 px-4">
      <p id={`${uid}-h`} className="text-sm font-medium leading-5">Plans</p>
      <div className="flex flex-col gap-2">
        <p id={`${uid}-w`} className="text-sm leading-5">Plan before acting</p>
        <RadioGroup value={w.settings.when} onValueChange={(v) => onSet({ when: v as World["settings"]["when"] })} aria-labelledby={`${uid}-w`} className="gap-2">
          <label htmlFor={`${uid}-wa`} className="flex cursor-pointer items-center gap-2.5"><RadioGroupItem id={`${uid}-wa`} value="always" data-setting="when-always" /><span className="text-sm leading-5">Always plan first</span></label>
          <label htmlFor={`${uid}-wb`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-wb`} value="big" data-setting="when-big" className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Only for big tasks</span><span className={quiet}>3 or more steps, or anything that sends or updates.</span></span></label>
        </RadioGroup>
      </div>
      <label htmlFor={`${uid}-a`} className="flex cursor-pointer items-start justify-between gap-3 border-t pt-3">
        <span className="flex flex-col gap-0.5"><span className="text-sm leading-5">Start plans by themselves</span><span className={quiet}>After {COUNTDOWN} seconds, unless you edit. Applies to the next plan.</span></span>
        <Switch id={`${uid}-a`} data-setting="auto-start" checked={w.settings.autoStart} onCheckedChange={(v) => onSet({ autoStart: v })} />
      </label>
      <div className="flex flex-col gap-2 border-t pt-3">
        <p id={`${uid}-p`} className="text-sm leading-5">When a plan runs</p>
        <RadioGroup value={w.settings.approve} onValueChange={(v) => onSet({ approve: v as Approve })} aria-labelledby={`${uid}-p`} className="gap-2">
          {APPROVE.map((x) => (
            <label key={x.id} htmlFor={`${uid}-p${x.id}`} className="flex cursor-pointer items-start gap-2.5"><RadioGroupItem id={`${uid}-p${x.id}`} value={x.id} data-setting={`approve-${x.id}`} className="mt-0.5" /><span className="flex flex-col gap-0.5"><span className="text-sm leading-5">{x.short}</span><span className={quiet}>{x.note}</span></span></label>
          ))}
        </RadioGroup>
      </div>
      <div className="flex items-start justify-between gap-3 border-t pt-3">
        <div className="flex flex-col gap-0.5"><span className="text-sm leading-5">Steps that send something or update a record</span><span className={quiet}>Email, posts, Salesforce changes.</span></div>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Always ask</span>
      </div>
      <p className="border-t pt-3 text-xs leading-4 text-muted-foreground">Every plan says what each step touches before anything runs.</p>
    </Card>
  );
}
