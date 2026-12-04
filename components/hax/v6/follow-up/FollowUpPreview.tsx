"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { DraftCard, FollowUpQuestion, recipient, type Phase } from "./FollowUp";
import { DRAFT, GUESS_AT, OPTIONS, QUESTION, RECOMMENDED, REQUEST, type OptionId } from "./model";

// Follow Up's live preview on v6 (shadcn/ui). Chat: "Send this week's update to the team." The
// agent drafts the update first, then asks the one thing it can't infer: which of the person's two
// teams. Each option says who it reaches; the recommended one says why. Send it, write another
// answer, or let the agent go with its guess, which it schedules for 16:00 so it can still be
// changed; a sent answer can be remembered for next time. State signal: the same as data.
// Simulated; nothing is sent.

const PLACES = ["Chat", "State signal"] as const;
type Place = (typeof PLACES)[number];
const STATES = ["Asking", "Answered", "Remembered", "Went with the guess"] as const;
type World = { phase: Phase; choice: OptionId; other: string; remember: boolean };
const START: World = { phase: "asking", choice: RECOMMENDED, other: "", remember: false };
const OF: Record<(typeof STATES)[number], World> = {
  Asking: START,
  Answered: { ...START, phase: "answered" },
  Remembered: { ...START, phase: "answered", remember: true },
  "Went with the guess": { ...START, phase: "guessed" },
};

export function FollowUpPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [w, setW] = useState<World>(START);
  const [announce, setAnnounce] = useState("");
  const set = (p: Partial<World>) => setW((x) => ({ ...x, ...p }));

  const state = w.phase === "asking" ? "Asking" : w.phase === "guessed" ? "Went with the guess" : w.remember ? "Remembered" : "Answered";
  const to = recipient(w.choice, w.other);
  const guess = OPTIONS.find((o) => o.id === RECOMMENDED)!.label;

  const signal = {
    type: "follow-up",
    request: REQUEST,
    done_without_asking: `drafted "${DRAFT.title}"`,
    question: QUESTION.text,
    why: QUESTION.why,
    options: OPTIONS.map((o) => ({ answer: o.label, reaches: o.who, ...(o.id === RECOMMENDED ? { recommended: true, because: o.why } : {}) })).concat([{ answer: "other", reaches: "free text" }]),
    status: w.phase === "asking" ? "waiting_for_answer" : w.phase === "guessed" ? "scheduled_on_guess" : "answered",
    ...(w.phase === "answered" ? { answer: to, remember_for: w.remember ? "weekly updates" : null } : {}),
    ...(w.phase === "guessed" ? { guess, sends_at: GUESS_AT, can_change_until: GUESS_AT } : {}),
    expects: w.phase === "asking" ? ["answer", "other_answer", "go_with_guess"] : w.phase === "guessed" ? ["change_answer"] : ["remember_answer"],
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
            <p className="text-sm leading-5">{w.phase === "asking" ? "I've drafted it. One question before it goes out." : w.phase === "guessed" ? `I'll send it to ${guess} at ${GUESS_AT} unless you change it.` : `Sent to ${to}.`}</p>
            <DraftCard to={w.phase === "asking" ? null : w.phase === "guessed" ? guess : to} />
            <FollowUpQuestion
              phase={w.phase}
              choice={w.choice}
              other={w.other}
              remember={w.remember}
              onChoice={(c) => set({ choice: c })}
              onOther={(v) => set({ other: v })}
              onAnswer={() => { if (!to) return; set({ phase: "answered" }); setAnnounce(`Sent to ${to}.`); }}
              onGuess={() => { set({ phase: "guessed", choice: RECOMMENDED }); setAnnounce(`Scheduled for ${GUESS_AT} to ${guess}.`); }}
              onChange={() => { set({ phase: "asking" }); setAnnounce("Choose who gets it. The 16:00 send is on hold."); }}
              onRemember={(on) => { set({ remember: on }); setAnnounce(on ? `Saved: weekly updates go to ${to}.` : "Not saved."); }}
            />
          </AgentTurn>
        </>
      )}

      {place === "State signal" && (
        <pre data-pattern="follow-up" aria-label="State signal" tabIndex={0} className="max-h-[560px] overflow-auto rounded-xl border bg-muted/40 p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>
      )}
    </LiveStage>
  );
}
