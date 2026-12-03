// Co-Editing Surface's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 3 Dec from how agent tools handle several writers on one artifact):
//   · Claude Code agent teams lock the claiming of tasks, not files; the advice is one owner per file,
//     since two teammates editing one file overwrite each other.
//   · Codex gives each task its own worktree, so agents don't touch each other's files; conflicts wait
//     for the merge.
//   · ChatGPT canvas lets the person type in the document; with text selected it makes a targeted
//     edit, and without one it leans toward rewriting the whole piece.
//   · So tools keep writers apart, or let an agent rewrite everything. Here one document is shared:
//     each section shows who holds it, an agent writes only in the sections it holds, the person can
//     take a section over and hand it back with their text kept, and an agent that wants to change
//     someone else's section suggests the change instead. Every paragraph keeps its author.
// The postmortem and its agents are invented for the example. Everything is simulated.

export type Author = "you" | "triage" | "logs" | "payments";
export const AUTHORS: Record<Author, { name: string; initials: string }> = {
  you: { name: "Maya Chen", initials: "MC" },
  triage: { name: "Triage agent", initials: "TA" },
  logs: { name: "Logs agent", initials: "LA" },
  payments: { name: "Payments agent", initials: "PA" },
};

export type Para = { id: string; text: string; by: Author; kept?: boolean; note?: string };
export type Section = { id: string; title: string; holder: Author; writing?: boolean; paras: Para[] };

export const DOC = { title: "Postmortem: INC-2291, EU checkout errors", where: "Incidents / 2026 / INC-2291", edited: "14:52" };

export const SECTIONS: Section[] = [
  {
    id: "summary", title: "Summary", holder: "triage",
    paras: [{ id: "s1", by: "triage", text: "From 13:58 to 14:09 on 2 Dec, 9.4% of EU card checkouts failed. Rolling payments-api back to v4.12 ended it; no payments were taken twice." }],
  },
  {
    id: "timeline", title: "Timeline", holder: "logs", writing: true,
    paras: [
      { id: "t1", by: "logs", text: "13:56 payments-api v4.13 reached eu-west-1. 13:58 EU checkout error rate alert at 9.4%." },
      { id: "t2", by: "logs", text: "14:00 Triage agent opened the incident. 14:05 rollback to v4.12 began." },
    ],
  },
  {
    id: "cause", title: "Root cause", holder: "payments",
    paras: [{ id: "c1", by: "payments", text: "v4.13 set card retries to 2 per request (PR #871), so each failure was sent three times and the EU processor began returning 503s." }],
  },
  {
    id: "actions", title: "Action items", holder: "you",
    paras: [{ id: "a1", by: "you", text: "Revert the retry setting (PR #882, merged). Owner: Payments team." }],
  },
];

// what the logs agent adds when it finishes, after any text the person kept
export const TIMELINE_REST: Para = { id: "t3", by: "logs", text: "14:09 error rate back to 0.2%; marked mitigated. 14:40 resolved after the cause was confirmed." };
// what the person writes when they take the timeline over
export const YOUR_TIMELINE: Para = { id: "t-you", by: "you", text: "13:59 On-call (Maya) paged by the alert; joined the incident channel at 14:01.", kept: true };

export const SUGGESTION = {
  by: "payments" as Author,
  section: "actions",
  text: "Alert when request volume to a card processor doubles within 5 minutes. Owner: Platform team.",
  why: "Volume to the EU processor doubled at 13:58, two minutes before errors were high enough to alert.",
};
