"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "@/components/hax/v7/patterns/LiveStage";
import { AUTHORITY_LEVELS, AuthorityBoundary, AuthorityGradient, type AuthorityArea, type AuthorityLevel, type BoundaryPhase } from "@/components/hax/v7/authority-gradient/AuthorityGradient";

// Authority Gradient's live preview (shadcn/ui), from the draft: the Acme Renewal workspace with
// ten areas across three agents, the Finance Agent's approval gate for a 20% discount, and the
// authority message as JSON. The levels are shared by the settings panel and the signal, so a
// change in one shows in the other. The states switch from the side panel, which follows clicks
// inside the pattern. The data is simulated and nothing runs.

const PLACES = ["Settings panel", "Chat", "State signal"] as const;
const LEVEL_STATES = ["Default levels", "Level tightened", "Level loosened"] as const;
const CHAT_STATES = ["At the boundary", "Approved", "Held", "Asking a question"] as const;
type Place = (typeof PLACES)[number];

const A = (id: string, agent: string, area: string, risk: AuthorityArea["risk"], level: AuthorityLevel, setBy: AuthorityArea["setBy"]): AuthorityArea => ({ id, agent, area, risk, level, setBy });
const DEFAULTS: AuthorityArea[] = [
  A("fin-discount", "Finance Agent", "Approve discount", "Mid", "review", "agent"),
  A("fin-escalate", "Finance Agent", "Escalate to Director", "High", "ask", "operator"),
  A("fin-models", "Finance Agent", "Compute models", "Low", "alone", "operator"),
  A("fin-baseline", "Finance Agent", "Set baseline", "Mid", "review", "agent"),
  A("cs-health", "Customer Success Agent", "Assess health", "Low", "alone", "operator"),
  A("cs-churn", "Customer Success Agent", "Validate churn", "Mid", "review", "agent"),
  A("cs-patterns", "Customer Success Agent", "Build patterns", "Low", "alone", "operator"),
  A("sf-crm", "Salesforce Agent", "Update CRM", "Low", "alone", "operator"),
  A("sf-quality", "Salesforce Agent", "Flag quality", "Mid", "review", "agent"),
  A("sf-forecast", "Salesforce Agent", "Sync forecast", "Mid", "review", "operator"),
];
const rank = (l: AuthorityLevel) => AUTHORITY_LEVELS.findIndex((x) => x.id === l);
const JSON_LEVEL: Record<AuthorityLevel, string> = { suggest: "suggest", ask: "ask_first", review: "act_and_review", alone: "act_alone" };

export function AuthorityGradientPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Settings panel");
  const [areas, setAreas] = useState(DEFAULTS);
  const [change, setChange] = useState<"tightened" | "loosened" | null>(null);
  const [phase, setPhase] = useState<BoundaryPhase>("waiting");
  const [announce, setAnnounce] = useState("");

  const levelState = change === "tightened" ? "Level tightened" : change === "loosened" ? "Level loosened" : "Default levels";
  const chatState = phase === "approved" ? "Approved" : phase === "held" ? "Held" : phase === "asking" ? "Asking a question" : "At the boundary";
  const inChat = place === "Chat";

  const setLevel = (id: string, level: AuthorityLevel) => {
    const cur = areas.find((a) => a.id === id)!;
    if (cur.level === level) return;
    setChange(rank(level) < rank(cur.level) ? "tightened" : "loosened");
    setAreas((l) => l.map((a) => (a.id === id ? { ...a, level, setBy: "operator" } : a)));
    setAnnounce(`${cur.area} set to ${AUTHORITY_LEVELS[rank(level)].label}.`);
  };
  const setLevelState = (s: string) => {
    const next = DEFAULTS.map((a) => (s === "Level tightened" && a.id === "fin-discount" ? { ...a, level: "ask" as const, setBy: "operator" as const } : s === "Level loosened" && a.id === "fin-escalate" ? { ...a, level: "review" as const } : a));
    setAreas(next);
    setChange(s === "Level tightened" ? "tightened" : s === "Level loosened" ? "loosened" : null);
  };

  const gate = areas.find((a) => a.id === "fin-escalate")!;
  const status: Record<BoundaryPhase, string> = {
    waiting: "Waiting for the Director. The discount is not applied.",
    approved: "Approved. The 20% discount is applied and the Salesforce record is updated.",
    held: "Held. The agent keeps the offer at 15% and asks again if anything changes.",
    asking: "Ask your question. The discount stays on hold until you decide.",
  };
  const finance = areas.filter((a) => a.agent === "Finance Agent" && a.id !== "fin-baseline").map((a) => ({
    area: a.area, autonomy: JSON_LEVEL[a.level], risk: a.risk.toLowerCase(), set_by: a.setBy, ...(a.level === "ask" || a.level === "suggest" ? { boundary: "operator_decision" } : {}),
  }));

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={inChat
        ? { label: "State", options: CHAT_STATES, value: chatState, onChange: (v) => setPhase(v === "Approved" ? "approved" : v === "Held" ? "held" : v === "Asking a question" ? "asking" : "waiting") }
        : { label: "State", options: LEVEL_STATES, value: levelState, onChange: setLevelState }}
      width={640}
    >
      {place === "Settings panel" && (
        <section aria-label="Authority settings" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">How much can this agent decide</p>
            <p className="text-xs leading-4 text-muted-foreground">Acme Renewal</p>
          </div>
          <div className="px-4 py-4">
            <AuthorityGradient areas={areas} onLevelChange={setLevel} note="Acme Renewal · per-area autonomy sized to risk. Change a level to tighten or loosen it without pausing the agent." updated={change ? "set just now" : "set 4m ago"} />
          </div>
        </section>
      )}
      {inChat && (
        <AgentTurn>
          <p className="text-xs leading-4 text-muted-foreground">Acme Renewal · 4 humans · 3 agents</p>
          <AuthorityBoundary
            agent="Finance Agent"
            message="20% is above my own 15% ceiling, so this needs your sign-off. The case is solid: a validated multiplier, not a guess, plus real expansion exposure. Over to you, Priya."
            area={gate}
            approveLabel="Approve discount"
            phase={phase}
            onPhaseChange={(p) => { setPhase(p); if (p === "approved" || p === "held") setAnnounce(status[p]); }}
            onAsk={() => { setPhase("waiting"); setAnnounce("Question sent."); }}
            status={status[phase]}
          />
        </AgentTurn>
      )}
      {place === "State signal" && (
        <pre aria-label="Authority message from the agent" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">
          {JSON.stringify({ type: "authority-gradient", agent: "Finance Agent", workflows: finance }, null, 2)}
        </pre>
      )}
    </LiveStage>
  );
}
