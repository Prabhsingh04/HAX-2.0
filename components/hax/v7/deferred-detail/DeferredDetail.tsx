"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CircleCheck, CircleDashed, Clock, Hand } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/hax/v7/vendor/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Item } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import type { Decision, DecisionState, Step } from "@/components/hax/v7/deferred-detail/model";

// Deferred Detail (shadcn/ui): the decisions in an agent's plan, split the way agent tools split
// them (research on the HAX Components board, 1 Dec): decided now with the reason, deferred until a
// step produces the evidence (with what the agent assumes meanwhile), and the person's call, asked
// as a multiple-choice question when the work reaches it, recommended option first (Claude's
// AskUserQuestion). Unanswered, it becomes a stated assumption that the agent asks about again.
// A settled decision shows the evidence that settled it.

const STATE: Record<DecisionState, { label: string; icon: typeof Clock; tone: string; badge: "success" | "warning" | "secondary" }> = {
  decided: { label: "Decided", icon: CircleCheck, tone: "text-success", badge: "success" },
  deferred: { label: "Waiting on evidence", icon: Clock, tone: "text-muted-foreground", badge: "secondary" },
  yours: { label: "Your call", icon: Hand, tone: "text-warning", badge: "warning" },
  assumed: { label: "Assumed for now", icon: CircleDashed, tone: "text-muted-foreground", badge: "secondary" },
};

export function DecisionRow({ d, session, children }: { d: Decision; session?: string; children?: ReactNode }) {
  const s = STATE[d.state];
  const I = s.icon;
  return (
    <li data-row={d.id} tabIndex={-1} className="flex gap-3 py-3 outline-none">
      <I aria-hidden className={cn("mt-0.5 size-4 shrink-0", s.tone)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span className="text-sm font-medium leading-5">{d.title}</span>
          <Badge variant={s.badge}>
            {s.label}{d.state === "decided" && d.by ? ` by ${d.by === "you" ? "you" : "the agent"}` : ""}
          </Badge>
        </p>
        {session && <p className="text-xs leading-4 text-muted-foreground">{session}</p>}
        <p className={cn("text-sm leading-5", d.state !== "decided" && "text-muted-foreground")}>{d.value}</p>
        <p className="text-xs leading-4 text-muted-foreground">{d.why}</p>
        {d.evidence && <Badge variant="secondary" className="h-auto whitespace-normal font-normal">{d.evidence}</Badge>}
        {d.unlock && <p className="text-xs leading-4"><span className="text-muted-foreground">Settled by: </span>{d.unlock}</p>}
        {children}
      </div>
    </li>
  );
}

export function DecisionList({ decisions, label = "Decisions", className }: { decisions: (Decision & { session?: string })[]; label?: string; className?: string }) {
  return (
    <ul data-pattern="deferred-detail" aria-label={label} className={cn("flex flex-col divide-y", className)}>
      {decisions.map((d) => <DecisionRow key={d.id} d={d} session={d.session} />)}
    </ul>
  );
}

export function PlanSteps({ steps, className }: { steps: Step[]; className?: string }) {
  return (
    <ol aria-label="Steps" className={cn("flex flex-col gap-1.5", className)}>
      {steps.map((s, i) => (
        <li key={s.id} className="flex items-start gap-2 text-sm leading-5">
          <span className="flex size-5 shrink-0 items-center justify-center">
            {s.status === "done" ? <CircleCheck aria-hidden className="size-4 text-success" /> : s.status === "running" ? <Spinner aria-hidden role="presentation" className="size-4" /> : <span aria-hidden className="text-xs tabular-nums text-muted-foreground">{i + 1}</span>}
          </span>
          <span className="min-w-0">
            <span className={cn(s.status === "todo" && "text-muted-foreground")}>{s.text}</span>
            <span className="sr-only">{s.status === "done" ? ", done" : s.status === "running" ? ", running" : ""}</span>
            {s.status === "done" && s.result && <span className="text-muted-foreground"> · {s.result}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

export type QuestionProps = {
  text: string;
  options: { label: string; note: string; recommended?: boolean }[];
  onAnswer: (choice: string) => void;
  onLater: () => void;
  /** Focus the first option when it appears. */
  autoFocus?: boolean;
};

// the person's call, asked when the work reaches it
export function Question({ text, options, onAnswer, onLater, autoFocus }: QuestionProps) {
  const [choice, setChoice] = useState(options[0].label);
  const [other, setOther] = useState("");
  const titleId = useId();
  const otherId = useId();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (autoFocus) (ref.current?.querySelector('[role="radio"][data-state="checked"]') as HTMLElement | null)?.focus(); }, [autoFocus]);
  const answer = choice === "other" ? other.trim() : choice;
  return (
    <Card asChild size="sm" className="gap-3 px-3"><form ref={ref} aria-labelledby={titleId} onSubmit={(e) => { e.preventDefault(); if (answer) onAnswer(answer); }}>
      <p id={titleId} className="text-sm font-medium leading-5">{text}</p>
      <RadioGroup value={choice} onValueChange={setChoice} aria-labelledby={titleId} className="gap-1">
        {options.map((o) => (
          <Item key={o.label} asChild size="xs" className="cursor-pointer flex-nowrap items-start gap-2.5 px-2 py-1.5 hover:bg-muted has-[[data-state=checked]]:bg-muted"><label>
            <RadioGroupItem value={o.label} className="mt-0.5 border-muted-foreground" />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm leading-5">{o.label}{o.recommended && <span className="text-muted-foreground"> (Recommended)</span>}</span>
              <span className="text-xs leading-4 text-muted-foreground">{o.note}</span>
            </span>
          </label></Item>
        ))}
        <Item asChild size="xs" className="flex-nowrap gap-2.5 px-2 py-1.5 hover:bg-muted has-[[data-state=checked]]:bg-muted"><label>
          <RadioGroupItem value="other" aria-label="Something else" className="border-muted-foreground" />
          <Input id={otherId} aria-label="Your own answer" placeholder="Something else…" value={other} onFocus={() => setChoice("other")} onChange={(e) => { setOther(e.target.value); setChoice("other"); }} className="h-8 text-sm" />
        </label></Item>
      </RadioGroup>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onLater}>Decide later</Button>
        <Button type="submit" size="sm" disabled={!answer}>Answer</Button>
      </div>
    </form></Card>
  );
}
