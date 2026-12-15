// Expand's data: pure, with no React. Built on 16 Dec from how Claude, ChatGPT and Codex make an
// existing draft longer, rather than writing a new one:
//   · ChatGPT's canvas: "Adjust the length" steps a whole draft longer (or shorter), and its
//     suggestions include adding detail; the new text appears in the draft, with Undo.
//   · Claude and ChatGPT in chat: "expand on point 2", "say more about this", "add an example".
//   · Codex and IDE agents: a stub or TODO is filled out into a full function, shown as added lines.
//   So the person grows the whole draft by a step or one part of it, the added text is marked as
//   new while the original wording stays, each added fact says where it came from (or is marked to
//   check), and nothing is made up: with no source, Atlas asks or says so.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Sec = 0 | 1 | 2;
export const SECS: { id: Sec; label: string; text: string }[] = [
  { id: 0, label: "Renewal", text: "Northwind's contract ends on 14 Feb: 120 seats on the Team plan, €174k a year." },
  { id: 1, label: "Risk", text: "Active seats are down 38% since March, and two P1 tickets are open." },
  { id: 2, label: "Offer", text: "Offer 90 seats on a two-year term at 12% off." },
];

export const ASK = "Write Jordan a short brief on the Northwind renewal, three points";
export const INTRO = "Here's a short brief for Jordan.";
export const TITLE = "Northwind renewal brief";

/** Where an added sentence came from: a source, or Atlas's own working that needs a check. */
export type From = { kind: "source"; label: string } | { kind: "check"; label: string; why: string } | { kind: "you"; label: string };

export type Key = `${Sec}.d1` | `${Sec}.d2` | `${Sec}.ex` | `${Sec}.you`;

/** What Atlas can add to each point: two steps of detail, and an example where it has one. */
export const ADDS: Record<Exclude<Key, `${Sec}.you`>, { text: string; from: From } | null> = {
  "0.d1": { text: "Dana asked on the 9 Dec call for an option with fewer seats.", from: { kind: "source", label: "Call notes · 9 Dec" } },
  "0.d2": { text: "If nothing is signed by then, it renews at list price for all 120 seats.", from: { kind: "source", label: "Northwind contract · §4" } },
  "0.ex": { text: "For example, 74 of the 120 seats were active in November.", from: { kind: "source", label: "Salesforce · usage" } },
  "1.d1": { text: "Most of the drop is the support team, which moved to another tool in May.", from: { kind: "source", label: "Salesforce · account notes" } },
  "1.d2": { text: "Both P1s are about single sign-on for their EU office.", from: { kind: "source", label: "Salesforce · tickets" } },
  "1.ex": { text: "For example, ticket #4471 has kept 18 EU users from signing in since 2 Dec.", from: { kind: "source", label: "Salesforce · #4471" } },
  "2.d1": { text: "12% is the most the 2027 pricing sheet allows without approval, so €158k a year.", from: { kind: "source", label: "pricing-2027.xlsx" } },
  "2.d2": { text: "That saves Northwind about €16k a year against today's price.", from: { kind: "check", label: "Worked out · check it", why: "Atlas worked this out: €174k minus €158k. Check it before sending." } },
  // no customer example for this offer anywhere Atlas can read: it asks instead of making one up
  "2.ex": null,
};
export const NO_SOURCE = {
  sec: 2 as Sec,
  question: "I couldn't find a customer who took this offer in Salesforce or Drive, so I haven't written an example. Do you have one I can use?",
  skipped: "No customer example for the offer: I couldn't find one in Salesforce or Drive, so I left it out.",
  prefill: "Example for the offer: ",
};
export const FROM_YOU: From = { kind: "you", label: "From you" };

/** The order added sentences sit in, under their point. */
export const ORDER = ["d1", "d2", "ex", "you"] as const;

export type Level = 0 | 1 | 2;
export const LEVELS: { id: Level; label: string; note: string }[] = [
  { id: 0, label: "As written", note: "Three short points" },
  { id: 1, label: "Longer", note: "A sentence of detail on each point" },
  { id: 2, label: "Longest", note: "Two sentences of detail on each point" },
];

/** One added sentence: kept ones are part of the brief; the rest are new, to keep or undo. */
export type Added = { key: Key; kept: boolean; text?: string };

