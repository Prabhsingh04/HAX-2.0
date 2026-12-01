"use client";
import { useId, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Check, CircleCheck, CircleX, Terminal, TriangleAlert, type LucideIcon } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Pre-Action Handshake (shadcn/ui): the agent holds an action and asks before it acts. Three
// versions, from the AI UX Pattern file the user picked (30 Nov) and from Claude Code:
//  · One action ("Connector / Permission request"): who wants to do what, the exact request, what
//    it affects, then Allow for this task, Allow once or Deny. The answer's scope is on the button,
//    and a deny can carry a note on what to do instead.
//  · A plan ("Action plan / Approval card"): the objective, numbered steps and the planned scope;
//    Accept plan turns the steps into progress, Edit plan sends changes back, Cancel stops it.
//  · A choice of actions: pick one, then authorize it; picking alone never authorizes.
// Since 30 Nov this pattern also holds Presence Boundary's old permission ask.

const card = "flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5";

// ── one action ────────────────────────────────────────────────────────────────────────────────

export type PermissionAnswer = "pending" | "once" | "task" | "denied";

export type PermissionRequestProps = {
  /** "Checkout agent wants to {action}" */
  agent: string;
  action: string;
  icon?: LucideIcon;
  /** What it does and why, in one line. */
  description: string;
  /** Exactly what will run. */
  request: string;
  /** What it affects. */
  consequence: string;
  answer: PermissionAnswer;
  onAnswer: (answer: PermissionAnswer) => void;
  /** What happens after an allow: the work it carries on with. */
  after?: ReactNode;
  note: string;
  onNoteChange: (note: string) => void;
  noteSent: boolean;
  onSendNote: () => void;
  className?: string;
};

export function PermissionRequest({ agent, action, icon: Icon = Terminal, description, request, consequence, answer, onAnswer, after, note, onNoteChange, noteSent, onSendNote, className }: PermissionRequestProps) {
  const titleId = useId();
  const noteId = useId();

  if (answer === "once" || answer === "task") {
    return (
      <div data-pattern="pre-action-handshake" className={cn("flex flex-col gap-2.5", className)}>
        <p className="flex items-start gap-2.5 text-sm leading-5">
          <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <span className="min-w-0">
            <span className="font-medium">{answer === "task" ? "Allowed for this task" : "Allowed once"}</span>
            <span className="text-muted-foreground"> · {answer === "task" ? "commands like this won't ask again until the task ends" : "the next command will ask again"}</span>
          </span>
        </p>
        {after}
      </div>
    );
  }

  if (answer === "denied") {
    const send = (e: FormEvent) => { e.preventDefault(); if (note.trim()) onSendNote(); };
    return (
      <div data-pattern="pre-action-handshake" className={cn("flex flex-col gap-2.5", className)}>
        <p className="flex items-start gap-2.5 text-sm leading-5">
          <CircleX aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
          <span><span className="font-medium">Denied</span><span className="text-muted-foreground"> · it won&apos;t run this command</span></span>
        </p>
        {noteSent ? (
          <p className="pl-[26px] text-sm leading-5">“{note}” <span className="text-muted-foreground">It will try another way.</span></p>
        ) : (
          <form onSubmit={send} className="flex gap-2 pl-[26px]">
            <label htmlFor={noteId} className="sr-only">Tell it what to do instead</label>
            <Input id={noteId} value={note} onChange={(e) => onNoteChange(e.target.value)} placeholder="Tell it what to do instead (optional)" className="h-8" />
            <Button type="submit" size="sm" disabled={!note.trim()}>Send</Button>
          </form>
        )}
      </div>
    );
  }

  // ⌘/Ctrl+Enter allows for the task and Esc denies, anywhere in the card; Enter presses the focused button
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); onAnswer("denied"); }
    else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onAnswer("task"); }
  };

  return (
    <article data-pattern="pre-action-handshake" aria-labelledby={titleId} onKeyDown={keys} className={cn(card, className)}>
      <div className="flex items-start gap-2.5">
        <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id={titleId} className="text-base font-semibold leading-6">{agent} wants to {action}</h3>
          <p className="text-sm leading-5 text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium leading-4 text-muted-foreground">Request</span>
        <pre className="overflow-x-auto rounded-lg bg-muted px-3 py-2.5 font-mono text-xs leading-5"><code>{request}</code></pre>
      </div>
      <p className="flex items-start gap-2 text-sm leading-5 text-muted-foreground">
        <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
        {consequence}
      </p>
      <div role="group" aria-label="Your answer" className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => onAnswer("task")}>
          Allow for this task<Kbd aria-hidden className="bg-primary-foreground/15 text-primary-foreground">⌘↩</Kbd>
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => onAnswer("once")}>
          Allow once<Kbd aria-hidden className="bg-background">↩</Kbd>
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={() => onAnswer("denied")}>
          Deny<Kbd aria-hidden className="bg-background">Esc</Kbd>
        </Button>
      </div>
    </article>
  );
}

// ── a plan ────────────────────────────────────────────────────────────────────────────────────

export type PlanStep = { title: string; detail: string };
export type PlanDecision = "pending" | "editing" | "edited" | "accepted" | "cancelled";

export type PlanApprovalProps = {
  title: string;
  subtitle: string;
  /** The mode the plan was made in, e.g. "Plan mode". */
  badge?: string;
  objective: string;
  steps: PlanStep[];
  /** What it will touch, in one line. */
  scope: string;
  /** What accepting does. */
  note: string;
  decision: PlanDecision;
  onDecision: (decision: PlanDecision) => void;
  changes: string;
  onChangesChange: (text: string) => void;
  /** Once accepted: how many steps are done (the next one is running). */
  progress?: number;
  className?: string;
};

