"use client";
import { useId } from "react";
import { MessageSquare, RefreshCw, Split } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BasisTag } from "../../assumption-surface/AssumptionSurface";
import type { AppFile, Settlement, SplitAgent } from "./model";

// Assumption Surface, for two underwriting agents: what each read, what each assumed about the same
// questions (with where each assumption came from), and the one assumption that splits their
// answers. The credit officer settles it, or asks the applicant first. The conclusion built on the
// assumption that was overruled is marked stale, not rewritten, and re-runs on request.
// Same layout and behavior as the pattern's own component (assumption-surface/AssumptionSurface),
// with this application's data.

export type SplitWorld = { settled: { answer: Settlement; at: string } | null; asked: boolean; rerun: boolean };
export const SPLIT_START: SplitWorld = { settled: null, asked: false, rerun: false };

const IDS: SplitAgent[] = ["cashflow", "risk"];
const NAME: Record<SplitAgent, string> = { cashflow: "Cash-flow agent", risk: "Risk agent" };

export function AssumptionCheck({ split, w, setW, locked, applicant }: {
  split: NonNullable<AppFile["split"]>; w: SplitWorld; setW: (w: SplitWorld) => void;
  /** Once the decision is committed, the answer it rests on can't be undone here. */
  locked: boolean; applicant: string;
}) {
  const id = useId();
  const differ = split.assumptions.filter((a) => a.splits).length;
  const splitQ = split.assumptions.find((a) => a.splits)!;
  const wrong = w.settled ? split.wrong(w.settled.answer) : null;

  return (
    <article aria-labelledby={`${id}-t`} className="flex flex-col gap-4 rounded-xl border p-4">
      <header className="flex flex-col gap-0.5">
        <h3 id={`${id}-t`} className="text-sm font-semibold leading-5">Two agents, two answers</h3>
        <p className="text-xs leading-4 text-muted-foreground">They differ on {differ} of {split.assumptions.length} assumptions</p>
      </header>

      <div className="flex flex-col gap-1 text-xs leading-4">
        <p><span className="font-medium">Both read:</span> <span className="text-muted-foreground">{split.shared.join(", ")}</span></p>
        {IDS.map((x) => <p key={x}><span className="font-medium">Only the {NAME[x].toLowerCase()} read:</span> <span className="text-muted-foreground">{split.own[x].join(", ")}</span></p>)}
      </div>

      <ul aria-label="What each agent assumed" className="flex flex-col gap-2">
        {split.assumptions.map((q) => {
          const settled = q.splits && w.settled;
          return (
            <li key={q.id} className={cn("flex flex-col gap-2 rounded-lg border p-3 text-sm leading-5", q.splits && !settled && "border-warning/50 bg-warning-soft")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{q.text}</p>
                {q.splits && !settled && <span className="flex items-center gap-1 text-xs font-medium leading-4 text-warning"><Split aria-hidden className="size-3.5" />Why their answers differ</span>}
                {settled && <span className="text-xs leading-4 text-success">Settled: {split.options[w.settled!.answer].label}</span>}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {IDS.map((x) => {
                  const cell = q.cells[x];
                  const over = settled && wrong === x;
                  return (
                    <div key={x} className="flex flex-col gap-0.5 border-t pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                      <p className="text-xs leading-4 text-muted-foreground">{NAME[x]}</p>
                      <p className={cn(over && "text-muted-foreground line-through")}>{cell.text}</p>
                      {over && <p className="text-xs leading-4 text-destructive">Overruled by you</p>}
                      <BasisTag b={cell.basis} />
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      {/* the split, and the ways to settle it */}
      {w.settled ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2.5">
          <p className="min-w-0 flex-1 text-sm leading-5"><span className="font-medium">Settled by you, {w.settled.at}:</span> {split.options[w.settled.answer].text}.</p>
          {!locked && <Button type="button" size="sm" variant="ghost" onClick={() => setW(SPLIT_START)}>Undo</Button>}
        </div>
      ) : (
        <section aria-label={splitQ.text} className="flex flex-col gap-2.5 rounded-lg border border-warning/50 p-3">
          <p className="text-sm font-semibold leading-5">{splitQ.text}</p>
          {w.asked ? (
            <div className="flex flex-col gap-1.5">
              <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm leading-5"><MessageSquare aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><span><span className="font-medium">Asked {applicant}:</span> {split.askApplicant.question}</span></p>
              <p className="rounded-lg border px-3 py-2 text-sm leading-5"><span className="font-medium">{applicant} replied:</span> &ldquo;{split.askApplicant.reply}&rdquo;</p>
            </div>
          ) : (
            <p className="text-sm leading-5 text-muted-foreground">This is the one assumption the agents differ on, and it decides the loan size. Settle it, or ask the applicant first.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {(Object.keys(split.options) as Settlement[]).map((k) => (
              <Button key={k} type="button" size="sm" variant="outline" onClick={() => setW({ settled: { answer: k, at: "10:12" }, asked: w.asked, rerun: false })}>{split.options[k].label}</Button>
            ))}
            {!w.asked && <Button type="button" size="sm" variant="ghost" onClick={() => setW({ ...w, asked: true })} className="gap-1.5"><MessageSquare aria-hidden className="size-3.5" />Ask the applicant</Button>}
          </div>
        </section>
      )}

      {/* each agent's conclusion: stale if it rests on the overruled assumption */}
      <div className="grid gap-2 sm:grid-cols-2">
        {IDS.map((x) => {
          const c = split.conclusions[x];
          const stale = !!w.settled && wrong === x && !w.rerun;
          const now = w.settled && w.rerun ? c.after[w.settled.answer] : c.before;
          const was = w.settled && w.rerun && wrong === x ? c.before : null;
          return (
            <section key={x} aria-label={`${NAME[x]}'s conclusion`} className={cn("flex flex-col gap-1.5 rounded-lg border p-3", stale && "border-destructive/40")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium leading-4 text-muted-foreground">{NAME[x]}</p>
                {stale && <span className="rounded-md border border-destructive/40 px-1.5 py-px text-xs font-medium leading-4 text-destructive">Stale</span>}
                {was && <span className="rounded-md border border-success/40 px-1.5 py-px text-xs font-medium leading-4 text-success">Re-run</span>}
              </div>
              <p className={cn("text-sm leading-5", stale && "text-muted-foreground")}>{now}</p>
              {stale && (
                <>
                  <p className="text-xs leading-4 text-destructive">Rests on &ldquo;{splitQ.cells[x].text}&rdquo;, which you overruled.</p>
                  <Button type="button" size="sm" variant="outline" onClick={() => setW({ ...w, rerun: true })} className="mt-1 gap-1.5 self-start"><RefreshCw aria-hidden className="size-3.5" />Re-run with your answer</Button>
                </>
              )}
              {was && <p className="text-xs leading-4 text-muted-foreground">Was: <span className="line-through">{was}</span></p>}
            </section>
          );
        })}
      </div>
      {w.settled && w.rerun && <p className="text-sm font-medium leading-5 text-success">Both agents now agree. The risk agent has proposed a decision below.</p>}
    </article>
  );
}
