"use client";
import { Fragment, useId, type ReactNode } from "react";
import { ArrowRight, Check, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Pre-Action Handshake (shadcn/ui): the agent holds an action and asks for a decision first. It
// shows what it observed, how it read it and what it proposes, the impact, and the operator's four
// answers: authorize, correct, decline or defer. With a choice of actions, a radio list sits above
// the impact and choosing one alone never authorizes it.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/pre-action-handshake/0-*):
// eyebrow, title, the Observed → Interpreted → Proposed flow, impact, status line and the buttons.

export type HandshakeStep = { label: string; text: ReactNode };
export type HandshakeOption = { value: string; title: string; impact: string };
export type HandshakeDecision = "pending" | "correcting" | "corrected" | "authorized" | "declined" | "deferred";

export type PreActionHandshakeProps = {
  /** What the agent is waiting for, e.g. "Action held for your decision". */
  eyebrow?: string;
  title: string;
  /** Observed, Interpreted and Proposed, in order. */
  flow: HandshakeStep[];
  impact: ReactNode;
  /** A choice of actions; without it, the proposed action is the one to authorize. */
  options?: HandshakeOption[];
  selected?: string | null;
  onSelect?: (value: string) => void;
  authorizeLabel: string;
  decision: HandshakeDecision;
  onDecision: (decision: HandshakeDecision) => void;
  /** The status line for the current decision. */
  status: ReactNode;
  correction?: string;
  onCorrectionChange?: (text: string) => void;
  className?: string;
};

export function PreActionHandshake({ eyebrow = "Action held for your decision", title, flow, impact, options, selected = null, onSelect, authorizeLabel, decision, onDecision, status, correction = "", onCorrectionChange, className }: PreActionHandshakeProps) {
  const titleId = useId();
  const legendId = useId();
  const noteId = useId();
  const open = decision === "pending" || decision === "correcting";

  return (
    <article data-pattern="pre-action-handshake" aria-labelledby={titleId} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-1.5 text-xs font-medium leading-4 text-warning"><ShieldAlert aria-hidden className="size-3.5" />{eyebrow}</p>
        <h3 id={titleId} className="text-base font-semibold leading-6">{title}</h3>
      </div>

      <div role="list" aria-label="Observation to action proposal" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)_16px_minmax(0,1fr)] sm:gap-x-3">
        {flow.map((s, i) => (
          <Fragment key={s.label}>
            {i > 0 && <ArrowRight aria-hidden className="mt-0.5 hidden size-4 text-muted-foreground sm:block" />}
            <div role="listitem" className="flex flex-col gap-1">
              <span className="text-xs font-medium leading-4 text-muted-foreground">{s.label}</span>
              <p className="text-sm leading-5">{s.text}</p>
            </div>
          </Fragment>
        ))}
      </div>

      {options && (
        <div role="group" aria-labelledby={legendId} className="flex flex-col gap-2">
          <span id={legendId} className="text-xs font-medium leading-4 text-muted-foreground">Available actions</span>
          <RadioGroup value={selected ?? ""} onValueChange={onSelect} disabled={!open} className="gap-2">
            {options.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 has-[[data-state=checked]]:border-foreground has-[:disabled]:cursor-default">
                <RadioGroupItem value={o.value} className="mt-0.5" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-medium leading-5">{o.title}</span>
                  <span className="text-xs leading-4 text-muted-foreground">{o.impact}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>
      )}

      <p className="text-sm leading-5"><span className="font-medium">Impact</span> <span className="text-muted-foreground">{impact}</span></p>

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", decision === "authorized" ? "text-success" : decision === "declined" ? "text-destructive" : "text-muted-foreground")}>
        {decision === "authorized" && <Check aria-hidden className="size-3.5" />}
        {status}
      </p>

      {decision === "correcting" && (
        <div className="flex flex-col gap-2">
          <label htmlFor={noteId} className="text-xs font-medium leading-4 text-muted-foreground">What should change?</label>
          <Textarea id={noteId} value={correction} onChange={(e) => onCorrectionChange?.(e.target.value)} placeholder="Roll back only the payment step, not the whole release." />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => onDecision("pending")}>Cancel</Button>
            <Button type="button" size="sm" disabled={!correction.trim()} onClick={() => onDecision("corrected")}>Send correction</Button>
          </div>
        </div>
      )}

      {decision === "pending" && (
        <div role="group" aria-label="Operator response" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" disabled={!!options && !selected} onClick={() => onDecision("authorized")}><Check aria-hidden />{authorizeLabel}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onDecision("correcting")}>Correct</Button>
          <Button type="button" size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => onDecision("declined")}>Decline</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onDecision("deferred")}>Defer</Button>
        </div>
      )}
    </article>
  );
}
