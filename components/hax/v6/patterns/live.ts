import type { Page } from "./data";

// v6 patterns whose preview, in one kit, is a live React component instead of the draft's HTML
// (the other kit keeps the draft's preview). `page` replaces the draft's page fields it names,
// the way v3specs.ts does, so the page, llms.txt and the .md page describe what is shown.
// (No React here: PatternPreview, PatternPage and llms.ts read this on every page.)
export type Live = { kit: number; page?: Partial<Page> };

export const LIVE_PREVIEWS: Record<string, Live> = {
  // Activity Record in shadcn/ui, from the Figma kit's "Timeline (HAX)" and "Source Attribution
  // (HAX)" pages (27 Nov): components/hax/v6/activity. Material keeps the draft's preview.
  "activity-record": {
    kit: 0,
    page: {
      summary: "Keeps a time-ordered, attributed record of an agent's work, so a person can see what happened, what was assumed or verified, what changed, and what still needs them.",
      solves: [
        "When an agent works in the background, the person who comes back to it needs more than a final message. They need to know who did each step, which steps were checked and which were only assumed, what changed, what evidence supports the outcome, and what is still waiting on them. Raw logs hold that, but not in a form anyone can review.",
        "Activity Record keeps one record and shows it three ways: live progress while the work runs, the full event timeline, and a digest of what changed since the person last looked. Every view reads the same events, so they never disagree about history or about what is still open.",
      ],
      steps: [
        { n: "01", title: "Record each event, attributed", text: "Signals, assumptions, actions, results, questions, answers and corrections go into one time-ordered record. Each one names its actor, its time and timezone, the resource it touched, its status, its evidence (or why there is none), and the events it relates to." },
        { n: "02", title: "Show as much as the moment needs", text: "Live progress shows the current step and the last update; the timeline shows everything; the return digest shows what changed while the person was away, which actions mattered, and what is still open. Service health, agent progress and review stay separate, and an outcome is stated only once its result is in the record." },
        { n: "03", title: "Review, correct and answer", text: "Open an event or its evidence, correct an assumption (the original stays, the correction is added and linked, and affected actions are flagged), or answer an open question. Answering names an owner; it doesn't count as their sign-off." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The operator follows one agent's work beside its updates in chat, and reviews its recorded actions, assumptions, evidence and open questions." },
        { label: "Many agents only", marker: "", applies: false, note: "Does not apply: the record is for a person to review." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The operator reviews a persistent run history in which every event names the agent, system or person that produced it." },
        { label: "Many agents + many people", marker: "", applies: false, note: "Does not apply here." },
      ],
    },
  },
  // Presence Boundary in shadcn/ui, from the Figma kit's "Presence Boundary (HAX)" page (27 Nov):
  // components/hax/v6/presence. Material keeps the draft's preview.
  "presence-boundary": {
    kit: 0,
    page: {
      summary: "Shows what an agent is doing now, what it can read and change, and lets a person pause it or change its scope.",
      solves: [
        "Between chat turns, a person supervising an agent can't tell what it is doing or whether it is staying inside the access they gave it. Presence Boundary keeps both in view: a current-state badge with one activity line, and a short summary of what it can read, what it can change, and what still needs approval.",
        "From the same place, the person can pause it, narrow its reach, or widen it. Widening and one-off risky actions always wait for an explicit approval, and a change shows as applied only after the agent confirms it.",
      ],
      steps: [
        { n: "01", title: "Show the current state", text: "A badge says what the agent is doing now (working, observing, waiting, pausing, paused, or disconnected), with one activity line and when it last updated. It is the current state, not a timeline." },
        { n: "02", title: "Keep the boundary visible", text: "A compact summary separates what it can read, what it can change, and what needs approval. Details add how long the permissions last and a record of recent changes: who, when, and how each ended." },
        { n: "03", title: "Apply a decision, then confirm it", text: "Pause (pausing, then paused), resume with the current permissions, or narrow the scope. Widening shows a before-and-after comparison and waits for approval; rejecting keeps the boundary. Approving one action doesn't widen the boundary, and a change that fails or goes unconfirmed is never shown as applied." },
      ],
      who: [
        { label: "One agent", marker: "primary setting", applies: true, note: "The person operating one agent sees its current state and boundary beside its replies, and can pause it or change its scope there." },
        { label: "Many agents only", marker: "", applies: true, note: "Peer agents and an orchestrator receive the same state as structured data: state, activity, what it can read and change, what needs approval, pending requests, and the last change." },
        { label: "Many agents + one person", marker: "", applies: true, note: "The person sees one entry per agent and opens one at a time. Pausing or changing scope applies only to the selected agent." },
        { label: "Many agents + many people", marker: "", applies: true, note: "Everyone sees each agent's boundary, and every change records who made it, when, and whether it was confirmed, rejected, or failed." },
      ],
    },
  },
  // Inline Rationale, Structured Finding and Source Attribution in shadcn/ui, built in code from how
  // Claude, Claude Code, ElevenLabs and Lovable show them (27 Nov): components/hax/v6/{rationale,
  // finding,attribution}. Their states and variations switch from a side panel
  // (patterns/LiveStage.tsx). They keep the catalog's page text. Material keeps the draft's preview.
  "inline-rationale": { kit: 0 },
  "structured-finding": { kit: 0 },
  "source-attribution": { kit: 0 },
  // Collecting Feedback, a general pattern, in shadcn/ui (27 Nov): components/hax/v6/feedback. Only
  // the preview changes: it shows in place of the draft's renderer, and the page keeps the catalog's
  // sections and text.
  "collecting-feedback": { kit: 0 },
  // The remaining behavior patterns in shadcn/ui (27 Nov), each converted from its shadcn draft
  // (public/hax/v6/patterns/authored/<id>/0-*): the draft's layout and copy, built from the repo's
  // shadcn parts, with its states in the side panel. They keep the catalog's page text.
  "pre-action-handshake": { kit: 0 },
  "stream-of-thought": { kit: 0 },
  "follow-up": { kit: 0 },
  "agent-memory": { kit: 0 },
  "task-creation": { kit: 0 },
  "task-assignment": { kit: 0 },
  "deferred-detail": { kit: 0 },
  "certainty-boundary": { kit: 0 },
  "details-dashboard": { kit: 0 },
  "capability-manifest": { kit: 0 },
  "credential-boundary": { kit: 0 },
  "assumption-surface": { kit: 0 },
  "convergence-point": { kit: 0 },
  "review-as-dialogue": { kit: 0 },
  "concurrent-workspace-awareness": { kit: 0 },
  "shared-cognitive-state": { kit: 0 },
  "priority-ranking": { kit: 0 },
  "subtask-generation": { kit: 0 },
  "disclosure-gradient": { kit: 0 },
  "lineage-view": { kit: 0 },
  "co-editing-surface": { kit: 0 },
  "workshop-card": { kit: 0 },
  "decision-record": { kit: 0 },
  "authority-gradient": { kit: 0 },
  "memory-commitment-review": { kit: 0 },
};
