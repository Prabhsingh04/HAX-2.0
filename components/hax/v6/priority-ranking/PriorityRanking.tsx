"use client";
import { useEffect, useId, useRef } from "react";
import { ArrowDown, ArrowUp, Sparkle } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { ARRIVAL, TASKS, WHYS, type Factor, type Task, type Why } from "./model";

// Priority Ranking (shadcn/ui): the order the agent will work in, and why. Claude Code queues what
// the person types while it works; Codex runs queued follow-ups in the order they were added;
// ChatGPT Pulse learned from thumbs without saying what it learned. Work runs in arrival order,
// a reorder teaches nothing the person can see, and urgent work pushes other work down silently.
// Here each task shows the factors behind its place; when the person moves one, the agent asks why
// and turns the answer into a named rule, or keeps it to this time; the rules it ranks by are
// listed and can be removed; and new urgent work says what it pushed down, with undo.
// Research and spec on the HAX Components board (4 Dec).

export type Phase = "ranked" | "asking" | "learned" | "once" | "arrived";
export type RankWorld = { order: string[]; phase: Phase; moved: string | null; dir: "up" | "down" | null; why: Why | null };

const ALL: Task[] = [...TASKS, ARRIVAL];
export const taskOf = (id: string) => ALL.find((t) => t.id === id)!;
export const BASE_RULES = [
  "Customers affected now come first.",
  "Then the nearest deadline.",
  "Then what costs most if it's missed.",
];

export type QueueProps = {
  w: RankWorld;
  onMove: (id: string, dir: "up" | "down") => void;
  onWhy: (why: Why) => void;
  onUndoRule: () => void;
  onKeepArrival: () => void;
  onArrivalLast: () => void;
};

