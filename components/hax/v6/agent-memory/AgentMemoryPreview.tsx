"use client";
import { useEffect, useRef, useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { MemoryAnswer, MemoryList, answerLines, inUse, memoryText, type MemoryWorld } from "./AgentMemory";
import { CORRECTED_REGION, MEMORIES, REQUEST, type MemoryId } from "./model";

// Agent Memory's live preview on v6 (shadcn/ui). Chat: "Write the rollback command for
// payments-api." The answer uses three memories, each marked on the part it changed. The region
// memory may be out of date (the deploy log has said eu-central since 1 Dec): correct it and the
// answer is redone; set a memory aside for this chat; or switch memory off for the chat. Settings
// panel: the same memories with where each was learned, when it was last used, what's stale and
// what was corrected; forget one here. State signal: the same as data. Simulated.

const PLACES = ["Chat", "Settings panel", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["With memory", "Corrected", "Not used here", "Memory off"] as const;
const START: MemoryWorld = { on: true, region: "eu-west", corrected: false, skip: [], editing: null, draft: CORRECTED_REGION, forgotten: [] };
const OF: Record<(typeof STATES)[number], MemoryWorld> = {
  "With memory": START,
  Corrected: { ...START, region: CORRECTED_REGION, corrected: true },
  "Not used here": { ...START, skip: ["dryrun"] },
  "Memory off": { ...START, on: false },
};

export function AgentMemoryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<MemoryWorld>(START);
  const [announce, setAnnounce] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    const sel = focusAfter.current;
    if (!sel) return;
    focusAfter.current = null;
    (root.current?.querySelector(sel) as HTMLElement | null)?.focus();
  });
  const set = (p: Partial<MemoryWorld>) => setW((x) => ({ ...x, ...p }));

  const state = !w.on ? "Memory off" : w.corrected ? "Corrected" : w.skip.length ? "Not used here" : "With memory";
  const setState = (s: string) => setW(OF[s as (typeof STATES)[number]]);

  const correct = () => {
    focusAfter.current = "[data-answer]";
    set({ region: w.draft.trim(), corrected: true, editing: null });
    setAnnounce(`Corrected: you deploy payments-api to ${w.draft.trim()}. Answer redone.`);
  };

  const signal = {
    type: "agent-memory",
    request: REQUEST,
    memory_in_this_chat: w.on ? "on" : "off",
    answer: answerLines(w).map((l) => ({ command: l.code, from_memory: l.from })),
    memories: MEMORIES.filter((m) => !w.forgotten.includes(m.id)).map((m) => ({
      n: m.n,
      memory: memoryText(m, w),
      learned: m.id === "region" && w.corrected ? "corrected by you in chat, today (was eu-west)" : m.source,
      used_here: inUse(w).some((x) => x.id === m.id),
      ...(w.skip.includes(m.id) ? { not_used_in_this_chat: true } : {}),
      ...(m.stale && !w.corrected ? { may_be_out_of_date: m.stale } : {}),
    })),
    ...(w.forgotten.length ? { forgotten: w.forgotten } : {}),
    expects: ["correct_a_memory", "dont_use_here", "memory_off_for_chat", "forget"],
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      width={640}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: setState }}
    >
      <div ref={root} className="contents">
        {place === "Chat" && (
          <>
            <UserTurn>{REQUEST}</UserTurn>
            <AgentTurn>
              <MemoryAnswer
                w={w}
                onToggle={(on) => { set({ on, editing: null }); setAnnounce(on ? "Memory on for this chat. Answer redone with memory." : "Memory off for this chat. Answer redone without it; nothing from this chat is saved."); }}
                onSkip={(id, skip) => { set({ skip: skip ? [...w.skip, id] : w.skip.filter((x) => x !== id) }); setAnnounce(`${skip ? "Not using" : "Using"} memory ${MEMORIES.find((m) => m.id === id)!.n} in this chat. Answer redone.`); }}
                onEdit={(id) => { set({ editing: id, draft: CORRECTED_REGION }); if (!id) focusAfter.current = '[data-edit="region"]'; }}
                onDraft={(v) => set({ draft: v })}
                onCorrect={correct}
                onUndoCorrect={() => { focusAfter.current = '[data-edit="region"]'; set({ region: "eu-west", corrected: false }); setAnnounce("Correction undone. Back to eu-west."); }}
              />
            </AgentTurn>
          </>
        )}

        {place === "Settings panel" && (
          <MemoryList
            w={w}
            onForget={(id) => { focusAfter.current = "[data-forgot]"; set({ forgotten: [...w.forgotten, id], skip: w.skip.filter((x) => x !== id) }); setAnnounce(`Forgot: ${memoryText(MEMORIES.find((m) => m.id === id)!, w)}`); }}
            onRestore={() => { const last = w.forgotten[w.forgotten.length - 1]; focusAfter.current = `[data-forget="${last}"]`; set({ forgotten: w.forgotten.slice(0, -1) }); setAnnounce("Memory restored."); }}
            onReview={() => { set({ editing: "region", draft: CORRECTED_REGION, on: true, skip: w.skip.filter((x) => x !== "region"), forgotten: w.forgotten.filter((x) => x !== "region") }); setPlace("Chat"); }}
          />
        )}

        {place === "State signal" && (
          <pre data-pattern="agent-memory" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
        )}
      </div>
    </LiveStage>
  );
}
