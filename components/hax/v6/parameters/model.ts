// Parameters' data: pure, with no React. Rebuilt on 10 Dec from how products expose generation settings:
//   · ChatGPT's personalization pairs a base style with plain characteristics (warmth, enthusiasm, headers
//     and lists) instead of temperature or top-p; Claude offers response styles and an Effort menu; Codex
//     shows reasoning effort as Low / Medium / High.
//   · The catalog's own brief: plain-language controls for creativity, length and detail, explaining how
//     each setting changes the result.
//   So: Length, Detail and Creativity in words, each saying what it does; a change says what the rewrite will
//   be before it runs (about how many words, what it adds or drops); settings that pull against each other
//   are named, with what the agent will do about it; each draft is labelled with the settings that made it,
//   and earlier drafts stay; and a shared draft carries its settings so others can reuse them.
// The product, the agent and the people are invented for the example. Everything is simulated.

export type Length = "short" | "medium" | "long";
export type Detail = "overview" | "some" | "every";
export type Creativity = "facts" | "balanced" | "inventive";
export type Params = { length: Length; detail: Detail; creativity: Creativity };

export const LENGTH: { id: Length; label: string; does: string }[] = [
  { id: "short", label: "Short", does: "One sentence." },
  { id: "medium", label: "Medium", does: "A short paragraph." },
  { id: "long", label: "Long", does: "A full paragraph, with a closing line." },
];
export const DETAIL: { id: Detail; label: string; does: string }[] = [
  { id: "overview", label: "Overview", does: "What it is and why it matters." },
  { id: "some", label: "Some specifics", does: "Adds the main features." },
  { id: "every", label: "Every spec", does: "Adds sizes, limits and warranty." },
];
export const CREATIVITY: { id: Creativity; label: string; does: string }[] = [
  { id: "facts", label: "Stick to the facts", does: "Plain, from the product sheet." },
  { id: "balanced", label: "Balanced", does: "Some warmth in the wording." },
  { id: "inventive", label: "More inventive", does: "Livelier wording. Facts still come only from the sheet." },
];
export const labelOf = (p: Params) =>
  `${LENGTH.find((x) => x.id === p.length)!.label} · ${DETAIL.find((x) => x.id === p.detail)!.label} · ${CREATIVITY.find((x) => x.id === p.creativity)!.label}`;

export const ASK = "Write a product description for the Aero standing desk";
const OPEN: Record<Creativity, string> = {
  facts: "The Aero standing desk moves between sitting and standing height at the press of a button.",
  balanced: "Meet the Aero standing desk: sit or stand at the press of a button.",
  inventive: "Sit, stand, keep going: the Aero standing desk changes height at the press of a button.",
};
const SOME = "Two quiet motors lift up to 120 kg, and it remembers four heights.";
const SPECS = ["Height 62–127 cm", "Top 160 × 80 cm", "5-year warranty on frame and motors"];
const CLOSE: Record<Creativity, string> = {
  facts: "It ships flat and takes about 20 minutes to put together.",
  balanced: "It ships flat and goes together in about 20 minutes.",
  inventive: "It ships flat, goes together in about 20 minutes, and fits most home offices.",
};

/** The draft for a set of parameters: sentences, plus specs as a list when Short meets Every spec. */
export function draft(p: Params): { text: string; specs: string[] } {
  const s = [OPEN[p.creativity]];
  if (p.length !== "short" && p.detail !== "overview") s.push(SOME);
  if (p.length !== "short" && p.detail === "every") s.push("It rises from 62 to 127 cm, has a 160 × 80 cm top, and carries a 5-year warranty on the frame and motors.");
  if (p.length === "long") s.push(CLOSE[p.creativity]);
  return { text: s.join(" "), specs: p.length === "short" && p.detail === "every" ? SPECS : [] };
}
export const words = (p: Params) => { const d = draft(p); return (d.text + " " + d.specs.join(" ")).trim().split(/\s+/).length; };

/** Settings that pull against each other, and what the agent will do about it. */
export const tension = (p: Params) =>
  p.length === "short" && p.detail === "every" ? "Short and Every spec pull against each other, so the specs go in a list under one sentence." :
  p.length === "short" && p.detail === "some" ? "Short leaves no room for the features. Choose Medium to include them." : null;

/** What a rewrite would change, in words. */
export function change(from: Params, to: Params): string {
  const a = words(from), b = words(to);
  const bits: string[] = [b === a ? "about the same length" : `about ${b} words (now ${a})`];
  const has = (p: Params) => ({ some: p.length !== "short" && p.detail !== "overview", specs: p.detail === "every", close: p.length === "long" });
  const f = has(from), t = has(to);
  if (!f.some && t.some) bits.push("adds the motors and saved heights");
  if (f.some && !t.some) bits.push("drops the features");
  if (!f.specs && t.specs) bits.push("adds sizes and warranty");
  if (f.specs && !t.specs) bits.push("drops sizes and warranty");
  if (!f.close && t.close) bits.push("adds a closing line");
  if (f.close && !t.close) bits.push("drops the closing line");
  if (from.creativity !== to.creativity) bits.push(`wording: ${CREATIVITY.find((x) => x.id === to.creativity)!.label.toLowerCase()}`);
  return bits.join(", ");
}

export type World = {
  next: Params; // the controls
  versions: Params[]; // drafts made, oldest first
  shown: number; // which version is shown
  def: Params; // settings: start with
  remember: boolean;
  shared: "shown" | "used";
  panel: boolean; // the settings panel is open
};
export const DEFAULT: Params = { length: "medium", detail: "some", creativity: "balanced" };
export const START: World = { next: DEFAULT, versions: [], shown: 0, def: DEFAULT, remember: false, shared: "shown", panel: false };
