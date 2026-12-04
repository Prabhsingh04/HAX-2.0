"use client";
import { ArrowRight, Check, X } from "@/components/hax/v7/ds/icons";
import { useId } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Task Assignment (shadcn/ui): an agent routes a task to a peer whose declared capability matches,
// sending enough context for the peer to decide. The peer accepts, declines or asks for
// clarification; on accept the task moves to the peer and the shared view shows who owns what.
// Layout and copy follow the draft (public/hax/v6/patterns/authored/task-assignment/0-*): the
// "Take over X" opening, the Delegate mode, and accept, decline and request clarification.

export type AssignmentResponse = "sent" | "accepted" | "declined" | "clarifying";
export type OwnedTask = { name: string; owner: string };

export type TaskAssignmentProps = {
  /** The opening line, e.g. "Take over the checkout error triage". */
  title: string;
  from: string;
  to: string;
  /** The declared capability that matched the task. */
  capability: string;
  /** What was sent along with the task. */
  context: string;
  response: AssignmentResponse;
  onRespond: (response: Exclude<AssignmentResponse, "sent">) => void;
  /** The peer's question, when it asks for clarification. */
  question?: string;
  /** Who owns each task now. */
  owners: OwnedTask[];
  status: string;
  className?: string;
};

export function TaskAssignment({ title, from, to, capability, context, response, onRespond, question, owners, status, className }: TaskAssignmentProps) {
  const id = useId();
  return (
    <article data-pattern="task-assignment" aria-labelledby={id} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}>
      <div className="flex items-start justify-between gap-3">
        <h3 id={id} className="text-sm font-semibold leading-5">{title}</h3>
        <Badge variant="outline" className="text-muted-foreground">Delegate</Badge>
      </div>

      <p className="flex flex-wrap items-center gap-1.5 text-sm leading-5">
        <span className="font-medium">{from}</span><ArrowRight aria-hidden className="size-3.5 text-muted-foreground" /><span className="font-medium">{to}</span>
      </p>
      <dl className="flex flex-col gap-2">
        <div className="flex flex-col gap-0.5"><dt className="text-xs font-medium leading-4 text-muted-foreground">Matched capability</dt><dd className="text-sm leading-5">{capability}</dd></div>
        <div className="flex flex-col gap-0.5"><dt className="text-xs font-medium leading-4 text-muted-foreground">Context sent</dt><dd className="text-sm leading-5">{context}</dd></div>
      </dl>

      {response === "clarifying" && question && (
        <p className="rounded-lg border bg-muted px-3 py-2 text-sm leading-5"><span className="font-medium">{to} asks:</span> {question}</p>
      )}

      <p role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-xs leading-4", response === "accepted" ? "text-success" : response === "declined" ? "text-destructive" : "text-muted-foreground")}>
        {response === "accepted" && <Check aria-hidden className="size-3.5" />}{response === "declined" && <X aria-hidden className="size-3.5" />}{status}
      </p>

      <ul aria-label="Task owners" className="flex flex-col divide-y rounded-lg border">
        {owners.map((o) => (
          <li key={o.name} className="flex items-center justify-between gap-3 px-3 py-2 text-sm leading-5">
            <span className="min-w-0 truncate">{o.name}</span>
            <span className="shrink-0 text-xs leading-4 text-muted-foreground">{o.owner}</span>
          </li>
        ))}
      </ul>

      <div role="group" aria-label="Peer response" className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={response === "accepted"} aria-pressed={response === "accepted"} onClick={() => onRespond("accepted")}><Check aria-hidden />Accept</Button>
        <Button type="button" size="sm" variant="outline" aria-pressed={response === "declined"} onClick={() => onRespond("declined")}>Decline</Button>
        <Button type="button" size="sm" variant="outline" aria-pressed={response === "clarifying"} onClick={() => onRespond("clarifying")}>Request clarification</Button>
      </div>
    </article>
  );
}