export type World = {
  added: Added[];
  /** Atlas is writing these, one word at a time (Stop keeps what's finished) */
  writing: { label: string; keys: Key[]; words: number; then: Sec | null } | null;
  /** what the last thing said, for the line under the brief */
  note: "stopped" | "kept" | "undone" | "nothing" | null;
  /** the point Atlas has no example source for, while it asks (or says it left it out) */
  noSource: Sec | null;
  /** what the person last typed in the prompt box, shown as their message under the brief */
  asked: string | null;
  /** a short answer under the brief, when a message wasn't an expand request Atlas understood */
  reply: string | null;
  settings: { mark: boolean; noSource: "ask" | "skip" };
  shared: { more: boolean; sent: boolean };
};

export const START: World = {
  added: [], writing: null, note: null, noSource: null, asked: null, reply: null,
  settings: { mark: true, noSource: "ask" },
  shared: { more: false, sent: false },
};

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
export const secOf = (k: Key) => Number(k[0]) as Sec;
export const textOf = (a: Added) => (a.key.endsWith(".you") ? a.text ?? "" : ADDS[a.key as keyof typeof ADDS]?.text ?? "");
export const fromOf = (a: Added): From => (a.key.endsWith(".you") ? FROM_YOU : ADDS[a.key as keyof typeof ADDS]!.from);

/** The brief's word count: the three points, their labels, and the sentences counted in. */
export function count(added: Added[], only?: (a: Added) => boolean) {
  const base = SECS.reduce((n, s) => n + words(`${s.label}: ${s.text}`), 0);
  return base + added.filter(only ?? (() => true)).reduce((n, a) => n + words(textOf(a)), 0);
}

/** The length step the brief has reached: Longer once every point has its first detail, and so on. */
export function levelOf(added: Added[]): Level {
  const has = (k: string) => added.some((a) => a.key === k);
  if (SECS.every((s) => has(`${s.id}.d2`))) return 2;
  if (SECS.every((s) => has(`${s.id}.d1`))) return 1;
  return 0;
}

/** What one step does to the whole brief: the next detail for every point that has one left. */
export function keysForLevel(added: Added[], to: Level): Key[] {
  const has = (k: string) => added.some((a) => a.key === k);
  const out: Key[] = [];
  for (const s of SECS) {
    if (to >= 1 && !has(`${s.id}.d1`)) out.push(`${s.id}.d1`);
    if (to >= 2 && !has(`${s.id}.d2`)) out.push(`${s.id}.d2`);
  }
  return out;
}

/** Say more on one point: its next detail, or nothing if Atlas has no more with a source. */
export function moreFor(added: Added[], s: Sec): Key | null {
  const has = (k: string) => added.some((a) => a.key === k);
  if (!has(`${s}.d1`)) return `${s}.d1`;
  if (!has(`${s}.d2`)) return `${s}.d2`;
  return null;
}

export const LABEL = ["Renewal", "Risk", "Offer"] as const;
export const textOfKey = (k: Key) => ADDS[k as keyof typeof ADDS]?.text ?? "";

/** Reading a typed request: which point, and more detail or an example. */
export function readAsk(text: string): { kind: "more" | "example" | "longer"; sec: Sec | null } | null {
  const q = text.toLowerCase();
  const n = /(?:point|#)\s*([123])\b/.exec(q)?.[1] ?? /\b(one|two|three|first|second|third)\b/.exec(q)?.[1];
  const byNum: Record<string, Sec> = { "1": 0, "2": 1, "3": 2, one: 0, two: 1, three: 2, first: 0, second: 1, third: 2 };
  const sec: Sec | null = n ? byNum[n] : /renew|contract/.test(q) ? 0 : /risk|seat|ticket|drop/.test(q) ? 1 : /offer|discount|price/.test(q) ? 2 : null;
  if (/example/.test(q)) return { kind: "example", sec };
  if (/longer|whole|all of it|everything|more detail/.test(q) && sec === null) return { kind: "longer", sec: null };
  if (/more|expand|detail|elaborate|explain|why/.test(q)) return sec === null ? { kind: "longer", sec: null } : { kind: "more", sec };
  return null;
}

// Shared UI: #deals, where Maya posted the short brief; Jordan asks for more on one point, for himself.
export const SHARED = {
  channel: "#deals",
  post: "Northwind brief before Thursday. Shout if anything's unclear.",
  sec: 1 as Sec,
};
