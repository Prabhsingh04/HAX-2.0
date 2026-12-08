"use client";
import { useId } from "react";
import { ChevronRight, Pause } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { AFTER, DECISIONS, DEPS, SOURCE, path, type Decision, type Dep } from "./model";

// Lineage View (shadcn/ui): for an agent's output, where it came from and what rests on it.
// ChatGPT deep research, Claude and Codex cite where a result came from (sources, logs, test
// output); Claude Code agent teams order tasks by what they wait on; data tools such as dbt and
// DataHub list everything downstream of a source. Agent tools point upstream only, and nothing
// follows a correction to an agent's output. Here a disputed figure shows its source and its
// recount, and every piece of work that used it, directly or through other work, with what each
// assumed. Anything that leaves the company is held while it's disputed. Once the person accepts
// the correction, the agents redo what they can and bring the person the decisions that are theirs.
// Research and spec on the HAX Components board (4 Dec).

export type Phase = "disputed" | "checking" | "waiting" | "settled";

type Status = { tone: "warning" | "secondary" | "success"; badge: string; text: string; busy?: boolean; ask?: boolean; held?: boolean };

export function depStatus(d: Dep, phase: Phase, decision: Decision | null): Status {
  const dec = DECISIONS.find((x) => x.id === decision);
  if (d.redo === "outgoing") {
    if (phase === "settled" && dec) return { tone: dec.id === "offer" ? "success" : "secondary", badge: dec.id === "offer" ? "Redrafted" : "Cancelled", text: dec.email };
    return { tone: "secondary", badge: "Held", held: true, text: phase === "disputed" ? "Held automatically: it goes to customers and rests on the disputed count." : "Held until the promotion is settled." };
  }
  if (d.redo === "person") {
    if (phase === "disputed") return { tone: "warning", badge: `Used ${SOURCE.reported}`, text: d.assumed };
    if (phase === "settled" && dec) return { tone: dec.id === "offer" ? "success" : "secondary", badge: "Decided", text: dec.result };
    return { tone: "warning", badge: "Needs you", ask: true, text: `Approved for 100 units; ${SOURCE.corrected} are saleable. Whether it still runs is your call.` };
  }
  if (phase === "disputed") return { tone: "warning", badge: `Used ${SOURCE.reported}`, text: d.assumed };
  if (phase === "checking") return { tone: "secondary", badge: "Re-checking", busy: true, text: `The ${d.agent.toLowerCase()} is redoing it with ${SOURCE.corrected}.` };
  return { tone: "success", badge: "Updated", text: AFTER[d.id as keyof typeof AFTER] };
}

export type SourceCardProps = { phase: Phase; onUse: () => void; onUndo: () => void; compact?: boolean };

