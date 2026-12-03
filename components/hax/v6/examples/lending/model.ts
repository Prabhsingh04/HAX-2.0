// The lending example app's data. Fabrikam Bank is a made-up bank. Its business-lending team works
// with three AI agents (intake, cash flow, risk) that underwrite small-business loan applications;
// a credit officer settles what they disagree on and makes every credit decision. Every name,
// business, amount and policy is invented. Nothing runs and no money moves.

import type { RunRecord } from "../../activity/model";
import type { Part, Source } from "../../attribution/model";
import type { RunLine } from "../../certainty-boundary/model";
import type { Decision } from "../../deferred-detail/model";
import type { Finding } from "../../finding/model";
import type { Reason } from "../../rationale/model";
import type { Step as StreamStep } from "../../stream-of-thought/model";
import type { AuthorityArea } from "../../authority-gradient/AuthorityGradient";
import type { DecisionEntry } from "./DecisionRecordParts";

export const BANK = "Fabrikam Bank";
export const OFFICER = { name: "Elena Ruiz", role: "Senior credit officer" };
export const TODAY = "Thu 3 Dec";

export const money = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

// ── the applications ─────────────────────────────────────────────────────────────────────────────
export type Status = "Agents working" | "Waiting on you" | "Waiting on applicant" | "Waiting on appraisal" | "Approved" | "Counter-offered" | "Declined";
export type Application = {
  id: string; business: string; owner: string; industry: string; product: string; amount: number;
  submitted: string; status: Status; agent: string;
};

export const APPLICATIONS: Application[] = [
  { id: "L-2207", business: "Juniper & Sage Bistro", owner: "Marcus Bell", industry: "Restaurant", product: "Term loan, 5 years", amount: 250000, submitted: "1 Dec", status: "Agents working", agent: "Underwriting: cash flow and risk" },
  { id: "L-2211", business: "Ridgeline Auto Repair", owner: "Dana Okafor", industry: "Auto repair", product: "Line of credit", amount: 80000, submitted: "2 Dec", status: "Agents working", agent: "Checking documents" },
  { id: "L-2213", business: "Bramble Kids Clothing", owner: "Sofia Marin", industry: "Retail", product: "Line of credit", amount: 45000, submitted: "Today", status: "Agents working", agent: "Reading the application" },
  { id: "L-2209", business: "Tidewater Freight LLC", owner: "Owen Price", industry: "Trucking", product: "Equipment loan, 7 years", amount: 1200000, submitted: "27 Nov", status: "Waiting on appraisal", agent: "Appraisal due 7 Dec; loan-to-value 78% on the draft" },
  { id: "L-2205", business: "Lantern Bookshop", owner: "Ida Novak", industry: "Retail", product: "Term loan, 3 years", amount: 60000, submitted: "25 Nov", status: "Waiting on applicant", agent: "Asked for the 2025 tax return on 26 Nov" },
  { id: "L-2204", business: "Copperleaf Dental", owner: "Dr. Amir Haddad", industry: "Healthcare", product: "Term loan, 7 years", amount: 340000, submitted: "20 Nov", status: "Approved", agent: "Approved by you on 1 Dec" },
  { id: "L-2198", business: "Northgate Print Co.", owner: "Kevin Walsh", industry: "Printing", product: "Term loan, 5 years", amount: 150000, submitted: "17 Nov", status: "Declined", agent: "Declined by you on 28 Nov" },
];

// ── the dashboard ────────────────────────────────────────────────────────────────────────────────
export const KPIS = {
  approvedMonth: 1840000,
  median: "2.4 days", medianBefore: "9 days",
};

/** The stages the dashboard counts applications by (one series). */
export const STAGES: { stage: string; statuses: Status[] }[] = [
  { stage: "Agents working", statuses: ["Agents working"] },
  { stage: "Waiting on you", statuses: ["Waiting on you"] },
  { stage: "Waiting on applicant", statuses: ["Waiting on applicant"] },
  { stage: "Waiting on appraisal", statuses: ["Waiting on appraisal"] },
  { stage: "Decided", statuses: ["Approved", "Counter-offered", "Declined"] },
];

/** What the agents did today, newest first (Activity Record). */
export const AGENT_LOG: { at: string; agent: string; text: string; app?: string }[] = [
  { at: "09:40", agent: "Intake agent", text: "Started on L-2211: 4 of 12 months of bank statements received", app: "L-2211" },
  { at: "09:05", agent: "Cash-flow agent", text: "Started spreading L-2207's tax returns and bank statements", app: "L-2207" },
  { at: "09:05", agent: "Risk agent", text: "Started on L-2207: credit report, policy checks", app: "L-2207" },
  { at: "08:30", agent: "Intake agent", text: "Chased Tidewater Freight's appraisal; now due 7 Dec", app: "L-2209" },
  { at: "08:02", agent: "Risk agent", text: "Sealed your decision on L-2204 to the decision log", app: "L-2204" },
];

