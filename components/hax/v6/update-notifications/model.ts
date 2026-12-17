// Update Notifications' data: pure, with no React. Built on 17 Dec from how Claude, ChatGPT and Codex
// tell people that something changed:
//   · ChatGPT: a short banner when the default model changes ("We've upgraded the default model…"),
//     a "What's new" list and release notes, and retirement notices that name the date an older model
//     goes away (with a way to keep using it until then).
//   · Claude: "New" announcements in the app, the changelog, and a model's name under the answer.
//   · Codex: the CLI's one-line "update available" notice with the command to run, and its changelog.
// So: the notice shows the first time a change matters, at the top of the chat, never while an answer
// is being written; it says what changed, what the person can do, and can be dismissed. The first answer
// from the new model is labelled once. Changes that need action look different and stay until acted on.
// Every notice is kept, with its date, in What's new.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Model = "pro2" | "pro1";
export const MODELS: { id: Model; label: string; note: string; tag: string }[] = [
  { id: "pro2", label: "Atlas Pro 2", note: "Longer answers, reads files faster.", tag: "Default · New" },
  { id: "pro1", label: "Atlas Pro 1", note: "The previous default. Retires on 31 Jan.", tag: "Retires 31 Jan" },
];
export const modelLabel = (m: Model) => MODELS.find((x) => x.id === m)!.label;
export const RETIRES = "31 Jan";
export const SINCE = "16 Dec";

/** The minor notice: the default model changed. */
export const NOTICE = {
  title: "Atlas now uses Atlas Pro 2",
  text: "Answers may be longer, and it reads files faster.",
  changes: [
    "Answers are about 20% longer. Say “shorter” any time.",
    "Reads long files about twice as fast, up to 500 pages.",
    "Same price and the same limits.",
    `Atlas Pro 1 stays in the model menu until ${RETIRES}, then it's retired.`,
  ],
  keep: `Keep Atlas Pro 1 until ${RETIRES}`,
  kept: `Using Atlas Pro 1 until ${RETIRES}. Atlas Pro 2 is in the model menu.`,
};

/** The urgent notice: a feature is being removed, and Maya has notes in it. */
export const URGENT = {
  title: `Atlas Notes closes on ${RETIRES}`,
  text: "Your 14 notes will be deleted then, unless you move them. Moving them to Projects keeps everything.",
  move: "Move 14 notes to Projects",
  later: "Remind me tomorrow",
  slim: `Action needed: Atlas Notes closes on ${RETIRES}. 14 notes to move.`,
  done: "Moved 14 notes to Projects. Nothing else to do.",
  emailed: `Also emailed to you on ${SINCE}.`,
};

/** Every notice, kept with its date (What's new, in the header and in Settings). */
export type Kind = "model" | "action" | "feature" | "cli";
export const KIND: Record<Kind, string> = { model: "Model", action: "Action needed", feature: "Feature", cli: "CLI" };
export const ENTRIES: { id: string; date: string; kind: Kind; title: string; text: string }[] = [
  { id: "pro2", date: SINCE, kind: "model", title: NOTICE.title, text: `${NOTICE.text} Atlas Pro 1 is available until ${RETIRES}.` },
  { id: "notes", date: SINCE, kind: "action", title: URGENT.title, text: "Move your notes to Projects before then." },
  { id: "search", date: "9 Dec", kind: "feature", title: "Search across Projects", text: "Find a file or chat in any project from one search." },
  { id: "cli", date: "2 Dec", kind: "cli", title: "Atlas CLI 2.4 is available", text: "Run atlas update to install it." },
];

// The chat: Maya's first message after the change, and Atlas Pro 2's answer.
export const ASK = "Summarise the Northwind call notes for Dana's renewal";
export const FILE = "northwind-call-notes.pdf · 42 pages";
export const ANSWER = [
  "Dana wants to renew, but at fewer seats. From the 42 pages of notes:",
  "Active seats are down 38% since March.",
  "Two of the six open tickets are P1s, and she wants them fixed before signing.",
  "She asked for a two-year price by 14 Feb.",
  "I'd offer 90 seats on a two-year term at 12% off.",
];
export const FOLLOW = "Here's a shorter version: Northwind will likely renew at 90 seats. Fix the two P1 tickets first, and send Dana a two-year price by 14 Feb.";

// Shared UI: one summary post in the team channel, from the workspace's admin decision.
export const POST = {
  channel: "#sales-team",
  title: `Atlas updates · ${SINCE}`,
  model: `Atlas now uses Atlas Pro 2 for everyone here. Answers may be longer, and it reads files faster. You can keep Atlas Pro 1 until ${RETIRES}.`,
  action: `Atlas Notes closes on ${RETIRES}. 3 people in this channel still have notes there.`,
  by: "Set by Priya Shah, workspace admin",
  seen: 5,
  members: 8,
};

export type Notice = "held" | "shown" | "dismissed";
export type Urgent = "none" | "shown" | "later" | "moved" | "cleared";

export type World = {
  /** the minor notice about the model change */
  notice: Notice;
  /** What changed is open on the notice */
  open: boolean;
  model: Model;
  /** Atlas is still writing the answer: the notice waits */
  streaming: boolean;
  /** lines of the answer written so far */
  lines: number;
  /** Maya's follow-up, if sent (its answer isn't labelled) */
  followed: string | null;
  urgent: Urgent;
  /** What's new has been opened since the last notice */
  seen: boolean;
  settings: { chatNotices: boolean; labelAnswers: boolean; digest: boolean };
  shared: { seen: boolean };
};

export const START: World = {
  notice: "shown", open: false, model: "pro2", streaming: false, lines: ANSWER.length, followed: null, urgent: "none", seen: false,
  settings: { chatNotices: true, labelAnswers: true, digest: true },
  shared: { seen: false },
};
