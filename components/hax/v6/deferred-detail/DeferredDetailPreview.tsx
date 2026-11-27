"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { DeferredDetail, type DeferredPhase } from "./DeferredDetail";

// Deferred Detail's live preview (shadcn/ui), from the draft's two channels: a chat message from the
// migration agent and a shared UI inside the migration program. The draft shows the Evaluation
// phase; Pilot and Rollout follow the pattern's steps (new evidence changes the earlier assumption,
// then the result and next owner are handed on). Data is simulated.

const PLACES = ["Chat", "Shared UI"] as const;
const STATES = ["Evaluation", "Pilot", "Rollout"] as const;

const PHASES: DeferredPhase[] = [
  {
    id: "Evaluation", name: "Evaluation", heading: "Vendor selected; capacity stays open", status: "Decision deferred", tone: "warning",
    summary: "The integration and cost checks support a limited pilot. Production sizing needs real traffic data.",
    decision: "Production capacity · undecided", progress: 10,
    why: "The evaluation has no representative peak load measurement.", evidence: "A limited pilot must measure transaction peaks.", gate: "Start pilot with the selected vendor",
    owner: "Platform engineering", note: "Capacity held",
  },
  {
    id: "Pilot", name: "Pilot", heading: "Pilot peaked at 1,200 transactions a minute", status: "Gate ready", tone: "success",
    summary: "The pilot measured real peaks, which changes the earlier assumption. Production sizing can now be decided.",
    decision: "Production capacity · ready to decide", progress: 70,
    why: "Evaluation had no representative peak load measurement.", evidence: "Pilot traffic peaked at 1,200 a minute over 14 days.", gate: "Set rollout capacity from the measured peak",
    owner: "Platform engineering", note: "Demand measured",
  },
  {
    id: "Rollout", name: "Rollout", heading: "Capacity set to 1,800 transactions a minute", status: "Decided", tone: "muted",
    summary: "Rollout capacity is 1.5 times the pilot peak. The decision and its evidence are recorded for the handoff.",
    decision: "Production capacity · decided", progress: 100,
    why: "The pilot supplied the missing peak measurement.", evidence: "1,200 a minute at peak, with 1.5 times headroom.", gate: "Hand rollout to the on-call team",
    owner: "Site reliability", note: "Target set",
  },
];
const MESSAGES: Record<string, string> = {
  Evaluation: "Evaluation is complete. I'm leaving rollout capacity open until the pilot measures actual demand.",
  Pilot: "The pilot is done. Real peaks changed my earlier assumption, so I can now decide rollout capacity.",
  Rollout: "Capacity is decided and recorded. Rollout passes to site reliability.",
};

export function DeferredDetailPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<(typeof PLACES)[number]>("Chat");
  const [current, setCurrent] = useState("Evaluation");
  const [announce, setAnnounce] = useState("");
  const pick = (id: string) => { setCurrent(id); setAnnounce(`Phase: ${id}.`); };
  const detail = <DeferredDetail phases={PHASES} current={current} onCurrentChange={pick} className={place === "Shared UI" ? "rounded-none border-0 bg-transparent shadow-none" : undefined} />;

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as (typeof PLACES)[number]) }}
      state={{ label: "Phase", options: STATES, value: current, onChange: pick }}
      width={680}
    >
      {place === "Chat" ? (
        <AgentTurn>
          <p className="text-xs leading-4 text-muted-foreground">Payments migration · MIG-1842</p>
          <p className="text-sm leading-5">{MESSAGES[current]}</p>
          {detail}
        </AgentTurn>
      ) : (
        <section aria-label="Phase decisions" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col gap-0.5 border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Phase decisions</p>
            <p className="text-xs leading-4 text-muted-foreground">Migration program · MIG-1842 · Current owner {PHASES.find((p) => p.id === current)?.owner}</p>
          </div>
          {detail}
        </section>
      )}
    </LiveStage>
  );
}
