"use client";
import { useEffect, useId, useRef } from "react";
import { Check, ListTodo } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { BOARD, DUES, OWNERS, PROPOSED, SIMILAR, type Field, type Merge } from "./model";

// Task Creation (shadcn/ui): a commitment made in conversation becomes a tracked task, if the person
// wants it. Claude Code's Tasks track the agent's own work; ChatGPT creates a scheduled task when
// asked; Codex turns an @codex mention into a cloud task. None catches a commitment made in passing,
// says what "done" means or who signs off, shows where each field came from, or checks whether the
// team already has the same task. Here the agent proposes the task with its name, done-when, owner,
// sign-off and due date, each traced to where it came from; points to a similar task already on the
// board; and the person accepts, edits, adds it to the existing task, or declines.
// Research and spec on the HAX Components board (4 Dec).

export type Phase = "proposed" | "created" | "merged" | "declined";
export type Draft = { name: string; done: string; owner: string; due: string };
export const DRAFT: Draft = { name: PROPOSED[0].value, done: PROPOSED[1].value, owner: PROPOSED[2].value, due: PROPOSED[4].value };

export type TaskWorld = { phase: Phase; draft: Draft; merge: Merge; editing: boolean };

const valueOf = (f: Field, d: Draft) => (f.key === "signoff" ? f.value : d[f.key]);
const changed = (f: Field, d: Draft) => f.key !== "signoff" && d[f.key] !== DRAFT[f.key];

export type ProposalProps = {
  w: TaskWorld;
  onDraft: (d: Partial<Draft>) => void;
  onMerge: (m: Merge) => void;
  onEditing: (on: boolean) => void;
  onAccept: () => void;
  onDecline: () => void;
  onUndo: () => void;
};

