"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Download, Lock } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// The lending example's own copy of the earlier Decision Record parts (the ledger and the proposed
// card), kept here because the pattern was rebuilt on 3 Dec with a different API.
// Decision Record (shadcn/ui): why an agent chose an action, kept with the action. While a change
// is proposed the record shows the action, the agent's reason, its alternatives and the policy
// version; the operator commits it, adds context, or declines with a reason, and both reasons are
// kept. Once committed the record is sealed: read-only, with the reason one click away, and the
// ledger of sealed records can be exported.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/decision-record/0-*): the
// ledger's cards (title and reference, outcome, agent reason, operator context or reason, "Why the
// agent chose this" with its alternatives, policy and seal date), "Sealed. Read only." and the
// "Export audit packet" footer. The draft's open state is only an opening ("X is now binding", commit /
// add context / decline), so the proposed card follows the pattern's steps.

export type DecisionOutcome = "proposed" | "agent" | "context" | "declined";
export type DecisionEntry = {
  id: string;
  title: string;
  reference: string;
  outcome: DecisionOutcome;
  agentReason: string;
  /** The operator's own words, when they added context or declined. */
  operatorReason?: string;
  alternatives: { title: string; why: string }[];
  policy: string;
  /** When it was sealed, e.g. "Sealed 8 days ago". */
  sealed?: string;
};
export type DecisionPhase = "proposed" | "context" | "declining" | "sealed";

const OUTCOME: Record<DecisionOutcome, string> = { proposed: "Awaiting approval", agent: "Agent decision", context: "Operator added context", declined: "Operator declined" };
const label = "text-xs font-medium leading-4 text-muted-foreground";

export type DecisionRecordProps = {
  entry: DecisionEntry;
  phase: DecisionPhase;
  onPhaseChange: (phase: DecisionPhase) => void;
  /** Called with the operator's note when committing; empty when no context was added. */
  onCommit: (note: string) => void;
  onDecline: (reason: string) => void;
  /** Whether the alternatives are shown. */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  className?: string;
};

