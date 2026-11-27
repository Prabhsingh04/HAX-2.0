"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { ReviewAsDialogue, type ReviewPhase } from "./ReviewAsDialogue";

// Review as Dialogue's live preview (shadcn/ui). The launch email, the research recommendation and
// the Marketing agent are the draft's; the revision after a correction or a decline is simulated.
// The states switch from the side panel, which follows clicks inside the pattern.

const PLACES = ["Chat"] as const;
const STATES = ["Awaiting review", "Correcting", "Declining", "Revised draft", "Accepted", "Deferred"] as const;
type State = (typeof STATES)[number];

const V1 = { title: "Make more of your customer workspace", body: "Bring every customer conversation together and give your team a clearer view of what comes next." };
const V2 = { title: "Set up your customer workspace in under 10 minutes", body: "Bring every customer conversation together in one place, with setup that takes minutes, not days." };

export function ReviewAsDialoguePreview({ name }: { name: string }) {
  const [phase, setPhase] = useState<ReviewPhase>("review");
  const [version, setVersion] = useState<1 | 2>(1);
  const [changes, setChanges] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");

  const state: State = phase === "correcting" ? "Correcting" : phase === "declining" ? "Declining" : phase === "accepted" ? "Accepted" : phase === "deferred" ? "Deferred" : version === 2 ? "Revised draft" : "Awaiting review";
  const status: Record<State, string> = {
    "Awaiting review": "Waiting for the operator. Marketing will not schedule or send the email.",
    Correcting: "Correcting the wording. Nothing is scheduled.",
    Declining: "Declining the draft. The agent asks one question, then returns a new version.",
    "Revised draft": "Version 2 is back with its changes marked. It needs its own decision; nothing is scheduled.",
    Accepted: `Accepted at 11:24. Marketing can now schedule version ${version}.`,
    Deferred: "Deferred. Marketing keeps the draft and will ask again later; nothing is scheduled.",
  };

  const revise = (list: string[]) => { setVersion(2); setChanges(list); setPhase("review"); setAnnounce("Version 2 returned for review."); };
  const setState = (s: State) => {
    if (s === "Awaiting review") { setVersion(1); setChanges([]); setPhase("review"); }
    else if (s === "Revised draft") { setVersion(2); setChanges((c) => (c.length ? c : ["The headline now leads with setup time."])); setPhase("review"); }
    else setPhase(s === "Correcting" ? "correcting" : s === "Declining" ? "declining" : s === "Accepted" ? "accepted" : "deferred");
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Chat", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
      width={640}
    >
      <AgentTurn>
        <ReviewAsDialogue
          context={`Launch email · Version ${version}`}
          proposal={{ from: "Research agent", to: "Marketing agent", text: "Recommend leading with setup in under 10 minutes for new trial users. Survey synthesis: setup time is their top onboarding concern." }}
          draft={version === 1 ? V1 : V2}
          changes={version === 2 ? changes : undefined}
          judgement="Your campaign judgment is needed: does this audience and lead promise fit the launch? Marketing will not schedule or send until you accept."
          question={{ text: "Which audience should the email speak to?", options: ["New trial users", "Existing customers"] }}
          phase={phase}
          onPhaseChange={(p) => { setPhase(p); setAnnounce(p === "accepted" || p === "deferred" ? status[p === "accepted" ? "Accepted" : "Deferred"] : ""); }}
          onCorrect={(note) => revise(["The headline now leads with setup time.", `Your note: ${note}`])}
          onDecline={(reason, answer) => revise([`Rewritten for ${answer.toLowerCase()}.`, `Your reason: ${reason}`])}
          status={status[state]}
        />
      </AgentTurn>
    </LiveStage>
  );
}
