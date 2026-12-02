// The fintech example app's data (2 Dec, review feedback: show an industry app built with HAX).
// Northwind Pay is a made-up payments company; its disputes desk hands a "charged twice" case to an
// AI agent. Every name, card and amount here is invented. Nothing runs and no money moves.

import type { RunRecord } from "../../activity/model";
import type { Source, Part } from "../../attribution/model";
import type { Decision } from "../../deferred-detail/model";
import type { Finding } from "../../finding/model";
import type { Reason } from "../../rationale/model";
import type { RunLine } from "../../certainty-boundary/model";
import type { Step as StreamStep } from "../../stream-of-thought/model";

export const COMPANY = "Northwind Pay";

export type CaseStatus = "Needs your approval" | "Agent working" | "Waiting on merchant" | "Resolved";
export type CaseRow = { id: string; customer: string; reason: string; amount: string; status: CaseStatus; line: string };

/** The queue, grouped by what each case waits on (Activity Record's session list). */
export const QUEUE: CaseRow[] = [
  { id: "D-1042", customer: "Maya Chen", reason: "Charged twice", amount: "$86.40", status: "Agent working", line: "Investigating a duplicate charge" },
  { id: "D-1043", customer: "Tomás Rivera", reason: "Item not received", amount: "$219.00", status: "Waiting on merchant", line: "Asked the merchant for proof of delivery, due 4 Dec" },
  { id: "D-1039", customer: "Aisha Bello", reason: "Card used abroad", amount: "$1,240.00", status: "Needs your approval", line: "Recommends a chargeback: over the $500 limit" },
  { id: "D-1031", customer: "Leo Park", reason: "Subscription cancelled", amount: "$14.99", status: "Resolved", line: "Refunded $14.99 on 28 Nov" },
  { id: "D-1028", customer: "Nina Sørensen", reason: "Wrong amount", amount: "$52.10", status: "Resolved", line: "Merchant corrected the charge on 27 Nov" },
];
export const GROUP_ORDER: CaseStatus[] = ["Needs your approval", "Agent working", "Waiting on merchant", "Resolved"];

export const CASE = {
  id: "D-1042", opened: "Today, 09:12", customer: "Maya Chen", since: "Customer since 2023",
  card: "Visa •••• 4421", merchant: "Bluebird Coffee Roasters", amount: "$86.40",
  reason: "Charged twice for one order",
  note: "\"I bought one bag of coffee beans and was charged twice.\"",
};

export const ASK = "Investigate this dispute and recommend what to do.";

// ── while it works (Stream of Thought) ───────────────────────────────────────────────────────────
export const SCRIPT: StreamStep[] = [
  { id: "t1", kind: "think", text: "Thought for 2s", live: "Thinking", secs: 2, detail: "\"Charged twice\" usually means a duplicate authorization. I'll compare the charges first." },
  { id: "r1", kind: "read", text: "Read the customer's charges for the last 30 days", live: "Reading the customer's charges", secs: 2, result: "2 charges of $86.40 on 30 Nov" },
  { id: "s1", kind: "search", text: "Searched the merchant's settlement log", live: "Searching the merchant's settlement log", secs: 3, result: "Terminal T-07 sent the authorization twice" },
  { id: "r2", kind: "read", text: "Read refund policy §3.2", live: "Reading the refund policy", secs: 2, result: "Duplicates under $500 can be refunded directly" },
  { id: "t2", kind: "think", text: "Thought for 3s", live: "Thinking", secs: 3, detail: "Same amount, merchant and terminal, four minutes apart, and one item on the receipt. It's a duplicate." },
];