export function DecisionRecord({ entry, phase, onPhaseChange, onCommit, onDecline, expanded, onExpandedChange, className }: DecisionRecordProps) {
  const ids = { title: useId(), panel: useId(), note: useId() };
  const [note, setNote] = useState("");
  const contextBtn = useRef<HTMLButtonElement>(null);
  const declineBtn = useRef<HTMLButtonElement>(null);
  const closing = useRef<"context" | "decline" | null>(null);

  // the note opens empty; focus goes back to the button that opened it
  useEffect(() => {
    if (phase === "proposed") {
      setNote("");
      if (closing.current === "context") contextBtn.current?.focus();
      if (closing.current === "decline") declineBtn.current?.focus();
      closing.current = null;
    }
  }, [phase]);
  const cancel = (from: "context" | "decline") => { closing.current = from; onPhaseChange("proposed"); };

  const sealed = phase === "sealed";
  const humanLabel = entry.outcome === "declined" ? "Reason for declining" : "Operator context";

  return (
    <article data-pattern="decision-record" aria-labelledby={ids.title} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h4 id={ids.title} className="text-sm font-semibold leading-5">{entry.title}</h4>
          <span className="text-xs leading-4 text-muted-foreground">{entry.reference}</span>
        </div>
        <Badge variant="outline" className={cn(entry.outcome === "declined" && "text-destructive")}>{OUTCOME[entry.outcome]}</Badge>
      </header>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5"><span className={label}>Agent reason</span><p className="text-sm leading-5">{entry.agentReason}</p></div>
        {entry.operatorReason && <div className="flex flex-col gap-0.5"><span className={label}>{humanLabel}</span><p className="text-sm leading-5">{entry.operatorReason}</p></div>}
      </div>

      <div className="flex flex-col gap-2">
        <button type="button" aria-expanded={expanded} aria-controls={ids.panel} onClick={() => onExpandedChange(!expanded)} className="flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium leading-5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <ChevronDown aria-hidden className={cn("size-4 text-muted-foreground transition-transform", !expanded && "-rotate-90")} />
          Why the agent chose this
          <span className="text-xs font-normal text-muted-foreground">{entry.alternatives.length} alternatives</span>
        </button>
        <ul id={ids.panel} hidden={!expanded} className="flex flex-col gap-1.5 border-l pl-3">
          {entry.alternatives.map((a) => (
            <li key={a.title} className="flex flex-col gap-0.5"><span className="text-sm leading-5">{a.title}</span><span className="text-xs leading-4 text-muted-foreground">Not chosen: {a.why}</span></li>
          ))}
        </ul>
      </div>

      {!sealed && (
        <>
          <div role="group" aria-label="Operator response" className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={phase !== "proposed"} onClick={() => onCommit("")}>Commit</Button>
            <Button ref={contextBtn} type="button" size="sm" variant="outline" aria-expanded={phase === "context"} onClick={() => (phase === "context" ? cancel("context") : onPhaseChange("context"))}>Add context</Button>
            <Button ref={declineBtn} type="button" size="sm" variant="outline" className="text-destructive hover:text-destructive" aria-expanded={phase === "declining"} onClick={() => (phase === "declining" ? cancel("decline") : onPhaseChange("declining"))}>Decline</Button>
          </div>
          {phase !== "proposed" && (
            <div className="flex flex-col gap-2">
              <label htmlFor={ids.note} className={label}>{phase === "context" ? "What should the record say?" : "Why are you declining?"}</label>
              <Textarea id={ids.note} value={note} onChange={(e) => setNote(e.target.value)} placeholder={phase === "context" ? "The vendor engineer is on site today only." : "Scaling would hide the problem rather than fix it."} />
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => cancel(phase === "context" ? "context" : "decline")}>Cancel</Button>
                {phase === "context"
                  ? <Button type="button" size="sm" variant="outline" disabled={!note.trim()} onClick={() => onCommit(note.trim())}>Commit with context</Button>
                  : <Button type="button" size="sm" variant="outline" className="text-destructive hover:text-destructive" disabled={!note.trim()} onClick={() => onDecline(note.trim())}>Decline with reason</Button>}
              </div>
            </div>
          )}
        </>
      )}

      <footer className="flex items-center justify-between gap-3 border-t pt-3 text-xs leading-4 text-muted-foreground">
        <span>{entry.policy}</span>
        <span>{entry.sealed ?? "Not sealed yet"}</span>
      </footer>
    </article>
  );
}

export type DecisionLedgerProps = {
  entries: DecisionEntry[];
  expanded: string[];
  onExpandedChange: (id: string, expanded: boolean) => void;
  exported: boolean;
  onExport: () => void;
  className?: string;
};

/** The sealed records, read-only, with the audit export. */
export function DecisionLedger({ entries, expanded, onExpandedChange, exported, onExport, className }: DecisionLedgerProps) {
  return (
    <div data-pattern="decision-record" className={cn("flex flex-col gap-3", className)}>
      <p className="flex items-center gap-1.5 text-xs font-medium leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5" />Sealed. Read only.</p>
      {entries.map((e) => (
        <DecisionRecord key={e.id} entry={e} phase="sealed" onPhaseChange={() => {}} onCommit={() => {}} onDecline={() => {}} expanded={expanded.includes(e.id)} onExpandedChange={(x) => onExpandedChange(e.id, x)} />
      ))}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button type="button" size="sm" variant="outline" onClick={onExport}><Download aria-hidden />Export audit packet</Button>
        <p role="status" aria-live="polite" className="text-xs leading-4 text-muted-foreground">{exported ? `Exported ${entries.length} sealed records as an audit packet.` : "Export reads these records and never asks for a reason after the fact."}</p>
      </div>
    </div>
  );
}
