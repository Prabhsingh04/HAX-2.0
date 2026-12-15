// Reply's data: pure, with no React. Built on 16 Dec from how Claude, ChatGPT and Codex let a person
// refine a response with follow-up messages:
//   · Select part of an answer and a small "Reply" (ChatGPT's "Ask ChatGPT", Claude's quote) button
//     appears; it puts the passage as a quote above the prompt box, removable with ×, so the
//     follow-up is about exactly that part. The sent message shows the quote above it.
//   · Edit an earlier message of your own: the bubble becomes a text box with Cancel and Send, and the
//     edited message starts a new branch with a "‹ 2 / 2 ›" pager. The old branch is kept.
//   · Codex takes a follow-up on its task ("also handle the empty list") and updates the same work;
//     Claude Code queues a message typed while it's still working and sends it after.
//   · In a shared thread a reply says who it's for (@Atlas, or a person), so the right one answers.
// Unlike Regenerate (the same prompt again) a reply adds a message to the conversation; unlike Inline
// Action (the text changed in place) the change comes back as a new answer that says what changed.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const ASK = "Where does the Northwind renewal stand, and what should I offer Dana?";

/** Atlas's answer, by sentence: a reply can quote any one of them. */
export const ANSWER = [
  "Northwind renews on 14 Feb, and Dana said on Monday's call that they want to stay.",
  "Active seats are down 38% since March, so expect her to ask for fewer than the 120 they have.",
  "Offer 90 seats on a two-year term at 12% off, the most the 2027 pricing allows without approval.",
  "Send both options before Thursday's call, so she can compare them with the other vendor's quote.",
];

/** For each sentence: what Maya asks about it, and how Atlas refines only that part. */
export const REFINE: { ask: string; lead: string; updated: string; changed: string }[] = [
  {
    ask: "Is that in writing anywhere?",
    lead: "Not yet.",
    updated: "Northwind renews on 14 Feb. Dana said on Monday's call they want to stay, but nothing is in writing, so ask her to confirm by email.",
    changed: "the renewal point now says nothing is in writing yet",
  },
  {
    ask: "How many seats are actually active?",
    lead: "74 of 120.",
    updated: "Active seats are 74 of 120, down 38% since March, mostly in support. Expect her to ask for 75 to 90.",
    changed: "the seats point now has the 74 active seats and a likely range",
  },
  {
    ask: "Could we go to 15% if they sign by 31 Jan?",
    lead: "Yes, with one condition.",
    updated: "Offer 90 seats on a two-year term at 15% off if they sign by 31 Jan. Over 12% needs Priya Shah's approval, so ask her today.",
    changed: "the offer went from 12% to 15%, with a 31 Jan deadline and Priya's approval",
  },
  {
    ask: "Can it wait until after the call?",
    lead: "Better not.",
    updated: "Send both options by Wednesday evening. The other vendor's quote is already with Dana, and she compares before calls.",
    changed: "the timing moved to Wednesday evening, with the reason",
  },
];

/** The edited first message, and the answer that starts the new branch. */
export const EDITED = "Where does the Northwind renewal stand? Three bullets for Jordan.";
export const ANSWER_EDITED = [
  "Renews 14 Feb; Dana wants to stay.",
  "Seats down 38% since March; expect 90, not 120.",
  "Our offer: 90 seats, two years, 12% off. Options go out before Thursday.",
];

/** A follow-up typed while Atlas is still writing: it waits, then goes. */
export const QUEUED = "Also mention the two open P1 tickets";
export const QUEUED_REPLY =
  "Added to the summary: two P1 tickets are open on Northwind's account, on exports and on SSO. Fix or update both before Thursday, or Dana will bring them up on the call.";

export const words = (t: string) => t.split(" ");
export const answerText = (branch: number) => (branch === 0 ? ANSWER : ANSWER_EDITED).join(" ");
export const answerWords = (branch: number) => words(answerText(branch)).length;

/** A follow-up after the answer: a reply about one quoted sentence, or a plain message (sent at once,
 *  after waiting its turn while Atlas wrote, or after stopping Atlas). */
export type Turn =
  | { kind: "reply"; on: number; text: string; scope: "part" | "whole" }
  | { kind: "follow"; text: string; after: "now" | "queued" | "stopped" };

/** Atlas's answer to a plain follow-up: it updates the same summary and says so. */
export const followReply = (text: string) =>
  text.trim() === QUEUED ? QUEUED_REPLY : `Updated the summary for that: "${text.trim()}". Nothing else in it changed.`;

export type For = "atlas" | "maya";
export const FOR: { id: For; label: string; note: string }[] = [
  { id: "atlas", label: "Atlas", note: "Atlas answers in the thread." },
  { id: "maya", label: "Maya Chen", note: "Asked for this summary. Atlas won't answer." },
];
export const forLabel = (f: For) => FOR.find((x) => x.id === f)!.label;

export type World = {
  /** every version of Maya's first message; an edit adds one and keeps the rest */
  prompts: string[];
  /** the version on screen */
  view: number;
  /** the answer on screen is still being written: how many words so far */
  writing: boolean;
  shown: number;
  /** the version whose answer was stopped early (by Stop, or by a message sent now); what it wrote is kept */
  stopped: number | null;
  /** the sentence selected in the answer, with the Reply button above it */
  sel: number | null;
  /** the sentence quoted above the prompt box */
  quote: number | null;
  /** the follow-ups on each version, in order: they belong to the branch they were sent on */
  turns: Turn[][];
  /** a message typed while Atlas writes, waiting to go */
  queued: string | null;
  editing: boolean;
  editText: string;
  draft: string;
  settings: { replyButton: boolean; scope: "part" | "whole"; whileWriting: "queue" | "stop" };
  shared: { sel: number | null; quote: number | null; to: For; draft: string; sent: { on: number | null; text: string; to: For }[] };
};

export const START: World = {
  prompts: [ASK], view: 0, writing: false, shown: answerWords(0), stopped: null,
  sel: null, quote: null, turns: [[]], queued: null, editing: false, editText: ASK, draft: "",
  settings: { replyButton: true, scope: "part", whileWriting: "queue" },
  shared: { sel: null, quote: null, to: "atlas", draft: "", sent: [] },
};

/** The answer's sentences after the replies up to (and including) turn `upto`. */
export function sentencesAfter(turns: Turn[], upto: number): string[] {
  const s = ANSWER.slice();
  turns.slice(0, upto + 1).forEach((t) => { if (t.kind === "reply") s[t.on] = REFINE[t.on].updated; });
  return s;
}

// Shared UI: the same summary, posted by Atlas in #deals for Maya. Jordan replies to one sentence and
// says who it's for.
export const SHARED = {
  channel: "#deals",
  asks: [
    "Did Dana say why they want to stay?",
    "Which teams dropped seats?",
    "Does 12% hold if they add the API add-on?",
    "What time is Thursday's call?",
  ],
  answers: [
    "The reporting dashboards. Her team uses them daily, and the other vendor has nothing like them.",
    "Mostly support: 31 of the 46 lost seats. Sales and ops are flat.",
    "Yes. The add-on is priced on its own, so the 12% applies to seats only.",
    "10:00, with Dana and her finance lead, Sam Ortiz.",
  ],
  plain: "Noted. I'll add that to Maya's next summary.",
};
