"use client";
import { useEffect, useId, useRef } from "react";
import { Check, SendHorizontal } from "@/components/hax/v7/ds/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Suggestion } from "@/components/ui/suggestion";
import { cn } from "@/lib/utils";

// Follow-up (shadcn/ui): when a request is ambiguous the agent asks one focused question instead of
// guessing, with a few ready answers, a free answer and a way to skip. An answer is used as given;
// a skip proceeds with a stated assumption.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/follow-up/0-*): the question,
// why the agent is asking, and the two responses, answer and skip.

export type FollowUpPhase = "asking" | "answered" | "skipped";

export type FollowUpProps = {
  /** The one question, e.g. "Which team should get the weekly update?". */
  question: string;
  /** The missing fact the agent could not infer. */
  gap: string;
  /** Ready answers. */
  options: readonly string[];
  /** The answer being written or chosen. */
  value: string;
  onValueChange: (value: string) => void;
  phase: FollowUpPhase;
  onAnswer: (answer: string) => void;
  onSkip: () => void;
  /** Reopen the question from an answered or skipped state. */
  onReopen?: () => void;
  status: string;
  className?: string;
};

export function FollowUp({ question, gap, options, value, onValueChange, phase, onAnswer, onSkip, onReopen, status, className }: FollowUpProps) {
  const titleId = useId();
  const inputId = useId();
  const legendId = useId();
  const input = useRef<HTMLInputElement>(null);
  const was = useRef(phase);
  useEffect(() => {
    if (was.current !== "asking" && phase === "asking") input.current?.focus();
    was.current = phase;
  }, [phase]);
  const asking = phase === "asking";

  return (
    <article data-pattern="follow-up" aria-labelledby={titleId} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="text-sm font-semibold leading-5">{question}</h3>
        <p className="text-xs leading-4 text-muted-foreground">{gap}</p>
      </div>

      {asking && (
        <>
          <div role="group" aria-labelledby={legendId} className="flex flex-col gap-2">
            <span id={legendId} className="text-xs font-medium leading-4 text-muted-foreground">Suggested answers</span>
            <div className="flex flex-wrap gap-2">
              {options.map((o) => (
                <Suggestion key={o} aria-pressed={value === o} className="aria-pressed:border-foreground aria-pressed:bg-accent" onClick={() => onValueChange(value === o ? "" : o)}>{o}</Suggestion>
              ))}
            </div>
          </div>
          <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (value.trim()) onAnswer(value.trim()); }}>
            <label htmlFor={inputId} className="text-xs font-medium leading-4 text-muted-foreground">Your answer</label>
            <div className="flex gap-2">
              <Input ref={input} id={inputId} value={value} onChange={(e) => onValueChange(e.target.value)} placeholder="Type an answer" />
              <Button type="submit" size="icon" aria-label="Send answer" disabled={!value.trim()}><SendHorizontal aria-hidden /></Button>
            </div>
          </form>
        </>
      )}

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "answered" ? "text-success" : "text-muted-foreground")}>
        {phase === "answered" && <Check aria-hidden className="size-3.5" />}
        {status}
      </p>

      <div role="group" aria-label="Your response" className="flex flex-wrap gap-2">
        {asking ? (
          <Button type="button" size="sm" variant="outline" onClick={onSkip}>Skip</Button>
        ) : (
          onReopen && <Button type="button" size="sm" variant="outline" onClick={onReopen}>Change answer</Button>
        )}
      </div>
    </article>
  );
}
