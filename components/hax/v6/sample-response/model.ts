// Sample Response's data: pure, with no React. Built on 14 Dec from how Claude, ChatGPT and Codex
// handle a batch job before running all of it:
//   · ChatGPT's and Claude's agent modes check in before a long or repetitive job: they do one item,
//     show it, and ask "Does this look right before I do the rest?" rather than writing all 40.
//   · They say which item they picked and why it stands for the rest (the common case, not the
//     easiest one), so the person knows what the sample does and doesn't cover.
//   · The person approves, or says what to change in a message; ChatGPT's canvas also has quick
//     edits (length, tone). The revised sample comes back as a new version (‹ 2 / 2 ›), and the batch
//     follows the version approved.
//   · Codex does one file first ("I added tests for src/discount.ts; want me to do the other 11 the
//     same way?"), shows the diff and the test run, then works through the rest with visible progress.
//   · While it runs, Send becomes Stop; stopping keeps what was done. Items that don't fit the sample
//     are skipped or flagged, not forced.
// Distinct from Preview Output (a cheap render of one output) and Draft Mode (an outline first): here
// one real, finished item from the batch is the check, and it becomes the template for the rest.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type JobId = "emails" | "tests";
export type Phase = "sample" | "running" | "stopped" | "done";

/** A quick edit to the sample: one choice per row (tone, length, style) or things to include. */
export type Adj = { a: string; b: string; include: string[] };
/** said: the person's message that asked for it; note: what it said that no quick edit covers, kept for the whole batch */
export type Version = { adj: Adj; via: "first" | "menu" | "message"; said?: string; note?: string };

export type Row = { id: string; label: string; options: { id: string; label: string }[] };

export type Job = {
  id: JobId;
  variant: string;
  ask: string;
  intro: string;
  total: number;
  /** what one item is called, singular / plural */
  unit: [string, string];
  sampled: string;
  why: string;
  question: string;
  rowA: Row;
  rowB: Row;
  include: { id: string; label: string }[];
  base: Adj;
  /** the rest of the batch, in the order it's worked through (total − 1 of them) */
  rest: string[];
  /** items that don't fit the sample: skipped or flagged, never forced */
  odd: Record<string, { kind: "skipped" | "flagged"; why: string }>;
  placeholder: string;
  suggestion: string;
  /** how a typed message maps to quick edits */
  words: { re: RegExp; set: Partial<Adj> & { add?: string } }[];
  doneText: (n: number) => string;
  where: string;
};

