"use client";
import { ChevronRight } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Lineage View (shadcn/ui): when an upstream output is disputed, the view shows what depends on it.
// The disputed source with the reported count and the conflicting recount, how many items are
// affected, the list of dependent work (each with its agent and whether it relies on the source
// directly or through another decision), and, for the selected item, its dependency path and what
// needs review.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/lineage-view/0-*): header, the
// source section, the "3 affected items" line, "Affected work" and the "Dependency path" panel.

export type LineageItem = {
  id: string;
  kind: "Decision" | "Artifact";
  agent: string;
  title: string;
  detail: string;
  reliance: string;
  /** What the selected item says about its reliance. */
  explanation: string;
  path: string[];
  review: string;
};

export type LineageViewProps = {
  heading: string;
  intro: string;
  source: { label: string; title: string; verified: string; reported: string; dispute: string };
  summary: { count: string; breakdown: string };
  items: LineageItem[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  className?: string;
};

const label = "text-xs font-medium leading-4 text-muted-foreground";

export function LineageView({ heading, intro, source, summary, items, selected, onSelect, className }: LineageViewProps) {
  const active = items.find((i) => i.id === selected);
  return (
    <div data-pattern="lineage-view" className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold leading-6">{heading}</h3>
        <p className="text-sm leading-5 text-muted-foreground">{intro}</p>
      </div>

      <section aria-label="Source count" className="flex flex-col gap-3 rounded-lg border p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className={label}>{source.label}</span>
            <h4 className="text-sm font-medium leading-5">{source.title}</h4>
            <p className="text-xs leading-4 text-muted-foreground">{source.verified}</p>
          </div>
          <Badge variant="outline" className="text-warning">Under dispute</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-0.5"><span className={label}>Reported count</span><p className="text-sm leading-5">{source.reported}</p></div>
          <div className="flex flex-col gap-0.5"><span className={label}>Why it is disputed</span><p className="text-sm leading-5">{source.dispute}</p></div>
        </div>
      </section>

      <p className="flex flex-wrap items-baseline gap-x-2 text-sm leading-5"><span className="font-medium">{summary.count}</span><span className="text-xs text-muted-foreground">{summary.breakdown}</span></p>

      <section aria-label="Affected work" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h4 className="text-sm font-medium leading-5">Affected work</h4>
          <span className="text-xs leading-4 text-muted-foreground">Select an item to trace its reliance</span>
        </div>
        <ul className="flex flex-col gap-2">
          {items.map((it, n) => (
            <li key={it.id}>
              <button type="button" aria-pressed={selected === it.id} aria-controls="lineage-path" onClick={() => onSelect(selected === it.id ? null : it.id)} className="flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-foreground aria-pressed:bg-accent">
                <span aria-hidden className="w-4 text-sm font-medium leading-5 text-muted-foreground">{String(n + 1).padStart(2, "0")}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-xs leading-4 text-muted-foreground">{it.kind} · {it.agent}</span>
                  <span className="text-sm font-medium leading-5">{it.title}</span>
                  <span className="text-xs leading-4 text-muted-foreground">{it.detail}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs leading-4 text-muted-foreground">{it.reliance}<ChevronRight aria-hidden className="size-3.5" /></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <aside id="lineage-path" aria-live="polite" aria-label={active ? `Dependency path for ${active.title}` : "Dependency path"} hidden={!active} className="flex flex-col gap-3 rounded-lg border bg-muted p-3">
        {active && (
          <>
            <div className="flex flex-col gap-1">
              <span className={label}>Dependency path</span>
              <h4 className="text-sm font-medium leading-5">{active.title}</h4>
              <p className="text-sm leading-5">{active.explanation}</p>
            </div>
            <ol className="flex flex-col gap-1.5">
              {active.path.map((p, i) => (
                <li key={p} className="flex items-center gap-2 text-sm leading-5"><span aria-hidden className="w-4 text-xs text-muted-foreground">{i + 1}</span>{p}</li>
              ))}
            </ol>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-medium leading-4 text-warning">Review before acting</span>
              <p className="text-sm leading-5">{active.review}</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
