"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { DRAFT, TaskBoard, TaskProposal, type TaskWorld } from "./TaskCreation";
import { PROPOSED, REQUEST, SIMILAR } from "./model";

// Task Creation's live preview on v6 (shadcn/ui). Chat: Priya asks for the INC-2231 review by
// Friday, signed off by Omar. The Triage agent proposes a task: name, done-when, owner, sign-off and
// due date, each with where it came from, and points to a similar task Omar already has. Accept it
// as a new task or add it to Omar's, edit any field first, or don't track it. Shared UI: the
// payments team's board, where the task appears. State signal: the same as data. Simulated.

const PLACES = ["Chat", "Shared UI", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Proposed", "Created", "Added to existing", "Not tracked"] as const;
const START: TaskWorld = { phase: "proposed", draft: DRAFT, merge: "existing", editing: false };
const OF: Record<(typeof STATES)[number], TaskWorld> = {
  Proposed: START,
  Created: { ...START, phase: "created", merge: "new" },
  "Added to existing": { ...START, phase: "merged" },
  "Not tracked": { ...START, phase: "declined" },
};

export function TaskCreationPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<TaskWorld>(START);
  const [announce, setAnnounce] = useState("");
  const set = (p: Partial<TaskWorld>) => setW((x) => ({ ...x, ...p }));

  const state = w.phase === "proposed" ? "Proposed" : w.phase === "created" ? "Created" : w.phase === "merged" ? "Added to existing" : "Not tracked";
  const proposal = (
    <TaskProposal
      w={w}
      onDraft={(p) => set({ draft: { ...w.draft, ...p } })}
      onMerge={(m) => set({ merge: m })}
      onEditing={(on) => set({ editing: on })}
      onAccept={() => { set({ phase: w.merge === "existing" ? "merged" : "created", editing: false }); setAnnounce(w.merge === "existing" ? `Added to ${SIMILAR.owner}'s task.` : "Task created on the team board."); }}
      onDecline={() => { set({ phase: "declined", editing: false }); setAnnounce("Not tracked."); }}
      onUndo={() => { set({ phase: "proposed" }); setAnnounce("Undone. The task is proposed again; nothing is on the board."); }}
    />
  );

  const signal = {
    type: "task-creation",
    from_request: REQUEST,
    status: w.phase,
    task: PROPOSED.map((f) => ({ field: f.key, value: f.key === "signoff" ? f.value : w.draft[f.key], from: f.key !== "signoff" && w.draft[f.key] !== DRAFT[f.key] ? "edited by you" : f.from })),
    similar_existing: { name: SIMILAR.name, owner: SIMILAR.owner, status: SIMILAR.status },
    choice: w.merge === "existing" ? "add_to_existing" : "create_new",
    expects: w.phase === "proposed" ? ["accept", "edit", "add_to_existing", "decline"] : ["undo"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (s) => setW(OF[s as (typeof STATES)[number]]) }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>{REQUEST}</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">{w.phase === "proposed" ? "That's a commitment with a deadline and a sign-off, so I'd track it. Here's the task I'd add." : w.phase === "declined" ? "Okay, I won't track it." : "Done. It's on the team board."}</p>
            {proposal}
          </AgentTurn>
        </>
      )}

      {place === "Shared UI" && (
        <div className="flex flex-col gap-4">
          {w.phase === "proposed" && <p className="text-xs leading-4 text-muted-foreground">Proposed by the Triage agent from Priya&apos;s chat. Only Priya can add it.</p>}
          {proposal}
          <TaskBoard w={w} />
        </div>
      )}

      {place === "State signal" && (
        <pre data-pattern="task-creation" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
