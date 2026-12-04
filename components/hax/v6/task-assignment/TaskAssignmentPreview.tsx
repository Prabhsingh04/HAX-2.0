"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { HandoffCard, Owners, nameOf, statusOf, type AssignWorld } from "./TaskAssignment";
import { ACCEPTED, CANDIDATES, DECLINED, HELD_BACK, QUESTION, SENT, TASK, type CandidateId } from "./model";

// Task Assignment's live preview on v6 (shadcn/ui). The Triage agent can't roll back payments-svc
// in eu-central, so it hands the task to the peer best placed to do it. Shared UI: the handoff, with
// who could take it and why the Remediation agent was chosen, what was sent and what was kept back,
// and what happened (a question answered, acceptance, or a decline and the re-route to the Platform
// agent); Omar can reassign it or take it. Chat: the Triage agent's message in #inc-4821. Agent
// message: the same handoff between agents, as an A2A-style task. Simulated.

const PLACES = ["Shared UI", "Chat", "Agent message"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Offered", "Asked a question", "Accepted", "Declined, re-routed", "Taken by you"] as const;
const OF: Record<(typeof STATES)[number], AssignWorld> = {
  Offered: { phase: "offered", target: "remediation" },
  "Asked a question": { phase: "asked", target: "remediation" },
  Accepted: { phase: "accepted", target: "remediation" },
  "Declined, re-routed": { phase: "rerouted", target: "platform" },
  "Taken by you": { phase: "mine", target: "remediation" },
};
const A2A_STATE = { offered: "submitted", asked: "input-required, answered", accepted: "working", rerouted: "rejected, re-sent", mine: "transferred to a person" } as const;

export function TaskAssignmentPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<AssignWorld>(OF.Offered);
  const [announce, setAnnounce] = useState("");

  const state = w.phase === "offered" ? "Offered" : w.phase === "asked" ? "Asked a question" : w.phase === "accepted" ? "Accepted" : w.phase === "rerouted" ? "Declined, re-routed" : "Taken by you";
  const reassign = (id: CandidateId) => {
    setW(id === "omar" ? { phase: "mine", target: w.target } : { phase: "offered", target: id });
    setAnnounce(id === "omar" ? "You took the task. The Triage agent keeps watching the error rate." : `Reassigned to ${nameOf(id)}. Waiting for it to accept.`);
  };

  const card = <HandoffCard w={w} onReassign={reassign} />;
  const message = {
    kind: "task",
    id: "task-7f3a",
    from: "agent:triage",
    to: w.phase === "mine" ? "person:omar" : `agent:${w.target}`,
    title: TASK.title,
    state: A2A_STATE[w.phase],
    matched_skill: w.phase === "mine" ? null : CANDIDATES.find((c) => c.id === w.target)!.can,
    why_this_agent: w.phase === "mine" ? "taken by the on-call person" : CANDIDATES.find((c) => c.id === w.target)!.why,
    considered: CANDIDATES.filter((c) => c.id !== w.target).map((c) => ({ agent: c.name, why_not: c.why })),
    parts: SENT,
    held_back: HELD_BACK,
    ...(w.phase === "asked" ? { history: [{ from: "agent:remediation", text: QUESTION.q }, { from: "agent:triage", text: QUESTION.a }] } : {}),
    ...(w.phase === "accepted" ? { history: [{ from: `agent:${w.target}`, text: `accepted: ${ACCEPTED}` }] } : {}),
    ...(w.phase === "rerouted" ? { history: [{ from: "agent:remediation", text: `rejected: ${DECLINED}` }, { from: "agent:triage", text: "re-sent to agent:platform" }] } : {}),
    owner_now: w.phase === "mine" ? "Omar Nasser" : w.phase === "accepted" ? nameOf(w.target) : TASK.from,
    visible_to: ["Omar Nasser (on call)"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW(OF[s as (typeof STATES)[number]]) }}
    >
      {place === "Shared UI" && (
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-4 text-muted-foreground">{TASK.ticket} · handoffs between agents, as Omar (on call) sees them</p>
          {card}
          <Owners w={w} />
        </div>
      )}

      {place === "Chat" && (
        <AgentTurn>
          <p className="text-xs leading-4 text-muted-foreground">{TASK.from} · #inc-4821</p>
          <p className="text-sm leading-5">
            {w.phase === "mine" ? "You've taken the rollback. I sent you what I sent Remediation." : `I can't roll back payments-svc, so I've handed it to the ${nameOf(w.target)}: ${statusOf(w).label.toLowerCase()}.`}
          </p>
          {card}
        </AgentTurn>
      )}

      {place === "Agent message" && (
        <pre data-pattern="task-assignment" aria-label="Message between agents" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(message, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
