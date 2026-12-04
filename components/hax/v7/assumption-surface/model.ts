// Assumption Surface's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 2 Dec from how agent tools let a person see and change what an agent assumes):
//   · Claude Code's plan mode shows the plan before any edit; "No, keep planning" tells Claude what
//     to change. Claude's Thinking section is for "verifying how Claude arrived at its conclusion".
//   · ChatGPT deep research "may ask clarifying questions to confirm your goals" and shows a plan
//     "You can review and modify". Codex: start with /plan and have it interview you.
//   · None says what happens to work built on an assumption that changes. Here it is marked stale,
//     not rewritten, and re-run on request.
// The billing dispute BIL-7734 and its two agents are the draft's. Everything is simulated.

export type AgentId = "refund" | "subs";
export type Basis = { kind: "source"; label: string } | { kind: "inferred"; label: string } | { kind: "unseen"; label: string };
export type Cell = { text: string; basis: Basis };
export type Question = { id: string; text: string; cells: Record<AgentId, Cell>; splits: boolean };

export const CASE = { id: "BIL-7734", customer: "Jordan Lee", opened: "5 Aug" };

export const AGENTS: Record<AgentId, { name: string; own: string[] }> = {
  refund: { name: "Refund agent", own: ["Customer message", "Thread history"] },
  subs: { name: "Subscriptions agent", own: ["Plan change log", "Renewal schedule"] },
};

export const SHARED = ["Account record", "Charge history", "Card on file •••• 4412"];

export const CUSTOMER_MESSAGE = "Please refund the July charge. I cancelled.";

export const QUESTIONS: Question[] = [
  {
    id: "which", text: "Which charge is disputed?", splits: true,
    cells: {
      refund: { text: "The 14 July charge ($29.00)", basis: { kind: "source", label: `Customer message: "refund the July charge"` } },
      subs: { text: "The 2 August renewal ($29.00)", basis: { kind: "inferred", label: "Inferred: the plan was cancelled on 20 July, so the renewal shouldn't have run" } },
    },
  },
  {
    id: "cancelled", text: "Was the plan cancelled before the renewal?", splits: false,
    cells: {
      refund: { text: "Not checked", basis: { kind: "unseen", label: "Couldn't see the plan change log" } },
      subs: { text: "Yes, on 20 July", basis: { kind: "source", label: "Plan change log" } },
    },
  },
  {
    id: "count", text: "How many refunds?", splits: false,
    cells: {
      refund: { text: "One", basis: { kind: "inferred", label: "Inferred: one dispute, one refund" } },
      subs: { text: "One", basis: { kind: "inferred", label: "Inferred: one dispute, one refund" } },
    },
  },
];

export type Answer = "july" | "august";
export const ANSWERS: Record<Answer, { label: string; text: string }> = {
  july: { label: "The 14 July charge", text: "The 14 July charge ($29.00)" },
  august: { label: "The 2 August renewal", text: "The 2 August renewal ($29.00)" },
};

export const CONCLUSIONS: Record<AgentId, { before: string; after: Record<Answer, string>; restsOn: string[] }> = {
  refund: {
    before: "Refund the 14 July charge ($29.00) and close the case.",
    after: {
      july: "Refund the 14 July charge ($29.00) and close the case.",
      august: "Refund the 2 August renewal ($29.00). The 14 July charge was for July, before the cancellation, and stands.",
    },
    restsOn: ["which"],
  },
  subs: {
    before: "Refund the 2 August renewal ($29.00) and leave the 14 July charge.",
    after: {
      july: "Refund the 14 July charge ($29.00) as asked, and flag the 2 August renewal: it ran after the cancellation.",
      august: "Refund the 2 August renewal ($29.00) and leave the 14 July charge.",
    },
    restsOn: ["which", "cancelled"],
  },
};

export const CLARIFY = {
  question: "Which charge would you like refunded: the 14 July charge or the 2 August renewal? Both were $29.00.",
  reply: "The August one. I cancelled in July, so I shouldn't have been charged again.",
};

// who the answer contradicts
export const wrongAgent = (a: Answer): AgentId => (a === "august" ? "refund" : "subs");

export type Settled = { answer: Answer; by: "you" | "customer"; at: string } | null;
export type World = { settled: Settled; asked: boolean; rerun: boolean };
export const START: World = { settled: null, asked: false, rerun: false };
