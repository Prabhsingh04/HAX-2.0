"use client";
import { Fragment, useId, type ReactNode } from "react";
import { Check, ChevronDown, Lightbulb } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Inline Rationale (shadcn/ui): one line under an output or a state change that opens to the
// short reason behind it, two or three labelled lines, and confidence when the agent reports one.
// The reader can acknowledge it or open the fuller trace.
// Grounded in how products show "why" beside a result (27 Nov research): Claude Code's Explanatory
// "Insight" (two or three short points next to the work) and ElevenLabs' written rationale on each
// evaluation result. Neither shows a confidence number by default, so it appears only when given.

export type RationaleLine = { label: string; value: ReactNode };

export type InlineRationaleProps = {
  /** The question it answers, as one line: "Why restart payments-svc". */
  title: string;
  /** The reason, one or two short sentences. */
  reason: ReactNode;
  /** Two or three labelled lines. */
  lines?: RationaleLine[];
  /** Only when the agent reports one. */
  confidence?: { value: number; level: "low" | "medium" | "high" };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Who acknowledged it, and when. */
  acknowledged?: { by: string; at: string } | null;
  onAcknowledge?: () => void;
  /** Opens the fuller trace. Without it, the rationale says that no trace was kept. */
  onOpenTrace?: () => void;
  className?: string;
};

export function InlineRationale({ title, reason, lines = [], confidence, open, onOpenChange, acknowledged, onAcknowledge, onOpenTrace, className }: InlineRationaleProps) {
  const panel = useId();
  return (
    <div data-pattern="inline-rationale" className={cn("flex flex-col items-start", className)}>
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => onOpenChange(!open)} className="-mx-1 flex max-w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-sm leading-5 text-muted-foreground hover:text-foreground">
        <Lightbulb aria-hidden className="size-4 shrink-0" />
        <span className="truncate font-medium">{title}</span>
        {acknowledged && !open && <span className="flex shrink-0 items-center gap-1 text-xs leading-4"><Check aria-hidden className="size-3.5" />Acknowledged</span>}
        <ChevronDown aria-hidden className={cn("size-4 shrink-0 motion-safe:transition-transform", open && "rotate-180")} />
      </button>
      <div id={panel} hidden={!open} className="mt-2 w-full border-l-2 pl-3">
        {open && (
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-5">{reason}</p>
            {(lines.length > 0 || confidence) && (
              <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm leading-5">
                {lines.map((l) => (
                  <Fragment key={l.label}>
                    <dt className="text-muted-foreground">{l.label}</dt>
                    <dd className="truncate">{l.value}</dd>
                  </Fragment>
                ))}
                {confidence && (
                  <>
                    <dt className="text-muted-foreground">Confidence</dt>
                    <dd className="truncate">{confidence.value}%, {confidence.level}</dd>
                  </>
                )}
              </dl>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {acknowledged ? (
                <p className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Check aria-hidden className="size-3.5" />Acknowledged by {acknowledged.by} · {acknowledged.at}</p>
              ) : (
                onAcknowledge && <Button type="button" size="sm" variant="outline" onClick={onAcknowledge}>Acknowledge</Button>
              )}
              {onOpenTrace ? (
                <Button type="button" size="sm" variant="ghost" onClick={onOpenTrace}>See the trace</Button>
              ) : (
                <p className="text-xs leading-4 text-muted-foreground">No trace was kept for this step.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
