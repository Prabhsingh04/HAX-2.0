// Draft Mode's data: pure, with no React. Built on 15 Dec from how Claude, ChatGPT and Codex check the
// direction of a long piece of work before producing it:
//   · Claude and ChatGPT, asked for a long document, first propose an outline ("Here's an outline. Want
//     me to write it out?"); ChatGPT's canvas can start a document from its outline.
//   · Claude's artifacts can lay out a rough wireframe of a page (grey boxes) before the polished build;
//     Codex proposes its approach (the files and steps) before it writes the code.
//   · The draft is visibly low-fidelity: headings and one-line notes with grey bars where the text will
//     go, labelled Draft. The person moves a section, cuts one, or changes the direction from a menu or
//     in a message, and sees the revised draft (Draft 2). Nothing long is written until they say so.
//   · "Write it out" then produces the full version, section for section in the order approved; Send
//     becomes Stop while it writes, and stopping keeps what was written.
//   Unlike Preview Output (a cheap render of the same final result) or Sample Response (one finished
//   item of a batch), the draft checks direction: what goes in and in what order, not how it will look.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Phase = "asking" | "draft" | "writing" | "written";
export type Tone = "standard" | "formal";

export type SectionId = "today" | "options" | "cost" | "tickets" | "background" | "next" | "summary" | "terms" | "questions";
export type Section = { title: string; note: string; words: number; body: string };

export const SECTIONS: Record<SectionId, Section> = {
  today: {
    title: "Where Northwind is today", words: 220,
    note: "120 seats, active use down 38% since March, two P1 tickets open.",
    body: "Northwind has 120 seats on the Team plan. Active use is down 38% since March, mostly in the Lisbon office, and two of the six open support tickets are P1s.",
  },
  options: {
    title: "Two ways to renew", words: 260,
    note: "120 seats for a year at today's price, or 90 seats for two years at 12% off.",
    body: "Option 1: renew all 120 seats for a year at this year's price. Option 2: move to 90 seats on a two-year term at 12% off, which matches the seats Northwind actually uses.",
  },
  cost: {
    title: "What each option costs", words: 180,
    note: "€239k against €158k a year, side by side.",
    body: "Option 1 is €239k a year. Option 2 is €158k a year, €316k over the two years: the most the 2027 pricing sheet allows without approval.",
  },
  tickets: {
    title: "Fixing the open tickets", words: 200,
    note: "Both P1s closed before 14 Feb, and a named support contact.",
    body: "Both P1 tickets will be closed before the renewal date, and Priya Shah becomes Northwind's named support contact from January.",
  },
  background: {
    title: "About Acme", words: 200,
    note: "Company history and customer logos.",
    body: "Acme has worked with mid-size logistics teams since 2014 and now supports 340 customers across Europe.",
  },
  next: {
    title: "Next steps", words: 140,
    note: "Walk through both options on Thursday; sign by 14 Feb.",
    body: "Maya will walk Dana through both options on Thursday. To keep today's price, the order form needs signing by 14 Feb.",
  },
  summary: {
    title: "Summary for Dana's CFO", words: 150,
    note: "The ask, the two options and the saving, in one paragraph.",
    body: "Northwind can renew all 120 seats at today's price, or move to 90 seats for two years at 12% off, which saves €81k a year.",
  },
  terms: {
    title: "Terms", words: 160,
    note: "Term, payment schedule and notice period.",
    body: "Both options are invoiced annually in advance on 30-day terms. Either party may give notice up to 60 days before the renewal date.",
  },
  questions: {
    title: "Dana's questions from the call", words: 180,
    note: "Adding seats mid-term, and training for the Lisbon office.",
    body: "Seats can be added at any point in the term at the same rate, and onboarding for the Lisbon office is included in both options.",
  },
};

export const DEFAULT_OUTLINE: SectionId[] = ["today", "options", "cost", "tickets", "background", "next"];
export const words = (s: SectionId[]) => s.reduce((n, id) => n + SECTIONS[id].words, 0);
export const wordsLabel = (s: SectionId[]) => `about ${words(s).toLocaleString("en-GB")} words`;

export const TITLE = "Northwind renewal proposal";
export const ASK = "Write the renewal proposal for Dana at Northwind: both options, the usage drop and next steps";
export const INTRO = "This will run to about 1,200 words, so here's an outline first. Move, cut or change anything, then I'll write it out.";
export const STEER = "Cut the company background, and add a section on Dana's questions from the call";
export const STRAIGHT = "Here's the proposal, written straight away.";

