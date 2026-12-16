// Branches' data: pure, with no React. Built on 16 Dec from how Claude, ChatGPT and Codex let a person
// try another direction without touching the conversation they have:
//   · ChatGPT: "Branch in new chat" on any message opens a new chat with the history up to that
//     message, under a "Branched from …" line that links back. The original chat is unchanged.
//   · ChatGPT and Claude: editing a message keeps both versions behind a "‹ 1 / 2 ›" pager (Reply
//     covers that lightweight kind).
//   · Codex runs a task in its own copy of the repo (a worktree or fork), so the main branch is
//     untouched; the person compares the result and applies only what they want.
// Here the branches are named, listed (where each split off, when, how far it went), renamed,
// compared side by side, and one answer can be brought back into the main chat, marked as from the
// branch. Nothing is merged wholesale. Unlike Regenerate (another answer to the same prompt) a branch
// is a whole separate path that goes on from a chosen message.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const MAIN = "main";
export const CHAT_TITLE = "Pricing for Northwind";

/** A message from Maya and Atlas's answer to it. A turn brought back from a branch has no ask. */
export type Turn = { ask: string; answer: string[]; from?: { branch: string; n: number } };

export type Branch = {
  id: string;
  name: string;
  /** the Atlas message it split after (0 for the main chat) */
  from: number;
  when: string;
  turns: Turn[];
  /** still the name it was given automatically (renaming makes it the person's own) */
  auto: boolean;
};

/** The main chat. Messages are numbered by Atlas's answers: "message 3" is Atlas's third answer. */
export const MAIN_TURNS: Turn[] = [
  { ask: "Northwind renews on 14 Feb. Where do they stand?", answer: ["They use 74 of their 120 seats, down 38% since March. Dana has a quote from another vendor."] },
  { ask: "What can we offer without approval?", answer: ["Up to 12% off on a two-year term, or 15% on a three-year term. Anything more needs Priya Shah's approval."] },
  { ask: "So what should I offer Dana?", answer: ["Offer 90 seats on a two-year term at 12% off. That's €158k a year, and no approval is needed."] },
  { ask: "Draft the email to Dana.", answer: ["Subject: Your Northwind renewal", "Hi Dana, ahead of 14 Feb we'd like to offer 90 seats on a two-year term at 12% off, €158k a year. Happy to go through it on Thursday.", "Best, Maya"] },
];

/** A branch Maya made yesterday, from message 2. */
export const TERM: Branch = {
  id: "term", name: "Three-year term", from: 2, when: "Yesterday, 4:40 PM", auto: false,
  turns: [{ ask: "What would a three-year term look like?", answer: ["90 seats for three years at 15% off: €153k a year, with no approval needed. Dana said they can't commit past 2028, so expect pushback."] }],
};

/** Which Atlas messages can be branched from in the preview, what Maya asks there, and what Atlas says. */
export const SCRIPT: Record<number, { ask: string; answer: string[]; name: string }> = {
  3: {
    ask: "What if we offer 15% instead?",
    answer: [
      "At 15% off, 90 seats come to €153k a year, €5k less than the 12% offer.",
      "Over 12% on a two-year term needs Priya Shah's approval. Ask Dana to sign by 31 Jan in return, so the extra discount buys an early yes.",
    ],
    name: "15% if signed by 31 Jan",
  },
  4: {
    ask: "Rewrite it for Northwind's CFO instead.",
    answer: ["Subject: Northwind renewal: €158k a year, fixed for two years", "Hi Sam, our offer is 90 seats on a two-year term at 12% off: €158k a year, with the price fixed until February 2029."],
    name: "Email for the CFO",
  },
};
export const BRANCHABLE = [3, 4];

export const FOLLOW_MAIN = ["Noted. Ask me when you want the email changed."];
export const FOLLOW_BRANCH = ["Noted. This stays in this branch; the original chat hasn't changed."];

/** The terms each path ends up offering, for Compare's "What differs". */
export type Facts = { discount: string; price: string; term: string; approval: string; signBy: string };
export const FACT_ROWS: { key: keyof Facts; label: string }[] = [
  { key: "discount", label: "Discount" },
  { key: "price", label: "Per year" },
  { key: "term", label: "Term" },
  { key: "approval", label: "Approval" },
  { key: "signBy", label: "Sign by" },
];
export const MAIN_FACTS: Facts = { discount: "12%", price: "€158k", term: "2 years", approval: "Not needed", signBy: "14 Feb" };
export const FACTS_BY_FROM: Record<number, Facts> = {
  2: { discount: "15%", price: "€153k", term: "3 years", approval: "Not needed", signBy: "14 Feb" },
  3: { discount: "15%", price: "€153k", term: "2 years", approval: "Priya Shah", signBy: "31 Jan" },
  4: MAIN_FACTS,
};

export const NOW = "Today, 2:14 PM";

export type World = {
  current: string;
  view: "chat" | "compare";
  /** the Branches list is open (from the header) */
  listOpen: boolean;
  branches: Branch[];
  draft: string;
  compare: [string, string];
  settings: { autoName: boolean; showSplits: boolean; shareBranches: boolean };
  shared: { asked: boolean };
};

export const MAIN_BRANCH: Branch = { id: MAIN, name: CHAT_TITLE, from: 0, when: "Today, 1:30 PM", turns: MAIN_TURNS, auto: false };

export const START: World = {
  current: MAIN, view: "chat", listOpen: false,
  branches: [MAIN_BRANCH, TERM],
  draft: "", compare: [MAIN, "term"],
  settings: { autoName: true, showSplits: true, shareBranches: false },
  shared: { asked: false },
};

export const branchName = (n: number) => `Branch from message ${n}`;

/** Everything on a branch's path: the main chat up to the split, then the branch's own messages. */
export function path(w: World, id: string): Turn[] {
  const b = w.branches.find((x) => x.id === id)!;
  if (b.id === MAIN) return b.turns;
  const main = w.branches.find((x) => x.id === MAIN)!;
  return [...main.turns.slice(0, b.from), ...b.turns];
}

export const byId = (w: World, id: string) => w.branches.find((x) => x.id === id)!;

/** Where two paths part: the last message they share. */
export function splitOf(w: World, a: string, b: string): number {
  const fa = byId(w, a).from || Infinity;
  const fb = byId(w, b).from || Infinity;
  return Math.min(fa, fb);
}

export function factsOf(w: World, id: string): Facts {
  const b = byId(w, id);
  if (b.id === MAIN || !b.turns.length) return MAIN_FACTS;
  return FACTS_BY_FROM[b.from] ?? MAIN_FACTS;
}
