// Streaming's data: pure, with no React. Rebuilt on 10 Dec from how products show an answer while it's
// being written:
//   · Claude, ChatGPT and Codex show the reply word by word, and the Send button turns into Stop for as
//     long as it's writing. Stopping keeps what was written; Claude and ChatGPT offer Retry, and Claude
//     Continue when a reply was cut off.
//   · Codex and Claude Code let you type while the agent works: the message waits (queued) and is sent
//     when the current turn ends.
//   · Structured parts (tables, code, charts) wait until their data is complete rather than drawing
//     half a table; the page doesn't pull you down while you're reading above.
//   · The catalog's own brief: show text as it becomes available, use placeholders for structured
//     content, keep a stop action available.
//   So: words appear as they're written (a sentence at a time when the system asks for less motion);
//   Send becomes Stop; a table shows a labelled placeholder until it's whole; screen readers hear it once,
//   when it's finished; Stop keeps the words so far and says so, with Continue and Retry; a message typed
//   meanwhile waits and goes when the answer ends; and in a channel, others see it forming but get one
//   notification, when it's done.
// The company, the agent and the people are invented for the example. Everything is simulated.

export const ASK = "Summarize churn risk for Q1";

const P1 = "Q1 churn risk sits mostly in three accounts, together worth €410k a year.";
const P2 = "Northwind and Bluefin have each cut active seats by more than 30% since November, and Kestrel's champion left in January. The table ranks them by revenue at risk.";
const P3 = "Start with Northwind: its renewal comes first, and Dana Ito has asked for a pricing call. Bluefin and Kestrel can wait until February.";
export const ROWS = [
  { account: "Northwind", revenue: "€180k", signal: "Seats down 38%", renewal: "14 Feb" },
  { account: "Bluefin", revenue: "€140k", signal: "Seats down 31%", renewal: "2 Mar" },
  { account: "Kestrel", revenue: "€90k", signal: "Champion left", renewal: "21 Mar" },
];
export const TABLE_TICKS = 8; // the table forms over these ticks, shown only when whole

const words = (s: string) => s.split(" ");
/** The answer as units revealed one per tick: the words of each paragraph, and the table's ticks. */
export const UNITS: { p: 1 | 2 | 3 | "table"; w?: string }[] = [
  ...words(P1).map((w) => ({ p: 1 as const, w })),
  ...words(P2).map((w) => ({ p: 2 as const, w })),
  ...Array.from({ length: TABLE_TICKS }, () => ({ p: "table" as const })),
  ...words(P3).map((w) => ({ p: 3 as const, w })),
];
export const TOTAL = UNITS.length;
export const TABLE_START = UNITS.findIndex((u) => u.p === "table");
export const TABLE_END = TABLE_START + TABLE_TICKS;

/** What's on screen after `pos` units: each paragraph so far, and whether the table is forming or whole. */
export function shown(pos: number) {
  const para = (n: 1 | 2 | 3) => UNITS.slice(0, pos).filter((u) => u.p === n).map((u) => u.w).join(" ");
  return {
    p1: para(1), p2: para(2), p3: para(3),
    table: pos >= TABLE_END ? ("whole" as const) : pos > TABLE_START ? ("forming" as const) : ("none" as const),
    words: UNITS.slice(0, pos).filter((u) => u.w).length,
  };
}
export const WORDS = shown(TOTAL).words;

/** Where the next sentence ends, for revealing a sentence at a time (less motion). */
export function nextStop(pos: number): number {
  for (let i = pos; i < TOTAL; i++) {
    const u = UNITS[i];
    if (u.p === "table") { if (i + 1 === TABLE_END) return i + 1; continue; }
    if (/[.:]$/.test(u.w!)) return i + 1;
  }
  return TOTAL;
}

/** The message waiting while Atlas writes, and its short answer once it goes. */
export const QUEUED = "Also draft a note to Dana about the pricing call";
export const REPLY2 = "Here's a note to Dana: “Hi Dana, thanks for asking about pricing. Could we talk on Tuesday 20 Jan at 10:00? I'll bring renewal options for two and three years. Maya”";
export const REPLY2_WORDS = words(REPLY2);
export const REPLY_OTHER = words("Noted. (This preview only writes an answer for the example message.)");
export const reply2For = (text: string) => (text === QUEUED ? REPLY2_WORDS : REPLY_OTHER);

/** Shared UI: Jordan asks in #cs-leads; the answer forms in the thread and notifies once. */
export const SHARED_ASK = "@Atlas which account should we call first this week?";
export const SHARED_REPLY = words("Northwind. Its renewal is on 14 Feb, active seats are down 38% since November, and Dana Ito has asked for a pricing call. Maya owns the account.");

export type Phase = "idle" | "streaming" | "stopped" | "done";
export type World = {
  asked: boolean;
  phase: Phase; // of the turn being written now (the queued one, once it goes)
  pos: number; // units of the first answer shown
  attempt: number; // 1, or 2 after Retry
  earlier: number | null; // where the first attempt stopped, kept after Retry
  view: "now" | "earlier"; // which attempt is on screen
  draft: string; // what's typed in the box after asking
  queued: string | null; // a message waiting to be sent
  turn2: string | null; // the second message, once it has gone
  pos2: number; // words of its answer shown
  display: "live" | "finished"; // settings: show answers as they're written, or when finished
  speak: "finished" | "paragraph"; // settings: what screen readers hear
  sharedPos: number; // words of the channel answer shown
};
export const START: World = {
  asked: false, phase: "idle", pos: 0, attempt: 1, earlier: null, view: "now", draft: "", queued: null, turn2: null, pos2: 0,
  display: "live", speak: "finished", sharedPos: 0,
};