// ── what remains when it's done (Activity Record) ────────────────────────────────────────────────
export const RECORD: RunRecord = {
  title: "Read 2 charges, searched the settlement log, checked the refund policy",
  took: "12s",
  steps: [
    { id: "t1", kind: "think", text: "Thought for 2s", at: "09:14:02", output: { kind: "text", text: "\"Charged twice\" usually means a duplicate authorization. I'll compare the charges first." } },
    { id: "r1", kind: "read", text: "Read the customer's charges for the last 30 days", result: "2 charges of $86.40 on 30 Nov", at: "09:14:04", output: { kind: "list", lines: ["T-88120 · 30 Nov 08:41 · $86.40 · Bluebird Coffee Roasters · auth 6612", "T-88121 · 30 Nov 08:45 · $86.40 · Bluebird Coffee Roasters · auth 6613"] } },
    { id: "s1", kind: "search", text: "Searched the merchant's settlement log", result: "Terminal T-07 sent the authorization twice", at: "09:14:06", output: { kind: "list", lines: ["08:41:12 T-07 AUTH 6612 $86.40 approved", "08:45:03 T-07 AUTH 6613 $86.40 approved (retry after timeout)"] } },
    { id: "r2", kind: "read", text: "Read refund policy §3.2", result: "Duplicates under $500 can be refunded directly", at: "09:14:09", output: { kind: "text", text: "§3.2 A duplicate charge under $500 may be refunded without a chargeback. Larger amounts need a support lead's approval and a chargeback." } },
    { id: "t2", kind: "think", text: "Thought for 3s", at: "09:14:11", output: { kind: "text", text: "Same amount, merchant and terminal, four minutes apart, and one item on the receipt. It's a duplicate." } },
  ],
};

// ── the answer, with citations (Source Attribution) ──────────────────────────────────────────────
export const SOURCES: Source[] = [
  { id: "t88120", title: "Charge T-88120 · 30 Nov 08:41", short: "T-88120", where: "Transactions · Visa •••• 4421", quote: "$86.40 · Bluebird Coffee Roasters · terminal T-07 · auth 6612" },
  { id: "t88121", title: "Charge T-88121 · 30 Nov 08:45", short: "T-88121", where: "Transactions · Visa •••• 4421", quote: "$86.40 · Bluebird Coffee Roasters · terminal T-07 · auth 6613" },
  { id: "settle", title: "Merchant settlement log · 30 Nov", short: "Settlement log", where: "Bluebird Coffee Roasters · terminal T-07", quote: "08:45:03 T-07 AUTH 6613 $86.40 approved (retry after timeout)" },
  { id: "policy", title: "Refund policy §3.2", short: "Policy §3.2", where: "Northwind Pay · disputes handbook", quote: "A duplicate charge under $500 may be refunded without a chargeback." },
];

export const ANSWER: Part[] = [
  { text: "The second charge is a duplicate:", cite: [] },
  { text: " two charges of $86.40 at Bluebird Coffee Roasters, four minutes apart", cite: ["t88120", "t88121"] },
  { text: ", because the merchant's terminal retried after a timeout.", cite: ["settle"] },
  { text: " Duplicates under $500 can be refunded directly", cite: ["policy"] },
  { text: ", so I recommend refunding $86.40 instead of filing a chargeback." },
];

// ── why that recommendation (Inline Rationale) ───────────────────────────────────────────────────
export const WHY: Reason = {
  title: "Why a refund, not a chargeback",
  reason: "The charge is under $500 and the merchant's own log shows the retry, so a refund settles it today. A chargeback takes 30 to 45 days and costs the merchant a fee.",
  checksLabel: "What I checked",
  checks: [
    { text: "The amount is under the $500 policy limit", where: "Policy §3.2" },
    { text: "The merchant's terminal logged a retry at 08:45", where: "Settlement log" },
  ],
};

