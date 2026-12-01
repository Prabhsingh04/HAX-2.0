"use client";
import { useId } from "react";
import { Check } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Shared Cognitive State (shadcn/ui): what people and agents across teams currently hold in common,
// kept in one place: the goal, the assumptions being made, the conflicts between teams and the
// open questions. Each item names its owner; an assumption can be confirmed, a conflict settled
// and a question answered, and the item then shows how it ended. The draft for this pattern
// (public/hax/v6/patterns/authored/shared-cognitive-state/0-*) is only an opening ("Let's work on X
// together", "act jointly"), so the layout follows the pattern's summary: four labelled groups.

export type SharedItemKind = "goal" | "assumption" | "conflict" | "question";
export type SharedItem = {
  id: string;
  kind: SharedItemKind;
  text: string;
  owner: string;
  /** The label of the button that settles it; none for a goal. */
  action?: string;
  /** How it ended, once settled. */
  settled?: string;
  settledBy?: string;
};

export type SharedCognitiveStateProps = {
  items: SharedItem[];
  onSettle: (id: string) => void;
  status: string;
  className?: string;
};

const GROUPS: { kind: SharedItemKind; label: string }[] = [
  { kind: "goal", label: "Goal" },
  { kind: "assumption", label: "Assumptions" },
  { kind: "conflict", label: "Conflicts" },
  { kind: "question", label: "Open questions" },
];

export function SharedCognitiveState({ items, onSettle, status, className }: SharedCognitiveStateProps) {
  const uid = useId();
  return (
    <div data-pattern="shared-cognitive-state" className={cn("flex flex-col gap-4", className)}>
      {GROUPS.map((g) => {
        const rows = items.filter((i) => i.kind === g.kind);
        if (!rows.length) return null;
        return (
          <section key={g.kind} aria-labelledby={`${uid}-${g.kind}`} className="flex flex-col gap-2">
            <h3 id={`${uid}-${g.kind}`} className="text-xs font-medium leading-4 text-muted-foreground">{g.label}</h3>
            <ul className="flex flex-col gap-2">
              {rows.map((i) => (
                <li key={i.id} className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <p className="text-sm leading-5">{i.text}</p>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
                      <Badge variant="outline">{i.owner}</Badge>
                      {i.settled && <span className="flex items-center gap-1.5 text-success"><Check aria-hidden className="size-3.5" />{i.settled}{i.settledBy ? ` by ${i.settledBy}` : ""}</span>}
                    </div>
                  </div>
                  {i.action && !i.settled && (
                    <Button type="button" size="sm" variant="outline" aria-label={`${i.action}: ${i.text}`} onClick={() => onSettle(i.id)}>{i.action}</Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p role="status" aria-live="polite" className="text-xs leading-4 text-muted-foreground">{status}</p>
    </div>
  );
}
