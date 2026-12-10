// Preset Styles' data: pure, with no React. Rebuilt on 10 Dec from how products offer reusable visual
// styles for what they generate:
//   · ChatGPT's Images page opens on Templates: a grid of pictures (Poster, Interior design, Logo,
//     Illustration, Headshot, Icon, Product photo, Merch, Infographic, Flyer), each showing its look.
//   · Claude's + menu has Design system: pick a saved one, manage them, or make a new one, and what Claude
//     builds follows it.
//   · The catalog's own brief: a swatch for each preset, a reference image as the most expressive option,
//     and a style locked per project.
//   So: each style shows what it looks like before anything is made; a reference image gives its style
//   only, and says what it took and what it left (people, logos); every result says which style made it;
//   another style makes a new version and keeps the first; and a project can lock a style, saying who did.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type StyleId = "brand" | "flat" | "photo" | "sketch" | "ref";
export type Style = { id: StyleId; name: string; what: string; note: string };
export const STYLES: Style[] = [
  { id: "brand", name: "Brand", what: "Our blue and orange, rounded shapes", note: "Workspace style, set by Priya Shah" },
  { id: "flat", name: "Flat illustration", what: "Bold shapes, no shading", note: "Built in" },
  { id: "photo", name: "Photo", what: "Realistic, soft light", note: "Built in" },
  { id: "sketch", name: "Hand-drawn", what: "Pencil lines on paper", note: "Built in" },
];
export const REF: Style = { id: "ref", name: "From your image", what: "Muted greens, paper grain, wide margins", note: "From cafe-poster.jpg" };
export const styleOf = (id: StyleId) => (id === "ref" ? REF : STYLES.find((s) => s.id === id)!);
export const REF_TOOK = ["muted greens and cream", "paper grain", "wide margins"];
export const REF_LEFT = ["the two people in it", "the café's logo"];

export const ASK = "Make a banner for the Starter launch";

export type World = {
  style: StyleId; // picked for the next image
  asked: boolean;
  versions: StyleId[]; // made so far; another style adds one and keeps the rest
  refAdded: boolean;
  fallback: Exclude<StyleId, "ref">; // settings: the style new images start in
  keepRefs: boolean; // settings: save reference styles as presets
  shared: "board" | "offer" | "added";
  panel: boolean; // the style panel in the box is open
};
export const START: World = { style: "brand", asked: false, versions: [], refAdded: false, fallback: "brand", keepRefs: false, shared: "board", panel: false };
