"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { FollowUp, type FollowUpPhase } from "@/components/hax/v7/follow-up/FollowUp";

// Follow-up's live preview (shadcn/ui): the draft's one channel, chat. The request is deliberately
// short of a fact (which team); the states switch from the side panel, which follows clicks inside
// the pattern. Data is simulated and nothing is sent.

const PLACES = ["Chat"] as const;
const STATES = ["Asking", "Answer chosen", "Answered", "Skipped"] as const;
type State = (typeof STATES)[number];
const OPTIONS = ["Platform engineering", "Support", "Everyone"] as const;
const ASSUMED = "Platform engineering";

export function FollowUpPreview({ name }: { name: string }) {
  const [phase, setPhase] = useState<FollowUpPhase>("asking");
  const [value, setValue] = useState("");
  const [answer, setAnswer] = useState("");
  const [announce, setAnnounce] = useState("");

  const state: State = phase === "answered" ? "Answered" : phase === "skipped" ? "Skipped" : value ? "Answer chosen" : "Asking";
  const setState = (s: State) => {
    setPhase(s === "Answered" ? "answered" : s === "Skipped" ? "skipped" : "asking");
    if (s === "Answered") setAnswer((a) => a || OPTIONS[0]);
    setValue(s === "Answer chosen" ? OPTIONS[0] : s === "Asking" ? "" : value);
  };
  const status = phase === "answered" ? `Thanks. I'll send the weekly update to ${answer}.` : phase === "skipped" ? `Skipped. I'll assume ${ASSUMED} and say so in the update.` : "Waiting for your answer. Nothing has been sent.";

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Chat", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      <UserTurn>Send the weekly update to the team.</UserTurn>
      <AgentTurn>
        <FollowUp
          question="Which team should get the weekly update?"
          gap="I can't tell which team you mean from this request."
          options={OPTIONS}
          value={value}
          onValueChange={setValue}
          phase={phase}
          onAnswer={(a) => { setAnswer(a); setPhase("answered"); setAnnounce(`Answered: ${a}.`); }}
          onSkip={() => { setPhase("skipped"); setAnnounce("Skipped."); }}
          onReopen={() => { setPhase("asking"); setValue(""); }}
          status={status}
        />
      </AgentTurn>
    </LiveStage>
  );
}
