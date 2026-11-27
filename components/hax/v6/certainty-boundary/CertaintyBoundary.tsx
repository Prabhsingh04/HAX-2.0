"use client";
import { useId } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Certainty Boundary (shadcn/ui): which steps of a workflow follow fixed rules and which rely on the
// agent's judgment or generated content, in the order they run. Selecting a step shows its input,
// its output and where a person reviews it.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/certainty-boundary/0-*): the
// workflow settings heading, the three numbered steps with a method badge each, and the selected
// step's Input, Output and Review point.

export type StepMethod = "Fixed API call" | "Agent-selected" | "Generated content";
export type WorkflowStep = { id: string; name: string; method: StepMethod; explain: string; input: string; output: string; review: string };

export type CertaintyBoundaryProps = {
  /** e.g. "Workflow settings". */
  eyebrow: string;
  title: string;
  subtitle: string;
  /** A status for the whole path, e.g. "Review pending". */
  status: string;
  steps: WorkflowStep[];
  selected: string;
  onSelect: (id: string) => void;
  className?: string;
};

const TONE: Record<StepMethod, string> = { "Fixed API call": "border-transparent bg-success-soft text-success", "Agent-selected": "border-transparent bg-warning-soft text-warning", "Generated content": "border-transparent bg-warning-soft text-warning" };

export function CertaintyBoundary({ eyebrow, title, subtitle, status, steps, selected, onSelect, className }: CertaintyBoundaryProps) {
  const id = useId();
  const sel = steps.find((s) => s.id === selected) ?? steps[0];
  return (
    <section data-pattern="certainty-boundary" aria-labelledby={id} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-xs leading-4 text-muted-foreground">{eyebrow}</p>
          <h3 id={id} className="text-base font-semibold leading-6">{title}</h3>
          <p className="text-xs leading-4 text-muted-foreground">{subtitle}</p>
        </div>
        <Badge variant="outline" className="text-muted-foreground">{status}</Badge>
      </div>

      <ol aria-label="Workflow steps" className="flex flex-col gap-2">
        {steps.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={s.id === sel.id}
              onClick={() => onSelect(s.id)}
              className="flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-foreground"
            >
              <span className="w-5 text-xs leading-4 text-muted-foreground">{s.id}</span>
              <span className="min-w-0 flex-1 text-sm font-medium leading-5">{s.name}</span>
              <Badge variant="outline" className={TONE[s.method]}>{s.method}</Badge>
            </button>
          </li>
        ))}
      </ol>

      <div role="status" aria-live="polite" className="flex flex-col gap-2 rounded-lg bg-muted p-3">
        <p className="text-sm leading-5"><span className="font-medium">Step {sel.id} · {sel.name}.</span> <span className="text-muted-foreground">{sel.explain}</span></p>
        <dl className="grid gap-2 sm:grid-cols-3">
          {[["Input", sel.input], ["Output", sel.output], ["Review point", sel.review]].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <dt className="text-xs font-medium leading-4 text-muted-foreground">{k}</dt>
              <dd className="text-sm leading-5">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
