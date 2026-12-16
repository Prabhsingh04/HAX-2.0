// Restyle's data: pure, with no React. Built on 16 Dec from how the tools change the tone of something
// that's already written, without changing what it says or the order it says it in:
//   · ChatGPT's canvas: "Adjust the length" and "Reading level" (a slider from Kindergarten to
//     Graduate school), applied to the whole piece in place, with Undo.
//   · Claude: response styles (Formal, Concise, Explanatory) and asking "make this warmer" or "more
//     direct" about a draft; the new version keeps the same sections.
//   · Gmail's "Help me write": Polish, Formalise, Elaborate, Shorten under the draft, with Replace or
//     Recreate.
//   So: a tone menu and a reading-level control on the text itself; the new version keeps every
//   paragraph in place so each one can be compared with the one it replaces; numbers, dates, names and
//   commitments are kept word for word and listed; Accept, Undo, or try another tone; and a warning
//   when a tone would make a commitment sound softer than it is.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Tone = "formal" | "warmer" | "direct" | "simpler";
export type Level = "primary" | "middle" | "high" | "college" | "graduate";
/** a restyled version: one of the tones, or a reading level ("simpler" is the level one step down) */
export type Version = "formal" | "warmer" | "direct" | "primary" | "middle" | "high" | "graduate";

export const TONES: { id: Tone; label: string; note: string }[] = [
  { id: "warmer", label: "Warmer", note: "Friendlier, same facts and the same asks." },
  { id: "formal", label: "More formal", note: "For a customer or a contract thread." },
  { id: "direct", label: "More direct", note: "Shorter sentences, the ask up front." },
  { id: "simpler", label: "Simpler words", note: "One reading level down, to High school." },
];

export const LEVELS: { id: Level; label: string; short: string }[] = [
  { id: "primary", label: "Primary school", short: "Primary" },
  { id: "middle", label: "Middle school", short: "Middle" },
  { id: "high", label: "High school", short: "High" },
  { id: "college", label: "College", short: "College" },
  { id: "graduate", label: "Graduate school", short: "Graduate" },
];
/** the level Maya's note reads at */
export const ORIGINAL_LEVEL: Level = "college";

export const toneOf = (v: Version): Tone | null => (v === "formal" || v === "warmer" || v === "direct" ? v : v === "high" ? "simpler" : null);
export const levelOf = (v: Version | null): Level => (v === "primary" || v === "middle" || v === "high" || v === "graduate" ? v : ORIGINAL_LEVEL);
export const levelLabel = (l: Level) => LEVELS.find((x) => x.id === l)!.label;
export const versionLabel = (v: Version) =>
  v === "formal" ? "More formal" : v === "warmer" ? "Warmer" : v === "direct" ? "More direct" : v === "high" ? "Simpler words" : `Reading level: ${levelLabel(v)}`;

// The note: Maya's own, blunt, to Dana's team in the shared channel.
export const CHANNEL = "#acme-northwind";
export const ASK = "Here's my note to Dana's team about the price rise. It reads too blunt. Can you soften it without changing what it says?";
export const INTRO = "Pick a tone or a reading level. I'll keep your three paragraphs in the same order, and I won't change a number, date, name or promise.";

/** the facts that must come through word for word, in the order they're listed */
export const FACTS = ["Dana", "14 Feb", "12%", "120 seats", "90 seats", "two-year term", "Friday 7 Feb", "Wednesday"] as const;
/** the commitments: what Maya has promised, or what the deal says */
export const COMMITMENTS = [
  { p: 1, text: "the 12% applies to all 120 seats", label: "the 12% applies to all 120 seats" },
  { p: 2, text: "send the contract by Friday 7 Feb", label: "I'll send the contract by Friday 7 Feb" },
];

export const ORIGINAL = [
  "Dana, heads up: prices go up 12% on 14 Feb. That's the new list price and it won't be negotiated.",
  "To keep today's price you have to sign for 90 seats on a two-year term before 14 Feb. Otherwise the 12% applies to all 120 seats.",
  "I'll send the contract by Friday 7 Feb. I need your answer by Wednesday.",
];

