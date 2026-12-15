// Inpainting's data: pure, with no React. Built on 16 Dec from how ChatGPT's image editor works today:
//   · Open a generated image, pick Select, and paint over the part to change; a slider sets the brush
//     size, and Clear selection starts again.
//   · The prompt box then edits only that area ("Describe edit"); the rest of the image stays the same.
//   · While it works, only the painted area changes, and Stop leaves the image as it was.
//   · The edit comes back as a new version: compare it with the one before, page between versions,
//     undo and redo. An edit it won't make is refused in plain words, and nothing changes.
//   A named-area menu (Sky, Lighthouse, Boat, Sea) does the same as the brush from the keyboard.
// The agent, the company and the people are invented for the example. Everything is simulated.

/** The scene's drawing space: the image is drawn at 320 × 180 and scaled. */
export const W = 320;
export const H = 180;

export type Area = "sky" | "lighthouse" | "boat" | "sea";

/** The named areas, smallest first, so a brush stroke counts for the most specific one it touches. */
export const AREAS: { id: Area; label: string; note: string; box: { x: number; y: number; w: number; h: number } }[] = [
  { id: "lighthouse", label: "Lighthouse", note: "The tower and its lamp", box: { x: 246, y: 24, w: 32, h: 80 } },
  { id: "boat", label: "Boat", note: "The fishing boat in the harbour", box: { x: 78, y: 114, w: 54, h: 40 } },
  { id: "sea", label: "Sea", note: "The water below the horizon", box: { x: 0, y: 110, w: 196, h: 70 } },
  { id: "sky", label: "Sky", note: "Everything above the horizon", box: { x: 0, y: 0, w: 320, h: 110 } },
];
export const areaLabel = (a: Area) => AREAS.find((x) => x.id === a)!.label;

/** A dab of the brush, in the scene's units. */
export type Dab = { x: number; y: number; r: number };
export type Selection = { areas: Area[]; dabs: Dab[] };
export const NONE: Selection = { areas: [], dabs: [] };
export const isEmpty = (s: Selection) => !s.areas.length && !s.dabs.length;

/** Which named area a brushed selection is mostly over: each dab counts for the smallest area it's in. */
export function brushedArea(dabs: Dab[]): Area | null {
  if (!dabs.length) return null;
  const tally: Partial<Record<Area, number>> = {};
  for (const d of dabs) {
    const hit = AREAS.find(({ box: b }) => d.x >= b.x && d.x <= b.x + b.w && d.y >= b.y && d.y <= b.y + b.h);
    if (hit) tally[hit.id] = (tally[hit.id] ?? 0) + 1;
  }
  const best = (Object.entries(tally) as [Area, number][]).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}
/** The areas an edit applies to: the ones picked by name, and the one the brush is mostly over. */
export function areasOf(s: Selection): Area[] {
  const b = brushedArea(s.dabs);
  return b && !s.areas.includes(b) ? [...s.areas, b] : s.areas;
}
/** The selection in words, for the chip in the prompt box: "Boat", "Brushed over the boat". */
export function selectionLabel(s: Selection): string {
  const named = s.areas.map(areaLabel);
  const b = brushedArea(s.dabs);
  const brushed = s.dabs.length ? (b ? `brushed over the ${areaLabel(b).toLowerCase()}` : "a brushed area") : "";
  const all = [...named, brushed].filter(Boolean).join(", ");
  return all ? all[0].toUpperCase() + all.slice(1) : "Nothing";
}

/** What an edit can change, area by area: the scene draws each look. */
export type Look = {
  boat: "fishing" | "sailboat" | "gone" | "sailor";
  sky: "plain" | "moon" | "gulls";
  lighthouse: "plain" | "beam" | "green";
  sea: "plain" | "waves";
};
export const ORIGINAL: Look = { boat: "fishing", sky: "plain", lighthouse: "plain", sea: "plain" };

const CHANGES: { [A in Area]: { look: Look[A]; test?: RegExp; said: string }[] } = {
  boat: [
    { look: "gone", test: /remove|erase|delete|get rid|no boat|empty/, said: "the boat is gone and the water fills in behind it" },
    { look: "sailor", test: /sailor|figure|someone|helm|crew/, said: "a sailor who isn't anyone in particular stands at the helm" },
    { look: "sailboat", said: "the fishing boat is now a small sailboat with a red sail" },
  ],
  sky: [
    { look: "gulls", test: /gull|bird/, said: "gulls fly over the harbour" },
    { look: "moon", said: "a thin crescent moon and a few stars are in the sky" },
  ],
  lighthouse: [
    { look: "green", test: /green|stripe|colou?r|paint/, said: "the lighthouse's stripes are green" },
    { look: "beam", said: "the lamp is lit and glows" },
  ],
  sea: [{ look: "waves", said: "soft waves catch the light on the water" }],
};

