"use client";
import { Fragment, useId, useState } from "react";
import { Check, ChevronDown, RotateCcw } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { SourceRow, type Source } from "../attribution/SourceAttribution";

// Structured Finding (shadcn/ui): an agent's conclusion as findings, not prose. Each finding is a
// severity, a one-line claim and one sentence of detail, ranked most severe first; it opens to its
// evidence and the recommended action, or can be dismissed with a reason and restored. Confidence
// is shown apart from severity. A decision variant states one choice with the criteria behind it.
// Grounded in the 27 Nov research: Claude Code's review findings (severity, a short title, the
// failure, a confirmed/plausible verdict kept apart from severity, most severe first) and Lovable's
// Security view (Critical / Warning / Info; open a finding for its evidence; fix it, or ignore it
// with a reason and restore it later).

export type Severity = "critical" | "warning" | "info";

export type Finding = {
  id: string;
  severity: Severity;
  /** The claim, one line. */
  title: string;
  /** One sentence of detail. */
  detail: string;
  /** How sure the agent is, and on what basis; kept apart from severity. */
  confidence?: { value: number; level: "low" | "medium" | "high"; basis: string };
  sources?: Source[];
  /** The recommended action, and what it says once done. */
  action?: { label: string; done: string };
};

/** What the person did with a finding: dismissed it (with the reason), or acted on it. */
export type FindingStatus = { dismissed?: string; acted?: "working" | "done" };

export const DISMISS_REASONS = ["This is intended", "I accept the risk", "This is wrong"] as const;

const SEVERITY: Record<Severity, { label: string; rank: number; tone: string }> = {
  critical: { label: "Critical", rank: 0, tone: "bg-destructive/10 text-destructive" },
  warning: { label: "Warning", rank: 1, tone: "bg-warning-soft text-warning" },
  info: { label: "Info", rank: 2, tone: "bg-muted text-muted-foreground" },
};

function SeverityLabel({ s }: { s: Severity }) {
  return <span className={cn("inline-flex h-5 shrink-0 items-center rounded-md px-1.5 text-xs font-medium leading-none", SEVERITY[s].tone)}>{SEVERITY[s].label}</span>;
}

/** Dismiss with a reason: the three common ones, or the person's own on the last row. */
function DismissButton({ onDismiss }: { onDismiss: (reason: string) => void }) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState("");
  const [other, setOther] = useState("");
  const titleId = useId();
  const reason = choice === "other" ? other.trim() : choice;
  const change = (o: boolean) => { setOpen(o); if (!o) { setChoice(""); setOther(""); } };
  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild><Button type="button" size="sm" variant="ghost">Dismiss</Button></PopoverTrigger>
      <PopoverContent align="start" aria-labelledby={titleId} className="flex w-72 flex-col gap-3 p-3">
        <p id={titleId} className="text-sm font-medium leading-5">Why dismiss it?</p>
        <RadioGroup value={choice} onValueChange={setChoice} aria-labelledby={titleId} className="gap-2.5">
          {DISMISS_REASONS.map((r) => (
            <label key={r} className="flex items-center gap-2 text-sm leading-5"><RadioGroupItem value={r} />{r}</label>
          ))}
          <div className="flex items-center gap-2">
            <RadioGroupItem value="other" aria-label="Another reason" />
            <Input value={other} onChange={(e) => { setOther(e.target.value); setChoice("other"); }} placeholder="Another reason" aria-label="Another reason" className="h-8" />
          </div>
        </RadioGroup>
        <div className="flex justify-end gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => change(false)}>Cancel</Button>
          <Button type="button" size="sm" disabled={!reason} onClick={() => { onDismiss(reason); change(false); }}>Dismiss</Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ActionRow({ action, status, onAct, onDismiss }: { action?: Finding["action"]; status: FindingStatus; onAct: () => void; onDismiss: (reason: string) => void }) {
  if (status.acted === "done" && action) return <p className="flex items-center gap-1.5 text-sm leading-5 text-success"><Check aria-hidden className="size-4" />{action.done}</p>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {action && (
        <Button type="button" size="sm" disabled={status.acted === "working"} onClick={onAct}>
          {status.acted === "working" && <Spinner />}
          {action.label}
        </Button>
      )}
      {!status.acted && <DismissButton onDismiss={onDismiss} />}
    </div>
  );
}

function Dismissed({ title, reason, onRestore }: { title: string; reason: string; onRestore: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm leading-5 text-muted-foreground">{title}</p>
        <p className="text-xs leading-4 text-muted-foreground">Dismissed · {reason}</p>
      </div>
      <Button type="button" size="sm" variant="ghost" onClick={onRestore}><RotateCcw aria-hidden />Restore</Button>
    </div>
  );
}

export type StructuredFindingProps = {
  findings: Finding[];
  /** What each finding carries besides its claim: its sources, or its confidence. */
  show: "sources" | "confidence";
  status: Record<string, FindingStatus>;
  openId: string | null;
  onOpenChange: (id: string | null) => void;
  onAct: (id: string) => void;
  onDismiss: (id: string, reason: string) => void;
  onRestore: (id: string) => void;
  /** What was checked, said when there are no findings. */
  checked?: string;
  className?: string;
};

