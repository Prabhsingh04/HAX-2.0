"use client";
import { useState } from "react";
import { LiveStage } from "@/components/hax/v7/patterns/LiveStage";
import { TaskAssignment, type AssignmentResponse } from "@/components/hax/v7/task-assignment/TaskAssignment";

// Task Assignment's live preview (shadcn/ui), from the draft's two channels: the message one agent
// sends another (shown as JSON) and the shared UI that shows who owns each task. The states switch
// from the side panel; in the shared UI they follow clicks on the peer's three responses. Data is
// simulated.

const PLACES = ["Agent message", "Shared UI"] as const;
const STATES = ["Sent", "Accepted", "Declined", "Needs clarification"] as const;
type State = (typeof STATES)[number];
const TO_STATE: Record<AssignmentResponse, State> = { sent: "Sent", accepted: "Accepted", declined: "Declined", clarifying: "Needs clarification" };
const TO_RESPONSE = Object.fromEntries(Object.entries(TO_STATE).map(([r, s]) => [s, r])) as Record<State, AssignmentResponse>;

const TASK = "Triage checkout errors on payments-svc";
const QUESTION = "Which region should I check first?";

function message(response: AssignmentResponse) {
  const base = {
    channel: "agent_message", pattern: "task-assignment", mode: "delegate", level: "L2",
    from: "agent:triage", to: ["agent:remediation", "operator"],
    opens_with: `Take over: ${TASK}`,
    trigger: "A task matches another agent's declared capability",
    capability: "restart and roll back services",
    context: "Alert INC-4821, 5xx at 4.1% since 03:38, release 2.18.5 deployed at 03:35",
    expects: ["accept", "decline", "request clarification"],
  };
  if (response === "sent") return base;
  return { ...base, response: response === "clarifying" ? { type: "request clarification", question: QUESTION } : { type: response === "accepted" ? "accept" : "decline" }, owner: response === "accepted" ? "agent:remediation" : "agent:triage" };
}

export function TaskAssignmentPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<(typeof PLACES)[number]>("Agent message");
  const [response, setResponse] = useState<AssignmentResponse>("sent");
  const [announce, setAnnounce] = useState("");

  const status: Record<AssignmentResponse, string> = {
    sent: "Sent. Waiting for Remediation to accept, decline or ask a question.",
    accepted: "Accepted. Remediation now owns this task.",
    declined: "Declined. Triage keeps the task and will look for another peer.",
    clarifying: "Remediation needs more detail before it decides. The task stays with Triage.",
  };
  const owners = [
    { name: TASK, owner: response === "accepted" ? "Remediation agent" : "Triage agent" },
    { name: "Draft the customer notice", owner: "Comms agent" },
    { name: "Update the on-call runbook", owner: "You" },
  ];

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as (typeof PLACES)[number]) }}
      state={{ label: "State", options: STATES, value: TO_STATE[response], onChange: (v) => setResponse(TO_RESPONSE[v as State]) }}
    >
      {place === "Agent message" ? (
        <pre aria-label="Message from one agent to another" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(message(response), null, 2)}</pre>
      ) : (
        <section aria-label="Task assignment" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col gap-0.5 border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Task assignment</p>
            <p className="text-xs leading-4 text-muted-foreground">Triage to Remediation · INC-4821</p>
          </div>
          <TaskAssignment
            className="rounded-none border-0 bg-transparent shadow-none"
            title={`Take over: ${TASK}`}
            from="Triage agent"
            to="Remediation agent"
            capability="Restart and roll back services"
            context="Alert INC-4821, 5xx at 4.1% since 03:38, release 2.18.5 deployed at 03:35."
            response={response}
            onRespond={(r) => { setResponse(r); setAnnounce(status[r]); }}
            question={QUESTION}
            owners={owners}
            status={status[response]}
          />
        </section>
      )}
    </LiveStage>
  );
}
