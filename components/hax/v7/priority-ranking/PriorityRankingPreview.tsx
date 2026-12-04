"use client";
import { useState } from "react";
import { LiveStage } from "@/components/hax/v7/patterns/LiveStage";
import { PriorityRanking, type RankedTask } from "@/components/hax/v7/priority-ranking/PriorityRanking";

// Priority Ranking's live preview (shadcn/ui). The draft is only an opening, so the content is
// simulated: four pending tasks on the payments incident. Moving a task and accepting are the
// interactions; the side panel follows clicks inside the pattern.

const PLACES = ["Shared UI"] as const;
const STATES = ["Proposed order", "Reordered by you", "Accepted"] as const;
type State = (typeof STATES)[number];

const TASKS: RankedTask[] = [
  { id: "restart", title: "Restart payments-svc", reason: "Checkout errors are rising, and each minute costs orders." },
  { id: "key", title: "Rotate the expiring API key", reason: "It expires in 2 days and would stop the nightly sync." },
  { id: "runbook", title: "Update the runbook for retry limits", reason: "No customer impact; can wait for a quiet hour." },
  { id: "vendor", title: "Reply to the vendor about the invoice", reason: "Not urgent; there is no deadline this week." },
];
const BASE = TASKS.map((t) => t.id);
const MINE = ["key", "restart", "runbook", "vendor"];

export function PriorityRankingPreview({ name }: { name: string }) {
  const [order, setOrder] = useState<string[]>(BASE);
  const [accepted, setAccepted] = useState(false);
  const [announce, setAnnounce] = useState("");

  const changed = order.join() !== BASE.join();
  const state: State = accepted ? "Accepted" : changed ? "Reordered by you" : "Proposed order";
  const status: Record<State, string> = {
    "Proposed order": "Ranked by urgency and impact. Accept it or move tasks up and down.",
    "Reordered by you": "You changed the order. Accepting it tells the agent how you weigh these tasks.",
    Accepted: changed ? "Order accepted. The agent will rank deadline-driven tasks higher next time." : "Order accepted. The agent keeps its weighting.",
  };

  const tasks = order.map((id) => TASKS.find((t) => t.id === id)!);
  const move = (id: string, dir: "up" | "down") => setOrder((o) => {
    const i = o.indexOf(id), j = dir === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= o.length) return o;
    const n = [...o]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });
  const setState = (s: State) => {
    setOrder(s === "Proposed order" ? BASE : MINE);
    setAccepted(s === "Accepted");
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Shared UI", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      <section aria-label="Pending tasks" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="border-b px-4 py-3">
          <p className="text-sm font-semibold leading-5">Pending tasks</p>
          <p className="text-xs leading-4 text-muted-foreground">INC-2231 · ranked by the Triage agent</p>
        </div>
        <div className="px-4 py-4">
          <PriorityRanking
            tasks={tasks}
            onMove={move}
            changed={changed}
            onReset={() => setOrder(BASE)}
            accepted={accepted}
            onAccept={() => { setAccepted(true); setAnnounce(status.Accepted); }}
            status={status[state]}
          />
        </div>
      </section>
    </LiveStage>
  );
}