// ── the agents and what each may do (Presence Boundary, Authority Gradient) ─────────────────────
export const AGENTS = [
  { id: "intake", name: "Intake agent", job: "Collects and checks documents" },
  { id: "cashflow", name: "Cash-flow agent", job: "Spreads statements, works out what the business can repay" },
  { id: "risk", name: "Risk agent", job: "Credit report, policy checks, loan size and terms" },
] as const;

export const AREAS: AuthorityArea[] = [
  { id: "docs", agent: "Intake agent", area: "Request documents from applicants", risk: "Low", level: "ask", setBy: "operator" },
  { id: "appraisal", agent: "Intake agent", area: "Order appraisals and credit reports", risk: "Mid", level: "review", setBy: "operator" },
  { id: "spread", agent: "Cash-flow agent", area: "Spread financial statements", risk: "Low", level: "alone", setBy: "agent" },
  { id: "terms", agent: "Risk agent", area: "Recommend loan size and terms", risk: "Mid", level: "suggest", setBy: "operator" },
  { id: "letters", agent: "Risk agent", area: "Send offer and decline letters", risk: "High", level: "ask", setBy: "operator" },
];

export const NEVER = [
  "Approve or decline a loan. A credit officer always decides.",
  "Make an exception to the credit policy",
  "Quote a rate that isn't on the rate sheet",
];

// ── an application's underwriting file, used by the detail page ────────────────────────────────
/** Where an assumption came from: a named source, inferred with no source, or context it couldn't see. */
export type Basis = { kind: "source"; label: string } | { kind: "inferred"; label: string } | { kind: "unseen"; label: string };
export type SplitAgent = "cashflow" | "risk";
export type Assumption = { id: string; text: string; splits: boolean; cells: Record<SplitAgent, { text: string; basis: Basis }> };
export type Settlement = "tax" | "growth";

/** The credit decision the risk agent proposes once the split is settled (Decision Record). */
export type Proposal = {
  entry: DecisionEntry;
  status: Status;
  after: RunLine[];
  letter: string;
  doneText: string;
};

export type DocRequest = {
  areaId: string;
  question: string; yes: string; yesDetail: string; alt: string; summary: string;
  after: RunLine[];
  email: string; to: string;
};

export type AppFile = {
  ask: string;
  purpose: string;
  since: string;
  facts: { label: string; value: string }[];
  timeline: { at: string; text: string }[];
  script: StreamStep[];
  record: RunRecord;
  sources: Source[];
  answer: Part[];
  why: Reason;
  findings: Finding[];
  findingsLine: string;
  decisions: Decision[];
  /** Two agents' assumptions, lined up (Assumption Surface). */
  split?: {
    shared: string[];
    own: Record<SplitAgent, string[]>;
    assumptions: Assumption[];
    options: Record<Settlement, { label: string; text: string }>;
    askApplicant: { question: string; reply: string };
    conclusions: Record<SplitAgent, { before: string; after: Record<Settlement, string> }>;
    wrong: (s: Settlement) => SplitAgent;
  };
  proposals?: Record<Settlement, Proposal>;
  declined?: { after: RunLine[]; letter: string };
  docRequest?: DocRequest;
  followUps: { q: string; a: Part[] }[];
};

const policy = "Credit policy v4.2 · §2.3 loan sizing · §5.1 exceptions";

