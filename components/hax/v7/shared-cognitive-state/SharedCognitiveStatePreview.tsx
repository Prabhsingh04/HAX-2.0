"use client";
import { useState } from "react";
import { LiveStage } from "@/components/hax/v7/patterns/LiveStage";
import { SharedCognitiveState, type SharedItem } from "@/components/hax/v7/shared-cognitive-state/SharedCognitiveState";

// Shared Cognitive State's live preview (shadcn/ui). The draft is only an opening, so the content is
// simulated: a checkout migration shared by three teams. Settling an item (confirm an assumption,
// settle a conflict, answer a question) is the interaction; the side panel counts how many are
// settled and follows clicks inside the pattern.

const PLACES = ["Shared UI"] as const;
const STATES = ["All open", "One settled", "Two settled", "All settled"] as const;
type State = (typeof STATES)[number];

const ITEMS: SharedItem[] = [
  { id: "goal", kind: "goal", text: "Move checkout to the new payments service by November 30.", owner: "Payments team" },
  { id: "a1", kind: "assumption", text: "Retries stay capped at three per request.", owner: "Payments team", action: "Confirm" },
  { id: "c1", kind: "conflict", text: "Payments plans a Friday release, but Platform has a change freeze from Thursday.", owner: "Payments and Platform", action: "Move release to Wednesday" },
  { id: "q1", kind: "question", text: "Who owns the rollback runbook?", owner: "Open", action: "Assign to Platform" },
];
const SETTLED: Record<string, string> = { a1: "Confirmed", c1: "Release moved to Wednesday", q1: "Assigned to Platform" };
const ORDER = ["a1", "c1", "q1"];

export function SharedCognitiveStatePreview({ name }: { name: string }) {
  const [done, setDone] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");

  const state = STATES[done.length];
  const items = ITEMS.map((i) => (done.includes(i.id) ? { ...i, settled: SETTLED[i.id], settledBy: "you", owner: i.id === "q1" ? "Platform team" : i.owner } : i));
  const status = done.length === 0 ? "3 items are open. Every team and agent sees the same list." : done.length === 3 ? "All settled. The agents will work from these decisions." : `${3 - done.length} still open. The agents already work from what you settled.`;

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Shared UI", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setDone(ORDER.slice(0, STATES.indexOf(v as State))) }}
    >
      <section aria-label="Checkout migration" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="border-b px-4 py-3">
          <p className="text-sm font-semibold leading-5">Checkout migration</p>
          <p className="text-xs leading-4 text-muted-foreground">Shared by Payments, Platform and Support · 4 agents</p>
        </div>
        <div className="px-4 py-4">
          <SharedCognitiveState
            items={items}
            onSettle={(id) => { setDone((d) => (d.includes(id) ? d : [...d, id])); setAnnounce(`${SETTLED[id]}.`); }}
            status={status}
          />
        </div>
      </section>
    </LiveStage>
  );
}
