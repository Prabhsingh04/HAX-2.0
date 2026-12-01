"use client";
import { useState, type ReactNode } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { DisclosureGradient, type DisclosureLayer } from "./DisclosureGradient";

// Disclosure Gradient's live preview (shadcn/ui). The incident (INC-4821, Payments API) and the
// outcome are the draft's; the reasoning, handoffs and trace shown when a layer opens are simulated.
// The states switch from the side panel, which follows clicks inside the pattern.

const PLACES = ["Chat", "Shared UI"] as const;
const STATES = ["Outcome only", "Reasoning", "Agent handoffs", "Full trace"] as const;
const IDS = [null, "reasoning", "handoffs", "trace"] as const;
type Place = (typeof PLACES)[number];

const list = (rows: ReactNode[]) => <ul className="flex flex-col gap-1.5">{rows.map((r, i) => <li key={i}>{r}</li>)}</ul>;

const LAYERS: DisclosureLayer[] = [
  { id: "reasoning", label: "Show reasoning", hideLabel: "Hide reasoning", content: <p>Errors rose right after the retry-loop change shipped. Restarting the affected service was the smallest step that cleared the stuck connections, and it can be repeated safely if needed.</p> },
  { id: "handoffs", label: "Show agent handoffs", hideLabel: "Hide agent handoffs", content: list([
    "Monitor agent to Incident agent: error rate above threshold.",
    "Incident agent to Remediation agent: restart the affected service.",
    "Remediation agent to Incident agent: restart done, errors falling.",
  ]) },
  { id: "trace", label: "Open full trace", hideLabel: "Close full trace", content: list([
    <><span className="text-muted-foreground">13:58</span> Alert fired: 5xx rate 4.1%</>,
    <><span className="text-muted-foreground">14:03</span> Restart of payments-svc started</>,
    <><span className="text-muted-foreground">14:09</span> Restart finished, errors falling</>,
    <><span className="text-muted-foreground">14:12</span> Error rate back to baseline; incident marked resolved</>,
  ]) },
];

export function DisclosureGradientPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [open, setOpen] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const state = STATES[IDS.indexOf(open as (typeof IDS)[number])];
  const gradient = (
    <DisclosureGradient
      title="Incident mitigated"
      summary="Error rates returned to baseline after the affected service restarted."
      layers={LAYERS}
      open={open}
      onOpenChange={(id) => { setOpen(id); setAnnounce(id ? `${LAYERS.find((l) => l.id === id)?.label.replace(/^(Show|Open) /, "")} shown.` : "Detail hidden."); }}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setOpen(IDS[STATES.indexOf(v as (typeof STATES)[number])]) }}
    >
      {place === "Chat" ? (
        <>
          <UserTurn>Where are we on INC-4821?</UserTurn>
          <AgentTurn>
            <p className="text-xs leading-4 text-muted-foreground">Incident agent · 14:12</p>
            {gradient}
          </AgentTurn>
        </>
      ) : (
        <section aria-label="Incident summary" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Incident summary</p>
            <p className="text-xs leading-4 text-muted-foreground">Payments API / INC-4821 · Resolved · 14:12</p>
          </div>
          <div className="flex flex-col gap-3 px-4 py-4">
            {gradient}
            <p className="text-xs leading-4 text-muted-foreground">Updated by Incident agent · Trace retained for review</p>
          </div>
        </section>
      )}
    </LiveStage>
  );
}