export const FILES: Record<string, AppFile> = {
  "L-2207": {
    ask: "Underwrite this application and recommend a decision.",
    purpose: "\"Kitchen equipment and fit-out for our second location on Pier Street.\"",
    since: "Customer since 2019 · checking and merchant services",
    facts: [
      { label: "Requested", value: "$250,000 · 5 years" },
      { label: "Rate sheet", value: "9.4% fixed" },
      { label: "Collateral", value: "New kitchen equipment, appraised $140,000" },
      { label: "Existing debt", value: "Equipment lease, $36,000 a year" },
    ],
    timeline: [
      { at: "1 Dec 16:20", text: "Marcus Bell applied online for $250,000" },
      { at: "1 Dec 16:22", text: "Uploaded 2024 and 2025 tax returns, 12 months of bank statements, 2026 profit and loss" },
      { at: "Today 09:05", text: "Assigned to the cash-flow and risk agents" },
    ],
    script: [
      { id: "r1", kind: "read", text: "Read the 2024 and 2025 business tax returns", live: "Reading the tax returns", secs: 2, result: "2025 revenue $1.32M, cash flow $118,600" },
      { id: "r2", kind: "read", text: "Read 12 months of bank statements", live: "Reading the bank statements", secs: 2, result: "Deposits $1.68M, up 27% on 2025" },
      { id: "s1", kind: "search", text: "Pulled the business and personal credit reports", live: "Pulling credit reports", secs: 2, result: "Business score 78, owner 742, no late payments" },
      { id: "r3", kind: "read", text: "Read credit policy §2.3", live: "Reading the credit policy", secs: 2, result: "Debt service coverage of at least 1.25" },
      { id: "t1", kind: "think", text: "Thought for 3s", live: "Thinking", secs: 3, detail: "On the 2025 return, coverage is 1.20, under the 1.25 minimum. On this year's deposits it's 1.53. The cash-flow and risk agents sized it differently. A person has to settle which cash flow counts." },
    ],
    record: {
      title: "Read 2 tax returns and 12 bank statements, pulled 2 credit reports, checked the policy", took: "14s",
      steps: [
        { id: "r1", kind: "read", text: "Read the 2024 and 2025 business tax returns", result: "2025 revenue $1.32M, cash flow $118,600", at: "09:05:12", output: { kind: "list", lines: ["2024 · revenue $1,190,400 · cash flow $101,900", "2025 · revenue $1,318,700 · cash flow $118,600 (9.0%)"] } },
        { id: "r2", kind: "read", text: "Read 12 months of bank statements", result: "Deposits $1.68M, up 27% on 2025", at: "09:05:15", output: { kind: "list", lines: ["Dec 2025 – Nov 2026 · deposits $1,680,200", "Largest payer: Pier Street Events, 22% of 2026 deposits"] } },
        { id: "s1", kind: "search", text: "Pulled the business and personal credit reports", result: "Business score 78, owner 742", at: "09:05:18", output: { kind: "list", lines: ["Business · score 78 · no late payments · 1 lease", "Marcus Bell · 742 · card utilization 41%"] } },
        { id: "r3", kind: "read", text: "Read credit policy §2.3", result: "Debt service coverage of at least 1.25", at: "09:05:21", output: { kind: "text", text: "§2.3 Size term loans on the most recent full fiscal year. Debt service coverage must be at least 1.25. Interim results count only if a CPA has reviewed them." } },
        { id: "t1", kind: "think", text: "Thought for 3s", at: "09:05:24", output: { kind: "text", text: "Coverage is 1.20 on the 2025 return and 1.53 on this year's deposits. The two agents sized it differently; a person has to settle which cash flow counts." } },
      ],
    },
    sources: [
      { id: "tax", title: "2025 business tax return · Form 1120-S", short: "2025 return", where: "Uploaded by Marcus Bell · 1 Dec", quote: "Gross receipts $1,318,700 · ordinary business income plus depreciation and interest: $118,600" },
      { id: "bank", title: "Bank statements · Dec 2025 to Nov 2026", short: "Bank statements", where: "Fabrikam Bank · checking •••• 2290", quote: "12-month deposits $1,680,200 · 2025 deposits $1,322,500" },
      { id: "pl", title: "2026 profit and loss, January to November", short: "2026 P&L", where: "Uploaded by Marcus Bell · prepared in-house", quote: "Not reviewed by a CPA" },
      { id: "policy", title: "Credit policy §2.3 · loan sizing", short: "Policy §2.3", where: "Fabrikam Bank · credit policy v4.2", quote: "Size term loans on the most recent full fiscal year. Coverage must be at least 1.25. Interim results count only if a CPA has reviewed them." },
      { id: "bureau", title: "Credit reports · 3 Dec", short: "Credit reports", where: "Business and personal bureau", quote: "Business score 78 · Marcus Bell 742 · no late payments in 24 months" },
    ],
    answer: [
      { text: "Juniper & Sage is a good borrower with clean credit", cite: ["bureau"] },
      { text: ", but whether it can carry $250,000 depends on which year's cash flow counts. On the 2025 tax return, coverage is 1.20", cite: ["tax"] },
      { text: ", under the 1.25 minimum.", cite: ["policy"] },
      { text: " On this year's deposits, which are up 27%, it's 1.53", cite: ["bank"] },
      { text: ". The two agents disagree on this, so I haven't recommended a decision yet." },
    ],
    why: {
      title: "Why there's no recommendation yet",
      reason: "The loan size turns on one assumption the cash-flow and risk agents don't share. Guessing would either break policy or turn down growth the bank can see. Settle it below and both agents re-run.",
      checksLabel: "What I checked",
      checks: [{ text: "Coverage on the 2025 return: 1.20", where: "2025 return" }, { text: "The 2026 figures haven't been reviewed by a CPA", where: "2026 P&L" }],
    },
    findingsLine: "1 High · 1 Medium · 1 Low",
    findings: [
      { id: "dscr", severity: "High", category: "repayment", where: "Debt service coverage", title: "Cash flow covers $250,000 only if this year's growth counts.", verified: { confirmed: true, how: "Confirmed: 1.20 on the 2025 return, 1.53 on 12-month deposits." }, happens: "Sized on 2025, the loan breaks the 1.25 minimum. Sized on 2026, it relies on figures no CPA has reviewed.", evidence: [{ where: "2025 return", text: "$118,600 ÷ $98,858 debt service = 1.20" }, { where: "Bank statements", text: "$151,200 ÷ $98,858 = 1.53" }], fix: "Settle which cash flow counts, below." },
      { id: "concentration", severity: "Medium", category: "concentration", where: "Pier Street Events", title: "One catering client paid 22% of this year's deposits.", verified: { confirmed: false, how: "Needs review: the contract's length isn't in the file." }, happens: "If the catering contract ends, most of this year's growth goes with it.", evidence: [{ where: "Bank statements", text: "Pier Street Events · 22% of 2026 deposits" }], fix: "Ask Marcus for the catering contract's term." },
      { id: "util", severity: "Low", category: "owner credit", where: "Marcus Bell", title: "The owner's card balances are 41% of his limits.", verified: { confirmed: true, how: "Confirmed on the personal report." }, happens: "Not a problem on its own; worth watching if the guarantee is called.", evidence: [{ where: "Credit reports", text: "Utilization 41% across 3 cards" }], fix: "No action needed." },
    ],
    decisions: [
      { id: "collateral", title: "Collateral", state: "decided", by: "agent", value: "First lien on the new kitchen equipment", why: "Appraised at $140,000; the policy takes equipment at 80%." },
      { id: "guarantee", title: "Personal guarantee", state: "decided", by: "agent", value: "Required from Marcus Bell", why: "He owns 100% of the business." },
      { id: "size", title: "Loan size", state: "yours", value: "Not decided", why: "Depends on which cash flow counts.", unlock: "Your answer below" },
      { id: "rate", title: "Rate lock", state: "deferred", value: "9.4% held", why: "Locks when the decision is committed.", unlock: "Your decision; the rate sheet holds until 11 Dec" },
    ],
    split: {
      shared: ["Application", "Credit reports", "Collateral appraisal"],
      own: { cashflow: ["Bank statements", "2026 profit and loss"], risk: ["Tax returns", "Credit policy v4.2"] },
      assumptions: [
        {
          id: "basis", text: "Which cash flow should the loan be sized on?", splits: true,
          cells: {
            cashflow: { text: "This year's: $151,200, from 12 months of deposits", basis: { kind: "inferred", label: "Inferred: the 2025 margin (9%) applied to 2026 deposits" } },
            risk: { text: "2025's: $118,600, from the tax return", basis: { kind: "source", label: "Policy §2.3: size on the last full fiscal year" } },
          },
        },
        {
          id: "cpa", text: "Have the 2026 figures been reviewed by a CPA?", splits: false,
          cells: {
            cashflow: { text: "Not checked", basis: { kind: "unseen", label: "Couldn't see the credit policy" } },
            risk: { text: "No, prepared in-house", basis: { kind: "source", label: "2026 profit and loss" } },
          },
        },
        {
          id: "debt", text: "What's the yearly debt service at $250,000?", splits: false,
          cells: {
            cashflow: { text: "$98,858: new loan $62,858 plus lease $36,000", basis: { kind: "source", label: "the rate sheet and the lease on the credit report" } },
            risk: { text: "$98,858: new loan $62,858 plus lease $36,000", basis: { kind: "source", label: "the rate sheet and the lease on the credit report" } },
          },
        },
      ],
      options: {
        tax: { label: "Size on the 2025 tax return", text: "Size on the 2025 tax return, as policy §2.3 says" },
        growth: { label: "Count this year's growth (exception)", text: "Count this year's growth, as a policy exception" },
      },
      askApplicant: {
        question: "Could your CPA review the 2026 profit and loss? Reviewed figures would let us count this year's growth.",
        reply: "Our CPA can review it, but not before 18 December.",
      },
      conclusions: {
        cashflow: {
          before: "Approve $250,000. Coverage is 1.53 on this year's cash flow.",
          after: {
            tax: "Offer $200,000 instead. On the 2025 return that's coverage of 1.37.",
            growth: "Approve $250,000 at coverage of 1.53, recorded as an exception to §2.3.",
          },
        },
        risk: {
          before: "Don't approve $250,000: coverage is 1.20, under 1.25. Offer $200,000 (1.37).",
          after: {
            tax: "Offer $200,000 at 9.4% over 5 years: coverage 1.37.",
            growth: "Approve $250,000 as an exception to §2.3, with coverage tested every year.",
          },
        },
      },
      wrong: (s) => (s === "tax" ? "cashflow" : "risk"),
    },
    proposals: {
      tax: {
        status: "Counter-offered",
        entry: {
          id: "L-2207", title: "Counter-offer: $200,000 term loan, 5 years at 9.4%", reference: "L-2207 · Juniper & Sage Bistro", outcome: "proposed",
          agentReason: "Sized on the 2025 tax return, as policy §2.3 requires. At $200,000 coverage is 1.37; at $250,000 it would be 1.20, under the 1.25 minimum.",
          alternatives: [
            { title: "Approve $250,000 as asked", why: "coverage 1.20 is under the 1.25 minimum." },
            { title: "Decline", why: "the business comfortably covers a smaller loan." },
            { title: "Wait for CPA-reviewed 2026 figures", why: "not before 18 Dec, after the rate sheet expires on 11 Dec." },
          ],
          policy,
        },
        after: [
          { id: "rule", kind: "rule", text: "Decision recorded", detail: "you committed it" },
          { id: "policy", kind: "rule", text: "Checked against credit policy v4.2: coverage 1.37, collateral, credit" },
          { id: "covenant", kind: "agent", text: "Set a covenant: coverage of 1.25, tested every year" },
          { id: "letter", kind: "generated", text: "Wrote the counter-offer letter to Marcus Bell" },
        ],
        letter: "Dear Marcus, thank you for applying to Fabrikam Bank. We can offer Juniper & Sage Bistro a $200,000 term loan over 5 years at 9.4% fixed, secured by the new kitchen equipment and your personal guarantee. We sized it on your 2025 tax return. If your CPA reviews your 2026 figures, we'd be glad to look at the remaining $50,000 then.",
        doneText: "Counter-offer of $200,000 recorded.",
      },
      growth: {
        status: "Approved",
        entry: {
          id: "L-2207", title: "Approve: $250,000 term loan, 5 years at 9.4% (policy exception)", reference: "L-2207 · Juniper & Sage Bistro", outcome: "proposed",
          agentReason: "Counts this year's growth, as you decided: coverage 1.53 on 12-month deposits. Sizing on unreviewed 2026 figures is an exception to §2.3, recorded here with your name.",
          alternatives: [
            { title: "Counter-offer $200,000", why: "you chose to count this year's growth." },
            { title: "Decline", why: "credit is clean and coverage is 1.53 on current deposits." },
          ],
          policy,
        },
        after: [
          { id: "rule", kind: "rule", text: "Decision recorded", detail: "you committed it" },
          { id: "exception", kind: "rule", text: "Logged a policy exception to §2.3 under your name" },
          { id: "covenant", kind: "agent", text: "Set a covenant: coverage of 1.25, tested every year, plus CPA-reviewed statements each year" },
          { id: "letter", kind: "generated", text: "Wrote the approval letter to Marcus Bell" },
        ],
        letter: "Dear Marcus, good news: Fabrikam Bank has approved Juniper & Sage Bistro's $250,000 term loan over 5 years at 9.4% fixed, secured by the new kitchen equipment and your personal guarantee. As a condition, we'll ask for CPA-reviewed statements once a year.",
        doneText: "Approval of $250,000 recorded.",
      },
    },
    declined: {
      after: [
        { id: "rule", kind: "rule", text: "Decline recorded with your reason" },
        { id: "notice", kind: "generated", text: "Wrote the adverse action notice to Marcus Bell" },
      ],
      letter: "Dear Marcus, thank you for applying to Fabrikam Bank. We can't approve Juniper & Sage Bistro's application at this time. You'll receive a written statement of the specific reasons within 30 days, and you're welcome to reapply.",
    },
    followUps: [
      { q: "How long is the Pier Street Events contract?", a: [{ text: "It isn't in the file. The deposits show monthly payments since March 2026", cite: ["bank"] }, { text: ". I'd ask Marcus for the contract before relying on it." }] },
      { q: "What would $225,000 look like?", a: [{ text: "Debt service would be $92,572 a year, so coverage on the 2025 return would be 1.28, just above the 1.25 minimum.", cite: ["tax", "policy"] }] },
    ],
  },

  "L-2211": {
    ask: "Check this application's documents and start underwriting.",
    purpose: "\"Working capital for parts inventory before the winter season.\"",
    since: "New customer · referred by a Fabrikam branch",
    facts: [
      { label: "Requested", value: "$80,000 line of credit" },
      { label: "Rate sheet", value: "Prime + 2.5%" },
      { label: "Collateral", value: "Inventory and receivables" },
      { label: "Statements received", value: "4 of 12 months" },
    ],
    timeline: [
      { at: "2 Dec 11:05", text: "Dana Okafor applied at the Eastside branch" },
      { at: "2 Dec 11:30", text: "Uploaded the 2025 tax return and bank statements for Aug to Nov 2026" },
      { at: "Today 09:40", text: "Assigned to the intake agent" },
    ],
    script: [
      { id: "r1", kind: "read", text: "Read the documents checklist for lines of credit", live: "Reading the checklist", secs: 2, result: "12 months of bank statements required" },
      { id: "r2", kind: "read", text: "Read the uploaded bank statements", live: "Reading the bank statements", secs: 2, result: "Aug to Nov 2026 only" },
      { id: "t1", kind: "think", text: "Thought for 2s", live: "Thinking", secs: 2, detail: "Eight months are missing, so underwriting can't start. Asking for them now saves a round trip later." },
    ],
    record: {
      title: "Read the documents checklist and 4 bank statements", took: "6s",
      steps: [
        { id: "r1", kind: "read", text: "Read the documents checklist for lines of credit", result: "12 months of bank statements required", at: "09:40:03", output: { kind: "text", text: "§1.4 Lines of credit need the last full tax return and 12 months of business bank statements." } },
        { id: "r2", kind: "read", text: "Read the uploaded bank statements", result: "Aug to Nov 2026 only", at: "09:40:05", output: { kind: "list", lines: ["Aug 2026 · Sep 2026 · Oct 2026 · Nov 2026", "Missing: Dec 2025 to Jul 2026"] } },
        { id: "t1", kind: "think", text: "Thought for 2s", at: "09:40:08", output: { kind: "text", text: "Eight months are missing, so underwriting can't start." } },
      ],
    },
    sources: [
      { id: "checklist", title: "Documents checklist §1.4", short: "Checklist §1.4", where: "Fabrikam Bank · credit policy v4.2", quote: "Lines of credit need the last full tax return and 12 months of business bank statements." },
      { id: "uploads", title: "Uploaded bank statements", short: "Uploads", where: "Uploaded by Dana Okafor · 2 Dec", quote: "Aug, Sep, Oct and Nov 2026" },
    ],
    answer: [
      { text: "Underwriting can't start yet: a line of credit needs 12 months of bank statements", cite: ["checklist"] },
      { text: " and Dana uploaded 4, August to November 2026.", cite: ["uploads"] },
      { text: " I recommend asking her for December 2025 to July 2026." },
    ],
    why: {
      title: "Why ask now",
      reason: "Each missing document found later adds about two days. Asking for all eight months in one message keeps it to one round trip.",
      checksLabel: "What I checked",
      checks: [{ text: "12 months are required for lines of credit", where: "Checklist §1.4" }, { text: "Only Aug to Nov 2026 were uploaded", where: "Uploads" }],
    },
    findingsLine: "1 Medium · 1 Low",
    findings: [
      { id: "missing", severity: "Medium", category: "documents", where: "Bank statements", title: "Only 4 of the 12 required months of bank statements are in the file.", verified: { confirmed: true, how: "Confirmed against checklist §1.4." }, happens: "Cash flow can't be worked out from a third of a year.", evidence: [{ where: "Uploads", text: "Aug to Nov 2026" }], fix: "Ask for Dec 2025 to Jul 2026." },
      { id: "nsf", severity: "Low", category: "account conduct", where: "September 2026", title: "Two overdraft fees in September.", verified: { confirmed: false, how: "Needs review: may be a timing gap between payroll and a large deposit." }, happens: "Repeated overdrafts would suggest tight cash.", evidence: [{ where: "Sep 2026 statement", text: "2 overdraft fees, $35 each" }], fix: "Look again once the missing months arrive." },
    ],
    decisions: [
      { id: "product", title: "Product", state: "decided", by: "agent", value: "Line of credit, $80,000", why: "Matches the stated purpose: seasonal inventory." },
      { id: "underwrite", title: "Underwriting", state: "deferred", value: "Not started", why: "Needs 12 months of statements.", unlock: "The missing statements from Dana" },
    ],
    docRequest: {
      areaId: "docs",
      question: "Email Dana Okafor to ask for bank statements from December 2025 to July 2026?",
      yes: "Yes, send the request", yesDetail: "Sent from the lending portal. The application waits until the statements arrive.",
      alt: "Ask her branch banker to collect them instead",
      summary: "request for 8 months of statements",
      after: [
        { id: "rule", kind: "rule", text: "Checked §1.4: 12 months of statements required" },
        { id: "list", kind: "agent", text: "Listed the 8 missing months" },
        { id: "email", kind: "generated", text: "Wrote the request to Dana Okafor" },
      ],
      email: "Hi Dana, thanks for applying for a line of credit with Fabrikam Bank. To review it, we need business bank statements for December 2025 through July 2026. You can upload them in the lending portal. We'll pick your application up as soon as they arrive.",
      to: "Dana Okafor",
    },
    followUps: [
      { q: "Is the September overdraft a concern?", a: [{ text: "Not on its own. Two fees in one month, none in the other three months on file. I'll look again with the full year." }] },
    ],
  },
};

