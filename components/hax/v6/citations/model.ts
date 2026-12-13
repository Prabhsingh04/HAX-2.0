// Citations' data: pure, with no React. Built on 13 Dec from how agentic tools mark where a claim came
// from, right beside it (the list of every source for an answer is References):
//   · ChatGPT ends a sentence with a source pill: the site's name, and "+2" when more sources back it.
//     Hovering opens a card with the page's title, site, date and a snippet, with arrows to step
//     through the stacked sources.
//   · Claude's citations open to the quoted passage the sentence rests on.
//   · Codex cites code as a path and line (billing/plans.ts:42) that opens the file there.
//   · A sentence with no source says so, instead of borrowing a nearby one; and a citation that doesn't
//     say what the sentence claims can be flagged, and is rechecked.
// The agent, the company, the people, the sites and the articles are invented for the example.

export type Kind = "data" | "doc" | "code" | "web";
export type SourceId = "looker" | "changelog" | "plans" | "bench" | "weekly" | "desk";
export type Source = {
  id: SourceId; kind: Kind;
  /** what the pill shows: the site or app */
  site: string;
  title: string;
  /** where it lives, as the card shows it */
  where: string;
  date: string;
  /** the passage the claim rests on (Claude's quoted text, ChatGPT's snippet) */
  quote: string;
  /** the part of the quote that says what the claim says, highlighted in the card */
  mark?: string;
  /** a code citation (Codex): the file, the line, and the lines around it */
  code?: { path: string; line: number; ref: string; lines: { n: number; t: string }[] };
  /** a workspace source others may not be able to open */
  access?: string;
  /** set when the source doesn't say what it's cited for (found when someone flags it) */
  fails?: string;
};

export const SOURCES: Record<SourceId, Source> = {
  looker: {
    id: "looker", kind: "data", site: "Looker", title: "Monthly churn", where: "Looker › Customer health", date: "Updated 1 Dec 2026",
    quote: "Logo churn by month: Sep 3.9% · Oct 4.1% · Nov 5.6%", mark: "Oct 4.1% · Nov 5.6%", access: "Looker",
  },
  changelog: {
    id: "changelog", kind: "doc", site: "Notion", title: "Pricing changes, October 2026", where: "Notion › Revenue › Pricing", date: "Edited 28 Sep 2026",
    quote: "From 1 October, single sign-on is included on Business and Enterprise only. Starter workspaces keep it until their next invoice.", mark: "From 1 October, single sign-on is included on Business and Enterprise only.", access: "Notion",
  },
  plans: {
    id: "plans", kind: "code", site: "billing/plans.ts:42", title: "billing/plans.ts", where: "atlas-billing · main", date: "Commit 3f2a9c1, 30 Sep 2026",
    quote: "starter: { seats: 10, sso: false },", mark: "sso: false",
    code: { path: "billing/plans.ts", line: 42, ref: "main @ 3f2a9c1", lines: [
      { n: 40, t: "export const PLANS = {" },
      { n: 41, t: "  free: { seats: 3, sso: false }," },
      { n: 42, t: "  starter: { seats: 10, sso: false }," },
      { n: 43, t: "  business: { seats: 100, sso: true }," },
      { n: 44, t: "  enterprise: { seats: null, sso: true }," },
    ] },
  },
  bench: {
    id: "bench", kind: "web", site: "saasbenchmarks.org", title: "B2B SaaS retention report, autumn 2026", where: "saasbenchmarks.org/reports/autumn-2026", date: "14 Nov 2026",
    quote: "Median monthly logo churn for B2B software rose from 3.4% to 3.9% between July and October.", mark: "rose from 3.4% to 3.9% between July and October",
  },
  weekly: {
    id: "weekly", kind: "web", site: "Retention Weekly", title: "Why subscribers cancel in the autumn", where: "retentionweekly.com/autumn-cancellations", date: "2 Nov 2026",
    quote: "Streaming and fitness apps saw cancellations climb after the summer, as households cut back.", mark: "Streaming and fitness apps",
    fails: "is about streaming and fitness apps, not B2B software",
  },
  desk: {
    id: "desk", kind: "web", site: "metricsdesk.com", title: "Churn is up across mid-market software", where: "metricsdesk.com/churn-q4", date: "28 Nov 2026",
    quote: "Of 220 mid-market software companies we track, 61% reported higher churn this autumn than last.", mark: "61% reported higher churn this autumn",
  },
};

export type ClaimId = "rise" | "starter" | "code" | "market" | "inference";
export type Claim = { id: ClaimId; text: string; cite: SourceId[] };
/** The answer, as claims: each is followed by its citation, or by "No source". */
export const PARAS: Claim[][] = [
  [
    { id: "rise", text: "Churn rose from 4.1% in October to 5.6% in November.", cite: ["looker"] },
    { id: "starter", text: " Most of the rise came from Starter accounts, which lost single sign-on on 1 October.", cite: ["changelog"] },
    { id: "code", text: " The plan settings confirm it: Starter has had SSO switched off since that release.", cite: ["plans"] },
  ],
  [
    { id: "market", text: "Churn across B2B software also edged up this autumn,", cite: ["bench", "weekly", "desk"] },
    { id: "inference", text: " and accounts that lose a feature they rely on tend to leave at their next renewal.", cite: [] },
  ],
];
export const CLAIMS = PARAS.flat();
export const claimOf = (id: ClaimId) => CLAIMS.find((c) => c.id === id)!;

export const ASK = "Why did churn go up last month?";
export const INFERENCE_WHY = "Atlas's own reading of the numbers above. None of the sources says this.";
export const SEARCHED = "Atlas searched your workspace and the web again and found nothing that says this. It stays marked as Atlas's own inference.";
export type Flag = { claim: ClaimId; source: SourceId };
/** The flag in the story: the second source on the market claim, which is about consumer apps. */
export const STORY_FLAG: Flag = { claim: "market", source: "weekly" };

export type World = {
  open: ClaimId | null; // the citation whose card is open
  idx: number; // which of its sources the card shows
  flagged: Flag | null; // a citation Maya says doesn't say what the sentence claims
  rechecked: boolean; // Atlas checked the flagged source again
  searched: boolean; // Maya asked Atlas to find a source for the inference
  style: "names" | "numbers"; // settings: source names, or numbers [1]
  hover: boolean; // settings: open a citation on hover
  shared: { footnote: number | null; copied: boolean };
};
export const START: World = { open: null, idx: 0, flagged: null, rechecked: false, searched: false, style: "names", hover: true, shared: { footnote: null, copied: false } };

/** The sources a claim cites now: a rechecked flag drops the source that didn't hold up. */
export const dropped = (w: Pick<World, "flagged" | "rechecked">, c: ClaimId, s: SourceId) =>
  w.rechecked && w.flagged?.claim === c && w.flagged.source === s && !!SOURCES[s].fails;
export const citesOf = (c: Claim, w: Pick<World, "flagged" | "rechecked">) =>
  c.cite.filter((s) => !dropped(w, c.id, s)).map((s) => SOURCES[s]);

/** Every source in the answer, numbered in order of first use (the numbers style and shared footnotes). */
export const numbered = (w: Pick<World, "flagged" | "rechecked">) => {
  const out: Source[] = [];
  CLAIMS.forEach((c) => citesOf(c, w).forEach((s) => { if (!out.includes(s)) out.push(s); }));
  return out;
};
