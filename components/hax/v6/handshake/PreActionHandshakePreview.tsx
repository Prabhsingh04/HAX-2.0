"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { PreActionHandshake, type HandshakeDecision, type HandshakeOption, type HandshakeStep } from "./PreActionHandshake";

// Pre-Action Handshake's live preview (shadcn/ui), from the draft's two cases: confirm one proposed
// action, or choose from the available ones. The states switch from the side panel, which follows
// clicks inside the pattern. The incident (INC-4821, checkout-api) is the draft's; the data is
// simulated and nothing runs.

const PLACES = ["Chat"] as const;
const VARIANTS = ["Confirm an action", "Choose an action"] as const;
const STATES = ["Waiting", "Correcting", "Correction sent", "Authorized", "Declined", "Deferred"] as const;
type Variant = (typeof VARIANTS)[number];
type State = (typeof STATES)[number];

const TO_STATE: Record<HandshakeDecision, State> = { pending: "Waiting", correcting: "Correcting", corrected: "Correction sent", authorized: "Authorized", declined: "Declined", deferred: "Deferred" };
const TO_DECISION = Object.fromEntries(Object.entries(TO_STATE).map(([d, s]) => [s, d])) as Record<State, HandshakeDecision>;

const OBSERVED: HandshakeStep = { label: "Observed", text: "Metrics agent reports 5xx errors rose from 0.4% to 4.1% over the last 8 minutes, just after release 2.18.5." };
const INTERPRETED: HandshakeStep = { label: "Interpreted", text: "The timing suggests release 2.18.5 introduced a regression." };

const OPTIONS: HandshakeOption[] = [
  { value: "rollback", title: "Roll back", impact: "Affects all checkout traffic; reversible by redeploying 2.18.5." },
  { value: "restart", title: "Restart the service", impact: "Briefly interrupts checkout requests and keeps the current release." },
  { value: "monitor", title: "Keep monitoring", impact: "Leaves production unchanged; elevated errors may continue during observation." },
];

const CASES: Record<Variant, { title: string; proposed: string; impact: string; authorize: string; pending: string }> = {
  "Confirm an action": {
    title: "Before I roll back checkout-api",
    proposed: "Roll back checkout-api to release 2.18.4.",
    impact: "Affects all checkout traffic; reversible by redeploying 2.18.5.",
    authorize: "Authorize rollback",
    pending: "Waiting for the operator. No action has been taken.",
  },
  "Choose an action": {
    title: "How should I respond to checkout errors?",
    proposed: "Choose rollback, restart, or continued monitoring from the available actions below.",
    impact: "Review each action's consequences before selecting.",
    authorize: "Authorize selected action",
    pending: "Choose an action, then authorize it. Selecting an option alone does not authorize execution.",
  },
};

export function PreActionHandshakePreview({ name }: { name: string }) {
  const [variant, setVariant] = useState<Variant>("Confirm an action");
  const [decision, setDecision] = useState<HandshakeDecision>("pending");
  const [selected, setSelected] = useState<string | null>(null);
  const [correction, setCorrection] = useState("");
  const [announce, setAnnounce] = useState("");

  const c = CASES[variant];
  const choose = variant === "Choose an action";
  const action = choose ? OPTIONS.find((o) => o.value === selected)?.title.toLowerCase() ?? "the selected action" : "the rollback";
  const status: Record<HandshakeDecision, string> = {
    pending: c.pending,
    correcting: "Correcting the plan. Nothing runs until you make a fresh decision.",
    corrected: "Correction sent. The agent will come back with a revised plan for a fresh decision; nothing has run.",
    authorized: `Authorized by you at 03:46. The agent can now ${choose ? action : "roll back checkout-api to 2.18.4"}.`,
    declined: `Declined at 03:46. The agent won't run ${action}.`,
    deferred: "Deferred. The agent will hold the action and ask again in 15 minutes; nothing has run.",
  };

  const decide = (d: HandshakeDecision) => {
    setDecision(d);
    if (d === "pending") setCorrection("");
    setAnnounce(d === "pending" || d === "correcting" ? "" : status[d]);
  };
  const setState = (s: State) => {
    const d = TO_DECISION[s];
    setDecision(d);
    if (choose && (d === "authorized" || d === "declined")) setSelected((v) => v ?? "rollback");
    setCorrection(d === "corrected" ? "Roll back only the payment step, not the whole release." : d === "correcting" ? correction : "");
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Chat", onChange: () => {} }}
      variant={{ label: "Number of available actions", options: VARIANTS, value: variant, onChange: (v) => { setVariant(v as Variant); setDecision("pending"); setSelected(null); setCorrection(""); } }}
      state={{ label: "State", options: STATES, value: TO_STATE[decision], onChange: (v) => setState(v as State) }}
      width={640}
    >
      <AgentTurn>
        <p className="text-xs leading-4 text-muted-foreground">INC-4821 · Checkout error rate elevated</p>
        <PreActionHandshake
          title={c.title}
          flow={[OBSERVED, INTERPRETED, { label: "Proposed", text: c.proposed }]}
          impact={c.impact}
          options={choose ? OPTIONS : undefined}
          selected={selected}
          onSelect={setSelected}
          authorizeLabel={c.authorize}
          decision={decision}
          onDecision={decide}
          status={status[decision]}
          correction={correction}
          onCorrectionChange={setCorrection}
        />
      </AgentTurn>
    </LiveStage>
  );
}
