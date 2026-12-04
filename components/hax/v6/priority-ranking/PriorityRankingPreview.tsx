"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { BASE_RULES, RankedQueue, taskOf, type RankWorld } from "./PriorityRanking";
import { AGENT_ORDER, ARRIVAL, ARRIVED_AT, MOVED, PERSON_ORDER, WHYS, type Why } from "./model";

// Priority Ranking's live preview on v6 (shadcn/ui). Shared UI: the Triage agent's queue of
// INC-2231 follow-ups, each task with its reason and the factors behind its place, and the rules
// the agent ranks by. Move a task: the agent asks why, and turns the answer into a rule it shows
// (or keeps it to this time). When refunds for 40 double-charged customers arrive, the agent puts
// them second and says what it pushed down. Chat: the agent's message. State signal: the same as
// data. Simulated.

const PLACES = ["Shared UI", "Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Ranked", "You moved one", "Learned a rule", "New task arrived"] as const;
const START: RankWorld = { order: AGENT_ORDER, phase: "ranked", moved: null, dir: null, why: null };
const withArrival = (o: string[]) => { const n = o.filter((x) => x !== ARRIVAL.id); n.splice(ARRIVED_AT, 0, ARRIVAL.id); return n; };
const OF: Record<(typeof STATES)[number], RankWorld> = {
  Ranked: START,
  "You moved one": { order: PERSON_ORDER, phase: "asking", moved: MOVED, dir: "up", why: null },
  "Learned a rule": { order: PERSON_ORDER, phase: "learned", moved: MOVED, dir: "up", why: "blocked" },
  "New task arrived": { order: withArrival(AGENT_ORDER), phase: "arrived", moved: null, dir: null, why: null },
};

export function PriorityRankingPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [w, setW] = useState<RankWorld>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });

  const state = w.phase === "asking" || w.phase === "once" ? "You moved one" : w.phase === "learned" ? "Learned a rule" : w.phase === "arrived" ? "New task arrived" : "Ranked";
  const move = (id: string, dir: "up" | "down") => {
    const i = w.order.indexOf(id), j = dir === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= w.order.length) return;
    const order = [...w.order]; [order[i], order[j]] = [order[j], order[i]];
    setW({ ...w, order, phase: "asking", moved: id, dir, why: null });
    setAnnounce(`${taskOf(id).title} moved to ${j + 1}. The agent asks why.`);
  };
  const why = (y: Why) => {
    focusAfter.current = y === "once" ? "[data-once]" : "[data-learned]";
    setW({ ...w, phase: y === "once" ? "once" : "learned", why: y });
    const rule = WHYS.find((x) => x.id === y)!.rule;
    setAnnounce(rule ? `Rule added: ${rule}` : "Kept your order for now.");
  };

  const signal = {
    type: "priority-ranking",
    owner: "Triage agent",
    order: w.order.map((id, i) => ({ rank: i + 1, task: taskOf(id).title, reason: taskOf(id).reason, factors: taskOf(id).factors.map((f) => f.label), ...(i === 0 ? { status: "in_progress" } : {}), ...(w.moved === id && w.phase !== "ranked" ? { moved_by: "person", direction: w.dir } : {}) })),
    ranks_by: [...BASE_RULES, ...(w.phase === "learned" && w.why ? [`${WHYS.find((x) => x.id === w.why)!.rule} (learned from you)`] : [])],
    ...(w.phase === "asking" ? { asks: `Why did you move ${taskOf(w.moved!).title} ${w.dir}?`, options: WHYS.map((x) => x.label) } : {}),
    ...(w.phase === "arrived" ? { new_task: { task: ARRIVAL.title, placed_at: ARRIVED_AT + 1, pushed_down: "Rotate the expiring API key" } } : {}),
    expects: w.phase === "asking" ? ["say_why"] : w.phase === "arrived" ? ["keep_new_task_there", "put_it_last", "reorder"] : ["reorder"],
  };

  const queue = (
    <RankedQueue
      w={w}
      onMove={move}
      onWhy={why}
      onUndoRule={() => { focusAfter.current = '[data-move]:not(:disabled)'; setW({ ...w, phase: "ranked", why: null }); setAnnounce("Rule removed. Ranking as before."); }}
      onKeepArrival={() => { focusAfter.current = `[data-move="${ARRIVAL.id}-up"]`; setW({ ...w, phase: "ranked" }); setAnnounce(`Kept ${ARRIVAL.title} at #2.`); }}
      onArrivalLast={() => { focusAfter.current = `[data-move="${ARRIVAL.id}-up"]`; setW({ ...w, phase: "ranked", order: [...w.order.filter((x) => x !== ARRIVAL.id), ARRIVAL.id] }); setAnnounce(`${ARRIVAL.title} moved to last.`); }}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW(OF[s as (typeof STATES)[number]]) }}
    >
      <div ref={root} className="contents">
        {place === "Shared UI" && queue}
        {place === "Chat" && (
          <>
            <UserTurn>What are you doing next on INC-2231?</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">
                {w.phase === "arrived"
                  ? `Restarting payments-svc first. A new one came in: refunds for 40 double-charged customers. I've put it second, above the key rotation.`
                  : `Restarting payments-svc now, then the rest in this order. Move anything and I'll ask why, so I rank it your way next time.`}
              </p>
              {queue}
            </AgentTurn>
          </>
        )}
        {place === "State signal" && (
          <pre data-pattern="priority-ranking" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