export function StructuredFinding({ findings, show, status, openId, onOpenChange, onAct, onDismiss, onRestore, checked, className }: StructuredFindingProps) {
  const ranked = [...findings].sort((a, b) => Number(!!status[a.id]?.dismissed) - Number(!!status[b.id]?.dismissed) || SEVERITY[a.severity].rank - SEVERITY[b.severity].rank);
  const dismissed = findings.filter((f) => status[f.id]?.dismissed).length;
  return (
    <section data-pattern="structured-finding" aria-label="Findings" className={cn("overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex items-baseline justify-between gap-3 border-b px-4 py-3">
        <p className="text-sm font-semibold leading-5">Findings</p>
        {findings.length > 0 && <p className="text-xs leading-4 text-muted-foreground">{findings.length - dismissed} open{dismissed ? ` · ${dismissed} dismissed` : ""}</p>}
      </div>
      {findings.length === 0 ? (
        <div className="flex flex-col gap-1 px-4 py-6">
          <p className="text-sm font-medium leading-5">No findings</p>
          {checked && <p className="text-sm leading-5 text-muted-foreground">{checked}</p>}
        </div>
      ) : (
        <ol className="divide-y">
          {ranked.map((f) => {
            const st = status[f.id] ?? {};
            if (st.dismissed) return <li key={f.id} className="px-4 py-3"><Dismissed title={f.title} reason={st.dismissed} onRestore={() => onRestore(f.id)} /></li>;
            const open = openId === f.id;
            const panel = `sf-${f.id}`;
            return (
              <li key={f.id}>
                <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => onOpenChange(open ? null : f.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted/50">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex min-w-0 items-start gap-2">
                      <SeverityLabel s={f.severity} />
                      <span className="line-clamp-2 text-sm font-medium leading-5">{f.title}</span>
                    </span>
                    <span className="text-sm leading-5 text-muted-foreground">{f.detail}</span>
                    {show === "confidence" && f.confidence && <span className="text-xs leading-4 text-muted-foreground">Confidence {f.confidence.value}%, {f.confidence.level}</span>}
                    {st.acted === "done" && f.action && <span className="flex items-center gap-1 text-xs leading-4 text-success"><Check aria-hidden className="size-3.5" />{f.action.done}</span>}
                  </span>
                  <ChevronDown aria-hidden className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground motion-safe:transition-transform", open && "rotate-180")} />
                </button>
                <div id={panel} hidden={!open} className="px-4 pb-4">
                  {open && (
                    <div className="flex flex-col gap-3">
                      {show === "sources" && f.sources && (
                        <div className="flex flex-col gap-1">
                          <p className="text-xs font-medium leading-4 text-muted-foreground">Evidence</p>
                          <ul className="-mx-2 flex flex-col">{f.sources.map((s) => <li key={s.id}><SourceRow s={s} /></li>)}</ul>
                        </div>
                      )}
                      {show === "confidence" && f.confidence && (
                        <div className="flex flex-col gap-1">
                          <p className="text-xs font-medium leading-4 text-muted-foreground">Why {f.confidence.value}%</p>
                          <p className="text-sm leading-5">{f.confidence.basis}</p>
                        </div>
                      )}
                      <ActionRow action={f.action} status={st} onAct={() => onAct(f.id)} onDismiss={(r) => onDismiss(f.id, r)} />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export type Criterion = { label: string; value: string; note?: string };

export type StructuredDecisionProps = {
  /** The choice, one line. */
  title: string;
  /** Why, in one or two sentences. */
  reason: string;
  criteria: Criterion[];
  action: { label: string; done: string };
  status: FindingStatus;
  onAct: () => void;
  onDismiss: (reason: string) => void;
  onRestore: () => void;
  className?: string;
};

/** The decision variant: one choice and the criteria it was weighed on. */
export function StructuredDecision({ title, reason, criteria, action, status, onAct, onDismiss, onRestore, className }: StructuredDecisionProps) {
  return (
    <section data-pattern="structured-finding" aria-label="Decision" className={cn("overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs", className)}>
      {status.dismissed ? (
        <div className="px-4 py-3"><Dismissed title={title} reason={status.dismissed} onRestore={onRestore} /></div>
      ) : (
        <>
          <div className="flex flex-col gap-1 border-b px-4 py-3">
            <p className="text-xs font-medium leading-4 text-muted-foreground">Decision</p>
            <p className="text-sm font-semibold leading-5">{title}</p>
            <p className="text-sm leading-5 text-muted-foreground">{reason}</p>
          </div>
          <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-6 gap-y-2 px-4 py-3 text-sm leading-5">
            {criteria.map((c) => (
              <Fragment key={c.label}>
                <dt className="text-muted-foreground">{c.label}</dt>
                <dd className="min-w-0">{c.value}{c.note && <span className="block text-xs leading-4 text-muted-foreground">{c.note}</span>}</dd>
              </Fragment>
            ))}
          </dl>
          <div className="border-t px-4 py-3"><ActionRow action={action} status={status} onAct={onAct} onDismiss={onDismiss} /></div>
        </>
      )}
    </section>
  );
}