// ── the decision log (Decision Record) ──────────────────────────────────────────────────────────
export const SEALED: DecisionEntry[] = [
  {
    id: "L-2204", title: "Approve: $340,000 term loan, 7 years at 8.9%", reference: "L-2204 · Copperleaf Dental", outcome: "context",
    agentReason: "Coverage 1.62 on the 2025 return, clean credit, and equipment plus real estate as collateral.",
    operatorReason: "Second practice opens in February; I asked for the lease to be assigned to us as extra security.",
    alternatives: [{ title: "Offer 5 years instead of 7", why: "the equipment lasts 10 years, so 7 years fits." }, { title: "Ask for a larger down payment", why: "loan-to-value is already 68%." }],
    policy, sealed: "Sealed 1 Dec",
  },
  {
    id: "L-2198", title: "Approve: $150,000 term loan, 5 years at 9.6%", reference: "L-2198 · Northgate Print Co.", outcome: "declined",
    agentReason: "Coverage 1.31 on the 2025 return; revenue down 9% but within policy.",
    operatorReason: "Their largest client, 38% of revenue, didn't renew in October. 2025 cash flow doesn't reflect that.",
    alternatives: [{ title: "Counter-offer $100,000", why: "coverage met the minimum at $150,000." }, { title: "Decline", why: "the numbers on file met policy." }],
    policy, sealed: "Sealed 28 Nov",
  },
];

