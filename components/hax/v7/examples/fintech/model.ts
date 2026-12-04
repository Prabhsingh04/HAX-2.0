// The fintech example app's data (2 Dec, review feedback: show an industry app built with HAX).
// Northwind Pay is a made-up payments company. Its disputes team works with an AI agent: a
// dashboard for the day, a disputes list, a detail page per case, a chat with the agent across all
// the data, and the agent's settings. Every name, card, merchant and amount is invented. Nothing
// runs and no money moves.

import type { RunRecord } from "@/components/hax/v7/activity/model";
import type { Part, Source } from "@/components/hax/v7/attribution/model";
import type { RunLine } from "@/components/hax/v7/certainty-boundary/model";
import type { Decision } from "@/components/hax/v7/deferred-detail/model";
import type { Finding } from "@/components/hax/v7/finding/model";
import type { Reason } from "@/components/hax/v7/rationale/model";
import type { Step as StreamStep } from "@/components/hax/v7/stream-of-thought/model";

export const COMPANY = "Northwind Pay";
export const LEAD = { name: "Daniel Hayes", role: "Disputes lead" };
export const TODAY = "Wed 2 Dec";

// ── the disputes ─────────────────────────────────────────────────────────────────────────────────
export type Status = "Waiting on you" | "Agent working" | "Waiting on merchant" | "Resolved";
export type Dispute = {
  id: string; customer: string; reason: string; amount: number; card: string; merchant: string;
  opened: string; status: Status; agent: string;
};

export const DISPUTES: Dispute[] = [
  { id: "D-1042", customer: "Maya Chen", reason: "Charged twice", amount: 86.4, card: "Visa •••• 4421", merchant: "Bluebird Coffee Roasters", opened: "Today 09:12", status: "Agent working", agent: "Investigating a duplicate charge" },
  { id: "D-1039", customer: "Aisha Bello", reason: "Card used abroad", amount: 1240, card: "Mastercard •••• 9087", merchant: "Lisboa Electrónica", opened: "Today 08:05", status: "Agent working", agent: "Investigating possible card fraud" },
  { id: "D-1044", customer: "Jonas Weber", reason: "Charged twice", amount: 86.4, card: "Visa •••• 1180", merchant: "Bluebird Coffee Roasters", opened: "Today 09:40", status: "Agent working", agent: "Comparing charges with the settlement log" },
  { id: "D-1043", customer: "Tomás Rivera", reason: "Item not received", amount: 219, card: "Visa •••• 7302", merchant: "Orbit Electronics", opened: "Yesterday 16:20", status: "Waiting on merchant", agent: "Asked for proof of delivery, due 4 Dec" },
  { id: "D-1040", customer: "Grace Liu", reason: "Item not received", amount: 64.5, card: "Mastercard •••• 2210", merchant: "Orbit Electronics", opened: "Yesterday 11:02", status: "Waiting on merchant", agent: "Tracking shows 'label created' only" },
  { id: "D-1031", customer: "Leo Park", reason: "Subscription cancelled", amount: 14.99, card: "Visa •••• 5561", merchant: "StreamBox", opened: "28 Nov", status: "Resolved", agent: "Refunded $14.99 on its own, under the $100 limit" },
  { id: "D-1028", customer: "Nina Sørensen", reason: "Wrong amount", amount: 52.1, card: "Visa •••• 9034", merchant: "Harbor Grocers", opened: "27 Nov", status: "Resolved", agent: "Merchant corrected the charge" },
  { id: "D-1025", customer: "Omar Haddad", reason: "Charged twice", amount: 23, card: "Mastercard •••• 6612", merchant: "City Parking", opened: "26 Nov", status: "Resolved", agent: "Refunded $23.00 on its own, under the $100 limit" },
];

export const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ── the dashboard ────────────────────────────────────────────────────────────────────────────────
export const KPIS = {
  open: 23, openNew: 4,
  resolvedByAgent: 41, resolvedTotal: 52,
  median: "6.2 h", medianBefore: "2.1 days",
  refunded: 3912.4,
};

