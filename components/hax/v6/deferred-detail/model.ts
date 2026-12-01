// Deferred Detail's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 1 Dec from how Claude, Codex and ChatGPT plan work and ask for decisions):
//   · The plan splits its decisions: decided now (with the reason), deferred until a step produces
//     the evidence (with what the agent assumes meanwhile), and the person's call.
//   · The plan is approved before anything changes (Claude Code plan mode; ChatGPT deep research's
//     editable plan; Codex /plan).
//   · The person's call is asked when the work reaches it, as a multiple-choice question with the
//     recommended option first and room for their own answer (Claude's AskUserQuestion).
//   · Unanswered, the agent goes on under a stated assumption and asks again later (Claude: an
//     unanswered question closes and Claude "proceeds on its own judgment and can re-ask later").
//   · Across sessions, open decisions are grouped by what they wait on (Claude Code's agent view
//     groups by Needs input; Codex goal work "pauses when it needs a decision").
// The payment-retry task is the one the other v6 previews use. Everything is simulated.

export type DecisionState = "decided" | "deferred" | "yours" | "assumed";

export type Decision = {
  id: string;
  title: string;
  state: DecisionState;
  /** What was decided, or what the agent assumes meanwhile. */
  value: string;
  /** Why it was decided, or why it waits. */
  why: string;
  /** What will settle it: a step, or the person's answer and when it's needed. */
  unlock?: string;
  /** The evidence that settled it. */
  evidence?: string;
  /** Who decided it. */
  by?: "agent" | "you";
};

export type StepStatus = "todo" | "running" | "done";
export type Step = { id: string; text: string; status: StepStatus; result?: string };

export const PROMPT = "Add retries to payment capture and ship it.";

export const STEPS: Step[] = [
  { id: "s1", text: "Read capture() and the gateway client", status: "todo", result: "The gateway dedupes only keyed requests" },
  { id: "s2", text: "Pass an idempotency key on every attempt", status: "todo", result: "capture.ts +4 −1" },
  { id: "s3", text: "Load test the gateway", status: "todo", result: "p99 2.4s, 0.3% over 3s" },
  { id: "s4", text: "Set attempts and timeout from the load test", status: "todo", result: "4 attempts, 3s" },
  { id: "s5", text: "Release the fix", status: "todo", result: "Deployed to production" },
  { id: "s6", text: "Close out last week's double charges", status: "todo" },
];

export const KEY: Decision = {
  id: "key", title: "Idempotency key", state: "decided", by: "agent", value: "payment.id",
  why: "The gateway dedupes only keyed requests, and one order can have several payments.",
};

export const RETRY_DEFERRED: Decision = {
  id: "retry", title: "Attempts and timeout", state: "deferred", value: "Assuming 3 attempts, 2s until then",
  why: "It depends on how slow the gateway is under load, which nobody has measured.",
  unlock: "Step 3: load test the gateway",
};

export const RETRY_DECIDED: Decision = {
  ...RETRY_DEFERRED, state: "decided", by: "agent", value: "4 attempts, 3s timeout",
  why: "A 2s timeout would cut off 1 in 20 captures that would have succeeded.",
  evidence: "Load test: p99 2.4s, 0.3% of captures over 3s",
  unlock: undefined,
};

export const REFUND_YOURS: Decision = {
  id: "refund", title: "Last week's 37 double charges", state: "yours", value: "Not decided",
  why: "It moves customer money, so it's your call, not mine.",
  unlock: "Your answer, before I close the task. The release doesn't wait on it.",
};

export const QUESTION = {
  text: "What should happen to the 37 double charges from last week?",
  options: [
    { label: "List them for finance", note: "A CSV with order, amount and date. Nothing is refunded yet.", recommended: true },
    { label: "Refund all 37 now", note: "€2,914 back to customers through the gateway." },
    { label: "Leave them", note: "Customers who noticed have been refunded by support." },
  ],
};

export const ASSUMED: Decision = {
  ...REFUND_YOURS, state: "assumed", value: "Nothing refunded for now",
  why: "You didn't answer, and refunding is the step that can't be undone.",
  unlock: "I'll ask again before I close the task.",
};

export const answered = (choice: string): Decision => ({ ...REFUND_YOURS, state: "decided", by: "you", value: choice, why: "Your answer.", unlock: undefined });

// ── Shared UI: open decisions across sessions, grouped by what each waits on ─────────────────────
export type OpenDecision = Decision & { session: string };

export const OTHER_DECISIONS: OpenDecision[] = [
  { id: "webhooks", session: "Migrate billing webhooks", title: "Drop the legacy_webhooks table", state: "yours", value: "Not decided", why: "Dropping a table can't be undone.", unlock: "Your answer, before the migration runs." },
  { id: "sdk", session: "Upgrade checkout SDK", title: "Pin 4.2.x or allow 4.x", state: "deferred", value: "Pinned to 4.2.1 until then", why: "It depends on whether 4.3 passes the canary.", unlock: "The canary, which finishes at 14:00" },
  { id: "digest", session: "Summarize Friday's incidents", title: "Who gets the summary", state: "decided", by: "agent", value: "#payments-oncall", why: "That channel owns all three incidents." },
];

export const GROUPS: { state: DecisionState[]; label: string }[] = [
  { state: ["yours"], label: "Waiting on you" },
  { state: ["deferred", "assumed"], label: "Waiting on evidence or an answer" },
  { state: ["decided"], label: "Decided" },
];
