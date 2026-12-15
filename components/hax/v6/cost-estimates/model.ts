// Cost Estimates' data: pure, with no React. Built on 14 Dec from how Claude, ChatGPT and Codex say
// what a long or expensive job will cost before it starts, and what it cost after:
//   · ChatGPT's deep research says it takes a while ("5 to 30 minutes") and counts the runs left in
//     the month; Claude and ChatGPT keep a usage meter (how much of the plan's limit is used, when it
//     resets) in settings and next to the prompt box.
//   · Claude Code's /cost and its context-left indicator; Codex's task usage and team credits.
//   · API-style estimates in tokens, credits or money are always a range, never a falsely exact number.
//   So before the job: how long, how much of the limit (or credits), what drives it, cheaper ways to
//   do it in a menu (fewer sources, a smaller model, a sample first), then Start or Change. During the
//   run, "used so far" against the estimate, and a pause if it goes past the top of the range. At the
//   end, the actual next to the estimate. Settings: when to ask (a threshold), and a monthly cap.
// The agent, the companies and the people are invented for the example. Everything is simulated.

export type Scope = "full" | "quick" | "sample";
export type Model = "pro" | "lite";
export type Phase = "estimate" | "running" | "over" | "stopped" | "done";
export type Finish = "within" | "kept" | "wrapped";
export type Ask = "always" | "5" | "10";

export const SCOPES: { id: Scope; label: string; note: string }[] = [
  { id: "full", label: "Full research", note: "All three competitors, 60–90 sources, a full report." },
  { id: "quick", label: "Quick research", note: "Fewer sources, a one-page summary. No research run used." },
  { id: "sample", label: "One competitor first", note: "Kestrel only, then decide on the rest. No research run used." },
];
export const MODELS: { id: Model; label: string; note: string }[] = [
  { id: "pro", label: "Atlas Pro", note: "Best for long, sourced reports." },
  { id: "lite", label: "Atlas Lite", note: "About half the usage. Shorter report." },
];
export const scopeLabel = (s: Scope) => SCOPES.find((x) => x.id === s)!.label;
export const modelLabel = (m: Model) => MODELS.find((x) => x.id === m)!.label;

export type Range = [number, number];
export type Estimate = {
  minutes: Range; sources: Range; usage: Range; runs: 0 | 1; output: string;
  /** what the finished run actually took, inside the range */
  actual: { minutes: number; sources: number; usage: number };
};

// What each way of doing the job is expected to cost: always a range.
export const ESTIMATES: Record<Scope, Record<Model, Estimate>> = {
  full: {
    pro: { minutes: [8, 15], sources: [60, 90], usage: [6, 10], runs: 1, output: "a report of about 2,500 words with citations", actual: { minutes: 12, sources: 84, usage: 8 } },
    lite: { minutes: [6, 12], sources: [60, 90], usage: [3, 5], runs: 1, output: "a report of about 1,500 words with citations", actual: { minutes: 9, sources: 80, usage: 4 } },
  },
  quick: {
    pro: { minutes: [3, 5], sources: [20, 30], usage: [2, 3], runs: 0, output: "a one-page summary with citations", actual: { minutes: 4, sources: 26, usage: 2 } },
    lite: { minutes: [2, 4], sources: [20, 30], usage: [1, 2], runs: 0, output: "a one-page summary with citations", actual: { minutes: 3, sources: 24, usage: 1 } },
  },
  sample: {
    pro: { minutes: [2, 4], sources: [15, 25], usage: [1, 2], runs: 0, output: "a half-page on Kestrel, to extend later", actual: { minutes: 3, sources: 19, usage: 1 } },
    lite: { minutes: [1, 3], sources: [15, 25], usage: [0, 1], runs: 0, output: "a half-page on Kestrel, to extend later", actual: { minutes: 2, sources: 17, usage: 0.6 } },
  },
};
export const estimateOf = (s: Scope, m: Model) => ESTIMATES[s][m];

/** "6–10%", "up to 1%", "under 1%" */
export const pct = (n: number) => (n < 1 ? "under 1%" : `${Math.round(n)}%`);
export const pctRange = ([lo, hi]: Range) => (lo < 1 ? `up to ${hi}%` : `${lo}–${hi}%`);
export const range = ([lo, hi]: Range) => `${lo}–${hi}`;

