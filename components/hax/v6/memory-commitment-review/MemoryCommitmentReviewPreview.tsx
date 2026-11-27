"use client";
import { useState } from "react";
import { AgentTurn, LiveStage } from "../patterns/LiveStage";
import { MemoryCommitmentReview, type Belief } from "./MemoryCommitmentReview";

// Memory Commitment Review's live preview (shadcn/ui), from the draft: the four beliefs the agent
// wants to remember after a platform session. The states switch from the side panel, which follows
// clicks inside the pattern. Nothing is stored; the data is simulated.

const PLACES = ["Chat", "Settings panel"] as const;
const STATES = ["Pending review", "In review", "All reviewed", "Sealed"] as const;
type Place = (typeof PLACES)[number];
type State = (typeof STATES)[number];

const BELIEFS: Belief[] = [
  { id: "b1", text: "New services deploy to the us-east-1 EKS cluster by default.", confidence: "High", quote: "...standardizing all new service deploys on the us-east-1 EKS cluster.", observedIn: "#platform-eng", details: ["Deploy review", "2h ago"], scope: "team", keep: "permanent", status: "pending" },
  { id: "b2", text: "Marc schedules network maintenance windows after 10pm ET.", confidence: "Medium", quote: "Inferred from 5 change requests, all with windows starting 10pm–1am ET.", observedIn: "Change requests", details: ["pattern over 8 weeks"], scope: "personal", keep: "permanent", status: "pending" },
  { id: "b3", text: "NorthBank's site-to-site VPN rotates its pre-shared key every 30 days.", confidence: "High", quote: "...rotate the site-to-site VPN pre-shared key every 30 days as part of onboarding.", observedIn: "Customer onboarding runbook", details: ["Yesterday"], scope: "team", keep: "permanent", status: "pending" },
  { id: "b4", text: "The Q3 core-router firmware target is IOS-XE 17.9.2.", confidence: "Medium", quote: "...upgrade edge routers to IOS-XE 17.9.2 this quarter.", observedIn: "Network upgrade plan", details: ["a newer revision may supersede this"], scope: "project", keep: "expires", conflict: true, status: "pending" },
];
const withStatus = (s: Belief["status"][]): Belief[] => BELIEFS.map((b, i) => ({ ...b, status: s[i] }));

export function MemoryCommitmentReviewPreview({ name }: { name: string }) {
  const [place, setPlace] = useState<Place>("Chat");
  const [beliefs, setBeliefs] = useState(BELIEFS);
  const [sealed, setSealed] = useState(false);
  const [announce, setAnnounce] = useState("");

  const pending = beliefs.filter((b) => b.status === "pending").length;
  const state: State = sealed ? "Sealed" : pending === beliefs.length ? "Pending review" : pending === 0 ? "All reviewed" : "In review";
  const setState = (s: State) => {
    setSealed(s === "Sealed");
    setBeliefs(s === "Pending review" ? BELIEFS : s === "In review" ? withStatus(["committed", "rejected", "pending", "pending"]) : withStatus(["committed", "rejected", "committed", "committed"]));
  };

  const review = (note?: string) => (
    <MemoryCommitmentReview
      beliefs={beliefs}
      onChange={(id, patch) => setBeliefs((l) => l.map((b) => (b.id === id ? { ...b, ...patch } : b)))}
      sealed={sealed}
      onSeal={() => { setSealed(true); setAnnounce("Reviewed beliefs sealed in long-term memory."); }}
      note={note}
    />
  );

  return (
    <LiveStage
      name={name}
      announce={announce}
      places={{ label: "Appears in", options: PLACES, value: place, onChange: (v) => setPlace(v as Place) }}
      state={{ label: "State", options: STATES, value: state, onChange: (v) => setState(v as State) }}
      width={680}
    >
      {place === "Chat" ? <AgentTurn>{review()}</AgentTurn> : review("Reviewing here writes to this workspace's shared memory.")}
    </LiveStage>
  );
}
