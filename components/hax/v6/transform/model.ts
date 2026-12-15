// Transform's data: pure, with no React. Built on 16 Dec from how Claude, ChatGPT, NotebookLM and Codex
// turn something already written into another form, without touching the original:
//   · ChatGPT: "Turn into a table" on a reply; canvas's "Port to a language" for code (PHP, Python,
//     JavaScript, TypeScript…); export a canvas as a doc or slides.
//   · Claude: a long answer becomes an artifact (a document, a table, slides, a chart, a small app),
//     opened beside the chat; a reply can be read aloud.
//   · NotebookLM: an "audio overview" of a document, two voices talking it through, with a transcript.
//   · Codex: code converted to another language or framework comes back as a diff against the original.
//   So: Atlas has written the Northwind call notes. "Turn into" offers formats (Table, Slides, Email to
//   Dana, Checklist, Audio summary; TypeScript or JavaScript for a Python helper). The result opens as a
//   new tab beside the original, says "From: Call notes", and says what didn't carry over. The original
//   is never changed. The person can switch back, try another format, keep both, or discard it. A
//   conversion streams in part by part, with Stop.
// Different from Structured Output (the format is asked for up front), Multimodal Output (one answer
// in several media at once) and Expand (adds detail). The cast is invented. Everything is simulated.

export type Scene = "notes" | "code";
export type Format = "table" | "slides" | "email" | "checklist" | "audio" | "ts" | "js";
export type Icon = "table" | "slides" | "email" | "checklist" | "audio" | "code";

export type FormatInfo = {
  id: Format;
  scene: Scene;
  /** in the Turn into menu */
  label: string;
  note: string;
  icon: Icon;
  /** the tab and the result's title */
  tab: string;
  title: string;
  /** what one streamed part is called, and how long a part takes */
  part: [string, string];
  ms: number;
  /** what didn't carry over, said under the result */
  leftOut: { short: string; items: string[]; why: string };
  /** code only: what changed on the way */
  changed?: string[];
};

// The original: notes Atlas wrote after the call.
export const NOTES = {
  title: "Northwind call notes",
  meta: "Today · 30 min · Dana (Northwind), Maya Chen",
  discussed: [
    { topic: "Renewal", text: "Renews 14 Feb. Dana wants to compare 120 seats for a year with 90 seats for two." },
    { topic: "Seats", text: "120 seats, only 74 active." },
    { topic: "Price", text: "Two years only works for her at 12% off." },
    { topic: "Support", text: "Two P1 tickets still open. She wants a named contact." },
  ],
  internal: "Our limit: 12% is the most we can offer without approval.",
  next: [
    { text: "Send Dana both options", who: "Maya", by: "7 Feb" },
    { text: "Price 90 seats on a two-year term", who: "Maya", by: "7 Feb" },
    { text: "Close the 2 P1 tickets", who: "Priya", by: "10 Feb" },
    { text: "Name a support contact for Northwind", who: "Jordan", by: "" },
  ],
  asides: ["Dana's team moves offices in March.", "She liked the new dashboard beta."],
};
export const ASK_NOTES = "Write up my notes from the Northwind call with Dana";
export const INTRO_NOTES = "Here are the notes from today's call.";

export const TABLE = {
  head: ["Topic", "What was said", "Next step", "Owner"],
  rows: [
    ["Renewal", "Renews 14 Feb; wants two options", "Send both options by 7 Feb", "Maya"],
    ["Seats", "120 seats, 74 active; could go to 90", "Price 90 seats for two years", "Maya"],
    ["Price", "Two years at 12% off (our limit)", "Put it in option 2", "Maya"],
    ["Support", "2 P1 tickets open; wants a contact", "Close P1s by 10 Feb; name a contact", "Priya, Jordan"],
  ],
};

export const SLIDES = [
  { title: "Northwind renewal", points: ["Renews 14 Feb", "120 seats, 74 active"] },
  { title: "What Dana wants", points: ["Two options to compare", "A named support contact"] },
  { title: "The two options", points: ["120 seats, 1 year, today's price", "90 seats, 2 years, 12% off"] },
  { title: "Next steps", points: ["Maya: options to Dana by 7 Feb", "Priya: close 2 P1s by 10 Feb"] },
];