/** Disputes opened this week, by reason (one series). */
export const BY_REASON: { reason: string; count: number }[] = [
  { reason: "Charged twice", count: 9 },
  { reason: "Item not received", count: 6 },
  { reason: "Card not recognized", count: 5 },
  { reason: "Wrong amount", count: 2 },
  { reason: "Subscription cancelled", count: 1 },
];

/** What the agent did today, newest first (Activity Record). */
export const AGENT_LOG: { at: string; text: string; case?: string }[] = [
  { at: "09:40", text: "Started on D-1044: a second $86.40 charge at Bluebird Coffee Roasters", case: "D-1044" },
  { at: "09:12", text: "Started on D-1042: charged twice at Bluebird Coffee Roasters", case: "D-1042" },
  { at: "08:50", text: "Refunded $23.00 on D-1025 on its own, under the $100 limit", case: "D-1025" },
  { at: "08:31", text: "Asked Orbit Electronics for proof of delivery on D-1043", case: "D-1043" },
  { at: "08:05", text: "Started on D-1039: card used abroad", case: "D-1039" },
];

// ── the agent's permissions (Presence Boundary) ──────────────────────────────────────────────────
export const MODES = [
  { id: "ask", label: "Ask before refunds", line: "Investigates and recommends. Asks before moving any money." },
  { id: "small", label: "Refunds under $100 on its own", line: "Refunds small duplicates itself and tells you. Asks for anything larger." },
  { id: "read", label: "Read only", line: "Investigates and recommends. Can't move money." },
] as const;
export type ModeId = (typeof MODES)[number]["id"];
export const CAN = {
  yes: ["Read charges, settlement logs and sign-ins", "Message merchants about a dispute", "Draft replies to customers"],
  never: ["File a chargeback without a lead's approval", "Refund more than $500 without approval", "Change a customer's card details"],
};

// ── a case's investigation, used by the detail page ─────────────────────────────────────────────
export type Action = {
  kind: string;
  question: string;
  summary: string;
  yes: string; yesDetail: string;
  alt?: string;
  /** Refunds the agent may do on its own in "under $100" mode. */
  small: boolean;
  after: (auto: boolean, alt: boolean) => RunLine[];
  doneText: (alt: boolean) => string;
  reply: string;
  replyTo: string;
};

export type CaseFile = {
  ask: string;
  note: string;
  since: string;
  timeline: { at: string; text: string }[];
  script: StreamStep[];
  record: RunRecord;
  sources: Source[];
  answer: Part[];
  why: Reason;
  findings: Finding[];
  findingsLine: string;
  decisions: Decision[];
  question?: { text: string; options: { label: string; note: string; recommended?: boolean }[] };
  action: Action;
  followUps: { q: string; a: Part[] }[];
};