/** The disputed figure: what was reported, from where, and the recount that disputes it. */
export function SourceCard({ phase, onUse, onUndo, compact }: SourceCardProps) {
  const id = useId();
  const disputed = phase === "disputed";
  return (
    <Card size="sm" data-pattern="lineage-view" aria-labelledby={`${id}-h`} className={cn("gap-3 px-3", disputed && "border-warning/50")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${id}-h`} className="text-sm font-medium leading-5">{SOURCE.item} stock count</p>
        {disputed ? <Badge variant="warning">Disputed</Badge> : <Badge variant="success">Corrected to {SOURCE.corrected}</Badge>}
      </div>
      <div className={cn("grid gap-3", !compact && "sm:grid-cols-2")}>
        <div className="flex flex-col gap-0.5">
          <p className="text-xs font-medium leading-4 text-muted-foreground">Reported · {SOURCE.agent}, {SOURCE.reportedAt}</p>
          <p className={cn("text-sm leading-5", !disputed && "text-muted-foreground line-through")}>{SOURCE.reported} available</p>
          <p className="text-xs leading-4 text-muted-foreground">From: {SOURCE.from}</p>
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="text-xs font-medium leading-4 text-muted-foreground">Recount · {SOURCE.recount.by}, {SOURCE.recount.at}</p>
          <p className="text-sm leading-5">{SOURCE.corrected} saleable</p>
          <p className="text-xs leading-4 text-muted-foreground">{SOURCE.recount.note}</p>
        </div>
      </div>
      {disputed ? (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <Button type="button" size="sm" data-action="use" onClick={onUse}>Use the recount ({SOURCE.corrected})</Button>
          <p className="text-xs leading-4 text-muted-foreground">Everything below is re-checked. What&apos;s held stays held until it is.</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <p data-corrected tabIndex={-1} className="text-xs leading-4 text-muted-foreground outline-none">Corrected by you at 10:21. The count of {SOURCE.reported} is kept as version 1.</p>
          {phase !== "settled" && <Button type="button" size="xs" variant="ghost" onClick={onUndo}>Undo</Button>}
        </div>
      )}
    </Card>
  );
}

export type DepRowProps = { d: Dep; phase: Phase; decision: Decision | null; onDecide: (d: Decision | null) => void };

/** One piece of work that used the figure: its path to it, what it assumed, and where it stands now. */
export function DepRow({ d, phase, decision, onDecide }: DepRowProps) {
  const id = useId();
  const s = depStatus(d, phase, decision);
  const changed = s.tone === "success" || s.badge === "Cancelled";
  return (
    <Card asChild size="sm" className={cn("gap-2 px-3", s.ask && "border-warning/50")}>
      <li data-dep={d.id} aria-labelledby={`${id}-t`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-xs leading-4 text-muted-foreground">{d.kind} · {d.agent}</p>
            <p id={`${id}-t`} className="text-sm font-medium leading-5">{d.title}</p>
          </div>
          <Badge variant={s.tone}>{s.busy && <Spinner aria-hidden role="presentation" className="size-3" />}{s.held && <Pause aria-hidden />}{s.badge}</Badge>
        </div>
        <ol aria-label={d.via ? "Used the count through" : "Used the count directly"} className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs leading-4 text-muted-foreground">
          {path(d).map((p, i, all) => (
            <li key={p} className="flex items-center gap-1">
              <span className={cn(i === all.length - 1 && "font-medium text-foreground")}>{p}</span>
              {i < all.length - 1 && <ChevronRight aria-hidden className="size-3" />}
            </li>
          ))}
          <li className="sr-only">{d.via ? "(through other work)" : "(directly)"}</li>
        </ol>
        {changed && <p className="text-xs leading-4 text-muted-foreground"><span className="sr-only">Was: </span><del>{d.assumed}</del></p>}
        <p data-status={d.id} tabIndex={-1} className="text-sm leading-5 outline-none">{s.text}</p>
        {s.ask && phase === "waiting" && (
          <div className="flex flex-wrap gap-2 border-t pt-2">
            {DECISIONS.map((o, i) => <Button key={o.id} type="button" size="sm" variant={i === 0 ? "default" : "outline"} data-decide={o.id} onClick={() => onDecide(o.id)}>{o.label}</Button>)}
          </div>
        )}
        {d.redo === "person" && phase === "settled" && (
          <Button type="button" size="xs" variant="ghost" className="self-start" onClick={() => onDecide(null)}>Change decision</Button>
        )}
      </li>
    </Card>
  );
}

export type DependentsProps = { phase: Phase; decision: Decision | null; onDecide: (d: Decision | null) => void };

export function Dependents({ phase, decision, onDecide }: DependentsProps) {
  const direct = DEPS.filter((d) => !d.via).length;
  const counts = DEPS.map((d) => depStatus(d, phase, decision));
  const ask = counts.filter((c) => c.ask).length;
  const held = counts.filter((c) => c.held).length;
  const done = counts.filter((c) => !c.ask && !c.held && !c.busy).length;
  const summary = phase === "disputed"
    ? `${DEPS.length} items used this count · ${direct} directly, ${DEPS.length - direct} through other work`
    : phase === "checking" ? "Re-checking each item with the corrected count…"
    : done === DEPS.length ? `All ${DEPS.length} items are settled with ${SOURCE.corrected}.`
    : [`${done} settled`, ask && `${ask} need${ask === 1 ? "s" : ""} you`, held && `${held} held`].filter(Boolean).join(" · ");
  return (
    <section data-pattern="lineage-view" aria-label="What used this count" className="flex flex-col gap-2">
      <h3 className="text-xs font-medium leading-4 text-muted-foreground">What used this count</h3>
      <p className="text-sm leading-5">{summary}</p>
      <ul className="flex flex-col gap-2">
        {DEPS.map((d) => <DepRow key={d.id} d={d} phase={phase} decision={decision} onDecide={onDecide} />)}
      </ul>
    </section>
  );
}