/** The ranked queue: the reason and factors for each place, and reordering that teaches the agent. */
export function RankedQueue({ w, onMove, onWhy, onUndoRule, onKeepArrival, onArrivalLast }: QueueProps) {
  const uid = useId();
  const list = useRef<HTMLOListElement>(null);
  const ask = useRef<HTMLDivElement>(null);
  const moved = useRef<{ id: string; dir: "up" | "down" } | null>(null);
  // after a move, keep focus on the control that was used (or its pair at the edge)
  useEffect(() => {
    const m = moved.current;
    if (!m) return;
    moved.current = null;
    const pick = (d: string) => list.current?.querySelector<HTMLButtonElement>(`[data-move="${m.id}-${d}"]:not(:disabled)`);
    (pick(m.dir) ?? pick(m.dir === "up" ? "down" : "up"))?.focus();
  }, [w.order]);
  const move = (id: string, dir: "up" | "down") => { moved.current = { id, dir }; onMove(id, dir); };
  const learned = w.phase === "learned" && w.why && w.why !== "once" ? WHYS.find((x) => x.id === w.why)! : null;
  const movedTask = w.moved ? taskOf(w.moved) : null;
  const factorsOf = (t: Task): Factor[] => (learned?.id === "blocked" && t.id === w.moved ? [{ label: "Someone is waiting on it", tone: "warning" }, ...t.factors.slice(1)] : t.factors);

  return (
    <Card data-pattern="priority-ranking" aria-labelledby={`${uid}-t`} className="gap-4">
      <CardHeader>
        <CardTitle id={`${uid}-t`}>What I&apos;ll do next</CardTitle>
        <CardDescription>Triage agent · INC-2231 follow-ups · highest first</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {w.phase === "arrived" && (
          <Item variant="outline" size="sm" className="border-warning/50 px-3">
            <ItemContent className="gap-1">
              <p className="flex items-center gap-1.5 text-sm font-medium leading-5"><Sparkle aria-hidden className="size-3.5 text-warning" />New: {ARRIVAL.title}</p>
              <p className="text-sm leading-5 text-muted-foreground">I put it at #2: customers are affected now. That moved &ldquo;Rotate the expiring API key&rdquo; to #3; it&apos;s still due in 2 days.</p>
            </ItemContent>
            <ItemActions className="flex-wrap">
              <Button type="button" size="xs" variant="outline" data-action="keep" onClick={onKeepArrival}>Keep it there</Button>
              <Button type="button" size="xs" variant="ghost" onClick={onArrivalLast}>Put it last</Button>
            </ItemActions>
          </Item>
        )}

        <ol ref={list} aria-label="Pending tasks, highest priority first" className="flex flex-col gap-2">
          {w.order.map((id, i) => {
            const t = taskOf(id);
            const isNew = w.phase === "arrived" && id === ARRIVAL.id;
            const pushed = w.phase === "arrived" && id === "key";
            return (
              <li key={id} data-task={id} className={cn("flex items-start gap-3 rounded-lg border p-3", i === 0 && "bg-muted/50", isNew && "border-warning/50")}>
                <span aria-hidden className="w-4 pt-0.5 text-sm font-medium tabular-nums leading-5 text-muted-foreground">{i + 1}</span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-medium leading-5">
                    <span>{t.title}</span>
                    {i === 0 && <Badge variant="secondary">Working on it</Badge>}
                    {isNew && <Badge variant="warning">New</Badge>}
                    {pushed && <Badge variant="outline">Moved down 1</Badge>}
                    {w.moved === id && w.phase !== "ranked" && w.phase !== "arrived" && <Badge variant="outline">Moved by you</Badge>}
                  </p>
                  <p className="text-xs leading-4 text-muted-foreground">{t.reason}</p>
                  <ul aria-label="Why it's here" className="flex flex-wrap gap-1">
                    {factorsOf(t).map((f) => <li key={f.label}><Badge variant={f.tone ?? "outline"} className="font-normal">{f.label}</Badge></li>)}
                  </ul>
                </div>
                <div role="group" aria-label={`Move ${t.title}`} className="flex shrink-0 gap-0.5">
                  <Button type="button" variant="ghost" size="icon-sm" data-move={`${id}-up`} aria-label={`Move ${t.title} up`} disabled={i === 0} onClick={() => move(id, "up")}><ArrowUp aria-hidden /></Button>
                  <Button type="button" variant="ghost" size="icon-sm" data-move={`${id}-down`} aria-label={`Move ${t.title} down`} disabled={i === w.order.length - 1} onClick={() => move(id, "down")}><ArrowDown aria-hidden /></Button>
                </div>
              </li>
            );
          })}
        </ol>

        {w.phase === "asking" && movedTask && (
          <div ref={ask} role="group" aria-labelledby={`${uid}-q`} className="flex flex-col gap-2 rounded-lg border border-warning/50 p-3">
            <p id={`${uid}-q`} className="text-sm font-medium leading-5">You moved &ldquo;{movedTask.title}&rdquo; {w.dir}. Why?</p>
            <p className="text-xs leading-4 text-muted-foreground">I&apos;ll use your answer the next time I rank, and show it below.</p>
            <div className="flex flex-wrap gap-2">
              {WHYS.map((o, i) => <Button key={o.id} type="button" size="sm" variant={i === 0 ? "default" : "outline"} data-why={o.id} onClick={() => onWhy(o.id)}>{o.label}</Button>)}
            </div>
          </div>
        )}

        <section aria-labelledby={`${uid}-r`} className="flex flex-col gap-1.5 border-t pt-3">
          <h3 id={`${uid}-r`} className="text-xs font-medium leading-4 text-muted-foreground">How I rank</h3>
          <ol className="flex flex-col gap-1 text-sm leading-5">
            {BASE_RULES.map((r, i) => <li key={r}><span className="tabular-nums text-muted-foreground">{i + 1}.</span> {r}</li>)}
            {learned && (
              <li data-rule className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span><span className="tabular-nums text-muted-foreground">{BASE_RULES.length + 1}.</span> {learned.rule}</span>
                <Badge variant="success">Learned from you, today</Badge>
                <Button type="button" size="xs" variant="ghost" onClick={onUndoRule}>Remove</Button>
              </li>
            )}
          </ol>
          {w.phase === "once" && <p data-once tabIndex={-1} className="text-xs leading-4 text-muted-foreground outline-none">Kept your order for now. I haven&apos;t changed how I rank.</p>}
          {learned && <p data-learned tabIndex={-1} className="text-xs leading-4 text-muted-foreground outline-none">New rule added from your move. It applies from the next ranking.</p>}
        </section>
      </CardContent>
    </Card>
  );
}
