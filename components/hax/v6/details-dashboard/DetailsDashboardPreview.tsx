"use client";
import { useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { DetailsDashboard, type DashboardStat } from "./DetailsDashboard";

// Details Dashboard's live preview (shadcn/ui): the draft's one channel, a shared UI. The recovered
// numbers are the draft's (payments-svc: 0.4%, 6, 820ms; peak 4.1%, recovered 03:48); the two
// earlier states show the same service while the incident ran. Refresh steps forward in time; the
// side panel can jump to any state. Data is simulated.

const PLACES = ["Shared UI"] as const;
const STATES = ["Incident live", "Recovering", "Recovered"] as const;
type State = (typeof STATES)[number];

const DATA: Record<State, { stats: DashboardStat[]; process: DashboardStat[]; updated: string }> = {
  "Incident live": {
    stats: [{ label: "Error rate", value: "4.1%", tone: "destructive" }, { label: "Replicas", value: "6" }, { label: "p99 latency", value: "3.2s", tone: "destructive" }],
    process: [{ label: "Peak 5xx", value: "4.1%" }, { label: "Recovered", value: "Not yet" }],
    updated: "Updated 03:41. The incident is still open.",
  },
  Recovering: {
    stats: [{ label: "Error rate", value: "1.2%", tone: "warning" }, { label: "Replicas", value: "6" }, { label: "p99 latency", value: "1.4s", tone: "warning" }],
    process: [{ label: "Peak 5xx", value: "4.1%" }, { label: "Recovered", value: "Not yet" }],
    updated: "Updated 03:45. Errors are falling after the restart.",
  },
  Recovered: {
    stats: [{ label: "Error rate", value: "0.4%", tone: "success" }, { label: "Replicas", value: "6" }, { label: "p99 latency", value: "820ms" }],
    process: [{ label: "Peak 5xx", value: "4.1%" }, { label: "Recovered", value: "03:48" }],
    updated: "Updated 03:48. The incident is closed.",
  },
};

export function DetailsDashboardPreview({ name }: { name: string }) {
  const [state, setState] = useState<State>("Recovered");
  const [announce, setAnnounce] = useState("");
  const d = DATA[state];

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Shared UI", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      <DetailsDashboard
        title="payments-svc"
        description="State of the one service the incident touched."
        stats={d.stats}
        process="checkout-latency incident"
        processStats={d.process}
        updated={d.updated}
        onRefresh={() => { const next = STATES[(STATES.indexOf(state) + 1) % STATES.length]; setState(next); setAnnounce(DATA[next].updated); }}
      />
    </LiveStage>
  );
}
