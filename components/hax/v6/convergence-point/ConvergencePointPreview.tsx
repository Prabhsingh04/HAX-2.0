"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { ConvergencePoint, type ConvergedDecision, type DivergedDecision, type Resolution } from "./ConvergencePoint";

// Convergence Point's live preview (shadcn/ui), from the draft's three channels: a shared UI card, a
// chat message from Themis carrying it, and the shared record (JSON). The four agents, the four
// converged decisions and the two diverged ones (failover path, vendor scope) are the draft's; the
// candidate answers and evidence for each are written from Themis's message. The states switch from
// the side panel, which follows clicks inside the pattern. Data is simulated.

const PLACES = ["Shared UI", "Chat", "Shared record"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Two open", "One adopted", "All adopted", "Impasse flagged"] as const;
type State = (typeof STATES)[number];

const AGENTS = ["Prometheus", "Themis", "Athena", "Hermes"];
const CONVERGED: ConvergedDecision[] = [
  { id: "topology", label: "Hybrid topology", answer: "agreed by all four" },
  { id: "compliance", label: "Both compliant", answer: "agreed by all four" },
  { id: "telemetry", label: "Telemetry format", answer: "agreed by all four" },
  { id: "runbook", label: "Runbook owners", answer: "agreed by all four" },
];
const DIVERGED: DivergedDecision[] = [
  {
    id: "failover", label: "Failover path",
    options: [
      { value: "osaka", answer: "Fail over to Osaka", agents: ["Prometheus", "Hermes"], evidence: "lowest latency to the primary data centre" },
      { value: "region", answer: "Keep redundancy in-region", agents: ["Themis", "Athena"], evidence: "keeps customer data inside the region" },
    ],
  },
  {
    id: "vendor", label: "Vendor scope",
    options: [
      { value: "narrow", answer: "Network and edge only", agents: ["Prometheus", "Athena"], evidence: "smaller contract, faster to sign" },
      { value: "wide", answer: "Network, edge and monitoring", agents: ["Themis", "Hermes"], evidence: "one vendor owns the whole path" },
    ],
  },
];

const PRESET: Record<State, Record<string, Resolution>> = {
  "Two open": {},
  "One adopted": { failover: { kind: "adopted", value: "region" } },
  "All adopted": { failover: { kind: "adopted", value: "region" }, vendor: { kind: "adopted", value: "narrow" } },
  "Impasse flagged": { failover: { kind: "adopted", value: "region" }, vendor: { kind: "impasse" } },
};

export function ConvergencePointPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [resolutions, setResolutions] = useState<Record<string, Resolution>>({});
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [announce, setAnnounce] = useState("");

  const adopted = DIVERGED.filter((d) => resolutions[d.id]?.kind === "adopted").length;
  const impasse = DIVERGED.some((d) => resolutions[d.id]?.kind === "impasse");
  const state: State = impasse ? "Impasse flagged" : adopted === 2 ? "All adopted" : adopted === 1 ? "One adopted" : "Two open";
  const setState = (s: State) => {
    const next = PRESET[s];
    setResolutions(next);
    setChoices(Object.fromEntries(Object.entries(next).flatMap(([k, r]) => (r.kind === "adopted" ? [[k, r.value]] : []))));
  };
  const resolve = (id: string, r: Resolution | null, msg: string) => {
    setResolutions((x) => { const n = { ...x }; if (r) n[id] = r; else delete n[id]; return n; });
    setAnnounce(msg);
  };

  const record = {
    channel: "shared_record", pattern: "convergence-point", mode: "resolve", level: "L3",
    from: "agent:themis", to: ["peer_agent", "operator"],
    opens_with: "We disagree on failover path and vendor scope",
    trigger: "Sub-agents disagree",
    expects: ["adopt", "flag impasse"],
    decisions: DIVERGED.map((d) => {
      const r = resolutions[d.id];
      return { id: d.id, status: r?.kind === "adopted" ? "adopted" : r?.kind === "impasse" ? "impasse" : "open", ...(r?.kind === "adopted" ? { answer: d.options.find((o) => o.value === r.value)?.answer } : {}) };
    }),
  };

  const card = (
    <ConvergencePoint
      title="Agent convergence timeline"
      room="Mission room · Mythos Corp routing"
      agents={AGENTS}
      converged={CONVERGED}
      diverged={DIVERGED}
      choices={choices}
      onChoose={(id, v) => setChoices((c) => ({ ...c, [id]: v }))}
      resolutions={resolutions}
      onAdopt={(id, v) => resolve(id, { kind: "adopted", value: v }, "Answer adopted.")}
      onImpasse={(id) => resolve(id, { kind: "impasse" }, "Impasse flagged.")}
      onReopen={(id) => { resolve(id, null, "Reopened."); }}
      footer="Four streams · live"
      className={place === "Shared UI" ? "rounded-none border-0 bg-transparent shadow-none" : undefined}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
      width={680}
    >
      {place === "Shared UI" && (
        <section aria-label="Convergence point" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col gap-0.5 border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Routing decisions</p>
            <p className="text-xs leading-4 text-muted-foreground">Mission room · four agents</p>
          </div>
          {card}
        </section>
      )}
      {place === "Chat" && (
        <AgentTurn>
          <p className="text-sm leading-5">Two decisions are still open. Prometheus and Hermes lean Osaka for failover; Themis and Athena want in-region redundancy. Vendor scope is split the other way. The view shows where agents converged and where they are still negotiating.</p>
          {card}
        </AgentTurn>
      )}
      {place === "Shared record" && <pre aria-label="Shared record" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(record, null, 2)}</pre>}
    </LiveStage>
  );
}
