"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "@/components/hax/v7/patterns/LiveStage";
import { AgentMemory, MemoryProposal, type MemoryEntry, type MemoryProposalPhase } from "@/components/hax/v7/agent-memory/AgentMemory";

// Agent Memory's live preview (shadcn/ui), from the draft's two channels: the settings panel's
// memory list and the chat proposal. The states switch from the side panel, which follows clicks
// inside the pattern. Data is simulated.

const PLACES = ["Settings panel", "Chat"] as const;
const SETTINGS_STATES = ["Memory list", "Editing an entry", "Entry forgotten", "Empty"] as const;
const CHAT_STATES = ["Proposed", "Editing", "Kept", "Forgotten"] as const;
type Place = (typeof PLACES)[number];
type State = (typeof SETTINGS_STATES)[number] | (typeof CHAT_STATES)[number];

const ENTRIES: MemoryEntry[] = [
  { id: "update", text: "Prefers the weekly update as one line.", source: "From chat, 12 Nov" },
  { id: "region", text: "Deploys to the eu-west region.", source: "From chat, 3 Nov" },
  { id: "team", text: "Works with the Platform engineering team.", source: "From settings, 28 Oct" },
];
const PROPOSAL = "You review incident summaries before they are sent.";

export function AgentMemoryPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Settings panel");
  const [entries, setEntries] = useState<MemoryEntry[]>(ENTRIES);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("Three entries. Each one shows where it came from.");
  const [phase, setPhase] = useState<MemoryProposalPhase>("proposed");
  const [kept, setKept] = useState(PROPOSAL);
  const [chatDraft, setChatDraft] = useState(PROPOSAL);
  const [announce, setAnnounce] = useState("");

  const chat = place === "Chat";
  const state: State = chat
    ? phase === "editing" ? "Editing" : phase === "kept" ? "Kept" : phase === "forgotten" ? "Forgotten" : "Proposed"
    : editingId ? "Editing an entry" : entries.length === 0 ? "Empty" : entries.length < ENTRIES.length ? "Entry forgotten" : "Memory list";

  const startEdit = (id: string | null) => {
    setEditingId(id);
    setDraft(entries.find((e) => e.id === id)?.text ?? "");
  };
  const setState = (s: State) => {
    if (chat) {
      setPhase(s === "Editing" ? "editing" : s === "Kept" ? "kept" : s === "Forgotten" ? "forgotten" : "proposed");
      return;
    }
    setEditingId(null);
    if (s === "Memory list") { setEntries(ENTRIES); setStatus("Three entries. Each one shows where it came from."); }
    if (s === "Entry forgotten") { setEntries(ENTRIES.slice(1)); setStatus("Forgot one entry. The agent won't use it from now on."); }
    if (s === "Empty") { setEntries([]); setStatus("All entries forgotten."); }
    if (s === "Editing an entry") { setEntries(ENTRIES); setEditingId(ENTRIES[0].id); setDraft(ENTRIES[0].text); }
  };
  const chatStatus: Record<MemoryProposalPhase, string> = {
    proposed: "Not saved yet. Keep it, edit it, or forget it.",
    editing: "Edit the line, then keep it.",
    kept: `Kept: "${kept}" You can change it any time in Memory.`,
    forgotten: "Forgotten. The agent won't use this.",
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: chat ? CHAT_STATES : SETTINGS_STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      {!chat && (
        <AgentMemory
          entries={entries}
          editingId={editingId}
          onEditingChange={startEdit}
          draft={draft}
          onDraftChange={setDraft}
          onSave={(id, text) => { setEntries((es) => es.map((e) => (e.id === id ? { ...e, text, source: "Edited by you, today" } : e))); setEditingId(null); setStatus("Entry updated. The agent uses the new wording."); setAnnounce("Entry updated."); }}
          onForget={(id) => { setEntries((es) => es.filter((e) => e.id !== id)); setStatus("Forgot one entry. The agent won't use it from now on."); setAnnounce("Entry forgotten."); }}
          status={status}
        />
      )}
      {chat && (
        <>
          <UserTurn>Please send the incident summary to the team once it's written.</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">I learned something about how you work.</p>
            <MemoryProposal
              text={kept}
              phase={phase}
              onPhaseChange={(p) => { setPhase(p); if (p === "editing") setChatDraft(kept); if (p === "forgotten") setAnnounce("Forgotten."); }}
              draft={chatDraft}
              onDraftChange={setChatDraft}
              onKeep={(t) => { setKept(t); setPhase("kept"); setAnnounce("Kept."); }}
              status={chatStatus[phase]}
            />
          </AgentTurn>
        </>
      )}
    </LiveStage>
  );
}