/** Reads a change for each selected area from the words typed; an area the words don't match gets its first look. */
export function readEdit(areas: Area[], text: string): { look: Partial<Look>; said: string[] } {
  const t = text.toLowerCase();
  const look: Partial<Look> = {};
  const said: string[] = [];
  for (const a of areas) {
    const opts = CHANGES[a] as { look: string; test?: RegExp; said: string }[];
    const hit = opts.find((o) => o.test?.test(t)) ?? opts.find((o) => !o.test)!;
    (look as Record<string, string>)[a] = hit.look;
    said.push(hit.said);
  }
  return { look, said };
}

/** An edit Atlas won't make: a real, named person drawn into the image. */
export const REFUSE = /\b(dana|maya|jordan|priya|face of|real person|likeness|celebrity)\b/i;
export const REFUSAL = "I can't draw a real person from their name, so I didn't change the image. I can add a sailor who isn't anyone in particular instead.";
export const INSTEAD = "Add a sailor at the helm who isn't anyone in particular";

/** The prompt box's example for each area, as its placeholder. */
export const HINT: Record<Area, string> = {
  boat: "Swap the boat for a small red sailboat",
  sky: "Add a thin crescent moon and a few stars",
  lighthouse: "Light the lamp so it glows",
  sea: "Add soft waves that catch the light",
};
export const ASK_REFUSED = "Put Dana from Northwind at the helm of the boat";

/** A version of the image: the original, or an edit made on top of an earlier version inside a selection. */
export type Version = { n: number; base: number | null; selection: Selection; look: Look; said: string; ask: string; soft: boolean };
export const V1: Version = { n: 1, base: null, selection: NONE, look: ORIGINAL, said: "", ask: "", soft: false };

export type Phase = "shown" | "selecting" | "describing" | "editing" | "result" | "refused" | "undone";
export type Line = { who: "you" | "atlas" | "note"; text: string; on?: string; refused?: boolean };

export type World = {
  phase: Phase;
  selection: Selection;
  /** brush on: painting adds to the selection */
  brush: boolean;
  /** brush radius, in the scene's units */
  size: number;
  prompt: string;
  /** the edit in progress, 0–100 */
  progress: number;
  versions: Version[];
  /** index into versions of the one on screen */
  at: number;
  /** what Redo goes back to, after Undo */
  redo: number | null;
  compare: boolean;
  downloaded: boolean;
  /** the editor's thread: each edit asked for, and what Atlas did */
  thread: Line[];
  settings: { size: "s" | "m" | "l"; soft: boolean; share: "both" | "latest" };
  shared: { original: boolean; asked: Area | null };
};

export const SIZES: { id: World["settings"]["size"]; label: string; r: number }[] = [
  { id: "s", label: "Small", r: 8 },
  { id: "m", label: "Medium", r: 14 },
  { id: "l", label: "Large", r: 22 },
];
export const sizeR = (s: World["settings"]["size"]) => SIZES.find((x) => x.id === s)!.r;
export const SIZE_MIN = 4;
export const SIZE_MAX = 30;

export const START: World = {
  phase: "shown", selection: NONE, brush: true, size: 14, prompt: "", progress: 0,
  versions: [V1], at: 0, redo: null, compare: false, downloaded: false, thread: [],
  settings: { size: "m", soft: true, share: "both" },
  shared: { original: false, asked: null },
};

/** A few dabs along a stroke over the boat: what "Selecting" shows, as if painted by hand. */
export const STROKE: Dab[] = [
  [86, 140], [92, 136], [98, 134], [104, 136], [110, 139], [116, 141], [122, 140], [104, 124], [104, 118], [100, 128], [110, 128],
].map(([x, y]) => ({ x, y, r: 10 }));

export const FILE = "northwind-cover.png";
export const ASK = "A cover image for the Northwind renewal deck: a lighthouse over a calm harbour, in navy and amber";
export const SHOWN = "Here's the cover: a lighthouse on the right cliff and a fishing boat in the harbour, at dusk.";
export const SIZE_PX = "1920 × 1080";

/** The look of a version: its base's look with its own edit on top. */
export const lookAt = (vs: Version[], i: number): Look => vs[i].look;
/** The chain of versions that make up one: the original first. */
export function chain(vs: Version[], i: number): number[] {
  const out: number[] = [];
  for (let k: number | null = i; k !== null; k = vs[k].base) out.unshift(k);
  return out;
}

// Shared UI: #brand, where Maya posted the edited cover.
export const SHARED = { channel: "#brand", people: "5 people · you're Jordan Lee" };
