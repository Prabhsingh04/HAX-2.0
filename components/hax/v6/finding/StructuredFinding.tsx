"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { ChevronRight, CircleCheck, CircleHelp } from "@/components/hax/v6/ds/icons";
import { cn } from "@/lib/utils";
import { byRank, SEVERITY, type Finding, type Outcome, type Severity } from "./model";

// Structured Finding (shadcn/ui): what an agent found, as a ranked list rather than prose, the way
// Claude and Codex report review and security findings (research on the HAX Components board,
// 1 Dec). A header counts the findings by severity; each one is a line with its severity, a
// one-sentence claim, its file and line, its category and whether it was verified, kept apart from
// severity (no confidence score: none of the tools shows one). A finding opens to what happens, the
// evidence by file and line, and how to fix it. After a fix, each finding shows its outcome: fixed,
// skipped or no change needed. Actions on a finding are passed in, since they differ by surface.

const TONE = { high: "bg-destructive", medium: "bg-warning", low: "bg-muted-foreground" } as const;

export function SeverityMark({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold leading-4", className)}>
      <span aria-hidden className={cn("size-2 rounded-full", TONE[SEVERITY[severity].tone])} />
      {severity}
    </span>
  );
}

export function Verified({ confirmed }: { confirmed: boolean }) {
  const I = confirmed ? CircleCheck : CircleHelp;
  return (
    <span className="inline-flex items-center gap-1 text-xs leading-4 text-muted-foreground">
      <I aria-hidden className={cn("size-3.5", confirmed && "text-success")} />
      {confirmed ? "Confirmed" : "Needs review"}
    </span>
  );
}

/** "1 Important · 1 Nit · 1 Pre-existing", most severe first. */
export function counts(findings: Finding[]) {
  const n = new Map<Severity, number>();
  [...findings].sort(byRank).forEach((f) => n.set(f.severity, (n.get(f.severity) ?? 0) + 1));
  return [...n].map(([s, c]) => `${c} ${s}`).join(" · ");
}

const OUTCOME = { fixed: "Fixed", skipped: "Skipped", "no-change": "No change needed" } as const;

export type FindingItemProps = {
  finding: Finding;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Its outcome after a fix, as the agent reports it. */
  outcome?: Outcome;
  /** Its status on a shared surface: "Dismissed · Accepted risk", "Fix in review · PR #2321". */
  status?: ReactNode;
  /** Muted, as a dismissed finding is. */
  muted?: boolean;
  /** Focus its line (after the list changes under it). */
  focus?: boolean;
  /** Actions shown when it is open. */
  actions?: ReactNode;
};

export function FindingItem({ finding: f, open, onOpenChange, outcome, status, muted, focus, actions }: FindingItemProps) {
  const panel = useId();
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (focus) btn.current?.focus(); }, [focus]);
  return (
    <li className="flex flex-col">
      <button ref={btn} type="button" aria-expanded={open} aria-controls={panel} onClick={() => onOpenChange(!open)} className="-mx-2 flex items-start gap-2 rounded-md px-2 py-2.5 text-left hover:bg-muted">
        <ChevronRight aria-hidden className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", open && "rotate-90")} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm leading-5">
            <SeverityMark severity={f.severity} className="mr-1.5 align-[1px]" />
            <span className={cn(muted && "text-muted-foreground", outcome?.kind === "fixed" && "text-muted-foreground line-through decoration-muted-foreground/60")}>{f.title}</span>
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <code className="rounded bg-muted px-1.5 py-px font-mono text-xs leading-4 text-muted-foreground">{f.where}</code>
            {f.category && <span className="text-xs leading-4 text-muted-foreground">{f.category}</span>}
            <Verified confirmed={f.verified.confirmed} />
            {outcome && (
              <span className={cn("rounded-full px-2 py-px text-xs font-medium leading-4", outcome.kind === "fixed" ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>{OUTCOME[outcome.kind]}</span>
            )}
            {status && <span className="rounded-full bg-muted px-2 py-px text-xs font-medium leading-4">{status}</span>}
          </span>
          {outcome && <span className="text-xs leading-4 text-muted-foreground">{outcome.note}</span>}
        </span>
      </button>
      {/* the wrapper carries `hidden` and no display class, so nothing overrides it */}
      <div id={panel} hidden={!open}>
        {open && (
          <div className="mb-3 ml-[7px] flex flex-col gap-3 border-l-2 pl-4 pt-1">
            <Section label="What happens"><p className="text-sm leading-5">{f.happens}</p></Section>
            <Section label="Evidence">
              <ul className="flex flex-col gap-1.5">
                {f.evidence.map((e) => (
                  <li key={e.where + e.text} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm leading-5">
                    <code className="rounded bg-muted px-1.5 py-px font-mono text-xs leading-4 text-muted-foreground">{e.where}</code>
                    <span className="min-w-0">{e.text}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs leading-4 text-muted-foreground">{f.verified.how}</p>
            </Section>
            <Section label="How to fix"><p className="text-sm leading-5">{f.fix}</p></Section>
            {actions}
          </div>
        )}
      </div>
    </li>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium leading-4 text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

export type FindingListProps = {
  findings: Finding[];
  openId: string | null;
  onOpenChange: (id: string | null) => void;
  outcomes?: Record<string, Outcome>;
  item?: (f: Finding) => Partial<Pick<FindingItemProps, "status" | "muted" | "actions" | "focus">>;
  label: string;
  className?: string;
};

export function FindingList({ findings, openId, onOpenChange, outcomes, item, label, className }: FindingListProps) {
  return (
    <ul data-pattern="structured-finding" aria-label={label} className={cn("flex flex-col divide-y", className)}>
      {[...findings].sort(byRank).map((f) => (
        <FindingItem key={f.id} finding={f} open={openId === f.id} onOpenChange={(o) => onOpenChange(o ? f.id : null)} outcome={outcomes?.[f.id]} {...item?.(f)} />
      ))}
    </ul>
  );
}