const TEXT: Record<Version, string[]> = {
  formal: [
    "Dear Dana and team, please note that our prices will increase by 12% on 14 Feb. This is our new list price and is not open to negotiation.",
    "To retain your current price, you would need to sign for 90 seats on a two-year term before 14 Feb. Otherwise, the 12% applies to all 120 seats.",
    "I will send the contract by Friday 7 Feb. I would be grateful for your decision by Wednesday.",
  ],
  warmer: [
    "Hi Dana and team, I wanted you to hear this from me first: our prices go up 12% on 14 Feb. It's the new list price, so it isn't something I can negotiate, and I'm sorry it isn't better news.",
    "The good news is you can keep today's price by signing for 90 seats on a two-year term before 14 Feb. Otherwise, the 12% applies to all 120 seats.",
    "I'll send the contract by Friday 7 Feb. Could you let me know by Wednesday which way you'd like to go? Thank you!",
  ],
  direct: [
    "Dana: prices rise 12% on 14 Feb. The new list price isn't negotiable.",
    "To keep today's price, sign for 90 seats on a two-year term before 14 Feb. If not, the 12% applies to all 120 seats.",
    "I'll send the contract by Friday 7 Feb. I need your answer by Wednesday.",
  ],
  graduate: [
    "Dana, please be advised that, effective 14 Feb, our list pricing increases by 12%; this revision is final and not subject to negotiation.",
    "Retaining current pricing requires a commitment of 90 seats on a two-year term, signed before 14 Feb; absent that, the 12% applies to all 120 seats.",
    "I'll send the contract by Friday 7 Feb, and I'd ask for your decision by Wednesday.",
  ],
  high: [
    "Dana, our prices go up 12% on 14 Feb. This is the new price, and we can't change it.",
    "You can keep today's price if you sign for 90 seats on a two-year term before 14 Feb. If you don't, the 12% applies to all 120 seats.",
    "I'll send the contract by Friday 7 Feb. Please tell me your choice by Wednesday.",
  ],
  middle: [
    "Dana, our prices will go up 12% on 14 Feb. This price is set. We can't change it.",
    "Want to keep today's price? Sign for 90 seats on a two-year term before 14 Feb. If not, the 12% applies to all 120 seats.",
    "I'll send the contract by Friday 7 Feb. Please tell me what you pick by Wednesday.",
  ],
  primary: [
    "Dana, our prices go up on 14 Feb. They go up by 12%. We can't change that.",
    "You can still pay the old price. Take 90 seats on a two-year term. Sign before 14 Feb. If not, the 12% applies to all 120 seats.",
    "I'll send the contract by Friday 7 Feb. Tell me what you pick by Wednesday.",
  ],
};

/** Warmer wording pulls against one commitment: the softer line it would have used. */
export const SOFTEN = {
  version: "warmer" as Version,
  p: 1,
  firm: "the 12% applies to all 120 seats",
  soft: "the 12% would likely apply to all 120 seats",
  softText: "The good news is you can keep today's price by signing for 90 seats on a two-year term before 14 Feb. Otherwise, the 12% would likely apply to all 120 seats.",
  why: "Dana's team could read it as open to change.",
};

export const textOf = (v: Version | null, soft = false): string[] =>
  !v ? ORIGINAL : v === SOFTEN.version && soft ? TEXT[v].map((t, i) => (i === SOFTEN.p ? SOFTEN.softText : t)) : TEXT[v];

/** the facts found word for word in both the original and the version (all of them, as written above) */
export const keptFacts = (v: Version, soft = false) => {
  const all = ORIGINAL.join(" ");
  const next = textOf(v, soft).join(" ");
  return FACTS.filter((f) => all.includes(f) && next.includes(f));
};
/** the commitments kept word for word (the softer line breaks one) */
export const keptCommitments = (v: Version, soft = false) => {
  const next = textOf(v, soft).join(" ");
  return COMMITMENTS.filter((c) => next.includes(c.text));
};
export const softens = (v: Version | null) => v === SOFTEN.version;

export type Accepted = { v: Version; soft: boolean };

export type World = {
  /** the new version shown next to what's there now, not yet accepted */
  pending: Version | null;
  /** warmer only: the softer line was chosen over the firm one */
  soft: boolean;
  /** the version in the note now (null = Maya's original) */
  accepted: Accepted | null;
  /** what to go back to on Undo after an accept */
  history: (Accepted | null)[];
  /** every version looked at, in order */
  tried: Version[];
  settings: { compare: boolean; onSoften: "keep" | "soften"; label: boolean };
  /** posted to the channel, and which version went out (null = the original) */
  shared: { posted: boolean; as: Accepted | null };
};

export const START: World = {
  pending: null, soft: false, accepted: null, history: [], tried: [],
  settings: { compare: true, onSoften: "keep", label: false },
  shared: { posted: false, as: null },
};

/** typed in the prompt box: "make it warmer", "more formal", "simpler", "shorter" */
export const toneFromText = (s: string): Tone | null => {
  const t = s.toLowerCase();
  if (/warm|friendl|kind|soft/.test(t)) return "warmer";
  if (/formal|polish|professional/.test(t)) return "formal";
  if (/direct|short|blunt|concise/.test(t)) return "direct";
  if (/simple|plain|easier|easy/.test(t)) return "simpler";
  return null;
};

// Shared UI: the channel Dana's team reads, and Dana's reply once it's posted.
export const SHARED = {
  people: "9 people · Acme and Northwind",
  time: "10:42",
  reply: "Thanks Maya, that's clear. We'll take 90 seats on the two-year term and sign before 14 Feb.",
};