export const CASES: Record<string, CaseFile> = {
  "D-1042": {
    ask: "Investigate this dispute and recommend what to do.",
    note: "\"I bought one bag of coffee beans and was charged twice.\"",
    since: "Customer since 2023 · no earlier disputes",
    timeline: [
      { at: "30 Nov 08:41", text: "Charge T-88120 · $86.40 at Bluebird Coffee Roasters" },
      { at: "30 Nov 08:45", text: "Charge T-88121 · $86.40 at Bluebird Coffee Roasters" },
      { at: "Today 09:12", text: "Maya opened the dispute in the app" },
      { at: "Today 09:12", text: "Assigned to the disputes agent" },
    ],
    script: [
      { id: "t1", kind: "think", text: "Thought for 2s", live: "Thinking", secs: 2, detail: "\"Charged twice\" usually means a duplicate authorization. I'll compare the charges first." },
      { id: "r1", kind: "read", text: "Read the customer's charges for the last 30 days", live: "Reading the customer's charges", secs: 2, result: "2 charges of $86.40 on 30 Nov" },
      { id: "s1", kind: "search", text: "Searched the merchant's settlement log", live: "Searching the merchant's settlement log", secs: 3, result: "Terminal T-07 sent the authorization twice" },
      { id: "r2", kind: "read", text: "Read refund policy §3.2", live: "Reading the refund policy", secs: 2, result: "Duplicates under $500 can be refunded directly" },
      { id: "t2", kind: "think", text: "Thought for 3s", live: "Thinking", secs: 3, detail: "Same amount, merchant and terminal, four minutes apart, and one item on the receipt. It's a duplicate." },
    ],
    record: {
      title: "Read 2 charges, searched the settlement log, checked the refund policy", took: "12s",
      steps: [
        { id: "t1", kind: "think", text: "Thought for 2s", at: "09:14:02", output: { kind: "text", text: "\"Charged twice\" usually means a duplicate authorization. I'll compare the charges first." } },
        { id: "r1", kind: "read", text: "Read the customer's charges for the last 30 days", result: "2 charges of $86.40 on 30 Nov", at: "09:14:04", output: { kind: "list", lines: ["T-88120 · 30 Nov 08:41 · $86.40 · auth 6612", "T-88121 · 30 Nov 08:45 · $86.40 · auth 6613"] } },
        { id: "s1", kind: "search", text: "Searched the merchant's settlement log", result: "Terminal T-07 sent the authorization twice", at: "09:14:06", output: { kind: "list", lines: ["08:41:12 T-07 AUTH 6612 $86.40 approved", "08:45:03 T-07 AUTH 6613 $86.40 approved (retry after timeout)"] } },
        { id: "r2", kind: "read", text: "Read refund policy §3.2", result: "Duplicates under $500 can be refunded directly", at: "09:14:09", output: { kind: "text", text: "§3.2 A duplicate charge under $500 may be refunded without a chargeback." } },
        { id: "t2", kind: "think", text: "Thought for 3s", at: "09:14:11", output: { kind: "text", text: "Same amount, merchant and terminal, four minutes apart, and one item on the receipt. It's a duplicate." } },
      ],
    },
    sources: [
      { id: "a", title: "Charge T-88120 · 30 Nov 08:41", short: "T-88120", where: "Transactions · Visa •••• 4421", quote: "$86.40 · Bluebird Coffee Roasters · terminal T-07 · auth 6612" },
      { id: "b", title: "Charge T-88121 · 30 Nov 08:45", short: "T-88121", where: "Transactions · Visa •••• 4421", quote: "$86.40 · Bluebird Coffee Roasters · terminal T-07 · auth 6613" },
      { id: "log", title: "Merchant settlement log · 30 Nov", short: "Settlement log", where: "Bluebird Coffee Roasters · terminal T-07", quote: "08:45:03 T-07 AUTH 6613 $86.40 approved (retry after timeout)" },
      { id: "policy", title: "Refund policy §3.2", short: "Policy §3.2", where: "Northwind Pay · disputes handbook", quote: "A duplicate charge under $500 may be refunded without a chargeback." },
    ],
    answer: [
      { text: "The second charge is a duplicate: two charges of $86.40, four minutes apart", cite: ["a", "b"] },
      { text: ", because the merchant's terminal retried after a timeout.", cite: ["log"] },
      { text: " Duplicates under $500 can be refunded directly", cite: ["policy"] },
      { text: ", so I recommend refunding $86.40 instead of filing a chargeback." },
    ],
    why: {
      title: "Why a refund, not a chargeback",
      reason: "The charge is under $500 and the merchant's own log shows the retry, so a refund settles it today. A chargeback takes 30 to 45 days and costs the merchant a fee.",
      checksLabel: "What I checked",
      checks: [{ text: "The amount is under the $500 policy limit", where: "Policy §3.2" }, { text: "The terminal logged a retry at 08:45", where: "Settlement log" }],
    },
    findingsLine: "1 High · 1 Medium",
    findings: [
      { id: "dup", severity: "High", category: "duplicate charge", where: "T-88120 and T-88121", title: "Two identical charges four minutes apart, from the same terminal.", verified: { confirmed: true, how: "Confirmed: same amount, merchant, terminal and card." }, happens: "The terminal timed out waiting for the first authorization and sent it again. Both were approved.", evidence: [{ where: "T-88120", text: "08:41 · $86.40 · auth 6612" }, { where: "T-88121", text: "08:45 · $86.40 · auth 6613" }], fix: "Refund the second charge, T-88121." },
      { id: "terminal", severity: "Medium", category: "merchant", where: "Terminal T-07", title: "The same terminal charged 6 other customers twice this week.", verified: { confirmed: false, how: "Needs review: the merchant hasn't confirmed the fault." }, happens: "Any purchase that times out on terminal T-07 is authorized a second time.", evidence: [{ where: "Settlement log", text: "7 retries after timeout since 26 Nov" }], fix: "Ask the agent to review all Bluebird duplicates on the Agent page." },
    ],
    decisions: [
      { id: "amount", title: "Refund amount", state: "decided", by: "agent", value: "$86.40, the second charge", why: "Both charges match, and the receipt shows one order." },
      { id: "chargeback", title: "File a chargeback", state: "deferred", value: "Not filing one", why: "Only needed if the merchant disputes the terminal fault.", unlock: "The merchant's reply, due 4 Dec" },
      { id: "fee", title: "The $5 dispute fee", state: "yours", value: "Not decided", why: "Fee waivers are a lead's call.", unlock: "Your answer, before the case closes." },
    ],
    question: { text: "Waive the $5 dispute fee for Maya Chen?", options: [{ label: "Waive it", note: "The duplicate was the merchant's fault, not hers.", recommended: true }, { label: "Keep the fee", note: "Charged when the case closes." }] },
    action: {
      kind: "Refund", question: "Refund $86.40 to Visa •••• 4421?", summary: "$86.40 to Visa •••• 4421",
      yes: "Yes, refund $86.40", yesDetail: "Reverses charge T-88121. Maya sees it in 3 to 5 business days.",
      small: true,
      after: (auto) => [
        auto ? { id: "rule", kind: "rule", text: "Approval rule: $86.40 is under your $100 limit", detail: "no approval needed" } : { id: "rule", kind: "rule", text: "Approval recorded", detail: "you approved" },
        { id: "refund", kind: "agent", text: "Issued the $86.40 refund for T-88121" },
        { id: "ledger", kind: "rule", text: "Recorded the refund in the ledger" },
        { id: "reply", kind: "generated", text: "Wrote the reply to Maya Chen" },
      ],
      doneText: () => "Refunded $86.40.",
      reply: "Hi Maya, you were charged twice for your Bluebird Coffee Roasters order on 30 Nov. We've refunded the second charge of $86.40 to your Visa ending 4421. It usually appears in 3 to 5 business days.",
      replyTo: "Maya Chen",
    },
    followUps: [
      { q: "Were other customers charged twice by this terminal?", a: [{ text: "Yes: 6 other customers this week, all at terminal T-07", cite: ["log"] }, { text: ". Ask me on the Agent page to review them together." }] },
      { q: "Has Maya disputed anything before?", a: [{ text: "No. This is her first dispute since she joined in 2023." }] },
    ],
  },

  "D-1039": {
    ask: "Investigate this dispute and recommend what to do.",
    note: "\"I've never been to Portugal. I didn't make this purchase.\"",
    since: "Customer since 2021 · no earlier disputes",
    timeline: [
      { at: "28 Nov 19:02", text: "Two declined online attempts with this card, $1.00 each" },
      { at: "29 Nov 22:14", text: "Charge T-87751 · $1,240.00 at Lisboa Electrónica, card present" },
      { at: "Today 08:05", text: "Aisha opened the dispute by phone" },
      { at: "Today 08:05", text: "Assigned to the disputes agent" },
    ],
    script: [
      { id: "t1", kind: "think", text: "Thought for 2s", live: "Thinking", secs: 2, detail: "A card-present charge abroad that the customer doesn't recognize. I'll check where she was at the time." },
      { id: "r1", kind: "read", text: "Read the card's activity for 28 to 29 Nov", live: "Reading the card's activity", secs: 2, result: "In-person purchase in Lisbon at 22:14; two $1 declines the day before" },
      { id: "s1", kind: "search", text: "Searched the customer's app sign-ins", live: "Searching the customer's app sign-ins", secs: 3, result: "Signed in from Austin, TX at 21:40 the same day" },
      { id: "r2", kind: "read", text: "Read chargeback policy §4.1", live: "Reading the chargeback policy", secs: 2, result: "Fraud over $500 needs a lead's approval" },
      { id: "t2", kind: "think", text: "Thought for 3s", live: "Thinking", secs: 3, detail: "She was in Austin 34 minutes before a card-present purchase in Lisbon, and someone tested the card the day before. This is card fraud." },
    ],
    record: {
      title: "Read the card's activity, checked sign-ins and the chargeback policy", took: "12s",
      steps: [
        { id: "t1", kind: "think", text: "Thought for 2s", at: "08:06:01", output: { kind: "text", text: "A card-present charge abroad that the customer doesn't recognize. I'll check where she was at the time." } },
        { id: "r1", kind: "read", text: "Read the card's activity for 28 to 29 Nov", result: "In-person purchase in Lisbon; two $1 declines the day before", at: "08:06:03", output: { kind: "list", lines: ["28 Nov 19:02 · $1.00 · online · declined", "28 Nov 19:03 · $1.00 · online · declined", "29 Nov 22:14 · $1,240.00 · Lisboa Electrónica · card present"] } },
        { id: "s1", kind: "search", text: "Searched the customer's app sign-ins", result: "Signed in from Austin, TX at 21:40", at: "08:06:05", output: { kind: "list", lines: ["29 Nov 21:40 · Austin, TX · iPhone · known device"] } },
        { id: "r2", kind: "read", text: "Read chargeback policy §4.1", result: "Fraud over $500 needs a lead's approval", at: "08:06:08", output: { kind: "text", text: "§4.1 A fraud chargeback over $500 needs a disputes lead's approval before it is filed." } },
        { id: "t2", kind: "think", text: "Thought for 3s", at: "08:06:10", output: { kind: "text", text: "She was in Austin 34 minutes before a card-present purchase in Lisbon, and someone tested the card the day before. This is card fraud." } },
      ],
    },
    sources: [
      { id: "txn", title: "Charge T-87751 · 29 Nov 22:14", short: "T-87751", where: "Transactions · Mastercard •••• 9087", quote: "$1,240.00 · Lisboa Electrónica · Lisbon, PT · card present" },
      { id: "signin", title: "App sign-in · 29 Nov 21:40", short: "Sign-in log", where: "Customer app · known device", quote: "Austin, TX · iPhone · signed in with Face ID" },
      { id: "tests", title: "Declined attempts · 28 Nov", short: "Declines", where: "Transactions · Mastercard •••• 9087", quote: "2 × $1.00 online · declined · CVC mismatch" },
      { id: "policy", title: "Chargeback policy §4.1", short: "Policy §4.1", where: "Northwind Pay · disputes handbook", quote: "A fraud chargeback over $500 needs a disputes lead's approval before it is filed." },
    ],
    answer: [
      { text: "This looks like card fraud: the card was used in person in Lisbon at 22:14", cite: ["txn"] },
      { text: ", 34 minutes after Aisha signed in to the app from Austin", cite: ["signin"] },
      { text: ", and someone tested the card online the day before.", cite: ["tests"] },
      { text: " A fraud chargeback over $500 needs your approval", cite: ["policy"] },
      { text: ", so I recommend filing one and blocking the card." },
    ],
    why: {
      title: "Why a chargeback, not a refund",
      reason: "A refund would cost Northwind Pay the full $1,240. A fraud chargeback recovers it from the merchant's bank, and the evidence is strong.",
      checksLabel: "What I checked",
      checks: [{ text: "The customer was 7,900 km away 34 minutes earlier", where: "Sign-in log" }, { text: "Fraud over $500 needs a lead's approval", where: "Policy §4.1" }],
    },
    findingsLine: "1 High · 1 Medium",
    findings: [
      { id: "geo", severity: "High", category: "fraud", where: "T-87751", title: "Card used in person 7,900 km from where the customer signed in 34 minutes earlier.", verified: { confirmed: true, how: "Confirmed: the sign-in was on her known device with Face ID." }, happens: "Someone used a copy of the card in Lisbon while Aisha was in Austin.", evidence: [{ where: "T-87751", text: "Lisbon · 22:14 · card present" }, { where: "Sign-in log", text: "Austin · 21:40 · known iPhone" }], fix: "File a fraud chargeback and block the card." },
      { id: "test", severity: "Medium", category: "compromised card", where: "28 Nov", title: "Two $1 online attempts the day before look like someone testing the card.", verified: { confirmed: false, how: "Needs review: could be a mistyped card by Aisha." }, happens: "Fraudsters often test a stolen card with small charges first.", evidence: [{ where: "Declines", text: "2 × $1.00 · CVC mismatch" }], fix: "Replace the card with a new number." },
    ],
    decisions: [
      { id: "code", title: "Chargeback reason", state: "decided", by: "agent", value: "Fraud, card present (10.4)", why: "The card was physically used and the customer was elsewhere." },
      { id: "credit", title: "Credit Aisha while it runs", state: "deferred", value: "Not yet", why: "Depends on whether the chargeback is accepted.", unlock: "The issuer's first response, usually within 10 days" },
      { id: "card", title: "Replace the card", state: "yours", value: "Not decided", why: "Replacing a card stops her recurring payments until she updates them.", unlock: "Your answer, before the case closes." },
    ],
    question: { text: "Replace Aisha's Mastercard with a new number?", options: [{ label: "Replace it", note: "The card was likely copied; a block alone isn't enough.", recommended: true }, { label: "Block only", note: "She keeps the number; the card stays blocked until she calls." }] },
    action: {
      kind: "Chargeback", question: "File a fraud chargeback for $1,240.00 and block Mastercard •••• 9087?", summary: "fraud chargeback for $1,240.00, card blocked",
      yes: "Yes, file the chargeback and block the card", yesDetail: "Reason 10.4 · the merchant's bank has 30 days to respond.",
      alt: "Only block the card for now",
      small: false,
      after: (_auto, alt) => [
        { id: "rule", kind: "rule", text: "Approval rule: fraud over $500", detail: "you approved" },
        ...(alt ? [] : [{ id: "cb", kind: "agent" as const, text: "Filed chargeback CB-55821 (reason 10.4)" }]),
        { id: "block", kind: "rule", text: "Blocked Mastercard •••• 9087" },
        { id: "notice", kind: "generated", text: "Wrote the notice to Aisha Bello" },
      ],
      doneText: (alt) => alt ? "Blocked the card. No chargeback filed yet." : "Filed chargeback CB-55821 and blocked the card.",
      reply: "Hi Aisha, we've blocked your Mastercard ending 9087 and opened a fraud claim for the $1,240.00 charge in Lisbon. You won't be responsible for it. We'll update you within 10 days.",
      replyTo: "Aisha Bello",
    },
    followUps: [
      { q: "Has this merchant had other fraud claims?", a: [{ text: "Yes: 3 fraud chargebacks against Lisboa Electrónica this month, all card present." }] },
      { q: "Has Aisha disputed anything before?", a: [{ text: "No. This is her first dispute since 2021." }] },
    ],
  },
};

