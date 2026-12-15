// Preview Output's data: pure, with no React. Built on 14 Dec from how Claude, ChatGPT and Codex show a
// cheap, fast render of the same output before the expensive full one:
//   · ChatGPT and Sora: a quick low-res draft (or a row of thumbnails, a storyboard) comes first; the
//     person picks one, changes it by message or from a menu (shape, style, light), and only then starts
//     the full render, whose button says how long it takes and what it costs.
//   · Claude: a quick preview of an artifact before the full build.
//   · Codex: the diff is shown before it's applied.
//   The preview is always labelled as a preview, and the full result keeps what the preview showed:
//   the same composition, light and framing, at full detail.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Stage = "ask" | "previews" | "generating" | "done";
export type Mode = "preview" | "full";
export type Light = "dusk" | "golden" | "night";
export type Ratio = "16:9" | "1:1" | "9:16";

export const ASK = "A cover image for the Northwind renewal deck: a lighthouse over a calm harbour, in navy and amber";
export const INTRO = (n: number) => n === 1
  ? "Here's a quick low-res preview to check the idea. Change it, or generate it in full."
  : `Here are ${n} quick low-res previews to check the idea. Pick one, change it, then generate it in full.`;

export const MODES: { id: Mode; label: string; note: string }[] = [
  { id: "preview", label: "Preview first", note: "Low-res drafts in about 5 s · 1 credit" },
  { id: "full", label: "Full right away", note: "1 full image in about 40 s · 8 credits" },
];
export const modeLabel = (m: Mode) => MODES.find((x) => x.id === m)!.label;

export const LIGHTS: { id: Light; label: string; note: string }[] = [
  { id: "dusk", label: "Dusk", note: "Navy sky, amber at the horizon" },
  { id: "golden", label: "Golden hour", note: "Warmer, brighter, softer shadows" },
  { id: "night", label: "Night", note: "Dark sky, the beam lit" },
];
export const RATIOS: { id: Ratio; label: string; note: string; full: string; w: number; h: number }[] = [
  { id: "16:9", label: "Wide 16:9", note: "For the deck's cover slide", full: "1920×1080", w: 320, h: 180 },
  { id: "1:1", label: "Square 1:1", note: "For a social post", full: "1536×1536", w: 240, h: 240 },
  { id: "9:16", label: "Tall 9:16", note: "For a phone story", full: "1080×1920", w: 180, h: 320 },
];
export const ratioOf = (r: Ratio) => RATIOS.find((x) => x.id === r)!;
export const lightLabel = (l: Light) => LIGHTS.find((x) => x.id === l)!.label;

/** What one preview costs and what the full render costs: said on the buttons that start them. */
export const COST = { preview: { credits: 1, seconds: 4 }, full: { credits: 8, seconds: 40 } };
export const BALANCE = 120;

/** The four compositions a preview round draws; the full image keeps the one picked. */
export const DRAFTS = [
  { id: 0, label: "Lighthouse on the right cliff, a boat in the harbour" },
  { id: 1, label: "Lighthouse on the left, low sun over open water" },
  { id: 2, label: "Lighthouse far off, rocks in front" },
  { id: 3, label: "Lighthouse close up, gulls overhead" },
];
export const draftName = (i: number) => `Preview ${i + 1}`;

export type World = {
  stage: Stage;
  /** this message: preview first, or the full image right away */
  mode: Mode;
  /** the preview picked to render in full */
  picked: number;
  light: Light;
  ratio: Ratio;
  /** 1 = the first round of previews; each change makes a new round */
  revision: number;
  /** the last change, in words, and whether it came by message or from the menu */
  change: { text: string; by: "message" | "menu"; said?: string } | null;
  /** the full render, 0–100 */
  progress: number;
  /** went straight to the full image, without a preview */
  skipped: boolean;
  /** the full render was stopped partway (not charged) */
  stopped: number | null;
  compare: boolean;
  downloaded: boolean;
  credits: number;
  settings: { when: "costly" | "always" | "never"; drafts: 1 | 4 };
  shared: { approved: boolean; change: string | null };
};

export const START: World = {
  stage: "ask", mode: "preview", picked: 0, light: "dusk", ratio: "16:9", revision: 1, change: null,
  progress: 0, skipped: false, stopped: null, compare: false, downloaded: false, credits: 0,
  settings: { when: "costly", drafts: 4 },
  shared: { approved: false, change: null },
};

/** A change typed in the prompt box, read for shape and light (the rest is kept as said). */
export function readChange(text: string): { light?: Light; ratio?: Ratio } {
  const t = text.toLowerCase();
  const out: { light?: Light; ratio?: Ratio } = {};
  if (/warm|gold|sunset|brighter/.test(t)) out.light = "golden";
  else if (/night|dark|moon/.test(t)) out.light = "night";
  else if (/dusk|evening/.test(t)) out.light = "dusk";
  if (/square|1:1|instagram|social/.test(t)) out.ratio = "1:1";
  else if (/tall|portrait|vertical|9:16|story|phone/.test(t)) out.ratio = "9:16";
  else if (/wide|landscape|16:9|slide/.test(t)) out.ratio = "16:9";
  return out;
}
/** A change in words, for Atlas's reply: "Square 1:1 shape and Golden hour light". */
export function changeText(c: { light?: Light; ratio?: Ratio }): string {
  const parts: string[] = [];
  if (c.ratio) parts.push(`${RATIOS.find((x) => x.id === c.ratio)!.label} shape`);
  if (c.light) parts.push(`${LIGHTS.find((x) => x.id === c.light)!.label} light`);
  return parts.join(" and ");
}
export const SUGGESTED_CHANGE = "Warmer light, like golden hour";

// Shared UI: #brand, where Maya posted the preview for the team to approve before the full render.
export const SHARED = {
  channel: "#brand",
  people: "5 people · you're Jordan Lee",
  changes: ["Warmer light", "Square, for the social post", "Lighthouse on the left"],
};
