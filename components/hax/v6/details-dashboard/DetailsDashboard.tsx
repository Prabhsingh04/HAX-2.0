"use client";
import { useId } from "react";
import { RefreshCw } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

// Details Dashboard (shadcn/ui): the state of one entity or process kept in view while related work
// continues. Headline stats first, a short description, then the secondary measures of the process
// that touched it. Refresh brings the numbers up to date.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/details-dashboard/0-0-x.html):
// the entity title and description, three stat tiles, the process heading and two more tiles.

export type DashboardStat = { label: string; value: string; /** Optional tone for the value. */ tone?: "warning" | "success" | "destructive" };

export type DetailsDashboardProps = {
  title: string;
  description: string;
  stats: DashboardStat[];
  /** The process or topic inspected next to the entity, e.g. "checkout-latency incident". */
  process: string;
  processStats: DashboardStat[];
  /** When the numbers were last read, e.g. "Updated 03:48". */
  updated: string;
  onRefresh?: () => void;
  className?: string;
};

const TONE = { warning: "text-warning", success: "text-success", destructive: "text-destructive" } as const;

function Tiles({ items, label }: { items: DashboardStat[]; label: string }) {
  return (
    <dl aria-label={label} className={cn("grid gap-3", items.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
      {items.map((s) => (
        <div key={s.label} className="flex flex-col gap-1 rounded-lg border px-3 py-2.5">
          <dt className="text-xs leading-4 text-muted-foreground">{s.label}</dt>
          <dd className={cn("text-lg font-semibold leading-6", s.tone && TONE[s.tone])}>{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DetailsDashboard({ title, description, stats, process, processStats, updated, onRefresh, className }: DetailsDashboardProps) {
  const id = useId();
  return (
    <section data-pattern="details-dashboard" aria-labelledby={id} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 id={id} className="text-base font-semibold leading-6">{title}</h3>
          <p className="text-sm leading-5 text-muted-foreground">{description}</p>
        </div>
        {onRefresh && <Button type="button" size="sm" variant="outline" onClick={onRefresh}><RefreshCw aria-hidden />Refresh</Button>}
      </div>
      <Tiles items={stats} label={`${title} measures`} />
      <Separator />
      <h4 className="text-sm font-semibold leading-5">{process}</h4>
      <Tiles items={processStats} label={`${process} measures`} />
      <p role="status" aria-live="polite" className="text-xs leading-4 text-muted-foreground">{updated}</p>
    </section>
  );
}
