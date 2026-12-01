"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { DecisionLedger, DecisionRecord, type DecisionEntry, type DecisionPhase } from "./DecisionRecord";

// Decision Record's live preview (shadcn/ui). The sealed ledger (CHG-2224, CHG-2205, CHG-2218) is
// the draft's; the open proposal (restart svc-payments) and the alternatives are simulated because
// the draft's open state is only an opening. The variant switches between the proposed record and
// the sealed ledger; the states switch from the side panel, which follows clicks inside the pattern.

const PLACES = ["Chat", "Shared UI"] as const;
const VARIANTS = ["Proposed (open)", "Sealed (read-only)"] as const;
const PROPOSED_STATES = ["Proposed", "Adding context", "Declining", "Committed", "Declined"] as const;
const SEALED_STATES = ["Sealed", "Reasons shown", "Exported"] as const;
type Place = (typeof PLACES)[number];
type Variant = (typeof VARIANTS)[number];

const PROPOSAL: DecisionEntry = {
  id: "CHG-2231", title: "Restart svc-payments", reference: "CHG-2231", outcome: "proposed",
  agentReason: "Checkout errors rose after the retry-loop change, and a restart clears the stuck connections.",
  alternatives: [{ title: "Scale to six instances", why: "adds capacity but leaves the stuck connections." }, { title: "Wait and watch", why: "errors may keep rising meanwhile." }],
  policy: "Change policy 4.1",
};

const SEALED: DecisionEntry[] = [
  { id: "CHG-2224", title: "Scale svc-payments to six instances", reference: "CHG-2224", outcome: "declined", agentReason: "Request rate has doubled and latency is climbing at the current instance count.", operatorReason: "The traffic is a load test finance is running against staging credentials. It ends at 18:00. Scaling would hide the misrouting rather than fix it.", alternatives: [{ title: "Throttle the traffic source", why: "needs a routing change the agent cannot make." }, { title: "Do nothing", why: "latency keeps climbing." }], policy: "Change policy 4.1", sealed: "Sealed 8 days ago" },
  { id: "CHG-2205", title: "Roll svc-payments back to build 812", reference: "CHG-2205", outcome: "agent", agentReason: "Error rate crossed the alert threshold nine minutes after deploy.", alternatives: [{ title: "Restart the service", why: "does not remove the faulty build." }, { title: "Switch off the new feature flag", why: "the flag was not the source of the errors." }], policy: "Change policy 2.9", sealed: "Sealed 12 days ago" },
  { id: "CHG-2218", title: "Drain edge-router-4", reference: "CHG-2218", outcome: "context", agentReason: "Peer capacity covers the load and the maintenance window opens in twenty minutes.", operatorReason: "Draining now because the vendor engineer is on site today and will not be back this quarter.", alternatives: [{ title: "Wait for the maintenance window", why: "delays the work by twenty minutes." }, { title: "Drain edge-router-3 instead", why: "it carries more of the load." }], policy: "Change policy 7.3", sealed: "Sealed 19 days ago" },
];

export function DecisionRecordPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [variant, setVariant] = useState<Variant>("Proposed (open)");
  const [entry, setEntry] = useState<DecisionEntry>(PROPOSAL);
  const [phase, setPhase] = useState<DecisionPhase>("proposed");
  const [open, setOpen] = useState<string[]>([]);
  const [exported, setExported] = useState(false);
  const [announce, setAnnounce] = useState("");

  const proposed = variant === "Proposed (open)";
  const state = proposed
    ? phase === "context" ? "Adding context" : phase === "declining" ? "Declining" : phase === "sealed" ? (entry.outcome === "declined" ? "Declined" : "Committed") : "Proposed"
    : exported ? "Exported" : open.length ? "Reasons shown" : "Sealed";

  const seal = (outcome: "agent" | "context" | "declined", operatorReason?: string) => {
    setEntry({ ...PROPOSAL, outcome, operatorReason, sealed: "Sealed just now" });
    setPhase("sealed");
    setAnnounce(outcome === "declined" ? "Declined and sealed." : "Committed and sealed.");
  };
  const setState = (s: string) => {
    if (proposed) {
      setEntry(PROPOSAL); setPhase("proposed");
      if (s === "Adding context") setPhase("context");
      if (s === "Declining") setPhase("declining");
      if (s === "Committed") { setEntry({ ...PROPOSAL, outcome: "agent", sealed: "Sealed just now" }); setPhase("sealed"); }
      if (s === "Declined") { setEntry({ ...PROPOSAL, outcome: "declined", operatorReason: "Wait for the code fix first; restarting now would drop the retry queue.", sealed: "Sealed just now" }); setPhase("sealed"); }
    } else {
      setOpen(s === "Reasons shown" ? [SEALED[0].id] : []);
      setExported(s === "Exported");
    }
  };
  const reset = (v: Variant) => { setVariant(v); setEntry(PROPOSAL); setPhase("proposed"); setOpen([]); setExported(false); };

  const record = (
    <DecisionRecord
      entry={entry}
      phase={phase}
      onPhaseChange={setPhase}
      onCommit={(note) => seal(note ? "context" : "agent", note || undefined)}
      onDecline={(reason) => seal("declined", reason)}
      expanded={open.includes(entry.id)}
      onExpandedChange={(x) => setOpen(x ? [entry.id] : [])}
    />
  );
  const ledger = (
    <DecisionLedger
      entries={SEALED}
      expanded={open}
      onExpandedChange={(id, x) => setOpen((l) => (x ? [...l, id] : l.filter((i) => i !== id)))}
      exported={exported}
      onExport={() => { setExported(true); setAnnounce("Audit packet exported."); }}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      variant={{ label: "Record", options: VARIANTS, value: variant, onChange: (v) => reset(v as Variant) }}
      state={{ label: "State", options: proposed ? PROPOSED_STATES : SEALED_STATES, value: state, onChange: setState }}
      width={640}
    >
      {place === "Chat" ? (
        <AgentTurn>
          <p className="text-sm leading-5">{proposed ? "I'd like to restart svc-payments. Review my reasons before I commit." : "These are the sealed decision records for svc-payments."}</p>
          {proposed ? record : ledger}
        </AgentTurn>
      ) : (
        <section aria-label={proposed ? "Change record" : "Sealed decision records"} className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">{proposed ? "Change record" : "Sealed decision records"}</p>
            <p className="text-xs leading-4 text-muted-foreground">Network ops · svc-payments{proposed ? "" : " · 3 sealed"}</p>
          </div>
          <div className="px-4 py-4">{proposed ? record : ledger}</div>
        </section>
      )}
    </LiveStage>
  );
}