export const EMAIL = [
  "Subject: Your Northwind renewal: two options",
  "Hi Dana,",
  "Thanks for the call today. Here are the two options we talked about:",
  "1. 120 seats for one year, at today's price.",
  "2. 90 seats for two years, at 12% off.",
  "We'll close the two open P1 tickets by 10 Feb, and Jordan will be your named support contact.",
  "Best, Maya",
];

export const AUDIO = {
  length: 72,
  parts: ["Writing the script", "Recording Ava", "Recording Sam"],
  lines: [
    { who: "Ava", text: "Northwind renews on 14 February, and Dana wants two options to compare." },
    { who: "Sam", text: "Either 120 seats for a year at today's price, or 90 seats over two years at 12% off." },
    { who: "Ava", text: "Only 74 of the 120 seats are active, so the smaller plan may suit her." },
    { who: "Sam", text: "Two P1 tickets are still open. Priya closes them by the 10th, and Jordan becomes the named contact." },
    { who: "Ava", text: "Maya sends both options by Friday the 7th." },
  ],
};

// The code scene: a small Python helper Atlas wrote, ported as in ChatGPT's canvas and Codex.
export const ASK_CODE = "Write a helper for the yearly seat price, with 12% off two-year terms";
export const INTRO_CODE = "Here's a small Python function.";
export const PY_NAME = "seat_price.py";
export const PY = [
  "def seat_price(seats: int, years: int, list_price: float = 110.0) -> float:",
  '    """Yearly price for a renewal. Two-year terms get 12% off."""',
  "    discount = 0.12 if years >= 2 else 0.0",
  "    return round(seats * list_price * (1 - discount), 2)",
  "",
  'if __name__ == "__main__":',
  "    print(seat_price(90, 2))  # 8712.0",
];
export const TS = [
  "/** Yearly price for a renewal. Two-year terms get 12% off. */",
  "export function seatPrice(seats: number, years: number, listPrice = 110): number {",
  "  const discount = years >= 2 ? 0.12 : 0;",
  "  return Math.round(seats * listPrice * (1 - discount) * 100) / 100;",
  "}",
];
export const JS = [
  "/** Yearly price for a renewal. Two-year terms get 12% off. */",
  "export function seatPrice(seats, years, listPrice = 110) {",
  "  const discount = years >= 2 ? 0.12 : 0;",
  "  return Math.round(seats * listPrice * (1 - discount) * 100) / 100;",
  "}",
];

const MAIN_BLOCK = 'if __name__ == "__main__": print(seat_price(90, 2))';

