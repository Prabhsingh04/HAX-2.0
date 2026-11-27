"use client";
import { useEffect, useId, useRef } from "react";
import { Check, Pause, Play, Redo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Stream of Thought (shadcn/ui): the agent's work as it unfolds, so a person can follow it,
// interrupt it or redirect it before a conclusion. Earlier steps stay visible, the step in
// progress shows a spinner, and Interrupt, Redirect and Resume are always within reach.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/stream-of-thought/0-*): the
// opening "Here is what I'm doing, or did" and the follow, interrupt and redirect responses.

export type StreamPhase = "streaming" | "paused" | "redirecting" | "redirected" | "complete";

export type StreamOfThoughtProps = {
  /** The opening line, e.g. "Here is what I'm doing". */
  title: string;
  /** Steps revealed so far, in order. */
  steps: string[];
  /** The step being reasoned now, while streaming. */
  current?: string;
  phase: StreamPhase;
  onPhaseChange: (phase: StreamPhase) => void;
  /** The redirect, sent to the agent. */
  redirect: string;
  onRedirectChange: (text: string) => void;
  status: string;
  className?: string;
};

export function StreamOfThought({ title, steps, current, phase, onPhaseChange, redirect, onRedirectChange, status, className }: StreamOfThoughtProps) {
  const noteId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const was = useRef(phase);
  const live = phase === "streaming" || phase === "paused" || phase === "redirecting";

  // return focus to Redirect when its panel closes
  useEffect(() => {
    if (was.current === "redirecting" && phase !== "redirecting") trigger.current?.focus();
    was.current = phase;
  }, [phase]);

  return (
    <article data-pattern="stream-of-thought" aria-label={title} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <h3 className="text-sm font-semibold leading-5">{title}</h3>
      <ol aria-label="Steps so far" className="flex flex-col gap-2">
        {steps.map((s) => (
          <li key={s} className="flex items-start gap-2 text-sm leading-5">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>{s}</span>
          </li>
        ))}
        {phase === "streaming" && current && (
          <li className="flex items-start gap-2 text-sm leading-5">
            <Spinner aria-label="In progress" className="mt-0.5 shrink-0 text-muted-foreground" />
            <span className="text-muted-foreground">{current}</span>
          </li>
        )}
        {phase === "paused" && current && (
          <li className="flex items-start gap-2 text-sm leading-5">
            <Pause aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span className="text-muted-foreground">{current}</span>
          </li>
        )}
      </ol>

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "complete" ? "text-success" : "text-muted-foreground")}>{status}</p>

      {phase === "redirecting" && (
        <div className="flex flex-col gap-2">
          <label htmlFor={noteId} className="text-xs font-medium leading-4 text-muted-foreground">Where should I go instead?</label>
          <Textarea id={noteId} value={redirect} onChange={(e) => onRedirectChange(e.target.value)} placeholder="Skip the release check and start from the retry queue." />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => onPhaseChange("paused")}>Cancel</Button>
            <Button type="button" size="sm" disabled={!redirect.trim()} onClick={() => onPhaseChange("redirected")}>Send redirect</Button>
          </div>
        </div>
      )}

      {live && (
        <div role="group" aria-label="Follow, interrupt or redirect" className="flex flex-wrap gap-2">
          {phase === "streaming" ? (
            <Button type="button" size="sm" variant="outline" onClick={() => onPhaseChange("paused")}><Pause aria-hidden />Interrupt</Button>
          ) : (
            <Button type="button" size="sm" onClick={() => onPhaseChange("streaming")}><Play aria-hidden />Resume</Button>
          )}
          <Button ref={trigger} type="button" size="sm" variant="outline" aria-expanded={phase === "redirecting"} onClick={() => onPhaseChange("redirecting")}><Redo2 aria-hidden />Redirect</Button>
        </div>
      )}
    </article>
  );
}
