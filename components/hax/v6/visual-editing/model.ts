// Visual Editing's data: pure, with no React. Built on 16 Dec from how tools let people change a
// generated page by hand, without another prompt:
//   · Claude's artifacts and design tools (v0's Design Mode, Lovable's Visual Edits): turn on Edit,
//     click an element on the page to select it, then change its text in place, its colour, size or
//     spacing in a small panel. The change shows at once and costs no AI round-trip.
//   · Sections are reordered by dragging, or with Move up / Move down for the keyboard.
//   · ChatGPT's canvas: a slider for size and spacing; the code (Preview / Code) follows every edit.
//   · "Ask about this element" attaches only that element to the next prompt, so the agent changes it
//     and nothing else, and keeps the person's edits.
//   · What changed is always visible: an edited mark on the element, a list of changes, Undo / Redo,
//     and Reset to the agent's version.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type SectionId = "hero" | "options" | "next";
export type TextId = "headline" | "sub" | "cta" | "optionsTitle" | "nextText";
export type ElId = TextId | SectionId;
export type Colour = "blue" | "teal" | "plum" | "ink";

export const COLOURS: { id: Colour; label: string; hex: string }[] = [
  { id: "blue", label: "Northwind blue", hex: "#1d4ed8" },
  { id: "teal", label: "Teal", hex: "#0f766e" },
  { id: "plum", label: "Plum", hex: "#7e22ce" },
  { id: "ink", label: "Ink", hex: "#111827" },
];
export const colourOf = (c: Colour) => COLOURS.find((x) => x.id === c)!;

export const SECTIONS: Record<SectionId, { label: string; cls: string }> = {
  hero: { label: "Top section", cls: "hero" },
  options: { label: "Options section", cls: "options" },
  next: { label: "Next steps section", cls: "next" },
};

/** What each text element is called, its tag in the code, where it sits, and how big it can go. */
export const TEXTS: Record<TextId, { label: string; tag: string; section: SectionId; min: number; max: number }> = {
  headline: { label: "Heading", tag: "h1", section: "hero", min: 20, max: 36 },
  sub: { label: "Sub-heading", tag: "p", section: "hero", min: 12, max: 20 },
  cta: { label: "Button", tag: "a", section: "hero", min: 12, max: 18 },
  optionsTitle: { label: "Options heading", tag: "h2", section: "options", min: 14, max: 26 },
  nextText: { label: "Next steps text", tag: "p", section: "next", min: 12, max: 20 },
};
export const IN_SECTION: Record<SectionId, TextId[]> = { hero: ["headline", "sub", "cta"], options: ["optionsTitle"], next: ["nextText"] };
export const isSection = (id: ElId): id is SectionId => id in SECTIONS;
export const labelOf = (id: ElId) => (isSection(id) ? SECTIONS[id].label : TEXTS[id].label);

/** The two option cards: part of the page, not editable in this example. */
export const OPTIONS = [
  { title: "Keep 120 seats", note: "1 year at this year's price" },
  { title: "Move to 90 seats", note: "2 years at 12% off" },
];

/** The page: its text, sizes, the button's colour, each section's spacing and their order. */
export type Doc = {
  order: SectionId[];
  text: Record<TextId, string>;
  size: Record<TextId, number>;
  colour: Colour;
  space: Record<SectionId, number>;
  /** elements whose current text Atlas wrote after an "Ask Atlas" (not the first version) */
  atlas: TextId[];
};

/** Atlas's version: the page as it was generated. */
export const ATLAS: Doc = {
  order: ["hero", "options", "next"],
  text: {
    headline: "Northwind, let's plan your next year",
    sub: "Your renewal is on 14 Feb. Here are two ways to set up 2027, and a time to talk them through.",
    cta: "Book a call with Maya",
    optionsTitle: "Two ways to renew",
    nextText: "Walk through both options with Maya on Thursday 17 Dec.",
  },
  size: { headline: 26, sub: 14, cta: 14, optionsTitle: 18, nextText: 14 },
  colour: "blue",
  space: { hero: 20, options: 16, next: 16 },
  atlas: [],
};

/** One change to Atlas's version, in words, and who made it. */
export type Change = { id: string; el: ElId; text: string; by: "you" | "atlas" };