// The person's plan, as the usage meter shows it.
export const PLAN = { weeklyUsed: 41, resets: "Thu 9:00", runsUsed: 6, runsTotal: 25, runsReset: "1 Jan" };

export const ASK = "Research how Kestrel, Halcyon and Brightline priced their 2027 renewals. I need a sourced report I can share with Dana at Northwind.";
export const DRIVERS = (s: Scope) =>
  s === "full" ? "Three competitors' price lists, renewal terms and partner pages, then a long report."
    : s === "quick" ? "The three competitors' public price lists only, then a short summary."
      : "Kestrel's price list and renewal terms only.";

// While it runs: how far along, as a share of what the run will actually take.
export const STEPS = [
  { f: 0.15, doing: "Searching for 2027 price lists" },
  { f: 0.35, doing: "Reading Kestrel's renewal terms" },
  { f: 0.55, doing: "Reading Halcyon's partner pricing" },
  { f: 0.75, doing: "Comparing multi-year discounts" },
  { f: 0.9, doing: "Writing the report" },
];
export const SAMPLE_DOING = ["Searching for Kestrel's 2027 price list", "Reading Kestrel's renewal terms", "Reading Kestrel's partner page", "Checking Kestrel's discounts", "Writing the half-page"];

export const snapshot = (e: Estimate, step: number) => {
  const f = STEPS[Math.min(step, STEPS.length - 1)].f;
  return { minutes: Math.max(1, Math.round(f * e.actual.minutes)), sources: Math.round(f * e.actual.sources), usage: f * e.actual.usage };
};
/** Past the top of the estimate: more sources than expected, at the top of the usage range. */
export const overSnap = (e: Estimate) => ({ minutes: e.minutes[1] + 1, sources: e.sources[1] + 2, usage: e.usage[1] });
/** About how much more finishing needs, when it ran over. */
export const MORE = (e: Estimate) => Math.max(1, Math.round(e.usage[1] * 0.2));
/** Where the run is now: past the estimate, or partway through it. */
export const usedOf = (e: Estimate, w: { phase: Phase; step: number; past: boolean }) => (w.phase === "over" || w.past ? overSnap(e) : snapshot(e, w.step));
export const actualOf = (e: Estimate, finish: Finish) =>
  finish === "within" ? e.actual
    : finish === "kept" ? { minutes: e.minutes[1] + 3, sources: e.sources[1] + 6, usage: e.usage[1] + MORE(e) }
      : { minutes: e.minutes[1] + 1, sources: e.sources[1] + 2, usage: e.usage[1] };

export const REPORT = {
  full: { title: "2027 renewal pricing: Kestrel, Halcyon and Brightline", line: "All three cut list prices 5–8% for multi-year terms. Kestrel goes furthest, at 15% off a two-year term." },
  sample: { title: "2027 renewal pricing: Kestrel", line: "Kestrel cut its list price 6% and offers 15% off a two-year term. Halcyon and Brightline aren't covered yet." },
};

export type World = {
  phase: Phase;
  scope: Scope;
  model: Model;
  /** how far the run is, an index into STEPS */
  step: number;
  /** the run moves on by itself (after the person's Start or Resume; a state chip shows a still) */
  auto: boolean;
  /** the run has gone past the top of its estimate (stopping keeps that) */
  past: boolean;
  finish: Finish;
  settings: { ask: Ask; pauseOver: boolean; extra: boolean; cap: 10 | 25 | 50 };
  shared: "estimate" | "asked" | "sample";
};

export const START: World = {
  phase: "estimate", scope: "full", model: "pro", step: 0, auto: false, past: false, finish: "within",
  settings: { ask: "5", pauseOver: true, extra: false, cap: 25 },
  shared: "estimate",
};

// Shared UI: a Codex-style cloud task in a team channel, paid from the team's monthly credits.
export const TEAM = {
  channel: "#pricing-eng",
  ask: "@Atlas migrate the 14 pricing tests to the v2 billing API",
  repo: "acme/pricing",
  minutes: [20, 35] as Range,
  credits: [40, 70] as Range,
  left: 212, total: 500, approveOver: 50, admin: "Priya Shah",
  drivers: "14 test files, and running the suite 3–5 times while it fixes them.",
  sample: { files: 3, credits: [8, 12] as Range, minutes: [5, 8] as Range },
};
