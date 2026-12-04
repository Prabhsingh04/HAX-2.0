"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { TaskCreation, type TaskCreationPhase, type TaskFields } from "@/components/hax/v7/task-creation/TaskCreation";

// Task Creation's live preview (shadcn/ui), from the draft's two channels: chat and a shared UI.
// The request is the incident review for payments-svc; the states switch from the side panel, which
// follows clicks inside the pattern. Data is simulated and no task is really created.

const PLACES = ["Chat", "Shared UI"] as const;
const STATES = ["Proposed", "Editing", "Created", "Declined"] as const;
type State = (typeof STATES)[number];
const TO_STATE: Record<TaskCreationPhase, State> = { proposed: "Proposed", editing: "Editing", created: "Created", declined: "Declined" };
const TO_PHASE = Object.fromEntries(Object.entries(TO_STATE).map(([p, s]) => [s, p])) as Record<State, TaskCreationPhase>;

const PROPOSED: TaskFields = { name: "Write the payments-svc incident review", result: "A one-page review with the timeline, cause and follow-ups", owner: "Triage agent" };
const OTHERS = [
  { name: "Rotate the payments-svc API keys", owner: "Remediation agent", status: "In progress" },
  { name: "Update the on-call runbook", owner: "You", status: "Not started" },
];
const EDITED: TaskFields = { ...PROPOSED, result: "A one-page review with the timeline, cause and follow-ups, ready for Friday" };

export function TaskCreationPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<(typeof PLACES)[number]>("Chat");
  const [phase, setPhase] = useState<TaskCreationPhase>("proposed");
  const [task, setTask] = useState<TaskFields>(PROPOSED);
  const [draft, setDraft] = useState<TaskFields>(PROPOSED);
  const [announce, setAnnounce] = useState("");

  const status: Record<TaskCreationPhase, string> = {
    proposed: "Proposed. Nothing is created until you accept.",
    editing: "Change any field, then create the task.",
    created: "Task created and added to your tasks.",
    declined: "Declined. No task was created.",
  };
  const setPhaseTo = (p: TaskCreationPhase) => {
    setPhase(p);
    if (p === "editing") setDraft(task);
    if (p === "declined") setAnnounce("Task declined.");
  };
  const setState = (s: State) => {
    const p = TO_PHASE[s];
    setPhase(p);
    if (p === "proposed" || p === "declined") setTask(PROPOSED);
    if (p === "editing") setDraft(task);
    if (p === "created") setTask((t) => (t === PROPOSED ? EDITED : t));
  };

  const card = (
    <TaskCreation
      title="I plan to write the incident review"
      reason="This request needs several steps, so I'd like to track it as a task."
      task={task}
      draft={draft}
      onDraftChange={setDraft}
      phase={phase}
      onPhaseChange={setPhaseTo}
      onCreate={(t) => { setTask(t); setPhase("created"); setAnnounce("Task created."); }}
      tracked={OTHERS}
      status={status[phase]}
      className={place === "Shared UI" ? "rounded-none border-0 bg-transparent shadow-none" : undefined}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as (typeof PLACES)[number]) }}
      state={{ label: "State", options: STATES, value: TO_STATE[phase], onChange: (v) => setState(v as State) }}
    >
      {place === "Chat" ? (
        <>
          <UserTurn>Can you write up Tuesday's payments-svc incident and get it ready for Friday?</UserTurn>
          <AgentTurn>{card}</AgentTurn>
        </>
      ) : (
        <section aria-label="Task creation" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col gap-0.5 border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Task creation</p>
            <p className="text-xs leading-4 text-muted-foreground">Proposed by Triage · payments-svc</p>
          </div>
          {card}
        </section>
      )}
    </LiveStage>
  );
}