export const FORMATS: FormatInfo[] = [
  {
    id: "table", scene: "notes", label: "Table", note: "A row per topic, with next steps and owners.", icon: "table",
    tab: "Table", title: "Northwind call: table", part: ["row", "rows"], ms: 450,
    leftOut: { short: "2 side comments left out of the table.", items: NOTES.asides, why: "They have no topic or next step, so they don't fit a row." },
  },
  {
    id: "slides", scene: "notes", label: "Slides", note: "4 slides for Thursday's team meeting.", icon: "slides",
    tab: "Slides", title: "Northwind call: slides", part: ["slide", "slides"], ms: 1800,
    leftOut: { short: "2 side comments left out. The detail behind each point is in the speaker notes.", items: [...NOTES.asides, "The full wording of each note (now in the speaker notes)"], why: "A slide keeps the main point of each note." },
  },
  {
    id: "email", scene: "notes", label: "Email to Dana", note: "The two options, ready to send. Internal notes stay out.", icon: "email",
    tab: "Email", title: "Email to Dana", part: ["line", "lines"], ms: 380,
    leftOut: { short: "Internal notes and 2 side comments left out of the email.", items: [NOTES.internal, "Only 74 of 120 seats are active.", ...NOTES.asides], why: "The email goes to Dana, so notes meant for your team stay out." },
  },
  {
    id: "checklist", scene: "notes", label: "Checklist", note: "Just the next steps, with who and by when.", icon: "checklist",
    tab: "Checklist", title: "Northwind call: next steps", part: ["item", "items"], ms: 450,
    leftOut: { short: "Only the 4 next steps carry over. The discussion and 2 side comments are left out.", items: ["What was said about the renewal, seats, price and support", ...NOTES.asides], why: "A checklist holds things to do." },
  },
  {
    id: "audio", scene: "notes", label: "Audio summary", note: "About a minute, to listen to on the way.", icon: "audio",
    tab: "Audio", title: "Northwind call: audio summary", part: ["step", "steps"], ms: 1500,
    leftOut: { short: "2 side comments left out of the audio. The transcript has every word.", items: NOTES.asides, why: "A short summary sticks to the renewal." },
  },
  {
    id: "ts", scene: "code", label: "TypeScript", note: "For the pricing service.", icon: "code",
    tab: "seatPrice.ts", title: "seatPrice.ts", part: ["line", "lines"], ms: 420,
    leftOut: { short: "1 block left out: the example run at the bottom has no TypeScript equivalent.", items: [MAIN_BLOCK], why: "It's Python's way to run a file as a script. A test would do the same job." },
    changed: ["seat_price → seatPrice, list_price → listPrice", "int and float → number", "round(x, 2) → Math.round(x * 100) / 100"],
  },
  {
    id: "js", scene: "code", label: "JavaScript", note: "Same function, without types.", icon: "code",
    tab: "seatPrice.js", title: "seatPrice.js", part: ["line", "lines"], ms: 420,
    leftOut: { short: "Types and the example run at the bottom are left out.", items: ["The type hints (int, float)", MAIN_BLOCK], why: "JavaScript has no types, and no script-only block." },
    changed: ["seat_price → seatPrice, list_price → listPrice", "round(x, 2) → Math.round(x * 100) / 100"],
  },
];
export const info = (f: Format) => FORMATS.find((x) => x.id === f)!;
export const formatsFor = (s: Scene) => FORMATS.filter((x) => x.scene === s);

/** How many parts a format streams in. */
export const stepsOf = (f: Format) =>
  ({ table: TABLE.rows.length, slides: SLIDES.length, email: EMAIL.length, checklist: NOTES.next.length, audio: AUDIO.parts.length, ts: TS.length, js: JS.length })[f];

export const sourceName = (s: Scene) => (s === "notes" ? "Call notes" : PY_NAME);
export const sourceTitle = (s: Scene) => (s === "notes" ? NOTES.title : PY_NAME);

export type World = {
  scene: Scene;
  /** the latest conversion, kept or not */
  current: Format | null;
  phase: "idle" | "converting" | "done";
  /** parts made so far */
  k: number;
  stopped: boolean;
  /** conversions kept next to the original */
  kept: Format[];
  /** the tab on show */
  view: "source" | Format;
  codeView: "diff" | "code";
  audio: { playing: boolean; at: number; transcript: boolean };
  settings: { keep: "ask" | "auto"; voices: "two" | "one"; code: "diff" | "code" };
  shared: { mine: null | "checklist" | "audio" };
};

export const START: World = {
  scene: "notes", current: null, phase: "idle", k: 0, stopped: false, kept: [], view: "source", codeView: "diff",
  audio: { playing: false, at: 0, transcript: false },
  settings: { keep: "ask", voices: "two", code: "diff" },
  shared: { mine: null },
};

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** What a typed request asks for, if it names a format. */
export function formatFromText(text: string, scene: Scene): Format | null {
  const t = text.toLowerCase();
  const hits: [RegExp, Format][] = scene === "code"
    ? [[/typescript|\bts\b/, "ts"], [/javascript|\bjs\b/, "js"]]
    : [[/table/, "table"], [/slide|deck/, "slides"], [/email|e-mail/, "email"], [/checklist|to-?do/, "checklist"], [/audio|listen|podcast/, "audio"]];
  return hits.find(([re]) => re.test(t))?.[1] ?? null;
}

// Shared UI: the table posted in #deals; Jordan can turn it into his own copy.
export const SHARED = {
  channel: "#deals",
  viewer: "Jordan Lee",
  mine: [
    { id: "checklist" as const, label: "Checklist, for me", note: "Only the steps. Yours is marked." },
    { id: "audio" as const, label: "Audio summary, for me", note: "About a minute." },
  ],
};
