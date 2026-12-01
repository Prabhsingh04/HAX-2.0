"use client";
import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUp, Check } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Priority Ranking (shadcn/ui): the agent orders the pending tasks, each with a short reason, and
// the person accepts the order or moves tasks up and down. Accepting an order the person changed
// updates the agent's own weighting, and the status line says so. The draft for this pattern
// (public/hax/v6/patterns/authored/priority-ranking/0-*) is only an opening ("accept", "reorder"),
// so the layout follows the pattern's steps: a numbered list with a reason on every row.

export type RankedTask = { id: string; title: string; reason: string };

export type PriorityRankingProps = {
  /** Tasks in the order currently shown. */
  tasks: RankedTask[];
  onMove: (id: string, direction: "up" | "down") => void;
  /** The order differs from the agent's. */
  changed: boolean;
  onReset: () => void;
  accepted: boolean;
  onAccept: () => void;
  status: string;
  className?: string;
};

export function PriorityRanking({ tasks, onMove, changed, onReset, accepted, onAccept, status, className }: PriorityRankingProps) {
  const root = useRef<HTMLOListElement>(null);
  const moved = useRef<{ id: string; dir: "up" | "down" } | null>(null);

  // keep focus on the control that was used, even after the task moved to the edge
  useEffect(() => {
    const m = moved.current;
    if (!m) return;
    moved.current = null;
    const pick = (d: string) => root.current?.querySelector<HTMLButtonElement>(`[data-move="${m.id}-${d}"]:not(:disabled)`);
    (pick(m.dir) ?? pick(m.dir === "up" ? "down" : "up"))?.focus();
  }, [tasks]);

  const move = (id: string, dir: "up" | "down") => { moved.current = { id, dir }; onMove(id, dir); };

  return (
    <div data-pattern="priority-ranking" className={cn("flex flex-col gap-4", className)}>
      <ol ref={root} aria-label="Pending tasks, highest priority first" className="flex flex-col gap-2">
        {tasks.map((t, i) => (
          <li key={t.id} className="flex items-start gap-3 rounded-lg border p-3">
            <span aria-hidden className="w-4 text-sm font-medium leading-5 text-muted-foreground">{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium leading-5">{t.title}</span>
              <span className="text-xs leading-4 text-muted-foreground">{t.reason}</span>
            </div>
            <div role="group" aria-label={`Reorder ${t.title}`} className="flex gap-0.5">
              <Button type="button" variant="ghost" size="icon-sm" data-move={`${t.id}-up`} aria-label={`Move ${t.title} up`} disabled={accepted || i === 0} onClick={() => move(t.id, "up")}><ArrowUp aria-hidden /></Button>
              <Button type="button" variant="ghost" size="icon-sm" data-move={`${t.id}-down`} aria-label={`Move ${t.title} down`} disabled={accepted || i === tasks.length - 1} onClick={() => move(t.id, "down")}><ArrowDown aria-hidden /></Button>
            </div>
          </li>
        ))}
      </ol>

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", accepted ? "text-success" : "text-muted-foreground")}>
        {accepted && <Check aria-hidden className="size-3.5" />}
        {status}
      </p>

      {!accepted && (
        <div role="group" aria-label="Ranking response" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onAccept}><Check aria-hidden />Accept ranking</Button>
          {changed && <Button type="button" size="sm" variant="outline" onClick={onReset}>Reset to the agent's order</Button>}
        </div>
      )}
    </div>
  );
}
