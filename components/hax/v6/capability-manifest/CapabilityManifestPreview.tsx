"use client";
import { useState } from "react";
import { Toggle } from "@/components/ui/toggle";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { CapabilityManifest, CapabilitySummary, type Capability } from "./CapabilityManifest";

// Capability Manifest's live preview (shadcn/ui), from the draft's three channels: the settings
// panel, the agent's reply in a conversation, and the signal a peer agent reads (JSON). The data is
// the draft's (Data Analyst, five capabilities, a rate limit); approving "Schema Modification"
// shows the manifest refreshing. The states switch from the side panel, which follows clicks inside
// the pattern. Data is simulated.

const PLACES = ["Settings", "Conversation", "State signal"] as const;
type Place = (typeof PLACES)[number];
const SETTINGS_STATES = ["Ready", "Approval granted", "Connection details"] as const;
const CONVERSATION_STATES = ["Summary", "Full manifest"] as const;
const SIGNAL_STATES = ["Ready", "Approval granted"] as const;

const BASE: Capability[] = [
  { id: "sql", name: "SQL Query Execution", note: "Database read-only access", status: "enabled" },
  { id: "visualization", name: "Data Visualization", note: "Charts & graphs", status: "enabled" },
  { id: "export", name: "File Export", note: "CSV, JSON, PDF", status: "enabled" },
  { id: "schema", name: "Schema Modification", note: "Approval required", status: "pending" },
  { id: "write", name: "Direct DB Write", note: "Restricted", status: "disabled" },
];
const ALERT = { title: "Rate Limit Active", text: "API requests limited to 100/min during peak hours" };
const SESSION = "HAX-2024-001";

export function CapabilityManifestPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Settings");
  const [approved, setApproved] = useState(false);
  const [tab, setTab] = useState<"setup" | "connection">("setup");
  const [expanded, setExpanded] = useState(false);
  const [announce, setAnnounce] = useState("");

  const caps = BASE.map((c) => (c.id === "schema" && approved ? { ...c, note: "Approved by you", status: "enabled" as const } : c));
  const approve = () => { setApproved(true); setAnnounce("Schema Modification approved. The manifest was updated."); };

  const states: readonly string[] = place === "Settings" ? SETTINGS_STATES : place === "Conversation" ? CONVERSATION_STATES : SIGNAL_STATES;
  const state = place === "Settings" ? (tab === "connection" ? "Connection details" : approved ? "Approval granted" : "Ready") : place === "Conversation" ? (expanded ? "Full manifest" : "Summary") : approved ? "Approval granted" : "Ready";
  const setState = (s: string) => {
    if (place === "Conversation") { setExpanded(s === "Full manifest"); return; }
    if (s === "Connection details") { setTab("connection"); return; }
    setTab("setup");
    setApproved(s === "Approval granted");
  };

  const signal = {
    type: "capability-manifest",
    agent: { name: "Data Analyst", role: "Agent", tags: ["v2.1"] },
    capabilities: caps.map((c) => ({ id: c.id, name: c.name, status: c.status, description: c.note })),
    alerts: [{ id: "rate-limit", title: ALERT.title, description: ALERT.text, variant: "warning" }],
    connection: { status: "connected", sessionId: SESSION },
  };

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: states, value: state, onChange: setState }}
    >
      {place === "Settings" && (
        <div className="flex flex-col gap-3">
          <div role="group" aria-label="Settings sections" className="flex gap-1.5">
            <Toggle type="button" size="sm" variant="outline" pressed={tab === "setup"} onPressedChange={() => setTab("setup")}>Agent setup</Toggle>
            <Toggle type="button" size="sm" variant="outline" pressed={tab === "connection"} onPressedChange={() => setTab("connection")}>Connection details</Toggle>
          </div>
          {tab === "setup" ? (
            <CapabilityManifest agent="Data Analyst" version="v2.1" subtitle="Capability handshake initiated · Ready for interaction" capabilities={caps} alert={ALERT} session={SESSION} onApprove={approve} />
          ) : (
            <section aria-label="Connection details" className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs">
              <h3 className="text-base font-semibold leading-6">Connection details</h3>
              <dl className="flex flex-col gap-2">
                {[["Status", "Connected"], ["Session", SESSION], ["Version", "v2.1"], ["Rate limit", "100 requests a minute at peak"]].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-3 text-sm leading-5"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
            </section>
          )}
        </div>
      )}
      {place === "Conversation" && (
        <>
          <UserTurn>What can you do with this dataset?</UserTurn>
          <AgentTurn>
            <p className="text-sm leading-5">I can run read-only queries, visualize, and export this dataset. Database changes need approval or are restricted.</p>
            <CapabilitySummary agent="Data Analyst" capabilities={caps} alert={ALERT} expanded={expanded} onExpandedChange={setExpanded} />
          </AgentTurn>
        </>
      )}
      {place === "State signal" && <pre aria-label="Capability manifest signal" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">{JSON.stringify(signal, null, 2)}</pre>}
    </LiveStage>
  );
}
