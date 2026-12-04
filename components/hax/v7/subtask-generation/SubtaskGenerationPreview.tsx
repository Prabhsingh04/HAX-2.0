"use client";
import { useState } from "react";
import { LiveStage } from "@/components/hax/v7/patterns/LiveStage";
import { SubtaskGeneration, type Subtask, type SubtaskPhase } from "@/components/hax/v7/subtask-generation/SubtaskGeneration";

// Subtask Generation's live preview (shadcn/ui). The draft is only an opening, so the content is
// simulated: moving checkout to a new payments service, broken into three subtasks. The states
// switch from the side panel, which follows clicks inside the pattern.

const PLACES = ["Shared UI"] as const;
const STATES = ["Proposed", "Editing", "Accepted", "Declined"] as const;
type State = (typeof STATES)[number];
const PHASE_OF: Record<State, SubtaskPhase> = { Proposed: "proposed", Editing: "editing", Accepted: "accepted", Declined: "declined" };
const STATE_OF: Record<SubtaskPhase, State> = { proposed: "Proposed", editing: "Editing", accepted: "Accepted", declined: "Declined" };

const SUBTASKS: Subtask[] = [
  { id: "s1", title: "Copy the card tokens to the new service", result: "All saved cards are available in the new vault.", after: [] },
  { id: "s2", title: "Route 5% of checkout traffic to the new service", result: "Error rate matches the current service for one hour.", after: [1] },
  { id: "s3", title: "Move all checkout traffic and retire the old service", result: "The old service receives no requests for 24 hours.", after: [1, 2] },
];

export function SubtaskGenerationPreview({ name }: { name: string }) {
  const [phase, setPhase] = useState<SubtaskPhase>("proposed");
  const [subtasks, setSubtasks] = useState(SUBTASKS);
  const [announce, setAnnounce] = useState("");

  const status: Record<SubtaskPhase, string> = {
    proposed: "Waiting for the operator. Nothing is tracked until you accept.",
    editing: "Editing the subtask titles. Nothing is tracked yet.",
    accepted: "Accepted. 3 subtasks are now tracked as children of Migrate checkout.",
    declined: "Declined. No subtasks were created; the task stays as one step.",
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Shared UI", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: STATE_OF[phase], onChange: (v) => setPhase(PHASE_OF[v as State]) }}
    >
      <section aria-label="Subtask proposal" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="border-b px-4 py-3">
          <p className="text-sm font-semibold leading-5">Migrate checkout is too big for one step</p>
          <p className="text-xs leading-4 text-muted-foreground">Proposed by the Planning agent · 3 subtasks</p>
        </div>
        <div className="px-4 py-4">
          <SubtaskGeneration
            parent="Migrate checkout to the new payments service"
            subtasks={subtasks}
            phase={phase}
            onPhaseChange={(p) => { setPhase(p); if (p === "accepted" || p === "declined") setAnnounce(status[p]); }}
            onTitleChange={(id, title) => setSubtasks((l) => l.map((s) => (s.id === id ? { ...s, title } : s)))}
            status={status[phase]}
          />
        </div>
      </section>
    </LiveStage>
  );
}
