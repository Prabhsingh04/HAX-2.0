"use client";
import { useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { AssumptionSurface, type SurfaceAgent } from "./AssumptionSurface";

// Assumption Surface's live preview (shadcn/ui): the draft's one channel, a shared UI. The billing
// dispute BIL-7734 and both agents' context, assumptions and interpretations are the draft's. The
// states switch from the side panel, which follows clicks inside the pattern. Data is simulated.

const PLACES = ["Shared UI"] as const;
const STATES = ["Compare", "Correcting", "Corrected", "Compact"] as const;
type State = (typeof STATES)[number];

const SHARED = ["Account record", "Dispute BIL-7734", "Charge history", "Card on file 4412"];
const AGENTS: [SurfaceAgent, SurfaceAgent] = [
  {
    id: "refund", name: "Refund agent", own: ["Customer message", "Thread history"],
    assumptions: [
      { id: "r1", text: "The dispute covers the charge named in the customer message.", source: "From Customer message" },
      { id: "r2", text: "One disputed charge means one refund.", source: "No basis in context" },
    ],
    interpretation: "Refund the charge from 14 July and close the case.",
  },
  {
    id: "subs", name: "Subscriptions agent", own: ["Plan change log", "Renewal schedule"],
    assumptions: [
      { id: "s1", text: "The renewal charged the card on file.", source: "From Card on file 4412" },
      { id: "s2", text: "The customer disputes the renewal, not the original charge.", source: "No basis in context" },
    ],
    interpretation: "Refund the renewal from 2 August and leave the original charge open.",
  },
];
const CORRECTION = "The customer disputes the renewal from 2 August, not the charge from 14 July.";

export function AssumptionSurfacePreview({ name }: { name: string }) {
  const [corrections, setCorrections] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [compact, setCompact] = useState(false);
  const [announce, setAnnounce] = useState("");

  const state: State = editingId ? "Correcting" : compact ? "Compact" : Object.keys(corrections).length ? "Corrected" : "Compare";
  const startEdit = (id: string | null) => {
    setEditingId(id);
    setDraft(id ? corrections[id] ?? AGENTS.flatMap((a) => a.assumptions).find((x) => x.id === id)?.text ?? "" : "");
  };
  const setState = (s: State) => {
    setEditingId(null);
    setCompact(s === "Compact");
    setCorrections(s === "Corrected" ? { r1: CORRECTION } : s === "Compare" || s === "Correcting" ? {} : corrections);
    if (s === "Correcting") { setEditingId("r1"); setDraft(AGENTS[0].assumptions[0].text); }
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Shared UI", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
      width={760}
    >
      <AssumptionSurface
        caseId="BIL-7734"
        summary="Two agents read the same account and reached opposite conclusions."
        shared={SHARED}
        agents={AGENTS}
        corrections={corrections}
        editingId={editingId}
        onEditingChange={startEdit}
        draft={draft}
        onDraftChange={setDraft}
        onCorrect={(id, text) => { setCorrections((c) => ({ ...c, [id]: text })); setEditingId(null); setAnnounce("Correction saved. The interpretation resting on it is marked stale."); }}
        compact={compact}
        onCompactChange={setCompact}
        onReset={() => { setCorrections({}); setEditingId(null); setCompact(false); setAnnounce("Reset."); }}
      />
    </LiveStage>
  );
}