// Change direction: whole-draft moves, from the menu on the draft (ChatGPT canvas's suggested edits).
export type Direction = "lead" | "short" | "formal";
export const DIRECTIONS: { id: Direction; label: string; note: string }[] = [
  { id: "lead", label: "Lead with the two-year offer", note: "Options and cost first, then the reasons." },
  { id: "short", label: "One page for Dana's CFO", note: "Three sections: the summary, the options, the next steps." },
  { id: "formal", label: "More formal, for procurement", note: "A formal tone, and a Terms section." },
];

export type Draft = { sections: SectionId[]; tone: Tone; version: number; changes: string[]; steer: string | null };

export type World = {
  phase: Phase;
  /** this request: outline first, or write straight away (from the prompt box's menu) */
  draftNow: boolean;
  /** whether the long reply was outlined before it was written */
  drafted: boolean;
  draft: Draft;
  /** the draft before the last change, for Undo */
  prev: Draft | null;
  /** the person's message that steered the outline, kept in the conversation */
  said: string | null;
  /** sections written so far, while writing */
  written: number;
  stopped: boolean;
  settings: { draftFirst: boolean; wireframe: boolean; approach: boolean };
  shared: { approved: boolean; suggestion: string | null };
};

export const FIRST: Draft = { sections: DEFAULT_OUTLINE, tone: "standard", version: 1, changes: [], steer: null };

export const START: World = {
  phase: "asking", draftNow: true, drafted: false, draft: FIRST, prev: null, said: null, written: 0, stopped: false,
  settings: { draftFirst: true, wireframe: true, approach: true },
  shared: { approved: false, suggestion: null },
};

const q = (id: SectionId) => `“${SECTIONS[id].title}”`;

/** A new draft from the old one: the change is listed, and the version goes up. */
const next = (d: Draft, sections: SectionId[], changes: string[], p: Partial<Draft> = {}): Draft =>
  ({ ...d, sections, changes, version: d.version + 1, steer: null, ...p });

export function move(d: Draft, id: SectionId, by: -1 | 1): Draft {
  const i = d.sections.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= d.sections.length) return d;
  const s = [...d.sections];
  [s[i], s[j]] = [s[j], s[i]];
  return next(d, s, [`Moved ${q(id)} ${by < 0 ? "up" : "down"}`]);
}

export function cut(d: Draft, id: SectionId): Draft {
  return next(d, d.sections.filter((x) => x !== id), [`Cut ${q(id)}`]);
}

export function direct(d: Draft, dir: Direction): Draft {
  if (dir === "lead") {
    const first: SectionId[] = ["options", ...(d.sections.includes("cost") ? ["cost" as SectionId] : [])];
    return next(d, [...first, ...d.sections.filter((x) => !first.includes(x))], ["Led with the two-year offer: the options and their cost come first"]);
  }
  if (dir === "short") return next(d, ["summary", "options", "next"], ["Cut to one page for Dana's CFO: three sections"]);
  const s = d.sections.includes("terms") ? d.sections : [...d.sections.filter((x) => x !== "next"), "terms" as SectionId, ...(d.sections.includes("next") ? ["next" as SectionId] : [])];
  return next(d, s, ["Made the tone formal, for procurement", ...(d.sections.includes("terms") ? [] : [`Added ${q("terms")}`])], { tone: "formal" });
}

/** The person's message, read as changes to the outline (the example message cuts and adds). */
export function steer(d: Draft, text: string): Draft {
  let s = [...d.sections];
  const changes: string[] = [];
  if (s.includes("background")) { s = s.filter((x) => x !== "background"); changes.push(`Cut ${q("background")}`); }
  if (!s.includes("questions")) {
    const at = s.includes("next") ? s.indexOf("next") : s.length;
    s.splice(at, 0, "questions");
    changes.push(`Added ${q("questions")}`);
  }
  if (!changes.length) changes.push("No change to the sections; noted for the writing");
  return next(d, s, changes, { steer: text });
}

/** The chip "Draft revised": the example message applied to draft 1. */
export const REVISED: Draft = steer(FIRST, STEER);

// Shared UI: #deals, where Maya asked the team to check the direction before Atlas writes it out.
export const CHANNEL = "#deals";
export const SUGGESTION = "Put the ticket fixes before the options";
