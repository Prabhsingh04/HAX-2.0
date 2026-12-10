// Filters' data: pure, with no React. Rebuilt on 10 Dec from how products let people limit what the
// assistant searches, reads or returns:
//   · Claude's search and research settings, ChatGPT's search and deep research, and Codex's file and
//     folder scope all narrow what the assistant looks at before it answers.
//   · The catalog's own brief: show frequently used filters as chips, group less-used options, and show how
//     results change.
//   So: the common filters sit as chips above the results and the rest are grouped under More filters; every
//   change says how the count moved; what the filters left out is listed with the reason, one tap away; when
//   nothing matches, it names the filter that removed the most and offers to loosen just that one; and a
//   shared post carries the filters it used, so others can see what was left out and look without them.
// The sources, the agent and the people are invented for the example. Everything is simulated.

export type Kind = "study" | "report" | "news";
export type Region = "Europe" | "US" | "Asia";
export type Source = { id: string; title: string; kind: Kind; year: number; region: Region; open: boolean };
export const SOURCES: Source[] = [
  { id: "s1", title: "Four-day week pilot across 61 companies", kind: "report", year: 2023, region: "Europe", open: true },
  { id: "s2", title: "Productivity effects of a 32-hour week", kind: "study", year: 2024, region: "US", open: true },
  { id: "s3", title: "Iceland's shorter-week trials, revisited", kind: "study", year: 2022, region: "Europe", open: true },
  { id: "s4", title: "Why some firms dropped the four-day week", kind: "news", year: 2025, region: "US", open: true },
  { id: "s5", title: "Shorter hours and burnout in nursing", kind: "study", year: 2019, region: "Asia", open: false },
  { id: "s6", title: "Early results from Spain's four-day week", kind: "news", year: 2024, region: "Europe", open: true },
  { id: "s7", title: "Compressed hours and output in manufacturing", kind: "study", year: 2025, region: "US", open: false },
  { id: "s8", title: "Working-time reduction: a review", kind: "report", year: 2018, region: "Europe", open: true },
];
export const KINDS: { id: Kind; label: string }[] = [{ id: "study", label: "Studies" }, { id: "report", label: "Reports" }, { id: "news", label: "News" }];
export const kindLabel = (k: Kind) => ({ study: "Study", report: "Report", news: "News" })[k];
export type Since = "any" | 2020 | 2023;
export const SINCE: { id: Since; label: string }[] = [{ id: "any", label: "Any time" }, { id: 2020, label: "Since 2020" }, { id: 2023, label: "Since 2023" }];

export const ASK = "Find research on the four-day work week";

export type Filters = { since: Since; kinds: Kind[]; region: Region | "any"; open: boolean };
export const NONE: Filters = { since: "any", kinds: ["study", "report", "news"], region: "any", open: false };

/** Why a source is left out, or null if it passes. */
export function outBecause(s: Source, f: Filters): string | null {
  if (f.since !== "any" && s.year < f.since) return `from ${s.year}, before ${f.since}`;
  if (!f.kinds.includes(s.kind)) return `${kindLabel(s.kind).toLowerCase()}, not ${f.kinds.map((k) => KINDS.find((x) => x.id === k)!.label.toLowerCase()).join(" or ") || "a chosen type"}`;
  if (f.region !== "any" && s.region !== f.region) return `from ${s.region}, not ${f.region}`;
  if (f.open && !s.open) return "behind a paywall";
  return null;
}
export const results = (f: Filters) => SOURCES.filter((s) => !outBecause(s, f));

/** Plain words for the filters in use, e.g. “Studies · Since 2020”. */
export function describe(f: Filters): string {
  const p: string[] = [];
  if (f.kinds.length < 3) p.push(f.kinds.map((k) => KINDS.find((x) => x.id === k)!.label).join(", ") || "No types");
  if (f.since !== "any") p.push(`Since ${f.since}`);
  if (f.region !== "any") p.push(f.region);
  if (f.open) p.push("Open access");
  return p.join(" · ") || "No filters";
}

/** When nothing matches: the one filter whose loosening brings back the most. */
export function loosen(f: Filters): { label: string; next: Filters; count: number } | null {
  const tries: { label: string; next: Filters }[] = [];
  if (f.since !== "any") tries.push({ label: `Since ${f.since}`, next: { ...f, since: "any" } });
  if (f.kinds.length < 3) tries.push({ label: "the type filter", next: { ...f, kinds: NONE.kinds } });
  if (f.region !== "any") tries.push({ label: f.region, next: { ...f, region: "any" } });
  if (f.open) tries.push({ label: "Open access", next: { ...f, open: false } });
  const best = tries.map((t) => ({ ...t, count: results(t.next).length })).sort((a, b) => b.count - a.count)[0];
  return best && best.count ? best : null;
}

export type World = {
  f: Filters;
  asked: boolean;
  more: boolean; // More filters open
  showOut: boolean; // left-out list open
  last: { what: string; from: number; to: number } | null;
  start: "none" | "last"; // settings: new searches start with
  chips: ("since" | "kinds" | "region" | "open")[]; // settings: shown as chips
  shared: "posted" | "all";
};
export const START: World = { f: NONE, asked: false, more: false, showOut: false, last: null, start: "none", chips: ["since", "kinds"], shared: "posted" };
