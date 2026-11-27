"use client";
import { useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { CertaintyBoundary, type WorkflowStep } from "./CertaintyBoundary";

// Certainty Boundary's live preview (shadcn/ui), from the draft's two channels: the workflow in a
// settings panel, and the state signal the agent sends (JSON). Selecting a step in the panel moves
// the current step in the signal too. Data is simulated.

const PLACES = ["Settings panel", "State signal"] as const;

const STEPS: WorkflowStep[] = [
  { id: "01", name: "Fetch ticket", method: "Fixed API call", explain: "The same call runs every time, so the result does not vary.", input: "Ticket ID T-482", output: "Ticket fields and customer history", review: "No review gate" },
  { id: "02", name: "Choose response path", method: "Agent-selected", explain: "The agent picks the path from the ticket and the support policy.", input: "Ticket fields and support policy", output: "Refund or troubleshooting path", review: "Path shown to operator" },
  { id: "03", name: "Draft reply", method: "Generated content", explain: "The reply is generated from the selected path. It can vary even when the input is similar.", input: "Selected path and ticket context", output: "Proposed customer reply", review: "Operator reviews before send" },
];
const STATES = STEPS.map((s) => `Step ${s.id}: ${s.name}`);

const signal = (current: string) => ({
  type: "certainty-boundary",
  workflow: "Support ticket reply",
  agent: "Support Agent",
  steps: STEPS.map((s) => ({ id: s.id, name: s.name, execution: s.method, input: s.input, output: s.output, review: s.review })),
  current_step: current,
  downstream_state: "waiting_for_operator_review",
});

export function CertaintyBoundaryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<(typeof PLACES)[number]>("Settings panel");
  const [selected, setSelected] = useState("03");
  const [announce, setAnnounce] = useState("");
  const pick = (id: string) => { setSelected(id); setAnnounce(`Step ${id} selected.`); };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as (typeof PLACES)[number]) }}
      state={{ label: "Step", options: STATES, value: STATES[STEPS.findIndex((s) => s.id === selected)], onChange: (v) => pick(STEPS[STATES.indexOf(v)].id) }}
    >
      {place === "Settings panel" ? (
        <section aria-label="Support Agent settings" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col gap-0.5 border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Support Agent</p>
            <p className="text-xs leading-4 text-muted-foreground">Settings · Workflow</p>
          </div>
          <CertaintyBoundary
            className="rounded-none border-0 bg-transparent shadow-none"
            eyebrow="Workflow settings"
            title="Support ticket reply"
            subtitle="How each step produces its output"
            status="Review pending"
            steps={STEPS}
            selected={selected}
            onSelect={pick}
          />
        </section>
      ) : (
        <pre aria-label="State signal" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal(selected), null, 2)}</pre>
      )}
    </LiveStage>
  );
}
