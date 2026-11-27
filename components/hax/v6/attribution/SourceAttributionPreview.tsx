"use client";
import { useState } from "react";
import { AgentTurn, LiveStage, UserTurn } from "../patterns/LiveStage";
import { attributionMessage, SourceAttribution, type ClaimPart, type Source } from "./SourceAttribution";

// Source Attribution's live preview on v6 (shadcn/ui). Where it appears and its state are switched
// from the side panel; the panel follows clicks inside the pattern. The claim and its three
// sources are the draft's (payments-svc); the data is simulated.

const PLACES = ["Chat", "Shared UI", "Agent message"] as const;
const STATES = ["Sources closed", "Sources open", "Preview open", "Source unavailable"] as const;
const MESSAGE_STATES = ["All available", "Source unavailable"] as const;
type Place = (typeof PLACES)[number];
type State = (typeof STATES)[number] | (typeof MESSAGE_STATES)[number];

const CLAIM: ClaimPart[] = [
  { text: "The 5xx spike on payments-svc traces to the checkout retry loop,", cite: ["logs", "config"] },
  { text: " not a capacity ceiling.", cite: ["dashboard"] },
];

const SOURCES: Source[] = [
  { id: "logs", title: "payments-svc error logs", short: "error logs", kind: "Logs", where: "03:08–03:12 UTC", shows: "5xx responses rose 4× in three minutes." },
  { id: "config", title: "checkout retry config", short: "deploy 4f2a", kind: "Config", where: "deploy 4f2a", shows: "Checkout's retry settings changed in this deploy." },
  { id: "dashboard", title: "replica saturation dashboard", short: "replica dashboard", kind: "Dashboard", where: "payments-svc", shows: "Replicas stayed under their limit through the spike." },
];
const NO_ACCESS = "You don't have access to this dashboard.";

export function SourceAttributionPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [listOpen, setListOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const sources = SOURCES.map((s) => (unavailable && s.id === "dashboard" ? { ...s, unavailable: NO_ACCESS } : s));
  const message = place === "Agent message";
  const state: State = message
    ? unavailable ? "Source unavailable" : "All available"
    : unavailable ? "Source unavailable" : preview ? "Preview open" : listOpen ? "Sources open" : "Sources closed";
  const setState = (s: State) => {
    setUnavailable(s === "Source unavailable");
    setListOpen(s === "Sources open" || s === "Source unavailable");
    setPreview(s === "Preview open" ? "pill-0" : null);
  };

  const attribution = (
    <SourceAttribution claim={CLAIM} sources={sources} listOpen={listOpen} onListOpenChange={setListOpen} preview={preview} onPreviewChange={setPreview} />
  );

  return (
    <LiveStage
      name={name}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => { setPlace(v as Place); setPreview(null); } }}
      state={{ label: "State", options: message ? MESSAGE_STATES : STATES, value: state, onChange: (v) => setState(v as State) }}
    >
      {place === "Chat" && (
        <>
          <UserTurn>What caused the 5xx spike?</UserTurn>
          <AgentTurn>{attribution}</AgentTurn>
        </>
      )}
      {place === "Shared UI" && (
        <section aria-label="Incident summary" className="overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
          <div className="border-b px-4 py-3">
            <p className="text-sm font-semibold leading-5">Incident summary</p>
            <p className="text-xs leading-4 text-muted-foreground">payments-svc · updated by Triage at 03:42</p>
          </div>
          <div className="flex flex-col gap-1 px-4 py-4">
            <p className="text-xs leading-4 text-muted-foreground">Cause</p>
            {attribution}
          </div>
        </section>
      )}
      {message && (
        <>
          <p className="text-xs leading-4 text-muted-foreground">What a peer agent receives with the claim, so it can check each source before relying on it.</p>
          <pre aria-label="Agent message with sources" className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-5">
            {JSON.stringify(attributionMessage(CLAIM, sources, "agent:triage", ["operator", "agent:remediation"]), null, 2)}
          </pre>
        </>
      )}
    </LiveStage>
  );
}
