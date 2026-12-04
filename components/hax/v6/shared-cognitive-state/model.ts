// Shared Cognitive State's data: pure, with no React. From the pattern's spec on the HAX Components
// board (rewritten 4 Dec from how agent tools keep a shared picture across people and agents):
//   · ChatGPT shared projects share instructions, files and a project memory; anyone with edit
//     access changes the instructions. Group chats leave personal memory out, and ChatGPT decides
//     when to reply.
//   · Claude Code agent teams: each teammate has its own context window, reads the project's files
//     on its own, and messages the others; a shared task list holds the work.
//   · Codex rebuilds its instructions from layered AGENTS.md files on every run; the nearest wins.
//   · Shared context in these tools is instructions: what to follow, not what the effort currently
//     holds true. What each agent assumes stays in its own context. Nothing says who owns a belief,
//     which teams agreed to it, which agents rely on it, or which version each agent works from,
//     and two teams' plans can contradict each other unnoticed. Here every item has an owner, the
//     teams that agreed and the agents that use it; a change lands only when its owners agree, and
//     each agent shows the version it works from.
// The migration, teams and dates are invented for the example. Everything is simulated.

export type Team = "Payments" | "Platform" | "Support";
export const LEADS: Record<Team, string> = { Payments: "Ana Ruiz", Platform: "Dev Patel", Support: "Sam Lee" };
export const YOU = { name: "Ana Ruiz", team: "Payments" as Team };
export const EFFORT = { name: "Checkout migration", channel: "#checkout-migration", version: 7 };

export type Kind = "goal" | "decision" | "assumption" | "question";
export const KIND: Record<Kind, { group: string; label: string }> = {
  goal: { group: "Goal", label: "Goal" },
  decision: { group: "Decisions", label: "Decision" },
  assumption: { group: "Assumptions", label: "Assumption" },
  question: { group: "Open questions", label: "Question" },
};

export type Entry = {
  id: string;
  kind: Kind;
  text: string;
  owner: Team | null;
  /** Teams that agreed; an assumption with none is unconfirmed. */
  agreed: Team[];
  usedBy: string[];
  /** The version it last changed in. */
  since: number;
};

export const ENTRIES: Entry[] = [
  { id: "goal", kind: "goal", text: "Move checkout to the new payments service by 30 Nov.", owner: "Payments", agreed: ["Payments", "Platform", "Support"], usedBy: ["all agents"], since: 1 },
  { id: "retries", kind: "decision", text: "Retries stay capped at 3 per request.", owner: "Payments", agreed: ["Payments", "Platform"], usedBy: ["Migration agent"], since: 4 },
  { id: "release", kind: "decision", text: "Release on Friday 28 Nov at 10:00.", owner: "Payments", agreed: ["Payments"], usedBy: ["Release agent", "Support agent"], since: 6 },
  { id: "freeze", kind: "decision", text: "Change freeze from Thursday 27 Nov to Tuesday 2 Dec.", owner: "Platform", agreed: ["Platform"], usedBy: ["Migration agent"], since: 7 },
  { id: "fallback", kind: "assumption", text: "The old service stays up as a fallback until 7 Dec.", owner: "Platform", agreed: [], usedBy: ["Support agent"], since: 5 },
  { id: "runbook", kind: "question", text: "Who owns the rollback runbook? Asked by the Support agent.", owner: null, agreed: [], usedBy: [], since: 7 },
];

export const CONFLICT = {
  by: "Release agent",
  between: ["release", "freeze"] as const,
  text: "Friday's release falls inside Platform's change freeze. One of them has to change, and both teams have to agree.",
};

export type Choice = "wednesday" | "exception";
export const CHOICES: { id: Choice; label: string; changes: string; text: string; needs: Team[] }[] = [
  { id: "wednesday", label: "Release Wednesday 26 Nov", changes: "release", text: "Release on Wednesday 26 Nov at 10:00, before the freeze.", needs: ["Payments", "Platform"] },
  { id: "exception", label: "Ask Platform for an exception", changes: "freeze", text: "Change freeze from Thursday 27 Nov to Tuesday 2 Dec, except the checkout release on Friday 28 Nov.", needs: ["Platform", "Payments"] },
];

export type Agent = { name: string; team: Team; uses: string[] };
export const AGENTS: Agent[] = [
  { name: "Release agent", team: "Payments", uses: ["release"] },
  { name: "Migration agent", team: "Platform", uses: ["retries", "freeze"] },
  { name: "Support agent", team: "Support", uses: ["release", "fallback"] },
  { name: "Docs agent", team: "Support", uses: [] },
];
