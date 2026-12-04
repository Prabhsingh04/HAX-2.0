"use client";
import { useId, type ReactNode } from "react";
import { ChevronRight, ThumbsDown, ThumbsUp } from "@/components/hax/v7/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Reason } from "@/components/hax/v7/rationale/model";

// Inline Rationale (shadcn/ui): one result's reason, folded beside it, the way agent tools explain
// a single result (research on the HAX Components board, 1 Dec). A line names what it explains
// ("Why this was flagged", as Claude Code Review folds it under each finding) and opens to one or
// two sentences and what the agent checked, each with its file, test or rule. No confidence score:
// Claude, Codex and ChatGPT don't show one. The person answers it in place: useful or not (ChatGPT's
// Relevant / Not relevant on a memory source), a correction or reply that goes back to the agent,
// or, for a blocked action, allowing it once. When no reasoning was recorded, it says so.

export type Feedback = "useful" | "not-useful" | null;

export type InlineRationaleProps = {
  /** The reason, or null when none was recorded. */
  reason: Reason | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Said when no reason was recorded. */
  noneText?: string;
  feedback?: Feedback;
  onFeedback?: (f: Feedback) => void;
  /** Correct the reason, or reply to it: goes back to the agent. */
  correct?: { label: string; onClick: () => void; expanded?: boolean; controls?: string };
  /** Another way to answer it, such as Allow once or Resolve, or what was done. */
  action?: ReactNode;
  /** A line above the reason, such as "Updated after your correction". */
  note?: ReactNode;
  className?: string;
};

export function InlineRationale({ reason, open, onOpenChange, noneText = "No reasoning was recorded for this.", feedback = null, onFeedback, correct, action, note, className }: InlineRationaleProps) {
  const panel = useId();
  const answers = (onFeedback || correct || action) && (
    <div className="flex flex-wrap items-center gap-1">
      {onFeedback && (
        <>
          <Button type="button" size="icon" variant="ghost" aria-label="Useful" aria-pressed={feedback === "useful"} onClick={() => onFeedback(feedback === "useful" ? null : "useful")} className="text-muted-foreground aria-[pressed=true]:bg-muted aria-[pressed=true]:text-foreground">
            <ThumbsUp aria-hidden className="size-4" />
          </Button>
          <Button type="button" size="icon" variant="ghost" aria-label="Not useful" aria-pressed={feedback === "not-useful"} onClick={() => onFeedback(feedback === "not-useful" ? null : "not-useful")} className="text-muted-foreground aria-[pressed=true]:bg-muted aria-[pressed=true]:text-foreground">
            <ThumbsDown aria-hidden className="size-4" />
          </Button>
        </>
      )}
      {correct && <Button type="button" size="sm" variant="ghost" data-reply-trigger="" aria-expanded={correct.expanded} aria-controls={correct.controls} onClick={correct.onClick}>{correct.label}</Button>}
      {action}
    </div>
  );

  if (!reason) {
    return (
      <div data-pattern="inline-rationale" className={cn("flex flex-col items-start gap-2", className)}>
        <p className="text-sm leading-5 text-muted-foreground">{noneText}</p>
        {answers}
      </div>
    );
  }

  return (
    <div data-pattern="inline-rationale" className={cn("flex flex-col items-start", className)}>
      <Button type="button" variant="ghost" size="sm" aria-expanded={open} aria-controls={panel} onClick={() => onOpenChange(!open)} className="-mx-2 h-auto min-h-7 max-w-full items-start justify-start whitespace-normal py-1 text-left text-muted-foreground">
        <ChevronRight aria-hidden className={cn("mt-0.5 size-4 shrink-0 motion-safe:transition-transform", open && "rotate-90")} />
        <span className="min-w-0">{reason.title}</span>
      </Button>
      {/* the wrapper carries `hidden` and no display class, so nothing overrides it */}
      <div id={panel} hidden={!open} className="w-full">
        {open && (
          <div className="ml-[7px] mt-1.5 flex flex-col gap-3 border-l-2 pl-4">
            {note && <p className="text-xs leading-4 text-muted-foreground">{note}</p>}
            <p className="text-sm leading-5">{reason.reason}</p>
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-medium leading-4 text-muted-foreground">{reason.checksLabel}</p>
              <ul className="flex flex-col gap-1.5">
                {reason.checks.map((c) => (
                  <li key={c.text} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm leading-5">
                    <span className="min-w-0">{c.text}</span>
                    <Badge variant="secondary" className="h-auto whitespace-normal font-mono font-normal text-muted-foreground">{c.where}</Badge>
                  </li>
                ))}
              </ul>
            </div>
            {answers}
          </div>
        )}
      </div>
    </div>
  );
}
