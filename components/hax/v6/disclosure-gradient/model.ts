// Disclosure Gradient's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 3 Dec from how agent tools layer the detail behind a result):
//   · Claude Code shows a condensed view by default and Ctrl+O switches to the full transcript; a
//     subagent's run folds to one line (its tool uses and time), and its brief and result can be hard
//     to reach. The choice resets every session.
//   · ChatGPT deep research shows a sidebar summary of the steps and sources while it runs, an
//     activity history, and a summary of its thinking with each output.
//   · Claude Research has a lead agent brief subagents that work in parallel, then a citation pass.
//   · So there are two depths, the answer and everything, and the middle is missing: why the result
//     holds, and what each agent was asked and gave back. Here there are four, each adding to the
//     last: outcome, why, who did what, and the full trace. When the result changes, each layer marks
//     what is new since the person last looked.
// The incident and its agents are invented for the example. Everything is simulated.

export type Depth = "outcome" | "why" | "who" | "trace";
export const DEPTHS: { id: Depth; label: string; short: string }[] = [
  { id: "outcome", label: "Outcome", short: "Outcome" },
  { id: "why", label: "Why", short: "Why" },
  { id: "who", label: "Who did what", short: "Who" },
  { id: "trace", label: "Full trace", short: "Trace" },
];

export type AgentId = "triage" | "logs" | "payments" | "deploy";
export const AGENTS: Record<AgentId, string> = { triage: "Triage agent", logs: "Logs agent", payments: "Payments agent", deploy: "Deploy agent" };

export const INCIDENT = { id: "INC-2291", title: "EU checkout errors", opened: "14:00" };

export type Outcome = { status: "Mitigated" | "Resolved"; at: string; text: string; next: string };
export const OUTCOME: Record<"first" | "later", Outcome> = {
  first: { status: "Mitigated", at: "14:09", text: "EU checkout errors are back to 0.2% after rolling back payments-api to v4.12.", next: "Nothing needed from you. I'm watching it until 15:00." },
  later: { status: "Resolved", at: "14:40", text: "The cause is confirmed: v4.13's retry setting doubled requests to the EU card processor. The fix, PR #882, is merged, and the rollback stays until it deploys.", next: "Nothing needed from you. I'll close the incident once the fix is live." },
};

export type Reason = { text: string; evidence: string; later?: boolean };
export const REASONS: Reason[] = [
  { text: "Errors started at 13:58, two minutes after payments-api v4.13 reached the EU.", evidence: "Deploy log" },
  { text: "Only EU card payments failed; US and wallet payments stayed normal.", evidence: "Error dashboard, by region" },
  { text: "Rolling back to v4.12 brought errors from 9.4% to 0.2% within four minutes.", evidence: "Error rate, 14:05–14:09" },
  { text: "v4.13 set card retries to 2 per request, so every failure was sent three times.", evidence: "PR #871, retry config", later: true },
];

export type Handoff = { from: AgentId; to: AgentId; asked: string; gave: string; steps: number; at: string; later?: boolean };
export const HANDOFFS: Handoff[] = [
  { from: "triage", to: "logs", at: "14:00", asked: "Find which requests fail and where.", gave: "503s from the EU card processor only, from 13:58.", steps: 6 },
  { from: "triage", to: "payments", at: "14:01", asked: "Is the EU processor down?", gave: "No outage on its status page, but our request volume to it doubled at 13:58.", steps: 4 },
  { from: "triage", to: "deploy", at: "14:03", asked: "What changed before 13:58? Roll it back if it matches.", gave: "payments-api v4.13 reached the EU at 13:56. Rolled back to v4.12 under your standing approval for rollbacks.", steps: 3 },
  { from: "triage", to: "payments", at: "14:21", asked: "Why would v4.13 double the volume?", gave: "Its retry setting went from 0 to 2 (PR #871). Fix in PR #882, merged 14:38.", steps: 5, later: true },
];

export type Event = { at: string; agent: AgentId; text: string; later?: boolean };
export const TRACE: Event[] = [
  { at: "13:56", agent: "deploy", text: "payments-api v4.13 rollout reached eu-west-1" },
  { at: "13:58", agent: "logs", text: "Alert: EU checkout error rate 9.4% (limit 1%)" },
  { at: "14:00", agent: "triage", text: "Opened INC-2291 and briefed the logs, payments and deploy agents" },
  { at: "14:01", agent: "logs", text: "Queried checkout errors by region and status: 503 from eu-card-proc" },
  { at: "14:02", agent: "payments", text: "Checked eu-card-proc status page: operational" },
  { at: "14:02", agent: "payments", text: "Compared request volume to eu-card-proc: 2.1× since 13:58" },
  { at: "14:03", agent: "deploy", text: "Matched the start to v4.13; standing approval covers rollback" },
  { at: "14:05", agent: "deploy", text: "Rolled back payments-api to v4.12 in eu-west-1" },
  { at: "14:09", agent: "logs", text: "EU checkout error rate 0.2%" },
  { at: "14:09", agent: "triage", text: "Marked mitigated; watching until 15:00" },
  { at: "14:21", agent: "payments", text: "Diffed v4.12 and v4.13 config: card retries 0 → 2 (PR #871)", later: true },
  { at: "14:38", agent: "payments", text: "PR #882 (retries back to 0) merged", later: true },
  { at: "14:40", agent: "triage", text: "Marked resolved; rollback held until #882 deploys", later: true },
];
