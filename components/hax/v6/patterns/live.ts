import type { Page } from "./data";

// v6 patterns whose preview, in one kit, is a live React component instead of the draft's HTML
// (the other kit keeps the draft's preview). `page` replaces the draft's page fields it names,
// the way v3specs.ts does, so the page, llms.txt and the .md page describe what is shown.
// (No React here: PatternPreview, PatternPage and llms.ts read this on every page.)
export type Live = { kit: number; page?: Partial<Page> };

export const LIVE_PREVIEWS: Record<string, Live> = {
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
};
