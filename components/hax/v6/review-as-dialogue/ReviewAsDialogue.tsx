"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Review as Dialogue (shadcn/ui): an agent's draft is reviewed as a short exchange. The card shows
// the recommendation behind the draft, the draft itself and the judgement left to the operator,
// with four answers: accept, correct the wording, decline with a reason (one focused question) or
// defer. The revision comes back marked with what changed and needs its own decision.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/review-as-dialogue/0-*):
// context line, proposal from one agent to another, the draft, the judgement note and the buttons.

export type ReviewPhase = "review" | "correcting" | "declining" | "accepted" | "deferred";
export type ReviewQuestion = { text: string; options: string[] };

export type ReviewAsDialogueProps = {
  /** What is under review and which version, e.g. "Launch email · Version 1". */
  context: string;
  proposal: { from: string; to: string; text: string };
  draft: { title: string; body: string };
  /** What changed since the last version; shown on a revision. */
  changes?: string[];
  /** The decision that belongs to the operator. */
  judgement: ReactNode;
  question: ReviewQuestion;
  phase: ReviewPhase;
  onPhaseChange: (phase: ReviewPhase) => void;
  onCorrect: (note: string) => void;
  onDecline: (reason: string, answer: string) => void;
  status: ReactNode;
  className?: string;
};

export function ReviewAsDialogue({ context, proposal, draft, changes, judgement, question, phase, onPhaseChange, onCorrect, onDecline, status, className }: ReviewAsDialogueProps) {
  const ids = { title: useId(), correct: useId(), q: useId(), reason: useId() };
  const [note, setNote] = useState("");
  const [answer, setAnswer] = useState("");
  const [reason, setReason] = useState("");
  const correctBtn = useRef<HTMLButtonElement>(null);
  const declineBtn = useRef<HTMLButtonElement>(null);
  const closing = useRef<"correct" | "decline" | null>(null);

  // every form opens empty; focus goes back to the button that opened it
  useEffect(() => {
    if (phase === "review") {
      setNote(""); setAnswer(""); setReason("");
      if (closing.current === "correct") correctBtn.current?.focus();
      if (closing.current === "decline") declineBtn.current?.focus();
      closing.current = null;
    }
  }, [phase]);

  const cancel = (from: "correct" | "decline") => { closing.current = from; onPhaseChange("review"); };
  const live = phase === "review" || phase === "correcting" || phase === "declining";

  return (
    <article data-pattern="review-as-dialogue" aria-labelledby={ids.title} className={cn("flex flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <p className="text-xs leading-4 text-muted-foreground">{context}</p>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
          <Badge variant="outline">{proposal.from} · Proposal</Badge>
          <ArrowRight aria-hidden className="size-3.5" />
          <span>{proposal.to}</span>
        </div>
        <p className="text-sm leading-5">{proposal.text}</p>
      </div>

      <div className="flex flex-col gap-1.5 rounded-lg border p-3">
        <span className="text-xs font-medium leading-4 text-muted-foreground">Draft for review</span>
        <h3 id={ids.title} className="text-base font-semibold leading-6">{draft.title}</h3>
        <p className="text-sm leading-5">{draft.body}</p>
      </div>

      {changes && changes.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium leading-4 text-muted-foreground">What changed</span>
          <ul className="flex list-disc flex-col gap-1.5 pl-4 text-sm leading-5">{changes.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      )}

      <p className="text-sm leading-5 text-muted-foreground">{judgement}</p>

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", phase === "accepted" ? "text-success" : "text-muted-foreground")}>
        {phase === "accepted" && <Check aria-hidden className="size-3.5" />}
        {status}
      </p>

      {live && (
        <div role="group" aria-label="Operator response" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => onPhaseChange("accepted")}><Check aria-hidden />Accept draft</Button>
          <Button ref={correctBtn} type="button" size="sm" variant="outline" aria-expanded={phase === "correcting"} onClick={() => (phase === "correcting" ? cancel("correct") : onPhaseChange("correcting"))}>Correct wording</Button>
          <Button ref={declineBtn} type="button" size="sm" variant="outline" aria-expanded={phase === "declining"} onClick={() => (phase === "declining" ? cancel("decline") : onPhaseChange("declining"))}>Decline with reason</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onPhaseChange("deferred")}>Defer</Button>
        </div>
      )}

      {phase === "correcting" && (
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.correct} className="text-xs font-medium leading-4 text-muted-foreground">What should the wording say?</label>
          <Textarea id={ids.correct} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lead with the setup time, and drop the team-wide claim." />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => cancel("correct")}>Cancel</Button>
            <Button type="button" size="sm" variant="outline" disabled={!note.trim()} onClick={() => onCorrect(note.trim())}>Send correction</Button>
          </div>
        </div>
      )}

      {phase === "declining" && (
        <div className="flex flex-col gap-3">
          <div role="group" aria-labelledby={ids.q} className="flex flex-col gap-2">
            <span id={ids.q} className="text-sm font-medium leading-5">{question.text}</span>
            <RadioGroup value={answer} onValueChange={setAnswer} className="gap-2">
              {question.options.map((o) => (
                <label key={o} className="flex cursor-pointer items-center gap-3 text-sm leading-5"><RadioGroupItem value={o} />{o}</label>
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={ids.reason} className="text-xs font-medium leading-4 text-muted-foreground">Why are you declining?</label>
            <Textarea id={ids.reason} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="New trial users have never seen the product." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => cancel("decline")}>Cancel</Button>
            <Button type="button" size="sm" variant="outline" disabled={!answer || !reason.trim()} onClick={() => onDecline(reason.trim(), answer)}>Send reason</Button>
          </div>
        </div>
      )}
    </article>
  );
}
