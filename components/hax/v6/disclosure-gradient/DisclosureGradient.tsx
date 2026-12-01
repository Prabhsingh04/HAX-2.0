"use client";
import { useId, type ReactNode } from "react";
import { ChevronDown } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Disclosure Gradient (shadcn/ui): the agent leads with the outcome and keeps the rest one click
// away: the reasoning, the agent handoffs and the full trace. One layer is open at a time, so the
// result stays in view and the depth is the person's choice.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/disclosure-gradient/0-*): the
// outcome title and sentence, then three disclosure buttons ("Show reasoning", "Show agent
// handoffs", "Open full trace") with their panel below.

export type DisclosureLayer = { id: string; label: string; hideLabel: string; content: ReactNode };

export type DisclosureGradientProps = {
  title: string;
  summary: string;
  layers: DisclosureLayer[];
  /** The open layer, if any. */
  open: string | null;
  onOpenChange: (id: string | null) => void;
  className?: string;
};

export function DisclosureGradient({ title, summary, layers, open, onOpenChange, className }: DisclosureGradientProps) {
  const uid = useId();
  const current = layers.find((l) => l.id === open);
  return (
    <div data-pattern="disclosure-gradient" className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold leading-6">{title}</h3>
        <p className="text-sm leading-5 text-muted-foreground">{summary}</p>
      </div>
      <div role="group" aria-label="More detail" className="flex flex-wrap gap-2">
        {layers.map((l) => (
          <Button key={l.id} type="button" size="sm" variant="outline" id={`${uid}-${l.id}`} aria-expanded={open === l.id} aria-controls={`${uid}-panel`} onClick={() => onOpenChange(open === l.id ? null : l.id)}>
            {open === l.id ? l.hideLabel : l.label}
            <ChevronDown aria-hidden className={cn("transition-transform", open === l.id && "rotate-180")} />
          </Button>
        ))}
      </div>
      <div id={`${uid}-panel`} role="region" aria-live="polite" aria-labelledby={current ? `${uid}-${current.id}` : undefined} hidden={!current} className="rounded-lg border bg-muted p-3 text-sm leading-5">
        {current?.content}
      </div>
    </div>
  );
}
