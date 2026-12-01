"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { CredentialBoundary, type BoundaryAgent, type BoundaryPhase } from "./CredentialBoundary";

// Credential Boundary's live preview (shadcn/ui), from the draft's three channels: a shared UI card,
// a chat message from the Crime Agent carrying that card with the operator's actions, and the shared
// record (JSON). The loan review is the draft's. The states switch from the side panel, which
// follows clicks inside the pattern. Data is simulated.

const PLACES = ["Shared UI", "Chat", "Shared record"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Open", "Policy shown", "Adding context", "Context shared", "Access requested", "Deferred"] as const;
type State = (typeof STATES)[number];

const AGENTS: [BoundaryAgent, BoundaryAgent] = [
  { name: "Crime Agent", finding: "Risk elevated to HIGH", reasoning: "Detected structuring pattern", blind: "Cannot see credit, income" },
  { name: "Credit Agent", finding: "Verified income, employment", reasoning: "Approved on credit criteria", blind: "Cannot see crime flags" },
];
const POLICY = "Each agent sees only the data in its own scope. Conclusions pass through compliance's policy broker; restricted inputs are never shared between agents.";

export function CredentialBoundaryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [phase, setPhase] = useState<BoundaryPhase>("open");
  const [policyOpen, setPolicyOpen] = useState(false);
  const [context, setContext] = useState("");
  const [announce, setAnnounce] = useState("");

  const status: Record<BoundaryPhase, string> = {
    open: "Waiting for the operator. Neither agent's access has changed.",
    adding: "Write context both agents may use. It carries no restricted data.",
    context: "Context shared with both agents. Their access is unchanged; they will reason again.",
    requested: "Temporary access requested from compliance. Nothing is shared until they approve.",
    deferred: "Deferred. The case stays flagged for manual review.",
  };
  const state: State = policyOpen ? "Policy shown" : phase === "adding" ? "Adding context" : phase === "context" ? "Context shared" : phase === "requested" ? "Access requested" : phase === "deferred" ? "Deferred" : "Open";
  const setState = (s: State) => {
    setPolicyOpen(s === "Policy shown");
    setPhase(s === "Adding context" ? "adding" : s === "Context shared" ? "context" : s === "Access requested" ? "requested" : s === "Deferred" ? "deferred" : "open");
  };
  const record = {
    channel: "shared_record", pattern: "credential-boundary", mode: "coordinate", level: "L3",
    from: "agent:crime", to: ["agent:credit", "operator"],
    opens_with: "Let's work on the loan review together",
    trigger: "A task needs data no single agent may hold",
    expects: ["act jointly"],
    boundary: { crime: { cannot_see: ["credit", "income"] }, credit: { cannot_see: ["crime flags"] } },
    state: state === "Open" || state === "Policy shown" || state === "Adding context" ? "waiting_for_operator" : state === "Context shared" ? "context_shared" : state === "Access requested" ? "access_requested" : "deferred",
  };

  const card = (
    <CredentialBoundary
      title="Credential Boundary"
      caseLabel="Loan review"
      agents={AGENTS}
      outcome="Flagged for manual review. Neither agent could resolve the conflict alone, because neither could see the other's data."
      setBy="Boundary set by compliance"
      flagged="Flagged 2m ago"
      policy={POLICY}
      policyOpen={policyOpen}
      onPolicyOpenChange={setPolicyOpen}
      phase={phase}
      onPhaseChange={(p) => { setPhase(p); if (p === "requested" || p === "deferred") setAnnounce(status[p]); }}
      context={context}
      onContextChange={setContext}
      onAddContext={() => { setPhase("context"); setAnnounce(status.context); }}
      status={status[phase]}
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
        <section aria-label="Credential boundary" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="flex flex-col gap-0.5 border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Loan review</p>
            <p className="text-xs leading-4 text-muted-foreground">Crime Agent and Credit Agent · flagged 2m ago</p>
          </div>
          {card}
        </section>
      )}
      {place === "Chat" && (
        <AgentTurn>
          <p className="text-sm leading-5">I've flagged a structuring pattern and elevated the risk score to HIGH. I can't see the applicant's credit or income data, that's outside my access boundary. The Credit Agent is reasoning from the lending side. We need both perspectives before this loan can close.</p>
          {card}
        </AgentTurn>
      )}
      {place === "Shared record" && <pre aria-label="Shared record" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(record, null, 2)}</pre>}
    </LiveStage>
  );
}
