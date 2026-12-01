"use client";
import { useEffect, useId, useRef } from "react";
import { Check, TriangleAlert } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Assumption Surface (shadcn/ui): why two agents reached different answers, side by side. What both
// hold, what only each holds, the assumptions each made (with where each came from) and the
// interpretation each drew. Correcting a wrong assumption never approves either answer; the
// interpretation resting on it is marked stale rather than silently rewritten.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/assumption-surface/0-0-x.html):
// Compact, the case header, Context held by both, per-agent context, Assumptions made with Correct,
// Interpretation drawn, and Reset.

export type Assumption = { id: string; text: string; source: string };
export type SurfaceAgent = { id: string; name: string; own: string[]; assumptions: Assumption[]; interpretation: string };

export type AssumptionSurfaceProps = {
  caseId: string;
  summary: string;
  shared: string[];
  agents: [SurfaceAgent, SurfaceAgent];
  /** Corrected wording by assumption id. */
  corrections: Record<string, string>;
  /** The assumption being corrected. */
  editingId: string | null;
  onEditingChange: (id: string | null) => void;
  draft: string;
  onDraftChange: (text: string) => void;
  onCorrect: (id: string, text: string) => void;
  compact: boolean;
  onCompactChange: (compact: boolean) => void;
  onReset: () => void;
  className?: string;
};

export function AssumptionSurface({ caseId, summary, shared, agents, corrections, editingId, onEditingChange, draft, onDraftChange, onCorrect, compact, onCompactChange, onReset, className }: AssumptionSurfaceProps) {
  const id = useId();
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!editingId && last.current) triggers.current[last.current]?.focus();
    last.current = editingId;
  }, [editingId]);
  const any = Object.keys(corrections).length > 0;

  return (
    <section data-pattern="assumption-surface" aria-labelledby={`${id}-t`} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-xs leading-4 text-muted-foreground">{caseId}</p>
          <h3 id={`${id}-t`} className="text-sm font-semibold leading-5">{summary}</h3>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm leading-5">
          <Checkbox checked={compact} onCheckedChange={(c) => onCompactChange(c === true)} />Compact
        </label>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2"><h4 className="text-xs font-medium leading-4 text-muted-foreground">Context held by both</h4><span className="text-xs leading-4 text-muted-foreground">{shared.length} items</span></div>
        {!compact && <ul className="flex flex-wrap gap-1.5">{shared.map((c) => <li key={c}><Badge variant="outline">{c}</Badge></li>)}</ul>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {agents.map((a) => {
          const stale = a.assumptions.some((x) => corrections[x.id]);
          return (
            <div key={a.id} className="flex flex-col gap-3 rounded-lg border p-3">
              <p className="text-sm font-medium leading-5">{a.name}</p>

              <div className="flex flex-col gap-1.5">
                <h4 className="text-xs font-medium leading-4 text-muted-foreground">Context only this agent holds</h4>
                {!compact ? <ul className="flex flex-wrap gap-1.5">{a.own.map((c) => <li key={c}><Badge variant="outline">{c}</Badge></li>)}</ul> : <p className="text-xs leading-4 text-muted-foreground">{a.own.length} items</p>}
              </div>

              <div className="flex flex-col gap-2">
                <h4 className="text-xs font-medium leading-4 text-muted-foreground">Assumptions made</h4>
                <ul className="flex flex-col gap-2">
                  {a.assumptions.map((x) => (
                    <li key={x.id} className="flex flex-col gap-1 rounded-md bg-muted px-2.5 py-2">
                      {editingId === x.id ? (
                        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) onCorrect(x.id, draft.trim()); }}>
                          <label htmlFor={`${id}-${x.id}`} className="text-xs font-medium leading-4 text-muted-foreground">Correct this assumption</label>
                          <Input id={`${id}-${x.id}`} autoFocus value={draft} onChange={(e) => onDraftChange(e.target.value)} className="bg-background" />
                          <div className="flex justify-end gap-2">
                            <Button type="button" size="sm" variant="ghost" onClick={() => onEditingChange(null)}>Cancel</Button>
                            <Button type="submit" size="sm" disabled={!draft.trim()}>Save correction</Button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <p className="text-sm leading-5">{corrections[x.id] ?? x.text}</p>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs leading-4 text-muted-foreground">{corrections[x.id] ? "Corrected by you" : x.source}</p>
                            <Button ref={(el) => { triggers.current[x.id] = el; }} type="button" size="sm" variant="ghost" className="h-6 px-2 text-xs" aria-expanded={false} onClick={() => onEditingChange(x.id)}>Correct</Button>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-medium leading-4 text-muted-foreground">Interpretation drawn</h4>
                  {stale && <Badge variant="outline" className="border-transparent bg-warning-soft text-warning"><TriangleAlert aria-hidden />Stale</Badge>}
                </div>
                <p className={cn("text-sm leading-5", stale && "text-muted-foreground")}>{a.interpretation}</p>
                {stale && <p className="text-xs leading-4 text-muted-foreground">Rests on an assumption you corrected. Not updated yet.</p>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs leading-4 text-muted-foreground">
          {any ? <><Check aria-hidden className="size-3.5" />Correction saved. Neither answer is approved.</> : "Neither answer is approved yet."}
        </p>
        <Button type="button" size="sm" variant="outline" onClick={onReset}>Reset</Button>
      </div>
    </section>
  );
}
