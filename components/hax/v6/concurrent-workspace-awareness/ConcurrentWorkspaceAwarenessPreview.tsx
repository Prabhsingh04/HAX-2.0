"use client";
import { useState } from "react";
import { LiveStage } from "../patterns/LiveStage";
import { ConcurrentWorkspaceAwareness, type SortedEdit, type WorkspaceSection } from "./ConcurrentWorkspaceAwareness";

// Concurrent Workspace Awareness' live preview (shadcn/ui). The draft is only an opening, so the
// content is simulated: an incident summary the Incident agent is drafting while a teammate fixes a
// typo and the operator edits a section. The states switch from the side panel, which follows
// clicks inside the pattern.

const PLACES = ["Shared UI"] as const;
const STATES = ["Agent drafting", "You are editing", "Edit kept"] as const;
type State = (typeof STATES)[number];

const BASE: Record<string, string> = {
  happened: "Checkout errors rose for 42 minutes on Tuesday after a retry storm in payments-svc.",
  impact: "About 3% of checkout attempts failed. Some customers retried and were charged once.",
  next: "Restart payments-svc, then cap retries at three. Drafting the follow-up owners now…",
};
const SAMPLE = "About 3% of checkout attempts failed. No customer was charged twice.";
const PRIYA: SortedEdit = { id: "priya", who: "Priya", area: "What happened", kind: "unrelated", note: "A typo fix in a section the agent isn't drafting. The draft does not change." };
const MINE: SortedEdit = { id: "you", who: "You", area: "Impact", kind: "override", note: "Kept as you wrote it. The agent adjusts its own section to match." };

export function ConcurrentWorkspaceAwarenessPreview({ name }: { name: string }) {
  const [texts, setTexts] = useState(BASE);
  const [editing, setEditing] = useState<string | null>(null);
  const [kept, setKept] = useState(false);
  const [announce, setAnnounce] = useState("");

  const state: State = editing ? "You are editing" : kept ? "Edit kept" : "Agent drafting";
  const status: Record<State, string> = {
    "Agent drafting": "Incident agent is drafting Next steps. Priya's typo fix was sorted as unrelated.",
    "You are editing": "You are editing Impact. The agent keeps drafting and won't touch that section.",
    "Edit kept": "Your edit to Impact is treated as an override. The agent is adjusting Next steps to match.",
  };

  const sections: WorkspaceSection[] = [
    { id: "happened", heading: "What happened", text: texts.happened },
    { id: "impact", heading: "Impact", text: texts.impact },
    { id: "next", heading: "Next steps", text: kept ? "Restart payments-svc, then cap retries at three. Keeping the no-double-charge note from Impact in the summary." : texts.next, drafting: true },
  ];

  const setState = (s: State) => {
    if (s === "Agent drafting") { setTexts(BASE); setKept(false); setEditing(null); }
    else if (s === "You are editing") { setKept(false); setTexts(BASE); setEditing("impact"); }
    else { setTexts({ ...BASE, impact: SAMPLE }); setKept(true); setEditing(null); }
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: "Shared UI", onChange: () => {} }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      <section aria-label="Incident summary" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
        <div className="border-b px-4 py-3">
          <p className="text-sm font-semibold leading-5">Incident summary</p>
          <p className="text-xs leading-4 text-muted-foreground">INC-2231 · shared document · 2 people, 1 agent</p>
        </div>
        <div className="px-4 py-4">
          <ConcurrentWorkspaceAwareness
            drafter="Incident agent"
            sections={sections}
            editing={editing}
            onEdit={(id) => { setEditing(id); setKept(false); }}
            onSave={(id, text) => { setTexts((t) => ({ ...t, [id]: text })); setEditing(null); setKept(true); setAnnounce(status["Edit kept"]); }}
            onCancel={() => setEditing(null)}
            edits={kept ? [MINE, PRIYA] : [PRIYA]}
            status={status[state]}
          />
        </div>
      </section>
    </LiveStage>
  );
}
