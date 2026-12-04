"use client";
import { useEffect, useId, useRef } from "react";
import { Check, ListTodo } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Task Creation (shadcn/ui): a request that implies multi-step work becomes a proposed task with a
// name, an expected result and an owner. The person accepts it, edits any field first, or declines;
// an accepted task is listed with the other work so it can be tracked.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/task-creation/0-*): the
// "I plan to do X" opening, the reason for proposing, and accept, edit and decline.

export type TaskFields = { name: string; result: string; owner: string };
export type TaskCreationPhase = "proposed" | "editing" | "created" | "declined";
export type TrackedTask = { name: string; owner: string; status: string };

export type TaskCreationProps = {
  /** The opening line, e.g. "I plan to draft the incident review". */
  title: string;
  /** Why the agent is proposing a task. */
  reason: string;
  task: TaskFields;
  draft: TaskFields;
  onDraftChange: (draft: TaskFields) => void;
  phase: TaskCreationPhase;
  onPhaseChange: (phase: TaskCreationPhase) => void;
  /** Accept the task, with the edits if any. */
  onCreate: (task: TaskFields) => void;
  /** Other work, shown once the task is created. */
  tracked?: TrackedTask[];
  status: string;
  className?: string;
};

const FIELDS: { key: keyof TaskFields; label: string }[] = [
  { key: "name", label: "Task" },
  { key: "result", label: "Expected result" },
  { key: "owner", label: "Owner" },
];

export function TaskCreation({ title, reason, task, draft, onDraftChange, phase, onPhaseChange, onCreate, tracked = [], status, className }: TaskCreationProps) {
  const id = useId();
  const edit = useRef<HTMLButtonElement>(null);
  const was = useRef(phase);
  useEffect(() => {
    if (was.current === "editing" && phase !== "editing") edit.current?.focus();
    was.current = phase;
  }, [phase]);
  const ready = draft.name.trim() && draft.result.trim() && draft.owner.trim();

  return (
    <article data-pattern="task-creation" aria-labelledby={`${id}-t`} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex flex-col gap-1">
        <h3 id={`${id}-t`} className="flex items-center gap-1.5 text-sm font-semibold leading-5"><ListTodo aria-hidden className="size-4" />{title}</h3>
        <p className="text-xs leading-4 text-muted-foreground">{reason}</p>
      </div>

      {phase === "editing" ? (
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (ready) onCreate({ name: draft.name.trim(), result: draft.result.trim(), owner: draft.owner.trim() }); }}>
          {FIELDS.map((f) => (
            <div key={f.key} className="flex flex-col gap-1.5">
              <label htmlFor={`${id}-${f.key}`} className="text-xs font-medium leading-4 text-muted-foreground">{f.label}</label>
              <Input id={`${id}-${f.key}`} value={draft[f.key]} onChange={(e) => onDraftChange({ ...draft, [f.key]: e.target.value })} />
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => onPhaseChange("proposed")}>Cancel</Button>
            <Button type="submit" size="sm" disabled={!ready}><Check aria-hidden />Create task</Button>
          </div>
        </form>
      ) : (
        <dl className={cn("flex flex-col gap-2", phase === "declined" && "text-muted-foreground")}>
          {FIELDS.map((f) => (
            <div key={f.key} className="flex flex-col gap-0.5">
              <dt className="text-xs font-medium leading-4 text-muted-foreground">{f.label}</dt>
              <dd className="text-sm leading-5">{task[f.key]}</dd>
            </div>
          ))}
        </dl>
      )}

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "created" ? "text-success" : phase === "declined" ? "text-destructive" : "text-muted-foreground")}>
        {phase === "created" && <Check aria-hidden className="size-3.5" />}{status}
      </p>

      {phase === "created" && (
        <ul aria-label="Tasks" className="flex flex-col divide-y rounded-lg border">
          {[{ ...task, status: "Not started" }, ...tracked].map((t) => (
            <li key={t.name} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="flex min-w-0 flex-col"><span className="truncate text-sm leading-5">{t.name}</span><span className="text-xs leading-4 text-muted-foreground">{t.owner}</span></span>
              <Badge variant="outline" className="text-muted-foreground">{t.status}</Badge>
            </li>
          ))}
        </ul>
      )}

      {phase === "proposed" && (
        <div role="group" aria-label="Accept, edit or decline" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => onCreate(task)}><Check aria-hidden />Accept</Button>
          <Button ref={edit} type="button" size="sm" variant="outline" aria-expanded={false} onClick={() => onPhaseChange("editing")}>Edit</Button>
          <Button type="button" size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => onPhaseChange("declined")}>Decline</Button>
        </div>
      )}
    </article>
  );
}
