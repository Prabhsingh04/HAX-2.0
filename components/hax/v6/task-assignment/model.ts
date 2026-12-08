// Task Assignment's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 4 Dec from how agents hand work to each other):
//   · Claude Code hands a task to a subagent chosen by its description; it works in its own context
//     and reports back. Agent teams claim work from a shared task list.
//   · OpenAI's Agents SDK hands off with a "transfer to" tool chosen by the other agent's
//     description; by default the receiving agent sees the whole conversation, unless a filter
//     trims it.
//   · A2A agents publish their skills on an Agent Card; a task is accepted, rejected, or paused as
//     "input required" until the sender answers.
//   · None shows the person why this agent was chosen over the others, what was sent and what was
//     held back, the receiving agent's question or decline, or who is accountable afterwards. Here
//     the agent shows the candidates and why it chose one, the packet it sends and what it keeps
//     back, the receiver's question, acceptance or decline (and the re-route), and who owns the
//     task now; the person can reassign it or take it.
// The incident, agents and versions are invented for the example. Everything is simulated.

export const TASK = { title: "Roll back payments-svc in eu-central", ticket: "INC-4821", from: "Triage agent", person: "Omar Nasser" };

export type CandidateId = "remediation" | "platform" | "deploy" | "omar";
export type Candidate = { id: CandidateId; name: string; can: string; load: string; why: string; agent: boolean };
export const CANDIDATES: Candidate[] = [
  { id: "remediation", name: "Remediation agent", can: "Rolls back and restarts payments services", load: "Free", why: "Best match: it rolls back payments services and is free now.", agent: true },
  { id: "platform", name: "Platform agent", can: "Rolls back any service", load: "2 tasks in progress", why: "Next best: it can roll back, but it's busy and doesn't know payments-svc's releases.", agent: true },
  { id: "deploy", name: "Deploy agent", can: "Deploys releases; no rollbacks in production", load: "Free", why: "Can't roll back in production.", agent: true },
  { id: "omar", name: "Omar Nasser (you)", can: "On call; can do anything here", load: "On call", why: "An agent can do this; it comes to you only if none can.", agent: false },
];

export const SENT = [
  "Alert INC-4821: 5xx at 4.1% since 03:38, in eu-central only",
  "Release 2.18.5 went out at 03:35; 2.18.4 was healthy",
  "Runbook: roll back one region at a time, then watch the error rate",
];
export const HELD_BACK = "Customer records from the failed checkouts: not needed to roll back.";

export const QUESTION = { q: "All regions, or only eu-central?", a: "Only eu-central: the errors are only there, and the other regions are healthy on 2.18.5." };
export const ACCEPTED = "Rolling back eu-central to 2.18.4, then watching the error rate for 10 minutes.";
export const DECLINED = "I'm mid-rollback on checkout-api; I could start in about 25 minutes.";

export const OTHER_WORK = [
  { name: "Draft the customer notice", owner: "Comms agent" },
  { name: "Update the on-call runbook", owner: "Omar Nasser" },
];
