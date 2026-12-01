"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { CoEditingSurface, type CoEditSection } from "./CoEditingSurface";

// Co-editing Surface's live preview (shadcn/ui), from the draft: the restart plan for payments-svc
// (INC-2231) drafted by the Incident agent, then edited or commented on by the operator before the
// Reliability agent continues. The part the Reliability agent adds is simulated. The states switch
// from the side panel, which follows clicks inside the pattern.

const PLACES = ["Shared UI", "Chat"] as const;
const STATES = ["Awaiting you", "Commenting", "You contributed", "Agent continued"] as const;
type Place = (typeof PLACES)[number];
type State = (typeof STATES)[number];

const BASE = {
  plan: "Restart payments-svc at 03:20 UTC. Rotate instances one at a time so checkout remains available.",
  why: "Checkout errors are rising after the retry-loop change. A controlled restart should clear the affected connections while the team prepares a code fix.",
};
const EDITED_PLAN = "Restart payments-svc at 03:20 UTC. Rotate instances one at a time, and drain the retry queue first.";
const WATCH = "Track checkout errors and connection health for 15 minutes after the restart. Stop the rotation if errors rise.";
const COMMENT = "Is 03:20 UTC outside the payments batch window?";

export function CoEditingSurfacePreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Shared UI");
  const [text, setText] = useState(BASE);
  const [comments, setComments] = useState<Record<string, string[]>>({});
  const [commenting, setCommenting] = useState<string | null>(null);
  const [continued, setContinued] = useState(false);
  const [announce, setAnnounce] = useState("");

  const edited = text.plan !== BASE.plan || text.why !== BASE.why;
  const commented = Object.values(comments).some((c) => c.length > 0);
  const contributed = edited || commented;
  const state: State = continued ? "Agent continued" : commenting ? "Commenting" : contributed ? "You contributed" : "Awaiting you";

  const sections: CoEditSection[] = [
    { id: "plan", label: "Proposed action", text: text.plan, editable: true },
    { id: "why", label: "Why this action", text: text.why, editable: true },
    { id: "watch", label: "What to watch", text: WATCH },
    ...(continued ? [{ id: "rollback", label: "Rollback check", text: "If errors rise on two checks in a row, stop the rotation and return to the previous build.", addedBy: "Reliability agent" }] : []),
  ];
  const activity = [
    "Incident agent drafted the document",
    ...(edited ? ["You edited the document"] : []),
    ...(commented ? ["You commented on the document"] : []),
    ...(continued ? ["Reliability agent added a rollback check, keeping your changes"] : []),
  ];

  const setState = (s: State) => {
    setCommenting(s === "Commenting" ? "why" : null);
    setContinued(s === "Agent continued");
    if (s === "Awaiting you" || s === "Commenting") { setText(BASE); setComments({}); }
    else { setText({ ...BASE, plan: EDITED_PLAN }); setComments({ plan: [COMMENT] }); }
  };

  const surface = (meta: string) => (
    <CoEditingSurface
      title="Restart plan"
      meta={meta}
      byline="Drafted by Incident agent · Reliability agent reviewing next · Awaiting your contribution"
      reference="INC-2231 · Payments API · Working document"
      documentTitle="Restart plan for payments-svc"
      sections={sections}
      onTextChange={(id, t) => setText((v) => ({ ...v, [id]: t }))}
      comments={comments}
      commenting={commenting}
      onCommentingChange={setCommenting}
      onComment={(id, t) => { setComments((c) => ({ ...c, [id]: [...(c[id] ?? []), t] })); setCommenting(null); setAnnounce("Comment added."); }}
      nextAgent="Reliability agent"
      canContinue={contributed}
      continued={continued}
      onContinue={() => { setContinued(true); setAnnounce("Reliability agent continued."); }}
      activity={activity}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); setCommenting(null); } }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
      width={640}
    >
      {place === "Shared UI" ? surface("Payments API · shared document") : (
        <>
          <UserTurn>Draft a restart plan for payments-svc that we can review together.</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">I drafted the document below. Edit or comment here, then Reliability agent can continue from your contribution.</p>
            {surface("Editable document · attached to this reply")}
          </AgentTurn>
        </>
      )}
    </LiveStage>
  );
}
