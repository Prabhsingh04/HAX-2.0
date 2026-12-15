// Inline Action's data: pure, with no React. Built on 16 Dec from how Claude, ChatGPT and Codex put
// AI actions right where the person is working, instead of in the chat:
//   · ChatGPT's canvas and Claude's artifacts: select text and a small bar appears at the selection
//     ("Ask ChatGPT", quick edits); the answer changes only that part, in place.
//   · Claude's chat: select part of a reply and quote it into the prompt box to ask about it.
//   · Codex and IDE agents: Cmd/Ctrl+K opens a small prompt at the cursor; the result shows as an
//     in-place diff (removed and added text) to Accept (Enter) or Reject (Esc), and can be undone.
//   So the action sits beside the text it changes, the change is shown before it's kept, and
//   nothing outside the selection moves.
// The agent, the company and the people are invented for the example. Everything is simulated.

/** The sentences of Maya's draft that Atlas can act on, in order. */
export const SEGS = [
  "Thanks for the call last week.",
  "Ahead of your renewal on 14 Feb, I wanted to reach out and share a couple of different options that we think could potentially work well for your team going forward:",
  "Renew all 120 seats for a year at this years price.",
  "Move to 90 seats on a two-year term, at 12% off.",
  "Happy to walk through either on Thursday.",
];
export type Seg = number;

/** Which paragraph a sentence is in: a selection never runs past its paragraph. */
export const PARAS: Seg[][] = [[0, 1], [2, 3], [4]];
export const paraOf = (s: Seg) => PARAS.findIndex((p) => p.includes(s));

export const SUBJECT = "Northwind's renewal: two options before 14 Feb";
export const ASK_EMAIL = "Draft the renewal email to Dana at Northwind: two options before 14 Feb";
export const INTRO = "Here's a first draft for Dana.";

export type Action = "improve" | "shorten" | "warmer" | "fix" | "ask";

/** The actions, as the bar and the More menu name them. */
export const ACTIONS: { id: Exclude<Action, "ask">; label: string; done: string }[] = [
  { id: "improve", label: "Improve", done: "Improved" },
  { id: "shorten", label: "Shorten", done: "Shortened" },
  { id: "warmer", label: "Make it warmer", done: "Made warmer" },
  { id: "fix", label: "Fix spelling and grammar", done: "Fixed spelling" },
];
export type Pin = "improve" | "shorten" | "explain" | "warmer";
export const PINS: { id: Pin; label: string }[] = [
  { id: "improve", label: "Improve" },
  { id: "shorten", label: "Shorten" },
  { id: "explain", label: "Explain" },
  { id: "warmer", label: "Make it warmer" },
];

// Each action has two tries per sentence: the first, and what Try again gives.
const IMPROVE = [
  ["Thanks again for making time for the call last week.", "Thank you for the helpful call last week."],
  ["Ahead of your renewal on 14 Feb, here are two options that could work well for your team next year:", "Before your renewal on 14 Feb, I'd like to share two options for next year:"],
  ["Renew all 120 seats for one year at this year's price.", "Keep all 120 seats for another year, at this year's price."],
  ["Move to 90 seats on a two-year term at 12% off.", "Switch to 90 seats for two years and save 12%."],
  ["I'm happy to walk you through either option on Thursday.", "Happy to go through both options with you on Thursday."],
];
const SHORTEN = [
  ["Thanks for last week's call.", "Thanks for the call."],
  ["Two options for your 14 Feb renewal:", "Ahead of your 14 Feb renewal, two options:"],
  ["Renew 120 seats for a year at today's price.", "120 seats, one year, today's price."],
  ["90 seats on a two-year term, 12% off.", "90 seats, two years, 12% off."],
  ["Can we talk it through Thursday?", "Let's discuss on Thursday."],
];
const WARMER = [
  ["It was great talking last week. Thank you for your time.", "Thanks so much for the call last week. It was good to catch up."],
  ["Your renewal is coming up on 14 Feb, so we've put together two options we think your team will like:", "With your renewal coming up on 14 Feb, I wanted to share two options picked with your team in mind:"],
  ["Keep all 120 seats for another year, at the same price as this year.", "Stay as you are: 120 seats for a year, at this year's price."],
  ["Or move to 90 seats on a two-year term, and save 12%.", "Or switch to 90 seats for two years, with 12% off as a thank-you."],
  ["I'd love to walk you through either one on Thursday.", "I'd be glad to talk through both with you on Thursday."],
];
const FIX: (string | null)[] = [null, null, "Renew all 120 seats for a year at this year's price.", null, null];