export const JOBS: Record<JobId, Job> = {
  emails: {
    id: "emails",
    variant: "Emails · 40 accounts",
    ask: "Write a personalised renewal email for each of the 40 accounts renewing in Q1. Use the Q1 renewals sheet.",
    intro: "Before I write all 40, here's one to check. If it looks right, the other 39 follow it.",
    total: 40,
    unit: ["email", "emails"],
    sampled: "Northwind · Dana Ruiz",
    why: "Seats down and open support tickets, like 24 of the 40. It's the most common case; the 16 growing accounts get the same email with an upgrade option instead.",
    question: "Does this look right before I write the other 39?",
    rowA: { id: "tone", label: "Tone", options: [{ id: "friendly", label: "Friendly" }, { id: "warm", label: "Warmer" }, { id: "formal", label: "Formal" }] },
    rowB: { id: "length", label: "Length", options: [{ id: "full", label: "As is" }, { id: "short", label: "Shorter" }] },
    include: [{ id: "tickets", label: "Their open tickets" }, { id: "call", label: "A call slot this week" }],
    base: { a: "friendly", b: "full", include: [] },
    rest: [
      "Kestrel Logistics", "Halcyon Health", "Brightline Foods", "Juniper Bank", "Orbit Labs", "Cobalt Freight", "Fernhill Schools",
      "Larkspur Media", "Meridian Hotels", "Pinecrest Clinics", "Quayside Retail", "Redwood Legal", "Saltmarsh Energy", "Tidewater Ports",
      "Umber Studio", "Vantage Insurance", "Willow Care", "Yarrow Farms", "Zenith Air", "Alder Robotics", "Birchwood Homes", "Cedar Analytics",
      "Driftwood Travel", "Elmstead Council", "Foxglove Pharma", "Granite Works", "Heron Bikes", "Ivy Lane Books", "Jasper Mining",
      "Kingfisher Labs", "Linden Dental", "Maple & Co", "Nettle Security", "Oakridge Motors", "Poplar Events", "Quince Bakery",
      "Rowan Telecom", "Sorrel Fashion", "Thistle Games",
    ],
    odd: {
      "Orbit Labs": { kind: "skipped", why: "told us on 3 Jan they won't renew, so no renewal email" },
      "Redwood Legal": { kind: "flagged", why: "no contact in Salesforce; drafted without a name" },
    },
    placeholder: "Say what to change in the sample",
    suggestion: "Shorter, and mention their open tickets",
    words: [
      { re: /short|brief|concise|trim/i, set: { b: "short" } },
      { re: /warm|friendlier|personal/i, set: { a: "warm" } },
      { re: /formal|professional/i, set: { a: "formal" } },
      { re: /ticket|support|issue/i, set: { add: "tickets" } },
      { re: /call|meet|thursday|slot/i, set: { add: "call" } },
    ],
    doneText: (n) => `Wrote ${n} drafts in Gmail, all following the approved sample. Nothing has been sent.`,
    where: "Drafts in Gmail · Q1 renewals",
  },
  tests: {
    id: "tests",
    variant: "Code · 12 modules",
    ask: "Add unit tests to all 12 modules in src/ that don't have any.",
    intro: "I did one module first. If the tests look right, I'll do the other 11 the same way.",
    total: 12,
    unit: ["module", "modules"],
    sampled: "src/discount.ts",
    why: "The module with the most branches and one outside call (the rates API). 8 of the other 11 have the same shape, so its tests set the pattern.",
    question: "Want me to do the other 11 the same way?",
    rowA: { id: "style", label: "Style", options: [{ id: "describe", label: "describe / it" }, { id: "flat", label: "Flat test()" }] },
    rowB: { id: "coverage", label: "Coverage", options: [{ id: "main", label: "Main paths" }, { id: "edge", label: "Plus edge cases" }] },
    include: [{ id: "mock", label: "Mock the rates API" }, { id: "fixtures", label: "Shared fixtures file" }],
    base: { a: "describe", b: "main", include: [] },
    rest: ["src/tax.ts", "src/seats.ts", "src/currency.ts", "src/invoice.ts", "src/proration.ts", "src/coupons.ts", "src/plans.ts", "src/trials.ts", "src/refunds.ts", "src/usage.ts", "src/rates.ts"],
    odd: {
      "src/rates.ts": { kind: "flagged", why: "calls the network when imported; mocked like the sample, worth a look" },
    },
    placeholder: "Say what to change in the tests",
    suggestion: "Add edge cases and mock the rates API",
    words: [
      { re: /flat|test\(\)|no describe/i, set: { a: "flat" } },
      { re: /describe/i, set: { a: "describe" } },
      { re: /edge|corner|boundar|zero|negative/i, set: { b: "edge" } },
      { re: /mock|stub|fake/i, set: { add: "mock" } },
      { re: /fixture/i, set: { add: "fixtures" } },
    ],
    doneText: (n) => `Added tests to ${n} modules; all pass. The changes are on a branch, ready for a pull request.`,
    where: "Branch atlas/add-tests · acme/pricing",
  },
};

export const VARIANTS = [JOBS.emails.variant, JOBS.tests.variant];
export const jobOfVariant = (v: string): JobId => (v === JOBS.tests.variant ? "tests" : "emails");

/** Apply a typed message: the quick edits it names, or kept as a note for the whole batch. */
export function fromMessage(job: Job, prev: Adj, text: string): { adj: Adj; matched: boolean } {
  const adj: Adj = { ...prev, include: [...prev.include] };
  let matched = false;
  for (const w of job.words) {
    if (!w.re.test(text)) continue;
    matched = true;
    if (w.set.a) adj.a = w.set.a;
    if (w.set.b) adj.b = w.set.b;
    if (w.set.add && !adj.include.includes(w.set.add)) adj.include.push(w.set.add);
  }
  return { adj, matched };
}

const labelIn = (r: Row, id: string) => r.options.find((o) => o.id === id)!.label;

/** What changed from one version to the next, in words. */
export function changes(job: Job, from: Adj, to: Adj): string[] {
  const out: string[] = [];
  if (from.a !== to.a) out.push(`${job.rowA.label}: ${labelIn(job.rowA, to.a).toLowerCase()}`);
  if (from.b !== to.b) out.push(`${job.rowB.label}: ${labelIn(job.rowB, to.b).toLowerCase()}`);
  for (const i of job.include) {
    if (to.include.includes(i.id) && !from.include.includes(i.id)) out.push(`Adds ${i.label.toLowerCase()}`);
    if (!to.include.includes(i.id) && from.include.includes(i.id)) out.push(`Drops ${i.label.toLowerCase()}`);
  }
  return out;
}

