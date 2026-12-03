// Decision Record's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 3 Dec from how agent tools keep a decision once it's made):
//   · Claude Code: choosing "don't ask again" in a permission dialog saves an allow rule to a settings
//     file, and /permissions lists each rule with the file it came from. A hook can deny a tool call
//     with a reason (permissionDecisionReason).
//   · Codex auto-review sends an approval request to a reviewer agent, which "decides whether the
//     action should run and returns a rationale"; /approve lists recent denials for one retry.
//   · ChatGPT agent asks the person to confirm before high-impact actions.
//   · None keeps the decision with the action: who decided (a person, a standing rule, a reviewer
//     agent), what was proposed, the reasons on both sides, what else was considered and what it
//     rests on, in one record a later reviewer reads from the action. Here it does, sealed once made;
//     a correction is added to it, never edited in.
// The refunds desk and its cases are invented for the example. Everything is simulated.

export type Decider = "person" | "rule" | "reviewer";
export type Verdict = "waiting" | "approved" | "declined";

export type Correction = { by: string; at: string; text: string };

export type Decision = {
  id: string;
  action: string;
  /** What it was done to, e.g. the invoice. */
  subject: string;
  amount: string;
  /** Why it needed a decision at all. */
  gate: string;
  proposedBy: string;
  proposedAt: string;
  agentReason: string;
  considered: { option: string; why: string }[];
  restsOn: { label: string; detail: string }[];
  decider: Decider;
  /** The person, the rule or the reviewer agent. */
  decidedBy: string;
  /** Where a rule lives and who set it; a reviewer agent's policy. */
  deciderNote?: string;
  verdict: Verdict;
  decidedAt?: string;
  /** The decider's reason, in their words (a person) or as given (a reviewer agent). */
  deciderReason?: string;
  /** What happened after the decision. */
  result?: string;
  corrections: Correction[];
};

export const DESK = { name: "Refunds desk", agent: "Refund agent", you: "Maya Chen", policy: "Refunds policy v3.2" };

// the decision the preview follows: over the agent's limit, so it waits for a person
export const MAIN: Decision = {
  id: "D-1187",
  action: "Refund $2,400.00 to the card",
  subject: "Acme Corp · invoice INV-4471",
  amount: "$2,400.00",
  gate: "Over the $1,000 the agent may refund on its own",
  proposedBy: "Refund agent",
  proposedAt: "10:38",
  agentReason: "INV-4471 was charged twice, two minutes apart, for the same amount. The processor shows both charges settled and the customer has one order. Refunding the second charge to the card puts them back where they should be.",
  considered: [
    { option: "Refund as account credit", why: "The customer asked for the money back on the card." },
    { option: "Wait for the bank's chargeback", why: "Takes about 30 days and costs a $15 fee." },
  ],
  restsOn: [
    { label: "Processor log", detail: "ch_9f2 and ch_9f3, both $2,400.00, 10:14 and 10:16 on 2 Dec" },
    { label: "Order record", detail: "One order, ORD-88231, for $2,400.00" },
    { label: "Refunds policy v3.2 §2", detail: "A refund over $1,000 needs a person's approval" },
  ],
  decider: "person",
  decidedBy: "Maya Chen",
  verdict: "waiting",
  corrections: [],
};

export const APPROVED_AT = "10:42";
export const RESULT_APPROVED = "Refunded $2,400.00 to card •••• 4412 · re_5Kd2";
export const RESULT_DECLINED = "Not refunded. The agent passed the reason on to Acme Corp's finance team and left the case open.";
export const CORRECTION: Correction = { by: "Maya Chen", at: "Today 11:05", text: "The second charge was a retry by our checkout, not the customer. Filed CHK-212 to stop duplicate retries." };

// the rest of the desk's decisions today, for the log
export const OTHERS: Decision[] = [
  {
    id: "D-1186",
    action: "Refund $340.00 to the card",
    subject: "Lee & Co · invoice INV-4468",
    amount: "$340.00",
    gate: "Under the $1,000 limit, so a standing rule decides",
    proposedBy: "Refund agent",
    proposedAt: "10:12",
    agentReason: "The customer cancelled within the 14-day window. The plan was unused.",
    considered: [{ option: "Prorate the refund", why: "Not used within the window, so the full amount is due." }],
    restsOn: [{ label: "Plan usage", detail: "0 of 5 seats used" }, { label: "Refunds policy v3.2 §1", detail: "Full refund within 14 days of purchase" }],
    decider: "rule",
    decidedBy: "Auto-refund under $1,000",
    deciderNote: "Standing rule in Refunds settings, set by Dana Ortiz on 12 Nov",
    verdict: "approved",
    decidedAt: "10:12",
    result: "Refunded $340.00 · re_5Jx9",
    corrections: [],
  },
  {
    id: "D-1185",
    action: "Refund $5,200.00 to the card",
    subject: "Northwind · invoice INV-4402",
    amount: "$5,200.00",
    gate: "Account has an open dispute, so the compliance reviewer decides",
    proposedBy: "Refund agent",
    proposedAt: "09:51",
    agentReason: "The customer says the order never arrived.",
    considered: [{ option: "Resend the order", why: "The customer asked for a refund." }],
    restsOn: [{ label: "Customer message", detail: "“Never got it, refund please”" }],
    decider: "reviewer",
    decidedBy: "Compliance review agent",
    deciderNote: "Reviews refunds on accounts with open disputes, under Disputes policy v1.4",
    verdict: "declined",
    decidedAt: "09:52",
    deciderReason: "The bank already opened chargeback CB-311 for this charge. Refunding as well would pay the customer twice.",
    result: "Not refunded. The agent waits for the chargeback.",
    corrections: [],
  },
];

export const DECIDER_LABEL: Record<Decider, string> = { person: "A person", rule: "A standing rule", reviewer: "A reviewer agent" };