// ── the Agent page: questions across all the data ───────────────────────────────────────────────
export type ChatAnswer = {
  id: string;
  q: string;
  script: StreamStep[];
  record: RunRecord;
  sources: Source[];
  answer: Part[];
  findings?: Finding[];
  findingsLine?: string;
  decisions?: Decision[];
  action?: { kind: string; question: string; yes: string; yesDetail: string; summary: string; overLimit: boolean; after: RunLine[]; done: string };
  why?: Reason;
  links?: string[];
};

const step = (id: string, kind: StreamStep["kind"], text: string, live: string, secs: number, result?: string, detail?: string): StreamStep => ({ id, kind, text, live, secs, result, detail });

export const CHAT: ChatAnswer[] = [
  {
    id: "merchant", q: "Which merchant caused the most disputes this week?",
    script: [step("s1", "search", "Searched this week's 23 disputes by merchant", "Searching this week's disputes", 2, "Bluebird Coffee Roasters: 7"), step("s2", "search", "Searched Bluebird's settlement log", "Searching Bluebird's settlement log", 3, "7 retries after timeout on terminal T-07"), step("t1", "think", "Thought for 2s", "Thinking", 2, undefined, "Seven duplicates from one terminal is a fault, not seven customers' mistakes. They can be handled together.")],
    record: { title: "Searched 23 disputes and one settlement log", took: "7s", steps: [
      { id: "s1", kind: "search", text: "Searched this week's 23 disputes by merchant", result: "Bluebird Coffee Roasters: 7", at: "10:02:10", output: { kind: "list", lines: ["Bluebird Coffee Roasters · 7", "Orbit Electronics · 4", "Lisboa Electrónica · 1", "Others · 11"] } },
      { id: "s2", kind: "search", text: "Searched Bluebird's settlement log", result: "7 retries after timeout on terminal T-07", at: "10:02:12", output: { kind: "list", lines: ["26 Nov – 1 Dec · terminal T-07 · 7 × 'retry after timeout'"] } },
      { id: "t1", kind: "think", text: "Thought for 2s", at: "10:02:15", output: { kind: "text", text: "Seven duplicates from one terminal is a fault, not seven customers' mistakes." } },
    ] },
    sources: [
      { id: "disputes", title: "Disputes this week, by merchant", short: "Disputes report", where: "Northwind Pay · 26 Nov – 2 Dec", quote: "Bluebird Coffee Roasters 7 · Orbit Electronics 4 · others 12" },
      { id: "log", title: "Bluebird settlement log · terminal T-07", short: "Settlement log", where: "Bluebird Coffee Roasters", quote: "7 authorizations marked 'retry after timeout' since 26 Nov" },
      { id: "policy", title: "Refund policy §3.2 and §3.5", short: "Policy §3.5", where: "Northwind Pay · disputes handbook", quote: "Refunds that together exceed $500 need a lead's approval." },
    ],
    answer: [
      { text: "Bluebird Coffee Roasters, with 7 of this week's 23 disputes", cite: ["disputes"] },
      { text: ". All 7 are double charges from one terminal, T-07, that retries after a timeout.", cite: ["log"] },
      { text: " Maya Chen's case is one of them; the other 6 customers haven't all noticed yet." },
      { text: " Refunding all 6 together comes to $518.40, which is over $500", cite: ["policy"] },
      { text: ", so it needs your approval." },
    ],
    findingsLine: "1 High · 1 Medium",
    findings: [
      { id: "t07", severity: "High", category: "merchant fault", where: "Bluebird · terminal T-07", title: "One terminal charged 7 customers twice since 26 Nov.", verified: { confirmed: true, how: "Confirmed: every duplicate has a 'retry after timeout' entry." }, happens: "When the terminal times out, it sends the authorization again and both are approved.", evidence: [{ where: "Settlement log", text: "7 retries · 26 Nov – 1 Dec" }], fix: "Refund the 6 other duplicates and ask Bluebird to fix the terminal." },
      { id: "orbit", severity: "Medium", category: "delivery", where: "Orbit Electronics", title: "4 'item not received' disputes, all with tracking stuck at 'label created'.", verified: { confirmed: false, how: "Needs review: Orbit hasn't answered 2 of the 4 requests yet." }, happens: "Orders are charged but not shipped.", evidence: [{ where: "D-1043, D-1040", text: "Tracking: label created only" }], fix: "Wait for Orbit's replies, due 4 Dec." },
    ],
    action: {
      kind: "Batch refund", question: "Refund 6 duplicate charges at Bluebird ($518.40) and tell Bluebird about terminal T-07?", summary: "6 refunds, $518.40, Bluebird notified",
      yes: "Yes, refund all 6 and notify Bluebird", yesDetail: "Opens a case per customer and sends each the same reply.", overLimit: true,
      after: [
        { id: "rule", kind: "rule", text: "Approval rule: $518.40 is over $500", detail: "you approved" },
        { id: "refunds", kind: "agent", text: "Issued 6 refunds of $86.40" },
        { id: "ledger", kind: "rule", text: "Recorded 6 refunds in the ledger" },
        { id: "merchant", kind: "generated", text: "Wrote the message to Bluebird Coffee Roasters" },
        { id: "replies", kind: "generated", text: "Wrote 6 replies to customers" },
      ],
      done: "Refunded 6 customers and sent Bluebird the terminal report.",
    },
  },
  {
    id: "waiting", q: "What's waiting on me today?",
    script: [step("r1", "read", "Read the open cases assigned to you", "Reading your open cases", 2, "3 decisions need you"), step("t1", "think", "Thought for 1s", "Thinking", 1, undefined, "Ordered by money at stake.")],
    record: { title: "Read your open cases", took: "3s", steps: [
      { id: "r1", kind: "read", text: "Read the open cases assigned to you", result: "3 decisions need you", at: "10:04:01", output: { kind: "list", lines: ["D-1039 · chargeback approval · $1,240.00", "D-1042 · refund approval · $86.40", "D-1042 · dispute fee"] } },
      { id: "t1", kind: "think", text: "Thought for 1s", at: "10:04:03", output: { kind: "text", text: "Ordered by money at stake." } },
    ] },
    sources: [{ id: "queue", title: "Your disputes queue", short: "Your queue", where: "Northwind Pay · today", quote: "3 decisions waiting · 2 cases" }],
    answer: [{ text: "Three decisions, largest first:", cite: ["queue"] }, { text: " a $1,240 fraud chargeback on D-1039, a $86.40 refund on D-1042, and whether to waive Maya Chen's $5 fee. Everything else is with me or the merchants." }],
    decisions: [
      { id: "cb", title: "D-1039 · File a fraud chargeback", state: "yours", value: "$1,240.00", why: "Fraud over $500 needs a lead's approval.", unlock: "Open D-1039 to approve" },
      { id: "rf", title: "D-1042 · Refund a duplicate charge", state: "yours", value: "$86.40", why: "Your agent mode asks before refunds.", unlock: "Open D-1042 to approve" },
      { id: "orbit", title: "Orbit Electronics · 4 disputes", state: "deferred", value: "Waiting on proof of delivery", why: "The merchant has until 4 Dec to reply.", unlock: "Orbit's replies, due 4 Dec" },
    ],
    links: ["D-1039", "D-1042"],
  },
  {
    id: "escalate", q: "Why did you escalate D-1039 instead of refunding it?",
    script: [step("r1", "read", "Read the D-1039 investigation", "Reading the D-1039 investigation", 2, "Fraud, $1,240.00"), step("r2", "read", "Read chargeback policy §4.1", "Reading the chargeback policy", 1, "Over $500 needs approval")],
    record: { title: "Read the D-1039 investigation and policy §4.1", took: "3s", steps: [
      { id: "r1", kind: "read", text: "Read the D-1039 investigation", result: "Fraud, $1,240.00", at: "10:05:10", output: { kind: "text", text: "Card present in Lisbon at 22:14; customer signed in from Austin at 21:40." } },
      { id: "r2", kind: "read", text: "Read chargeback policy §4.1", result: "Over $500 needs approval", at: "10:05:12", output: { kind: "text", text: "§4.1 A fraud chargeback over $500 needs a disputes lead's approval before it is filed." } },
    ] },
    sources: [
      { id: "case", title: "D-1039 investigation", short: "D-1039", where: "Northwind Pay · disputes", quote: "Card present in Lisbon at 22:14; customer signed in from Austin at 21:40." },
      { id: "policy", title: "Chargeback policy §4.1", short: "Policy §4.1", where: "Northwind Pay · disputes handbook", quote: "A fraud chargeback over $500 needs a disputes lead's approval before it is filed." },
    ],
    answer: [{ text: "Two reasons. It's fraud, not a mistake, so a chargeback recovers the money from the merchant's bank", cite: ["case"] }, { text: ", and anything over $500 needs a lead's approval, whatever mode I'm in.", cite: ["policy"] }],
    why: { title: "Why not just refund it", reason: "A refund would cost Northwind Pay the full $1,240. The chargeback puts the loss where the fraud happened.", checksLabel: "What I checked", checks: [{ text: "The evidence points to a copied card, not a customer error", where: "D-1039" }, { text: "The approval rule applies in every mode", where: "Policy §4.1" }] },
    links: ["D-1039"],
  },
];

/** What the agent says when a question doesn't match (Follow Up: one clarifying question). */
export const CLARIFY = {
  text: "I can look into a case, a customer or a merchant. Which do you mean?",
  options: CHAT.map((c) => c.q),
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
  "follow-up": "Follow Up",
};
