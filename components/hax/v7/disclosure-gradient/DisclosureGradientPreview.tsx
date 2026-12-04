"use client";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { DisclosureGradient } from "@/components/hax/v7/disclosure-gradient/DisclosureGradient";
import { AGENTS, DEPTHS, HANDOFFS, INCIDENT, OUTCOME, REASONS, TRACE, type AgentId, type Depth } from "@/components/hax/v7/disclosure-gradient/model";

// Disclosure Gradient's live preview on v6 (shadcn/ui). Chat: the operator asks whether EU checkout
// is OK; the triage agent answers with the outcome, and the depth control opens why it holds, what
// each agent was asked and gave back, and the full trace. Shared UI: the same on the incident page.
// Updated: the result changed at 14:40, and each depth marks what's new until the operator has
// looked. State signal: the same as data. Simulated.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Outcome", "Why", "Who did what", "Full trace", "Updated"] as const;
const order = (d: Depth) => DEPTHS.findIndex((x) => x.id === d);

export function DisclosureGradientPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [depth, setDepth] = useState<Depth>("outcome");
  const [later, setLater] = useState(false);
  const [seen, setSeen] = useState<Depth[]>([]);
  const [agent, setAgent] = useState<"all" | AgentId>("all");
  const [announce, setAnnounce] = useState("");

  const onDepth = (d: Depth) => {
    // moving on from a depth counts as having looked at it and everything above it
    if (later) setSeen((s) => [...new Set([...s, ...DEPTHS.slice(0, order(depth) + 1).map((x) => x.id)])]);
    setDepth(d);
    const label = DEPTHS.find((x) => x.id === d)!.label;
    setAnnounce(d === "outcome" ? "Showing the outcome only." : `Showing detail down to: ${label}.`);
  };

  const state = later ? "Updated" : DEPTHS.find((x) => x.id === depth)!.label;
  const setState = (s: string) => {
    setAgent("all");
    setSeen([]);
    if (s === "Updated") { setLater(true); setDepth("outcome"); return; }
    setLater(false);
    setDepth(DEPTHS.find((x) => x.label === s)?.id ?? "outcome");
  };

  const gradient = <DisclosureGradient depth={depth} onDepth={onDepth} later={later} seen={seen} agent={agent} onAgent={setAgent} />;
  const o = later ? OUTCOME.later : OUTCOME.first;
  const signal = {
    type: "disclosure-gradient",
    incident: INCIDENT.id,
    outcome: { status: o.status, at: o.at, text: o.text, next: o.next, ...(later ? { was: OUTCOME.first.status } : {}) },
    depth,
    layers: {
      why: REASONS.filter((r) => later || !r.later).map((r) => ({ text: r.text, evidence: r.evidence })),
      who: HANDOFFS.filter((h) => later || !h.later).map((h) => ({ from: AGENTS[h.from], to: AGENTS[h.to], asked: h.asked, gave_back: h.gave, steps: h.steps })),
      trace: { events: TRACE.filter((e) => later || !e.later).length, filter: agent },
    },
    new_since_seen: later ? DEPTHS.filter((d) => d.id !== "outcome" && !seen.includes(d.id)).map((d) => d.id) : [],
    expects: ["read_outcome", "open_why", "open_who", "open_trace"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>Is EU checkout OK now?</UserTurn>
          {later && (
            <AgentTurn>
              <p className="text-sm leading-5 text-muted-foreground">14:09 · {OUTCOME.first.status}. {OUTCOME.first.text}</p>
            </AgentTurn>
          )}
          <AgentTurn>
            {later && <p className="text-xs font-medium leading-4 text-muted-foreground">Update from the {AGENTS.triage.toLowerCase()}</p>}
            {gradient}
          </AgentTurn>
        </>
      )}

      {place === "Shared UI" && (
        <Card className="gap-3">
          <CardHeader className="border-b [.border-b]:pb-3">
            <CardTitle>{INCIDENT.id} · {INCIDENT.title}</CardTitle>
            <CardDescription>Opened {INCIDENT.opened} · {Object.keys(AGENTS).length} agents, led by the {AGENTS.triage.toLowerCase()}</CardDescription>
          </CardHeader>
          <CardContent>{gradient}</CardContent>
        </Card>
      )}

      {place === "State signal" && (
        <pre data-pattern="disclosure-gradient" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
