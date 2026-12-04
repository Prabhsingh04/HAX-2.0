"use client";
import { Bot, Lock, Sparkle, type LucideIcon } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Item } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { KIND, type Kind, type RunLine, type WStep } from "@/components/hax/v7/certainty-boundary/model";

// Certainty Boundary (shadcn/ui): every step of an agent's work marked by how it runs, the line
// Claude Code and Codex draw (research on the HAX Components board, 1 Dec). Always runs: the tool
// enforces it (a hook, a permission rule, a sandbox rule). Agent decides: the model follows an
// instruction file or its own judgment, with no guarantee. Generated: what the model writes, which
// varies and is reviewed. The same marks split the run, and a must-happen instruction can be moved
// across the line into a rule ("write it as a hook instead").

const ICON: Record<Kind, LucideIcon> = { rule: Lock, agent: Bot, generated: Sparkle };
const TONE: Record<Kind, string> = { rule: "text-foreground", agent: "text-muted-foreground", generated: "text-warning" };

export function KindMark({ kind, className }: { kind: Kind; className?: string }) {
  const I = ICON[kind];
  return (
    <Badge variant={kind === "generated" ? "warning" : "outline"} className={cn("self-start", className)}>
      <I aria-hidden className={TONE[kind]} />
      {KIND[kind].label}
    </Badge>
  );
}

export function Legend() {
  return (
    <ul aria-label="How a step runs" className="flex flex-col gap-1.5">
      {(Object.keys(KIND) as Kind[]).map((k) => (
        <li key={k} className="flex flex-wrap items-baseline gap-2 text-xs leading-4"><KindMark kind={k} /><span className="text-muted-foreground">{KIND[k].guarantee}</span></li>
      ))}
    </ul>
  );
}

const n = (c: number, one: string, many: string) => `${c} ${c === 1 ? one : many}`;

// the run, each line marked by what produced it, and what to review at the end
export function RunLines({ lines, reviewLabel = "Review before you merge" }: { lines: RunLine[]; reviewLabel?: string }) {
  const review = lines.filter((l) => l.kind === "generated");
  const count = (k: Kind) => lines.filter((l) => l.kind === k).length;
  return (
    <div data-pattern="certainty-boundary" className="flex flex-col gap-3">
      <ol aria-label="What happened" className="flex flex-col gap-1.5">
        {lines.map((l) => (
          <li key={l.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-5">
            <KindMark kind={l.kind} />
            <span className="min-w-0">{l.text}{l.detail && <span className="text-muted-foreground"> · {l.detail}</span>}</span>
          </li>
        ))}
      </ol>
      <Card size="sm"><CardContent className="flex flex-col gap-1.5">
        <p className="text-xs font-medium leading-4 text-muted-foreground">In this run</p>
        <p className="text-sm leading-5">{n(count("rule"), "step was", "steps were")} enforced by rules, {count("agent")} {count("agent") === 1 ? "was" : "were"} the agent&apos;s choice, and {count("generated")} {count("generated") === 1 ? "was" : "were"} generated.</p>
        <p className="text-sm leading-5"><span className="font-medium">{reviewLabel}:</span> {review.map((l) => l.text.replace(/^(Edited|Wrote) /, "")).join(" and ")}.</p>
      </CardContent></Card>
    </div>
  );
}

export type WorkflowProps = {
  steps: WStep[];
  selected: string;
  onSelect: (id: string) => void;
  /** Turn an instruction into a rule, for the step that offers it. */
  onMakeRule?: (id: string) => void;
  /** Its button: "Make it a hook", "Make it a workflow rule". */
  makeRuleLabel?: string;
  canMakeRule: (s: WStep) => boolean;
};

export function Workflow({ steps, selected, onSelect, onMakeRule, makeRuleLabel = "Make it a hook", canMakeRule }: WorkflowProps) {
  const s = steps.find((x) => x.id === selected) ?? steps[0];
  return (
    <div data-pattern="certainty-boundary" className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ol aria-label="Steps" className="flex flex-col gap-1">
        {steps.map((x, i) => (
          <li key={x.id}>
            <Item asChild size="sm" variant={x.id === s.id ? "muted" : "default"}><button type="button" aria-pressed={x.id === s.id} onClick={() => onSelect(x.id)} className="w-full flex-col items-start gap-1 text-left hover:bg-muted">
              <span className="text-sm leading-5"><span className="mr-1.5 text-xs tabular-nums text-muted-foreground">{i + 1}</span>{x.name}</span>
              <KindMark kind={x.kind} />
            </button></Item>
          </li>
        ))}
      </ol>
      <Card size="sm" role="region" aria-label={`Step: ${s.name}`} tabIndex={-1} className="gap-3 px-3">
        <p className="text-sm font-medium leading-5">{s.name}</p>
        <KindMark kind={s.kind} />
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium leading-4 text-muted-foreground">Set in</p>
          <p className="text-sm leading-5">{s.source}</p>
          <code className="block overflow-x-auto whitespace-pre-wrap break-words rounded bg-muted px-2 py-1.5 font-mono text-xs leading-4">{s.snippet}</code>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium leading-4 text-muted-foreground">Guaranteed?</p>
          <p className="text-sm leading-5">{KIND[s.kind].guarantee}</p>
        </div>
        {s.review && (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium leading-4 text-muted-foreground">Review</p>
            <p className="text-sm leading-5">{s.review}</p>
          </div>
        )}
        {onMakeRule && canMakeRule(s) && (
          <div className="flex flex-col gap-2 border-t pt-3">
            <p className="text-xs leading-4 text-muted-foreground">This has to happen every time, but only an instruction asks for it.</p>
            <Button type="button" size="sm" className="w-fit" onClick={() => onMakeRule(s.id)}>{makeRuleLabel}</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