// ── what it found (Structured Finding) ───────────────────────────────────────────────────────────
export const FINDINGS: Finding[] = [
  {
    id: "dup", severity: "High", category: "duplicate charge", where: "T-88120 and T-88121",
    title: "Two identical charges four minutes apart, from the same terminal.",
    verified: { confirmed: true, how: "Confirmed: same amount, merchant, terminal and card." },
    happens: "The terminal timed out waiting for the first authorization and sent it again. Both were approved.",
    evidence: [
      { where: "T-88120", text: "08:41 · $86.40 · auth 6612" },
      { where: "T-88121", text: "08:45 · $86.40 · auth 6613" },
    ],
    fix: "Refund the second charge, T-88121.",
  },
  {
    id: "terminal", severity: "Medium", category: "merchant", where: "Terminal T-07",
    title: "The merchant's terminal retries after a timeout, so other customers may be charged twice too.",
    verified: { confirmed: false, how: "Needs review: the merchant hasn't confirmed the terminal fault." },
    happens: "Any purchase that times out on terminal T-07 is authorized a second time.",
    evidence: [{ where: "Settlement log", text: "\"retry after timeout\" on auth 6613" }],
    fix: "Ask Bluebird Coffee Roasters to update terminal T-07.",
  },
];

// ── decisions now, later, and the person's (Deferred Detail) ─────────────────────────────────────
export const DECISIONS: Decision[] = [
  { id: "amount", title: "Refund amount", state: "decided", by: "agent", value: "$86.40, the second charge", why: "Both charges match, and the receipt shows one order." },
  { id: "chargeback", title: "File a chargeback", state: "deferred", value: "Not filing one for now", why: "Only needed if the merchant disputes the terminal fault.", unlock: "The merchant's reply, due 4 Dec" },
  { id: "fee", title: "The $5 dispute fee", state: "yours", value: "Not decided", why: "Fee waivers are a support lead's call.", unlock: "Your answer, before the case closes." },
];

export const FEE_QUESTION = {
  text: "Waive the $5 dispute fee for Maya Chen?",
  options: [
    { label: "Waive it", note: "The duplicate was the merchant's fault, not hers.", recommended: true },
    { label: "Keep the fee", note: "Charged when the case closes." },
  ],
};

// ── the action it asks for (Pre-Action Handshake) ────────────────────────────────────────────────
export const REFUND = { amount: "$86.40", to: "Visa •••• 4421", charge: "T-88121" };

/** What runs after the refund is approved, marked by what produced each line (Certainty Boundary). */
export const AFTER: (auto: boolean) => RunLine[] = (auto) => [
  auto
    ? { id: "limit", kind: "rule", text: "Approval rule: $86.40 is under your $100 limit", detail: "no approval needed" }
    : { id: "approved", kind: "rule", text: "Approval recorded", detail: "you approved at 09:15" },
  { id: "refund", kind: "agent", text: "Issued the $86.40 refund for T-88121" },
  { id: "ledger", kind: "rule", text: "Recorded the refund in the ledger" },
  { id: "reply", kind: "generated", text: "Wrote the reply to the customer" },
];

export const REPLY_DRAFT = "Hi Maya, you were charged twice for your Bluebird Coffee Roasters order on 30 Nov. We've refunded the second charge of $86.40 to your Visa ending 4421. It usually appears in 3 to 5 business days.";

// ── what the agent may do (Presence Boundary) ────────────────────────────────────────────────────
export const MODES = [
  { id: "ask", label: "Ask before refunds", line: "Investigates and recommends. Asks before moving any money." },
  { id: "small", label: "Refunds under $100 on its own", line: "Refunds small duplicates itself and tells you. Asks for anything larger." },
  { id: "read", label: "Read only", line: "Investigates and recommends. Can't issue refunds." },
] as const;
export type ModeId = (typeof MODES)[number]["id"];
export const CAN = {
  read: ["Read charges and settlement logs", "Read the disputes handbook"],
  never: ["File a chargeback", "Change a customer's card"],
};

/** Every pattern the app shows, for the "Show patterns" labels. */
export const PATTERNS: Record<string, string> = {
  "activity-record": "Activity Record",
  "presence-boundary": "Presence Boundary",
  "stream-of-thought": "Stream of Thought",
  "source-attribution": "Source Attribution",
  "inline-rationale": "Inline Rationale",
  "structured-finding": "Structured Finding",
  "deferred-detail": "Deferred Detail",
  "pre-action-handshake": "Pre-Action Handshake",
  "certainty-boundary": "Certainty Boundary",
};