// ── the Agent page: questions across all the applications ───────────────────────────────────────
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
  action?: { kind: string; question: string; yes: string; yesDetail: string; summary: string; after: RunLine[]; done: string };
  why?: Reason;
  links?: string[];
};

const step = (id: string, kind: StreamStep["kind"], text: string, live: string, secs: number, result?: string, detail?: string): StreamStep => ({ id, kind, text, live, secs, result, detail });

export const CHAT: ChatAnswer[] = [
  {
    id: "waiting", q: "What's waiting on me today?",
    script: [step("r1", "read", "Read the applications assigned to you", "Reading your applications", 2, "1 decision, 1 approval"), step("t1", "think", "Thought for 1s", "Thinking", 1, undefined, "Ordered by amount.")],
    record: { title: "Read your applications", took: "3s", steps: [
      { id: "r1", kind: "read", text: "Read the applications assigned to you", result: "1 decision, 1 approval", at: "10:02:01", output: { kind: "list", lines: ["L-2207 · Juniper & Sage Bistro · $250,000 · agents disagree", "L-2211 · Ridgeline Auto Repair · document request needs your OK"] } },
      { id: "t1", kind: "think", text: "Thought for 1s", at: "10:02:03", output: { kind: "text", text: "Ordered by amount." } },
    ] },
    sources: [{ id: "queue", title: "Your applications", short: "Your queue", where: "Fabrikam Bank · today", quote: "2 need you · 7 open" }],
    answer: [{ text: "Two things, largest first:", cite: ["queue"] }, { text: " the agents disagree on how to size Juniper & Sage Bistro's $250,000 loan, and the intake agent wants your OK to ask Ridgeline Auto Repair for 8 months of statements. Tidewater Freight is waiting on its appraisal, due 7 Dec." }],
    decisions: [
      { id: "l2207", title: "L-2207 · Which cash flow counts", state: "yours", value: "$250,000 or $200,000", why: "The cash-flow and risk agents disagree.", unlock: "Open L-2207 to settle it" },
      { id: "l2211", title: "L-2211 · Request missing statements", state: "yours", value: "8 months", why: "Document requests are set to Ask first.", unlock: "Open L-2211 to approve" },
      { id: "l2209", title: "L-2209 · Tidewater Freight", state: "deferred", value: "Waiting on the appraisal", why: "Loan-to-value can't be final without it.", unlock: "Coastline Appraisals, due 7 Dec" },
    ],
    links: ["L-2207", "L-2211"],
  },
  {
    id: "limits", q: "Which applications are close to a policy limit?",
    script: [step("s1", "search", "Checked 7 open applications against credit policy v4.2", "Checking open applications against the policy", 3, "2 within 5% of a limit"), step("t1", "think", "Thought for 2s", "Thinking", 2, undefined, "Coverage and loan-to-value are the two limits that matter here.")],
    record: { title: "Checked 7 applications against the credit policy", took: "5s", steps: [
      { id: "s1", kind: "search", text: "Checked 7 open applications against credit policy v4.2", result: "2 within 5% of a limit", at: "10:04:10", output: { kind: "list", lines: ["L-2207 · coverage 1.20 on the 2025 return · minimum 1.25", "L-2209 · loan-to-value 78% on the draft appraisal · maximum 80%"] } },
      { id: "t1", kind: "think", text: "Thought for 2s", at: "10:04:13", output: { kind: "text", text: "Coverage and loan-to-value are the two limits that matter here." } },
    ] },
    sources: [
      { id: "policy", title: "Credit policy v4.2 · §2.3 and §3.1", short: "Policy", where: "Fabrikam Bank · credit policy", quote: "Coverage at least 1.25. Equipment loan-to-value at most 80%." },
      { id: "l2207", title: "L-2207 underwriting", short: "L-2207", where: "Cash-flow and risk agents", quote: "Coverage 1.20 on the 2025 return; 1.53 on 12-month deposits." },
      { id: "appraisal", title: "Draft appraisal · Tidewater Freight", short: "Draft appraisal", where: "Coastline Appraisals · 25 Nov", quote: "6 tractors · estimated value $1,540,000 · final report due 7 Dec" },
    ],
    answer: [
      { text: "Two:", cite: ["policy"] },
      { text: " Juniper & Sage Bistro is at 1.20 coverage on its 2025 return, under the 1.25 minimum", cite: ["l2207"] },
      { text: ", and Tidewater Freight is at 78% loan-to-value on the draft appraisal, 2 points under the 80% maximum.", cite: ["appraisal"] },
      { text: " If the final appraisal comes in 3% lower, Tidewater goes over." },
    ],
    findingsLine: "1 High · 1 Medium",
    findings: [
      { id: "jsb", severity: "High", category: "repayment", where: "L-2207", title: "Coverage 1.20 on the 2025 return, under the 1.25 minimum.", verified: { confirmed: true, how: "Confirmed by both underwriting agents." }, happens: "At $250,000 the loan breaks policy unless this year's growth counts.", evidence: [{ where: "L-2207", text: "1.20 on 2025 · 1.53 on 2026 deposits" }], fix: "Settle the cash-flow question on L-2207." },
      { id: "tdw", severity: "Medium", category: "collateral", where: "L-2209", title: "Loan-to-value 78% on a draft appraisal; the limit is 80%.", verified: { confirmed: false, how: "Needs review: the final appraisal is due 7 Dec." }, happens: "A final value 3% lower would put the loan over the limit.", evidence: [{ where: "Draft appraisal", text: "$1,200,000 ÷ $1,540,000 = 78%" }], fix: "Order a second appraisal now so it doesn't hold up closing." },
    ],
    action: {
      kind: "Order", question: "Order a second appraisal for Tidewater Freight from Harbor Valuation ($2,400)?", summary: "second appraisal, $2,400",
      yes: "Yes, order it", yesDetail: "Charged to the application. Harbor Valuation quotes 5 business days.",
      after: [
        { id: "rule", kind: "rule", text: "Approval recorded", detail: "you approved" },
        { id: "order", kind: "agent", text: "Ordered the appraisal from Harbor Valuation" },
        { id: "note", kind: "generated", text: "Wrote the note to Owen Price about the second appraisal" },
      ],
      done: "Ordered a second appraisal; due 10 Dec.",
    },
    links: ["L-2207", "L-2209"],
  },
  {
    id: "split", q: "Why do the agents disagree on L-2207?",
    script: [step("r1", "read", "Read both agents' work on L-2207", "Reading both agents' work", 2, "They sized it on different years")],
    record: { title: "Read the cash-flow and risk agents' work on L-2207", took: "2s", steps: [
      { id: "r1", kind: "read", text: "Read both agents' work on L-2207", result: "They sized it on different years", at: "10:05:20", output: { kind: "list", lines: ["Cash-flow agent · 2026 deposits · coverage 1.53", "Risk agent · 2025 tax return · coverage 1.20"] } },
    ] },
    sources: [
      { id: "l2207", title: "L-2207 underwriting", short: "L-2207", where: "Cash-flow and risk agents", quote: "Cash-flow agent: 2026 deposits. Risk agent: 2025 return, per §2.3." },
      { id: "policy", title: "Credit policy §2.3", short: "Policy §2.3", where: "Fabrikam Bank · credit policy v4.2", quote: "Size on the most recent full fiscal year. Interim results count only if a CPA has reviewed them." },
    ],
    answer: [
      { text: "They sized the loan on different years. The cash-flow agent used this year's deposits, up 27%", cite: ["l2207"] },
      { text: "; the risk agent used the 2025 tax return, because the policy says to unless a CPA has reviewed the newer figures.", cite: ["policy"] },
      { text: " The cash-flow agent couldn't see the policy, so it didn't know that rule." },
    ],
    why: { title: "Why the agents don't just pick one", reason: "Choosing between policy and visible growth is a credit judgement, and only a credit officer makes those. The agents show you the split instead of averaging it away.", checksLabel: "What I checked", checks: [{ text: "The two figures differ only in which year they use", where: "L-2207" }, { text: "The policy names a person for exceptions", where: "Policy §2.3" }] },
    links: ["L-2207"],
  },
];

/** What the agent says when a question doesn't match (Follow Up: one clarifying question). */
export const CLARIFY = {
  text: "I can look into an application, a borrower or the policy. Which do you mean?",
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
  "assumption-surface": "Assumption Surface",
  "deferred-detail": "Deferred Detail",
  "decision-record": "Decision Record",
  "pre-action-handshake": "Pre-Action Handshake",
  "certainty-boundary": "Certainty Boundary",
  "authority-gradient": "Authority Gradient",
  "follow-up": "Follow Up",
};
