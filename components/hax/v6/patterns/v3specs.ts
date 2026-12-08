import type { Page } from "./data";

// v6 patterns rebuilt from v3's components (23 Nov).
//   preview: the same live component as v3's component page (/v3/pattern?id=<component>), drawn in
//     shadcn/ui under v6's "Appears in" tabs. Each place sets the component's options for that
//     context, and only the places the component belongs in are offered.
//   page: the documentation under the preview, in the structure of v6's full patterns (Disclosure
//     Gradient: what it solves, how the interaction works, who is involved, behavior spec, guiding
//     principles, related patterns), written from v3's page for the component (details.ts, catalog.ts,
//     setups.ts). It replaces the draft's page fields it names.
// (No React here: PatternPreview reads this on every pattern page, and loads V3Preview, with v3's
// kit, only where it is used.)
export type Set = Record<string, string | boolean>;
export type V3Spec = { component: string; places: { label: string; set: Set }[]; page?: Partial<Page> };

// Example gallery, the one pattern that used this, was rebuilt as a live component on 8 Dec (live.ts).
export const V3_SPECS: Record<string, V3Spec> = {};