/** What Cmd/Ctrl+K at the cursor asks in the example (typed into the inline prompt). */
export const CURSOR_ASK = "Add a time and a booking link";
const TIME_LINK = [
  "Happy to walk through either on Thursday at 2 PM, or pick another time at cal.acme.com/maya.",
  "Happy to walk through either on Thursday at 2 PM. If that doesn't suit, book any slot at cal.acme.com/maya.",
];

export type Result = { action: Action; after: string[]; unchanged: boolean };

/** What an action gives for a run of sentences, on a given try. */
export function resultOf(action: Action, from: Seg, to: Seg, ask: string, attempt: number): Result {
  const segs = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const k = attempt % 2;
  if (action === "ask") {
    const q = ask.toLowerCase();
    if (/time|link|book|calendar|slot/.test(q) && to === 4) return { action, after: segs.map((s) => (s === 4 ? TIME_LINK[k] : SEGS[s])), unchanged: false };
    const routed: Action = /short|brief|cut|trim/.test(q) ? "shorten" : /warm|friend|kind/.test(q) ? "warmer" : /spell|grammar|typo/.test(q) ? "fix" : "improve";
    return { ...resultOf(routed, from, to, "", attempt), action };
  }
  if (action === "fix") {
    const after = segs.map((s) => FIX[s] ?? SEGS[s]);
    return { action, after, unchanged: segs.every((s) => !FIX[s]) };
  }
  const table = action === "improve" ? IMPROVE : action === "shorten" ? SHORTEN : WARMER;
  return { action, after: segs.map((s) => table[s][k]), unchanged: false };
}

/** Explain: context from the account, not a change to the text. */
export const EXPLAIN = [
  "Dana asked for renewal options on the 9 Dec call, including one with fewer seats.",
  "Northwind's contract ends on 14 Feb. After that it renews at list price for all 120 seats.",
  "This year's price is €1,450 a seat, so 120 seats come to €174k for the year.",
  "12% off is the most the 2027 pricing sheet allows without approval. On 90 seats for two years it comes to €158k a year.",
  "Thursday is your next call with Dana, 2:00 to 2:30 PM, already on both calendars.",
];
export const EXPLAIN_FROM = "From Salesforce and pricing-2027.xlsx";

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export type Ui = "none" | "bar" | "ask" | "working" | "diff" | "explain";

export type Proposal = { from: Seg; to: Seg; action: Action; ask: string; attempt: number; before: string[]; after: string[]; unchanged: boolean };
export type Done = { from: Seg; to: Seg; label: string; before: string[]; after: string[] };

export type World = {
  /** the draft's sentences as they stand now */
  text: string[];
  /** the sentences selected (the bar shows above them) */
  sel: { from: Seg; to: Seg } | null;
  /** the sentence the text cursor is in (where Cmd/Ctrl+K asks) */
  cursor: Seg | null;
  ui: Ui;
  /** what's typed into the inline prompt */
  ask: string;
  /** the action Atlas is working on, while ui is "working" */
  pending: { action: Action; ask: string; attempt: number } | null;
  /** the change shown in place, to accept or discard */
  proposal: Proposal | null;
  /** the last change kept, for Undo */
  last: Done | null;
  /** what the last thing said, for the line under the draft */
  note: "accepted" | "discarded" | "undone" | "stopped" | "unchanged" | null;
  /** quoted into the prompt box (Quote in chat) */
  quote: Seg | null;
  /** quotes asked about in the chat */
  asked: { quote: string; question: string; answer: string }[];
  settings: { bar: boolean; review: "review" | "apply"; pins: Record<Pin, boolean> };
  shared: { explained: boolean; suggest: "none" | "shown" | "sent" };
};

export const START: World = {
  text: [...SEGS], sel: null, cursor: null, ui: "none", ask: "", pending: null, proposal: null, last: null, note: null,
  quote: null, asked: [],
  settings: { bar: true, review: "review", pins: { improve: true, shorten: true, explain: true, warmer: false } },
  shared: { explained: false, suggest: "none" },
};

/** The label for a change: Shortened, Improved, or the person's own words. */
export const doneLabel = (action: Action, ask: string) => (action === "ask" ? `“${ask.trim()}”` : ACTIONS.find((x) => x.id === action)!.done);
export const actionLabel = (action: Action, ask: string) => (action === "ask" ? `“${ask.trim()}”` : ACTIONS.find((x) => x.id === action)!.label);

// Shared UI: #deals, where Maya posted the draft for comments; Jordan's actions on her message are
// his alone until he sends a suggestion.
export const SHARED = {
  channel: "#deals",
  post: "Draft for Dana at Northwind, comments welcome before I send it tomorrow:",
  line: SEGS[1],
  shorter: SHORTEN[1][0],
  explain: EXPLAIN[1],
};
