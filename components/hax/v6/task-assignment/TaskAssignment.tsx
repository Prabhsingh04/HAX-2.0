"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, EyeOff, SendHorizontal } from "@/components/hax/v6/ds/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ACCEPTED, CANDIDATES, DECLINED, HELD_BACK, OTHER_WORK, QUESTION, SENT, TASK, type CandidateId } from "./model";

// Task Assignment (shadcn/ui): an agent hands a task to the peer best placed to do it, in the open.
// Claude Code hands work to a subagent chosen by its description; OpenAI's Agents SDK transfers to
// another agent, which by default sees the whole conversation; A2A agents publish skills, and a task
// is accepted, rejected or paused for input. None shows the person why one agent was chosen over
// the others, what was sent and held back, the receiver's question or decline, or who is
// accountable afterwards. Here the handoff shows the candidates and why one was chosen, the packet
// and what was kept back, the receiver's answer (and the re-route when it declines), and who owns
// the task now; the person can reassign it or take it. Research and spec on the HAX Components
// board (4 Dec).

export type Phase = "offered" | "asked" | "accepted" | "rerouted" | "mine";
export type AssignWorld = { phase: Phase; target: CandidateId };

export const nameOf = (id: CandidateId) => CANDIDATES.find((c) => c.id === id)!.name;
const short = (id: CandidateId) => nameOf(id).replace(" (you)", "");

export function statusOf(w: AssignWorld): { tone: "secondary" | "warning" | "success"; label: string } {
  if (w.phase === "mine") return { tone: "success", label: "With you" };
  if (w.phase === "accepted") return { tone: "success", label: "Accepted" };
  if (w.phase === "asked") return { tone: "warning", label: "Question answered" };
  if (w.phase === "rerouted") return { tone: "secondary", label: `Offered to ${short(w.target)}` };
  return { tone: "secondary", label: "Offered" };
}

export type HandoffProps = { w: AssignWorld; onReassign: (id: CandidateId) => void };