function Marker({ n, state }: { n: number; state: "todo" | "running" | "done" }) {
  if (state === "done") return <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"><Check aria-hidden className="size-3.5" /><span className="sr-only">Done</span></span>;
  if (state === "running") return <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted"><Spinner aria-hidden role="presentation" className="size-3.5" /><span className="sr-only">In progress</span></span>;
  return <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium tabular-nums text-muted-foreground">{n}</span>;
}

export function PlanApproval({ title, subtitle, badge, objective, steps, scope, note, decision, onDecision, changes, onChangesChange, progress = 0, className }: PlanApprovalProps) {
  const titleId = useId();
  const changesId = useId();
  const accepted = decision === "accepted";
  const status =
    decision === "edited" ? "Changes sent. It will come back with a revised plan for a fresh decision. Nothing has run."
    : decision === "cancelled" ? "Cancelled. Nothing has run."
    : accepted ? (progress >= steps.length ? "Accepted. All steps are done." : `Accepted. Working on step ${progress + 1} of ${steps.length}.`)
    : null;

  return (
    <article data-pattern="pre-action-handshake" aria-labelledby={titleId} className={cn(card, "gap-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id={titleId} className="text-base font-semibold leading-6">{title}</h3>
          <p className="text-sm leading-5 text-muted-foreground">{subtitle}</p>
        </div>
        {badge && <Badge variant="secondary" className="shrink-0">{badge}</Badge>}
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium leading-5">Objective</p>
        <p className="text-sm leading-5 text-muted-foreground">{objective}</p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium leading-5">Steps</p>
        <ol className="flex flex-col gap-2">
          {steps.map((s, i) => (
            <li key={s.title} className="flex items-start gap-3 rounded-lg border px-3 py-3">
              <Marker n={i + 1} state={!accepted ? "todo" : i < progress ? "done" : i === progress ? "running" : "todo"} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium leading-5">{s.title}</span>
                <span className="text-xs leading-4 text-muted-foreground">{s.detail}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="text-xs leading-4 text-muted-foreground"><span className="font-medium text-foreground">Planned scope</span> · {scope}</p>
      </div>

      {status && (
        <p role="status" className={cn("flex items-center gap-1.5 text-sm leading-5", accepted ? "text-success" : "text-muted-foreground")}>
          {accepted && <CircleCheck aria-hidden className="size-4" />}
          {status}
        </p>
      )}

      {decision === "editing" && (
        <div className="flex flex-col gap-2">
          <label htmlFor={changesId} className="text-sm font-medium leading-5">What should change?</label>
          <Textarea id={changesId} value={changes} onChange={(e) => onChangesChange(e.target.value)} placeholder="Watch for 20 minutes, not 10, before deciding on a rollback." />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => onDecision("pending")}>Cancel</Button>
            <Button type="button" size="sm" disabled={!changes.trim()} onClick={() => onDecision("edited")}>Send changes</Button>
          </div>
        </div>
      )}

      {decision === "pending" && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-4 text-muted-foreground">{note}</p>
          <div role="group" aria-label="Your decision" className="flex shrink-0 flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => onDecision("cancelled")}>Cancel</Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => onDecision("editing")}>Edit plan</Button>
            <Button type="button" size="sm" onClick={() => onDecision("accepted")}>Accept plan</Button>
          </div>
        </div>
      )}
    </article>
  );
}

// ── a choice of actions ───────────────────────────────────────────────────────────────────────

export type ActionOption = { value: string; title: string; impact: string };
export type ChoiceDecision = "pending" | "authorized" | "declined" | "deferred";

export type ActionChoiceProps = {
  title: string;
  /** What it noticed, in one line. */
  context: string;
  options: ActionOption[];
  selected: string | null;
  onSelect: (value: string) => void;
  decision: ChoiceDecision;
  onDecision: (decision: ChoiceDecision) => void;
  status: string;
  className?: string;
};

export function ActionChoice({ title, context, options, selected, onSelect, decision, onDecision, status, className }: ActionChoiceProps) {
  const titleId = useId();
  const open = decision === "pending";
  return (
    <article data-pattern="pre-action-handshake" aria-labelledby={titleId} className={cn(card, className)}>
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="text-base font-semibold leading-6">{title}</h3>
        <p className="text-sm leading-5 text-muted-foreground">{context}</p>
      </div>
      <RadioGroup value={selected ?? ""} onValueChange={onSelect} disabled={!open} aria-labelledby={titleId} className="gap-2">
        {options.map((o) => (
          <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 has-[[data-state=checked]]:border-foreground has-[:disabled]:cursor-default">
            <RadioGroupItem value={o.value} className="mt-0.5" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium leading-5">{o.title}</span>
              <span className="text-xs leading-4 text-muted-foreground">{o.impact}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
      <p role="status" className={cn("flex items-center gap-1.5 text-sm leading-5", decision === "authorized" ? "text-success" : "text-muted-foreground")}>
        {decision === "authorized" && <CircleCheck aria-hidden className="size-4" />}
        {status}
      </p>
      {open && (
        <div role="group" aria-label="Your decision" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={!selected} onClick={() => onDecision("authorized")}>Authorize</Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => onDecision("declined")}>Decline</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => onDecision("deferred")}>Ask me later</Button>
        </div>
      )}
    </article>
  );
}
