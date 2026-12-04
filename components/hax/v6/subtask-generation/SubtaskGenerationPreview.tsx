"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { Breakdown, gated, keptOf, type SubWorld } from "./SubtaskGeneration";
import { PARENT, SUBS, stages } from "./model";

// Subtask Generation's live preview on v6 (shadcn/ui). The checkout migration is too big for one
// step, so the Planning agent breaks it into five subtasks in four stages: who does each, what done
// means, what it waits on, and which needs Ana's go-ahead (moving all traffic). Remove a subtask and
// it says what depended on it; switch any go-ahead on or off; start stage 1 or keep it as one task.
// Chat: Ana's request and the agent's proposal. Shared UI: the same breakdown on the migration page.
// State signal: the same as data. Simulated.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Proposed", "You removed one", "Started", "Kept as one task"] as const;
const START: SubWorld = { phase: "proposed", removed: [], gates: {}, last: null };
const OF: Record<(typeof STATES)[number], SubWorld> = {
  Proposed: START,
  "You removed one": { ...START, removed: ["runbook"], last: "runbook" },
  Started: { ...START, phase: "started" },
  "Kept as one task": { ...START, phase: "single" },
};

export function SubtaskGenerationPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<SubWorld>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });

  const state = w.phase === "started" ? "Started" : w.phase === "single" ? "Kept as one task" : w.removed.length ? "You removed one" : "Proposed";
  const kept = keptOf(w);
  const st = stages(kept);

  const breakdown = (
    <Breakdown
      w={w}
      onRemove={(id) => { setW({ ...w, removed: [...w.removed, id], last: id }); setAnnounce(`Removed ${SUBS.find((s) => s.id === id)!.title}.`); }}
      onRestore={() => { const id = w.last!; focusAfter.current = `[data-remove="${id}"]`; const removed = w.removed.filter((x) => x !== id); setW({ ...w, removed, last: removed[removed.length - 1] ?? null }); setAnnounce("Restored."); }}
      onGate={(id, on) => { setW({ ...w, gates: { ...w.gates, [id]: on } }); setAnnounce(`${SUBS.find((s) => s.id === id)!.title}: ${on ? "will wait for your go-ahead" : "starts without asking"}.`); }}
      onStart={() => { setW({ ...w, phase: "started" }); setAnnounce("Stage 1 started."); }}
      onSingle={() => { setW({ ...w, phase: "single" }); setAnnounce("Kept as one task."); }}
      onUndo={() => { focusAfter.current = '[data-action="start"]'; setW({ ...w, phase: "proposed" }); setAnnounce("Undone. Nothing has started."); }}
    />
  );

  const signal = {
    type: "subtask-generation",
    parent: PARENT.title,
    status: w.phase,
    subtasks: kept.map((s) => ({ n: s.n, title: s.title, owner: s.owner, stage: st[s.id], waits_on: s.after.filter((a) => !w.removed.includes(a)).map((a) => SUBS.find((x) => x.id === a)!.n), done_when: s.done, needs_go_ahead: gated(s, w), ...(w.phase === "started" ? { status: st[s.id] === 1 ? "running" : gated(s, w) ? "waiting_for_person" : "waiting" } : {}) })),
    ...(w.removed.length ? { removed: w.removed.map((id) => SUBS.find((s) => s.id === id)!.title) } : {}),
    expects: w.phase === "proposed" ? ["start_stage_1", "keep_as_one", "remove_subtask", "toggle_go_ahead"] : ["undo"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW(OF[s as (typeof STATES)[number]]) }}
    >
      <div ref={root} className="contents">
        {place === "Chat" && (
          <>
            <UserTurn>Plan the checkout migration so we're on the new payments service by Wednesday.</UserTurn>
            <AgentTurn>
              <p className="text-sm leading-5">{w.phase === "proposed" ? "That's too big for one step. Here's how I'd split it: what runs together, who does each part, and where I'd stop for you." : w.phase === "started" ? "Stage 1 is running." : "Okay, I'll do it as one task."}</p>
              {breakdown}
            </AgentTurn>
          </>
        )}
        {place === "Shared UI" && (
          <div className="flex flex-col gap-3">
            <p className="text-xs leading-4 text-muted-foreground">Checkout migration · proposed by the {PARENT.agent.toLowerCase()} for {PARENT.person}</p>
            {breakdown}
          </div>
        )}
        {place === "State signal" && (
          <pre data-pattern="subtask-generation" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
