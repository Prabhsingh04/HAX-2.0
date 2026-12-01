"use client";
import { useEffect, useId, useRef } from "react";
import { Check, Flag } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

// Convergence Point (shadcn/ui): how several agents reached an answer. Decisions they agree on are
// listed with what they agreed; decisions they still disagree on show each candidate answer with the
// agents behind it and its evidence. The operator adopts one answer or flags an impasse, and can
// reopen either.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/convergence-point/0-*): the
// "Agent convergence timeline" title and room, the four agents, Converged and Diverged decision
// lists, and the footer. The draft's drawn timeline of merge and pinch points is shown as the agents
// behind each answer, since a timeline graph is not a shadcn part.

export type ConvergedDecision = { id: string; label: string; answer: string };
export type DivergedOption = { value: string; answer: string; agents: string[]; evidence: string };
export type DivergedDecision = { id: string; label: string; options: DivergedOption[] };
export type Resolution = { kind: "adopted"; value: string } | { kind: "impasse" };

export type ConvergencePointProps = {
  title: string;
  /** e.g. "Mission room · Mythos Corp routing". */
  room: string;
  agents: string[];
  converged: ConvergedDecision[];
  diverged: DivergedDecision[];
  /** Pending choice per diverged decision, before adopting. */
  choices: Record<string, string>;
  onChoose: (decisionId: string, value: string) => void;
  resolutions: Record<string, Resolution>;
  onAdopt: (decisionId: string, value: string) => void;
  onImpasse: (decisionId: string) => void;
  onReopen: (decisionId: string) => void;
  footer: string;
  className?: string;
};

export function ConvergencePoint({ title, room, agents, converged, diverged, choices, onChoose, resolutions, onAdopt, onImpasse, onReopen, footer, className }: ConvergencePointProps) {
  const id = useId();
  const reopen = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    if (focusAfter.current) { reopen.current[focusAfter.current]?.focus(); focusAfter.current = null; }
  }, [resolutions]);
  const open = diverged.filter((d) => !resolutions[d.id]).length;
  const settled = converged.length + (diverged.length - open);

  return (
    <article data-pattern="convergence-point" aria-labelledby={`${id}-t`} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex flex-col gap-0.5">
        <h3 id={`${id}-t`} className="text-base font-semibold leading-6">{title}</h3>
        <p className="text-xs leading-4 text-muted-foreground">{room} · {agents.join(", ")}</p>
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-xs font-medium leading-4 text-muted-foreground">Converged · {settled}</h4>
        <ul className="flex flex-col divide-y rounded-lg border">
          {converged.map((c) => (
            <li key={c.id} className="flex items-center gap-2 px-3 py-2 text-sm leading-5"><Check aria-hidden className="size-4 shrink-0 text-success" /><span className="font-medium">{c.label}</span><span className="text-muted-foreground">{c.answer}</span></li>
          ))}
          {diverged.map((d) => {
            const r = resolutions[d.id];
            if (r?.kind !== "adopted") return null;
            return <li key={d.id} className="flex items-center gap-2 px-3 py-2 text-sm leading-5"><Check aria-hidden className="size-4 shrink-0 text-success" /><span className="font-medium">{d.label}</span><span className="text-muted-foreground">{d.options.find((o) => o.value === r.value)?.answer}, adopted by you</span></li>;
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h4 className="text-xs font-medium leading-4 text-muted-foreground">Diverged · {diverged.length - (diverged.filter((d) => resolutions[d.id]?.kind === "adopted").length)}</h4>
        {diverged.map((d) => {
          const r = resolutions[d.id];
          if (r?.kind === "adopted") return null;
          const legend = `${id}-${d.id}`;
          return (
            <div key={d.id} role="group" aria-labelledby={legend} className="flex flex-col gap-2 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2">
                <p id={legend} className="text-sm font-medium leading-5">{d.label}</p>
                {r?.kind === "impasse" && <Badge variant="outline" className="border-transparent bg-warning-soft text-warning"><Flag aria-hidden />Impasse flagged</Badge>}
              </div>
              <RadioGroup value={choices[d.id] ?? ""} onValueChange={(v) => onChoose(d.id, v)} disabled={!!r} className="gap-2">
                {d.options.map((o) => (
                  <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 has-[[data-state=checked]]:border-foreground has-[:disabled]:cursor-default">
                    <RadioGroupItem value={o.value} className="mt-0.5" />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-medium leading-5">{o.answer}</span>
                      <span className="text-xs leading-4 text-muted-foreground">{o.agents.join(" and ")} · {o.evidence}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
              {r?.kind === "impasse" ? (
                <div><Button ref={(el) => { reopen.current[d.id] = el; }} type="button" size="sm" variant="outline" onClick={() => onReopen(d.id)}>Reopen</Button></div>
              ) : (
                <div role="group" aria-label={`Resolve ${d.label}`} className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" disabled={!choices[d.id]} onClick={() => onAdopt(d.id, choices[d.id])}><Check aria-hidden />Adopt answer</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => { focusAfter.current = d.id; onImpasse(d.id); }}>Flag impasse</Button>
                </div>
              )}
            </div>
          );
        })}
        {diverged.every((d) => resolutions[d.id]?.kind === "adopted") && <p className="text-sm leading-5 text-muted-foreground">No open disagreements.</p>}
      </div>

      <p role="status" aria-live="polite" className="flex flex-wrap items-center justify-between gap-2 text-xs leading-4 text-muted-foreground">
        <span>{open === 0 ? "Every decision is settled or flagged." : `${open} ${open === 1 ? "decision needs" : "decisions need"} your call.`}</span>
        <span>{footer}</span>
      </p>
      {diverged.some((d) => resolutions[d.id]?.kind === "adopted") && (
        <div className="flex flex-wrap gap-2">
          {diverged.filter((d) => resolutions[d.id]?.kind === "adopted").map((d) => (
            <Button key={d.id} ref={(el) => { reopen.current[d.id] = el; }} type="button" size="sm" variant="outline" onClick={() => onReopen(d.id)}>Reopen {d.label.toLowerCase()}</Button>
          ))}
        </div>
      )}
    </article>
  );
}
