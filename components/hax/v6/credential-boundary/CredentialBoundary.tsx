"use client";
import { useEffect, useId, useRef } from "react";
import { Check, Lock } from "@/components/hax/v6/ds/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Credential Boundary (shadcn/ui): access divided across agents when a task needs data no single
// agent may hold. Each agent shows its finding and its reasoning, and what it cannot see; the
// outcome is what they reach through the boundary. The operator adds context, requests temporary
// access or defers, and can read the boundary policy; access is never pooled on the agents' own.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/credential-boundary/0-*): the
// title and case, two agent columns with the boundary between them, the converged outcome, the
// footer, and the four actions of the chat version.

export type BoundaryAgent = { name: string; finding: string; reasoning: string; blind: string };
export type BoundaryPhase = "open" | "adding" | "context" | "requested" | "deferred";

export type CredentialBoundaryProps = {
  title: string;
  /** The case, e.g. "Loan review". */
  caseLabel: string;
  agents: [BoundaryAgent, BoundaryAgent];
  outcome: string;
  /** e.g. "Boundary set by compliance". */
  setBy: string;
  flagged: string;
  policy: string;
  policyOpen: boolean;
  onPolicyOpenChange: (open: boolean) => void;
  phase: BoundaryPhase;
  onPhaseChange: (phase: BoundaryPhase) => void;
  context: string;
  onContextChange: (text: string) => void;
  onAddContext: (text: string) => void;
  status: string;
  className?: string;
};

export function CredentialBoundary({ title, caseLabel, agents, outcome, setBy, flagged, policy, policyOpen, onPolicyOpenChange, phase, onPhaseChange, context, onContextChange, onAddContext, status, className }: CredentialBoundaryProps) {
  const id = useId();
  const add = useRef<HTMLButtonElement>(null);
  const was = useRef(phase);
  useEffect(() => {
    if (was.current === "adding" && phase !== "adding") add.current?.focus();
    was.current = phase;
  }, [phase]);
  const open = phase === "open" || phase === "adding";

  return (
    <article data-pattern="credential-boundary" aria-labelledby={`${id}-t`} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex flex-col gap-0.5">
        <h3 id={`${id}-t`} className="text-base font-semibold leading-6">{title}</h3>
        <p className="text-xs leading-4 text-muted-foreground">{caseLabel}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-stretch">
        {[agents[0], null, agents[1]].map((a, i) =>
          a ? (
            <div key={a.name} className="flex flex-col gap-2 rounded-lg border p-3">
              <p className="text-sm font-medium leading-5">{a.name}</p>
              <p className="text-sm leading-5">{a.finding}</p>
              <p className="text-xs leading-4 text-muted-foreground">{a.reasoning}</p>
              <p className="mt-auto flex items-center gap-1.5 text-xs leading-4 text-muted-foreground"><Lock aria-hidden className="size-3.5 shrink-0" />{a.blind}</p>
            </div>
          ) : (
            <div key="boundary" aria-hidden className="flex items-center justify-center text-muted-foreground sm:flex-col sm:gap-2">
              <span className="h-px w-8 bg-border sm:h-8 sm:w-px" /><Lock className="size-4" /><span className="h-px w-8 bg-border sm:h-8 sm:w-px" />
            </div>
          ),
        )}
      </div>

      <div className="flex flex-col gap-1 rounded-lg bg-muted p-3">
        <p className="text-xs font-medium leading-4 text-muted-foreground">Converged outcome</p>
        <p className="text-sm leading-5">{outcome}</p>
      </div>

      <p className="flex flex-wrap items-center justify-between gap-2 text-xs leading-4 text-muted-foreground"><span>{setBy}</span><span>{flagged}</span></p>

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "context" ? "text-success" : "text-muted-foreground")}>
        {phase === "context" && <Check aria-hidden className="size-3.5" />}{status}
      </p>

      {phase === "adding" && (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-ctx`} className="text-xs font-medium leading-4 text-muted-foreground">Context for both agents</label>
          <Textarea id={`${id}-ctx`} autoFocus value={context} onChange={(e) => onContextChange(e.target.value)} placeholder="The applicant has two accounts, one for payroll and one for savings." />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => onPhaseChange("open")}>Cancel</Button>
            <Button type="button" size="sm" disabled={!context.trim()} onClick={() => onAddContext(context.trim())}>Share context</Button>
          </div>
        </div>
      )}

      <div role="group" aria-label="Operator response" className="flex flex-wrap gap-2">
        {open ? (
          <>
            <Button type="button" size="sm" variant="outline" onClick={() => onPhaseChange("requested")}>Grant temporary access</Button>
            <Button ref={add} type="button" size="sm" aria-expanded={phase === "adding"} onClick={() => onPhaseChange("adding")}>Add context</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => onPhaseChange("deferred")}>Defer</Button>
          </>
        ) : (
          <Button type="button" size="sm" variant="outline" onClick={() => onPhaseChange("open")}>Reopen</Button>
        )}
        <Button type="button" size="sm" variant="ghost" aria-expanded={policyOpen} onClick={() => onPolicyOpenChange(!policyOpen)}>View boundary policy</Button>
      </div>
      {policyOpen && <p className="rounded-lg border px-3 py-2 text-sm leading-5 text-muted-foreground">{policy}</p>}
    </article>
  );
}