/** What the batch follows: every choice that differs from the first sample, plus any notes. */
export function following(job: Job, v: Version[], upTo: number): string[] {
  const f = changes(job, job.base, v[upTo].adj);
  const notes = v.slice(1, upTo + 1).map((x) => x.note).filter((n): n is string => !!n);
  return [...f, ...notes.map((n) => `“${n}”`)];
}

// The sample itself, written from the choices so every version reads as a finished item.
export type Sample = { title: string; lines: string[]; result?: string };

export function sampleOf(job: Job, adj: Adj): Sample {
  const has = (id: string) => adj.include.includes(id);
  if (job.id === "emails") {
    const short = adj.b === "short";
    const hello = adj.a === "formal" ? "Dear Dana," : adj.a === "warm" ? "Hi Dana, I hope the new year is off to a good start!" : "Hi Dana,";
    const bye = adj.a === "formal" ? "Kind regards, Maya Chen" : adj.a === "warm" ? "Thanks so much, Maya" : "Best, Maya";
    const lines = [hello];
    if (short) lines.push("Your plan renews on 14 Feb. Two options: all 120 seats for a year at this year's price, or 90 seats for two years at 12% off.");
    else {
      lines.push("Thanks for a good year with us. Your plan renews on 14 Feb, and I wanted to share two options before then:");
      lines.push("1. Renew all 120 seats for a year at this year's price.");
      lines.push("2. Move to 90 seats, closer to the 74 your team uses each week, on a two-year term at 12% off.");
    }
    if (has("tickets")) lines.push(short ? "Priya is on your two open SSO tickets and will update you by Friday." : "I also saw your two open tickets about SSO. Priya on our support team has both and will update you by Friday.");
    lines.push(has("call") ? "Could we talk it through on Thursday at 2 pm?" : short ? "Happy to talk either through." : "Happy to talk through either whenever suits you.");
    lines.push(bye);
    return { title: `Subject: ${adj.a === "formal" ? "Northwind renewal: options before 14 February" : "Your Northwind renewal on 14 Feb"}`, lines };
  }
  const flat = adj.a === "flat";
  const edge = adj.b === "edge";
  const cases = ["takes 12% off a two-year term", "doesn't discount a one-year term", "caps the discount at 20%", ...(edge ? ["returns 0 for a zero price", "rejects a negative seat count"] : [])];
  const lines = [
    'import { applyDiscount } from "./discount";',
    ...(has("fixtures") ? ['import { account } from "./__fixtures__/account";'] : []),
    ...(has("mock") ? ['vi.mock("./rates", () => ({ getRate: () => 1 }));'] : []),
    "",
    ...(flat
      ? cases.map((c) => `test("applyDiscount ${c}", () => { … });`)
      : ['describe("applyDiscount", () => {', ...cases.map((c) => `  it("${c}", () => { … });`), "});"]),
  ];
  return { title: "src/discount.test.ts", lines, result: `npm test src/discount.test.ts · ${cases.length} passed` };
}

export type World = {
  job: JobId;
  phase: Phase;
  versions: Version[];
  /** the version shown in the sample's ‹ n / m › pager */
  view: number;
  /** the version the batch follows, once approved */
  approved: number | null;
  /** items of the rest that are done */
  done: number;
  settings: { threshold: "10" | "25" | "all"; showChanges: boolean; notify: boolean };
  shared: { follow: boolean; open: boolean };
};

export const SETTINGS: World["settings"] = { threshold: "10", showChanges: true, notify: true };

export const startOf = (job: JobId, settings: World["settings"] = SETTINGS, shared: World["shared"] = { follow: false, open: false }): World => ({
  job, phase: "sample", versions: [{ adj: JOBS[job].base, via: "first" }], view: 0, approved: null, done: 0, settings, shared,
});

export const START = startOf("emails");

export const THRESHOLDS: { id: World["settings"]["threshold"]; label: string }[] = [
  { id: "10", label: "Batches of 10 or more" },
  { id: "25", label: "Batches of 25 or more" },
  { id: "all", label: "Every batch, however small" },
];

/** Why it asked first, from the person's setting. */
export function askedBecause(job: Job, t: World["settings"]["threshold"]): string {
  if (t === "all") return `You asked for a sample before every batch.`;
  const n = Number(t);
  if (job.total >= n) return `Asked first: ${job.total} ${job.unit[1]} is over your ${n}-item setting.`;
  return `Asked first: this one changes code, so Atlas checks in even under your ${n}-item setting.`;
}

/** The status of item i of the rest. */
export const statusOf = (job: Job, name: string): "done" | "skipped" | "flagged" => job.odd[name]?.kind ?? "done";

export const SHARED = {
  emails: { channel: "#renewals", people: 6 },
  tests: { channel: "#pricing-eng", people: 9 },
};
