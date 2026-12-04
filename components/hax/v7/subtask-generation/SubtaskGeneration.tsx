"use client";
import { useEffect, useRef } from "react";
import { Check, X } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Subtask Generation (shadcn/ui): the agent breaks a task that is too complex for one step into an
// ordered list of subtasks, each with its expected result and what it depends on. The person
// accepts them (they are then tracked as children of the parent task), edits the titles, or
// declines. The draft for this pattern (public/hax/v6/patterns/authored/subtask-generation/0-*)
// is only an opening ("I plan to do X", accept / edit / decline), so the layout follows the
// pattern's steps: the parent task, the numbered subtasks with results and dependencies, then
// the three answers.

export type Subtask = { id: string; title: string; result: string; after: number[] };
export type SubtaskPhase = "proposed" | "editing" | "accepted" | "declined";

export type SubtaskGenerationProps = {
  parent: string;
  subtasks: Subtask[];
  phase: SubtaskPhase;
  onPhaseChange: (phase: SubtaskPhase) => void;
  /** Called when an edited title changes. */
  onTitleChange: (id: string, title: string) => void;
  status: string;
  className?: string;
};

export function SubtaskGeneration({ parent, subtasks, phase, onPhaseChange, onTitleChange, status, className }: SubtaskGenerationProps) {
  const editBtn = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const open = phase === "proposed" || phase === "editing";

  // focus returns to Edit when editing ends without leaving the proposal
  useEffect(() => {
    if (wasEditing.current && phase === "proposed") editBtn.current?.focus();
    wasEditing.current = phase === "editing";
  }, [phase]);

  return (
    <div data-pattern="subtask-generation" className={cn("flex flex-col gap-4", className)}>
      <p className="text-sm leading-5"><span className="font-medium">Task</span> <span className="text-muted-foreground">{parent}</span></p>

      <ol aria-label="Proposed subtasks" className="flex flex-col gap-2">
        {subtasks.map((s, i) => (
          <li key={s.id} className="flex items-start gap-3 rounded-lg border p-3">
            <span aria-hidden className="w-4 text-sm font-medium leading-5 text-muted-foreground">{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {phase === "editing" ? (
                <Input aria-label={`Subtask ${i + 1} title`} value={s.title} onChange={(e) => onTitleChange(s.id, e.target.value)} />
              ) : (
                <span className="text-sm font-medium leading-5">{s.title}</span>
              )}
              <span className="text-xs leading-4 text-muted-foreground">Expected result: {s.result}</span>
              <span className="text-xs leading-4 text-muted-foreground">{s.after.length ? `Starts after ${s.after.join(" and ")}` : "No dependencies"}</span>
            </div>
          </li>
        ))}
      </ol>

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "accepted" ? "text-success" : phase === "declined" ? "text-destructive" : "text-muted-foreground")}>
        {phase === "accepted" && <Check aria-hidden className="size-3.5" />}
        {phase === "declined" && <X aria-hidden className="size-3.5" />}
        {status}
      </p>

      {open && (
        <div role="group" aria-label="Operator response" className="flex flex-wrap gap-2">
          {phase === "editing" ? (
            <Button type="button" size="sm" onClick={() => onPhaseChange("proposed")}><Check aria-hidden />Done editing</Button>
          ) : (
            <>
              <Button type="button" size="sm" onClick={() => onPhaseChange("accepted")}><Check aria-hidden />Accept subtasks</Button>
              <Button ref={editBtn} type="button" size="sm" variant="outline" onClick={() => onPhaseChange("editing")}>Edit</Button>
              <Button type="button" size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => onPhaseChange("declined")}>Decline</Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