/** The proposed task, each field with where it came from, and the similar task already on the board. */
export function TaskProposal({ w, onDraft, onMerge, onEditing, onAccept, onDecline, onUndo }: ProposalProps) {
  const uid = useId();
  const firstField = useRef<HTMLInputElement>(null);
  const editBtn = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  const prev = useRef({ editing: w.editing, phase: w.phase });
  useEffect(() => {
    const was = prev.current;
    prev.current = { editing: w.editing, phase: w.phase };
    if (w.editing && !was.editing) firstField.current?.focus();
    else if (!w.editing && was.editing && w.phase === "proposed") editBtn.current?.focus();
    else if (w.phase !== was.phase && w.phase !== "proposed") result.current?.focus();
  }, [w.editing, w.phase]);
  const d = w.draft;
  const open = w.phase === "proposed";

  return (
    <Card size="sm" data-pattern="task-creation" aria-labelledby={`${uid}-h`} className={cn("gap-3 px-3", open && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="flex items-center gap-1.5 text-sm font-medium leading-5"><ListTodo aria-hidden className="size-4 text-muted-foreground" />Track this as a task?</p>
        {open ? <Badge variant="warning">Not created yet</Badge> : w.phase === "declined" ? <Badge variant="secondary">Not tracked</Badge> : <Badge variant="success">{w.phase === "merged" ? "Added to existing" : "Created"}</Badge>}
      </div>

      {open && (
        <>
          <dl className="flex flex-col gap-2.5">
            {PROPOSED.map((f) => (
              <div key={f.key} className="grid gap-x-3 gap-y-0.5 sm:grid-cols-[6.5rem_1fr]">
                <dt className="pt-0.5 text-xs font-medium leading-4 text-muted-foreground">{f.label}</dt>
                <dd className="flex min-w-0 flex-col gap-0.5">
                  {w.editing && f.key !== "signoff" ? (
                    f.key === "owner" || f.key === "due" ? (
                      <Select value={d[f.key]} onValueChange={(v) => onDraft({ [f.key]: v })}>
                        <SelectTrigger size="sm" aria-label={f.label} className="w-full max-w-[16rem]"><SelectValue /></SelectTrigger>
                        <SelectContent>{(f.key === "owner" ? OWNERS : DUES).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                      </Select>
                    ) : f.key === "done" ? (
                      <Textarea aria-label={f.label} rows={2} value={d.done} onChange={(e) => onDraft({ done: e.target.value })} className="min-h-0 text-sm" />
                    ) : (
                      <Input ref={firstField} aria-label={f.label} value={d[f.key]} onChange={(e) => onDraft({ [f.key]: e.target.value })} className="h-8" />
                    )
                  ) : (
                    <span className="text-sm leading-5">{valueOf(f, d)}</span>
                  )}
                  <span className="text-xs leading-4 text-muted-foreground">{changed(f, d) ? "Changed by you" : f.from}</span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-2 rounded-lg bg-muted px-3 py-2.5">
            <p id={`${uid}-sim`} className="text-sm leading-5">{SIMILAR.owner} already has a similar task: &ldquo;{SIMILAR.name}&rdquo; · {SIMILAR.status.toLowerCase()} · created {SIMILAR.created}</p>
            <RadioGroup value={w.merge} onValueChange={(v) => onMerge(v as Merge)} aria-labelledby={`${uid}-sim`} className="gap-2">
              {([["existing", `Add this to ${SIMILAR.owner.split(" ")[0]}'s task`, `One task: ${SIMILAR.owner.split(" ")[0]} stays the owner, the ${d.owner === "Triage agent" ? "Triage agent drafts it" : `${d.owner} works on it`}, due ${d.due}.`], ["new", "Create a separate task", "Two tasks for the same review; you may want to close the other."]] as const).map(([v, label, hint]) => (
                <label key={v} htmlFor={`${uid}-${v}`} className="flex cursor-pointer items-start gap-2.5">
                  <RadioGroupItem id={`${uid}-${v}`} value={v} className="mt-0.5" />
                  <span className="flex flex-col gap-0.5"><span className="text-sm font-medium leading-5">{label}</span><span className="text-xs leading-4 text-muted-foreground">{hint}</span></span>
                </label>
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-wrap gap-2 border-t pt-3">
            <Button type="button" size="sm" data-action="accept" disabled={!d.name.trim() || !d.done.trim()} onClick={onAccept}><Check aria-hidden />{w.merge === "existing" ? `Add to ${SIMILAR.owner.split(" ")[0]}'s task` : "Create task"}</Button>
            <Button ref={editBtn} type="button" size="sm" variant="outline" aria-pressed={w.editing} onClick={() => onEditing(!w.editing)}>{w.editing ? "Done editing" : "Edit"}</Button>
            <Button type="button" size="sm" variant="ghost" data-action="decline" onClick={onDecline}>Don&apos;t track it</Button>
          </div>
          <p className="text-xs leading-4 text-muted-foreground">Nothing is added to the board until you say so.</p>
        </>
      )}

      {!open && (
        <Item variant="muted" size="sm" className="px-2.5 py-2">
          <ItemContent>
            <p ref={result} tabIndex={-1} data-result className="text-sm leading-5 outline-none">
              {w.phase === "created" && <>Created on the team board: &ldquo;{d.name}&rdquo;, due {d.due}, owned by {d.owner}, signed off by Omar. {d.owner === "Triage agent" ? "I've started the draft from the incident log." : ""}</>}
              {w.phase === "merged" && <>Added to {SIMILAR.owner.split(" ")[0]}&apos;s task &ldquo;{SIMILAR.name}&rdquo;: done when there&apos;s {d.done.charAt(0).toLowerCase() + d.done.slice(1)}, due {d.due}. I told Omar.</>}
              {w.phase === "declined" && <>Not tracked. Ask me in this chat when you want the review written.</>}
            </p>
          </ItemContent>
          <ItemActions><Button type="button" size="xs" variant="ghost" onClick={onUndo}>Undo</Button></ItemActions>
        </Item>
      )}
    </Card>
  );
}

/** The team's board: the new or updated task appears with the rest of the work. */
export function TaskBoard({ w }: { w: TaskWorld }) {
  const uid = useId();
  const d = w.draft;
  const rows = [
    ...(w.phase === "created" ? [{ name: d.name, owner: d.owner, status: d.owner === "Triage agent" ? "Drafting" : "Not started", meta: `Due ${d.due} · sign-off Omar · from Priya's chat`, mark: "New" }] : []),
    w.phase === "merged"
      ? { name: SIMILAR.name, owner: SIMILAR.owner, status: d.owner === "Triage agent" ? "Drafting" : SIMILAR.status, meta: `Due ${d.due} · drafted by ${d.owner} · done when: ${d.done}`, mark: "Updated" }
      : { name: SIMILAR.name, owner: SIMILAR.owner, status: SIMILAR.status, meta: `Created ${SIMILAR.created} by ${SIMILAR.by}`, mark: undefined as string | undefined },
    ...BOARD.map((b) => ({ ...b, meta: "", mark: undefined as string | undefined })),
  ];
  return (
    <Card data-pattern="task-creation" aria-labelledby={`${uid}-t`} className="gap-3">
      <CardHeader>
        <CardTitle id={`${uid}-t`}>Payments team · tasks</CardTitle>
        <CardDescription>What the team and its agents are working on</CardDescription>
        <CardAction><Badge variant="secondary">{rows.length} tasks</Badge></CardAction>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {rows.map((r) => (
            <li key={r.name} data-task={r.name} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium leading-5">{r.name}{r.mark && <Badge variant="success">{r.mark}</Badge>}</p>
                <p className="text-xs leading-4 text-muted-foreground">{r.owner}{r.meta ? ` · ${r.meta}` : ""}</p>
              </div>
              <Badge variant="outline" className="shrink-0">{r.status}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