/** The handoff, in the open: who it went to and why, what was sent, the answer, and the person's override. */
export function HandoffCard({ w, onReassign }: HandoffProps) {
  const uid = useId();
  const [pick, setPick] = useState<CandidateId>("platform");
  const result = useRef<HTMLParagraphElement>(null);
  // focus the outcome after the person reassigns or takes the task (not when a state chip is picked)
  const want = useRef(false);
  useEffect(() => {
    if (!want.current) return;
    want.current = false;
    result.current?.focus();
  }, [w]);
  const act = (id: CandidateId) => { want.current = true; onReassign(id); };
  const s = statusOf(w);
  const to = w.phase === "mine" ? "omar" : w.target;
  const others = CANDIDATES.filter((c) => c.id !== to);
  // the reassign list: the other agents; its value falls back to the first that can take the task
  const choices = others.filter((c) => c.id !== "omar");
  const value = choices.some((c) => c.id === pick) ? pick : (choices.find((c) => c.id !== "deploy")?.id ?? pick);

  return (
    <Card size="sm" data-pattern="task-assignment" aria-labelledby={`${uid}-h`} className="gap-3 px-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${uid}-h`} className="flex flex-wrap items-center gap-1.5 text-xs font-medium leading-4">
          {TASK.from}<ArrowRight aria-hidden className="size-3.5 text-muted-foreground" /><span className="sr-only">to</span>{short(to)}
        </p>
        <Badge variant={s.tone} data-status>{s.label}</Badge>
      </div>
      <p className="text-sm font-medium leading-5">{TASK.title} <span className="font-normal text-muted-foreground">· {TASK.ticket}</span></p>

      <section aria-labelledby={`${uid}-c`} className="flex flex-col gap-1.5">
        <h3 id={`${uid}-c`} className="text-xs font-medium leading-4 text-muted-foreground">Who could take it</h3>
        <ul className="flex flex-col gap-1.5">
          {CANDIDATES.map((c) => {
            const chosen = c.id === to;
            const declined = w.phase === "rerouted" && c.id === "remediation";
            return (
              <li key={c.id} data-candidate={c.id} className={cn("flex flex-col gap-0.5 rounded-md px-2.5 py-2", chosen ? "bg-muted" : "border border-dashed")}>
                <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm leading-5">
                  <span className={cn("font-medium", !chosen && "text-muted-foreground")}>{c.name} <span className="font-normal text-muted-foreground">· {c.can} · {c.load}</span></span>
                  {chosen ? <Badge variant="secondary">{w.phase === "mine" ? "Took it" : "Chosen"}</Badge> : declined ? <Badge variant="outline">Declined</Badge> : null}
                </p>
                <p className="text-xs leading-4 text-muted-foreground">{declined ? `Declined: “${DECLINED}”` : chosen && w.phase === "rerouted" ? "Next best: it can roll back, though it's busy." : chosen && c.id === "omar" ? "You took it." : c.why}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby={`${uid}-p`} className="flex flex-col gap-1.5">
        <h3 id={`${uid}-p`} className="text-xs font-medium leading-4 text-muted-foreground">What it was given</h3>
        <ul className="flex flex-col gap-1 text-sm leading-5">
          {SENT.map((x) => <li key={x} className="flex items-start gap-2"><SendHorizontal aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" /><span>{x}</span></li>)}
          <li className="flex items-start gap-2 text-muted-foreground"><EyeOff aria-hidden className="mt-0.5 size-3.5 shrink-0" /><span><span className="sr-only">Held back: </span>{HELD_BACK}</span></li>
        </ul>
      </section>

      <section aria-label="What happened" className="flex flex-col gap-1.5 border-t pt-3">
        {w.phase === "asked" && (
          <>
            <p className="text-sm leading-5"><span className="font-medium">Remediation agent asked:</span> {QUESTION.q}</p>
            <p className="text-sm leading-5"><span className="font-medium">Triage agent answered:</span> {QUESTION.a}</p>
            <p className="text-xs leading-4 text-muted-foreground">It answered from the alert. Waiting for Remediation to accept.</p>
          </>
        )}
        {w.phase === "accepted" && <p className="text-sm leading-5"><span className="font-medium">{short(w.target)} accepted:</span> {w.target === "remediation" ? ACCEPTED : "Rolling back eu-central to 2.18.4."} It owns the task now.</p>}
        {w.phase === "offered" && <p ref={result} tabIndex={-1} data-result className="text-sm leading-5 outline-none">Offered to {short(w.target)}. Waiting for it to accept, decline or ask.</p>}
        {w.phase === "rerouted" && <p className="text-sm leading-5">Remediation declined, so I offered it to the Platform agent, the next best. You can wait for Remediation or reassign.</p>}
        {w.phase === "mine" && <p ref={result} tabIndex={-1} data-result className="text-sm leading-5 outline-none">You have it. I sent you the same details, and I&apos;ll keep watching the error rate.</p>}
      </section>

      {w.phase !== "mine" && (
        <div className="flex flex-wrap items-end gap-2 border-t pt-3">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${uid}-r`} className="text-xs font-medium leading-4 text-muted-foreground">Reassign to</label>
            <Select value={value} onValueChange={(v) => setPick(v as CandidateId)}>
              <SelectTrigger id={`${uid}-r`} size="sm" className="w-[12.5rem]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {choices.map((c) => <SelectItem key={c.id} value={c.id} disabled={c.id === "deploy"}>{c.name}{c.id === "deploy" ? " · can't roll back" : ""}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button type="button" size="sm" variant="outline" data-action="reassign" disabled={value === to || value === "deploy"} onClick={() => act(value)}>Reassign</Button>
          <Button type="button" size="sm" variant="ghost" data-action="take" onClick={() => act("omar")}>Take it myself</Button>
        </div>
      )}
      {w.phase === "mine" && (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <Button type="button" size="sm" variant="outline" onClick={() => act("remediation")}>Give it back to Remediation</Button>
        </div>
      )}
    </Card>
  );
}

/** Who owns what now, so accountability is never in doubt. */
export function Owners({ w }: { w: AssignWorld }) {
  const uid = useId();
  const owner = w.phase === "mine" ? "Omar Nasser (you)" : w.phase === "accepted" ? short(w.target) : `${TASK.from}, until ${short(w.target)} accepts`;
  const rows = [
    { name: TASK.title, owner },
    { name: "Watch the eu-central error rate", owner: TASK.from },
    ...OTHER_WORK.map((o) => ({ ...o, owner: o.owner === "Omar Nasser" ? "Omar Nasser (you)" : o.owner })),
  ];
  return (
    <section data-pattern="task-assignment" aria-labelledby={`${uid}-h`} className="flex flex-col gap-2">
      <h3 id={`${uid}-h`} className="text-xs font-medium leading-4 text-muted-foreground">Who owns what · {TASK.ticket}</h3>
      <ul className="flex flex-col divide-y rounded-lg border">
        {rows.map((r, i) => (
          <li key={r.name} data-owner-row={i === 0 ? "task" : undefined} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-3 py-2">
            <span className="text-sm leading-5">{r.name}</span>
            <span className="text-xs leading-4 text-muted-foreground">{r.owner}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