export function changes(d: Doc): Change[] {
  const out: Change[] = [];
  (Object.keys(TEXTS) as TextId[]).forEach((t) => {
    if (d.text[t] !== ATLAS.text[t]) out.push({ id: `${t}-text`, el: t, text: `${TEXTS[t].label}: new text`, by: d.atlas.includes(t) ? "atlas" : "you" });
    if (d.size[t] !== ATLAS.size[t]) out.push({ id: `${t}-size`, el: t, text: `${TEXTS[t].label}: size ${ATLAS.size[t]} → ${d.size[t]} px`, by: "you" });
  });
  if (d.colour !== ATLAS.colour) out.push({ id: "cta-colour", el: "cta", text: `Button: colour ${colourOf(d.colour).label}`, by: "you" });
  (Object.keys(SECTIONS) as SectionId[]).forEach((s) => {
    if (d.space[s] !== ATLAS.space[s]) out.push({ id: `${s}-space`, el: s, text: `${SECTIONS[s].label}: spacing ${ATLAS.space[s]} → ${d.space[s]} px`, by: "you" });
  });
  if (d.order.join() !== ATLAS.order.join()) out.push({ id: "order", el: d.order.find((s, i) => ATLAS.order[i] !== s)!, text: `Order: ${d.order.map((s) => SECTIONS[s].label.replace(" section", "")).join(", ")}`, by: "you" });
  return out;
}
/** Elements that differ from Atlas's version (for the edited mark). */
export function editedEls(d: Doc): Set<ElId> {
  const s = new Set<ElId>(changes(d).filter((c) => c.id !== "order").map((c) => c.el));
  d.order.forEach((sec, i) => { if (ATLAS.order[i] !== sec) s.add(sec); });
  return s;
}

export const move = (d: Doc, s: SectionId, to: number): Doc => {
  const order = d.order.filter((x) => x !== s);
  order.splice(Math.max(0, Math.min(order.length, to)), 0, s);
  return { ...d, order };
};

/** The code behind the page, line by line, kept in step with every edit. */
export type Line = { text: string; el: ElId | null; key: string };
export function codeLines(d: Doc): Line[] {
  const lines: Line[] = [];
  const t = (id: TextId) => `<${TEXTS[id].tag}${id === "cta" ? ` class="button" style="background: ${colourOf(d.colour).hex}; font-size: ${d.size[id]}px"` : ` style="font-size: ${d.size[id]}px"`}>${d.text[id]}</${TEXTS[id].tag}>`;
  d.order.forEach((s) => {
    lines.push({ key: `${s}-open`, el: s, text: `<section class="${SECTIONS[s].cls}" style="padding: ${d.space[s]}px 0">` });
    IN_SECTION[s].forEach((id) => lines.push({ key: id, el: id, text: `  ${t(id)}` }));
    if (s === "options") OPTIONS.forEach((o, j) => lines.push({ key: `opt${j}`, el: null, text: `  <div class="card"><b>${o.title}</b> ${o.note}</div>` }));
    lines.push({ key: `${s}-close`, el: null, text: "</section>" });
  });
  return lines;
}
/** Lines that differ from Atlas's code (or moved). */
export function changedLines(d: Doc): Set<string> {
  const base = codeLines(ATLAS);
  const at = new Map(base.map((l, i) => [l.key, { l, i }]));
  const out = new Set<string>();
  codeLines(d).forEach((l, i) => {
    const b = at.get(l.key);
    if (!b || b.l.text !== l.text) out.add(l.key);
    else if (l.key.endsWith("-open") && b.i !== i) out.add(l.key);
  });
  return out;
}

// What Atlas writes when asked about one element: it sees only that element and changes only it.
export const ASK_SUGGESTIONS = ["Make it shorter", "Make it friendlier"];
export const REWRITE: Record<TextId, string> = {
  headline: "Plan Northwind's next year in one call",
  sub: "Renew on 14 Feb: keep all 120 seats, or save 12% over two years.",
  cta: "Pick a time with Maya",
  optionsTitle: "Pick the plan that fits",
  nextText: "Maya walks you through both on Thursday 17 Dec.",
};

// The conversation that made the page.
export const ASK = "Build a one-page renewal page for Dana at Northwind: both options, and a button to book a call with me.";
export const REPLY = "Here's the page. Turn on Edit to change anything on it directly, or select a part and ask me about just that.";
export const PAGE_NAME = "Northwind renewal page";

export type World = {
  /** Edit on: elements can be selected and changed */
  edit: boolean;
  tab: "preview" | "code";
  sel: ElId | null;
  doc: Doc;
  past: Doc[];
  future: Doc[];
  /** the element attached to the prompt box with "Ask Atlas" */
  ask: TextId | null;
  /** the exchange about one element: what was asked, about which element, and what Atlas changed */
  asked: { el: TextId | null; text: string; kept: number } | null;
  settings: { outlines: boolean; scope: "element" | "page"; tellAtlas: boolean };
  shared: { show: "maya" | "atlas" };
};

export const START: World = {
  edit: false, tab: "preview", sel: null, doc: ATLAS, past: [], future: [], ask: null, asked: null,
  settings: { outlines: true, scope: "element", tellAtlas: true },
  shared: { show: "maya" },
};

// Maya's edits, step by step (the "Edited" state), so Undo walks them back one at a time.
const E1: Doc = { ...ATLAS, text: { ...ATLAS.text, headline: "Dana, let's plan Northwind's next year" } };
const E2: Doc = { ...E1, size: { ...E1.size, headline: 30 } };
const E3: Doc = { ...E2, colour: "teal" };
const E4: Doc = move(E3, "next", 1);
export const EDITED = { doc: E4, past: [ATLAS, E1, E2, E3] };
export const ASKED_TEXT = "Make it shorter";
export const ASKED: Doc = { ...E4, text: { ...E4.text, sub: REWRITE.sub }, atlas: ["sub"] };
