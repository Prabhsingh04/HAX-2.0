"use client";
import { useId } from "react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

// Deferred Detail (shadcn/ui): which decisions stay open in each phase, why they have to wait, and
// what evidence lets the next phase begin. One phase is shown at a time; the phase list shows where
// the program is, and the owner at the end is who carries it forward.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/deferred-detail/0-*): phase
// switch, "Phase 1 · Evaluation" heading, status, description, the open-decision bar, Why it waited,
// Evidence, Gate / next step, Phase owner and the numbered phase list.

export type DeferredPhase = {
  id: string;
  /** Short name, e.g. "Evaluation". */
  name: string;
  /** e.g. "Vendor selected; capacity stays open". */
  heading: string;
  status: string;
  tone: "warning" | "success" | "muted";
  summary: string;
  /** The decision and how settled it is, 0 to 100. */
  decision: string;
  progress: number;
  why: string;
  evidence: string;
  gate: string;
  owner: string;
  /** Under the phase in the list, e.g. "Capacity held". */
  note: string;
};

export type DeferredDetailProps = {
  phases: DeferredPhase[];
  current: string;
  onCurrentChange: (id: string) => void;
  className?: string;
};

const TONE = { warning: "border-transparent bg-warning-soft text-warning", success: "border-transparent bg-success-soft text-success", muted: "text-muted-foreground" } as const;

export function DeferredDetail({ phases, current, onCurrentChange, className }: DeferredDetailProps) {
  const id = useId();
  const index = Math.max(0, phases.findIndex((p) => p.id === current));
  const p = phases[index];

  return (
    <section data-pattern="deferred-detail" aria-label="Deferred decision by phase" className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div role="group" aria-label="Migration phase" className="flex flex-wrap gap-1.5">
        {phases.map((x) => (
          <Toggle key={x.id} type="button" size="sm" variant="outline" pressed={x.id === current} onPressedChange={() => onCurrentChange(x.id)}>{x.name}</Toggle>
        ))}
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-xs leading-4 text-muted-foreground">Phase {index + 1} · {p.name}</p>
          <h3 id={id} className="text-base font-semibold leading-6">{p.heading}</h3>
        </div>
        <Badge variant="outline" className={TONE[p.tone]}>{p.status}</Badge>
      </div>
      <p className="text-sm leading-5">{p.summary}</p>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs leading-4 text-muted-foreground">{p.decision}</span>
        <Progress value={p.progress} aria-label={p.decision} />
      </div>

      <dl className="grid gap-3 sm:grid-cols-3">
        {[["Why it waited", p.why], ["Evidence", p.evidence], ["Gate / next step", p.gate]].map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5">
            <dt className="text-xs font-medium leading-4 text-muted-foreground">{k}</dt>
            <dd className="text-sm leading-5">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs leading-4 text-muted-foreground">Phase owner · {p.owner}</p>

      <ol aria-label="Migration phases" className="grid grid-cols-3 gap-2 border-t pt-3">
        {phases.map((x, i) => (
          <li key={x.id} aria-current={x.id === current ? "step" : undefined} className={cn("flex flex-col gap-0.5 text-xs leading-4", x.id === current ? "text-foreground" : "text-muted-foreground")}>
            <span>{i + 1}</span>
            <span className={cn("text-sm leading-5", x.id === current && "font-medium")}>{x.name}</span>
            <span>{x.note}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
