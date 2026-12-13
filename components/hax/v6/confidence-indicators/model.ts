// Confidence Indicators' data: pure, with no React. Built on 13 Dec from how agentic tools say how sure
// they are, which is never a percentage:
//   · Claude and ChatGPT hedge in words ("I'm not certain", "as of my last update"), and both keep a
//     standing line under the prompt box: they can make mistakes, so check important info.
//   · With search on, Claude and ChatGPT put a source chip after the claims that came from a source;
//     a claim with no chip came from the model itself.
//   · Codex reports what it checked rather than how confident it is: tests passed, couldn't run the
//     tests, not verified.
//   So: each claim that needs checking is quietly underlined, and opens to why (old data, an estimate,
//   no source, sources that disagree) in plain words; Check this searches or re-reads the source and
//   shows what changed, struck through; a line under the answer says what it was based on and what
//   wasn't checked; and nothing is ever given a fake score.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type ClaimId = "seats" | "discount" | "rival" | "tickets";
export type Kind = "old" | "estimate" | "nosource" | "conflict";

export const KIND: Record<Kind, { label: string; sure: string }> = {
  old: { label: "Old data", sure: "Was right on 3 Dec; may have moved since." },
  estimate: { label: "Estimate", sure: "An estimate, not something anyone said." },
  nosource: { label: "No source", sure: "Not sure: it isn't from any source Atlas read." },
  conflict: { label: "Sources disagree", sure: "Not sure: two sources say different things." },
};

export type Claim = {
  id: ClaimId; kind: Kind;
  text: string; // as first written
  why: string; // why it needs checking, in plain words
  check: string; // what Check this will do
  checking: string; // said while it checks
  after: string | null; // the new wording, or null when checking didn't change it
  found: string; // what checking found
  source: string; // where that came from
};

export const CLAIMS: Claim[] = [
  { id: "seats", kind: "old", text: "Active seats are down 38% since November, from 248 to 154",
    why: "From the usage export of 3 Dec, which is 7 days old. Seats can move week to week.",
    check: "Reads today's usage export.", checking: "Reading today's usage export…",
    after: "Active seats are down 39% since November, from 248 to 151",
    found: "Today's export has 151 active seats.", source: "Usage export · today" },
  { id: "discount", kind: "estimate", text: "they'll likely ask for about 15% off",
    why: "No one has named a number. It's based on the 12% they got last year and the tone of the 4 Dec call.",
    check: "Searches the 4 Dec call and Northwind's emails for a number.", checking: "Searching the 4 Dec call and Northwind's emails…",
    after: null,
    found: "Dana mentioned 15% once, as a hope rather than an ask (call, 01:45). It's still an estimate.", source: "Call notes · 01:45" },
  { id: "rival", kind: "nosource", text: "Brightwave, the rival they mentioned, cut its prices by 20% in November",
    why: "Not from a source: it's from what Atlas learned in training, which may be out of date.",
    check: "Searches the web for Brightwave's pricing.", checking: "Searching the web for Brightwave's pricing…",
    after: "Brightwave, the rival they mentioned, cut its list price by 12% on 2 Dec",
    found: "Brightwave's pricing page shows a 12% cut on 2 Dec, not 20% in November.", source: "brightwave.com/pricing · 2 Dec" },
  { id: "tickets", kind: "conflict", text: "Two P1 tickets are still open",
    why: "Zendesk shows 2 open P1 tickets; Jira shows the fix for one of them shipped yesterday.",
    check: "Reads Zendesk and Jira again.", checking: "Reading Zendesk and Jira again…",
    after: "One P1 ticket is still open (the other was closed at 08:40 today)",
    found: "Zendesk #4471 was closed at 08:40 today. One P1 is open.", source: "Zendesk #4471 · closed 08:40" },
];
export const claimOf = (id: ClaimId) => CLAIMS.find((c) => c.id === id)!;
export const CHANGED = CLAIMS.filter((c) => c.after).length;

/** What the answer was based on, Codex-style: what was read, and what wasn't checked. */
export const BASIS = [
  { id: "crm", what: "Salesforce · Northwind contract", when: "today" },
  { id: "usage", what: "Usage export", when: "3 Dec, 7 days old", fresh: "today", by: "seats" as ClaimId },
  { id: "call", what: "Call notes · 4 Dec", when: "4 Dec" },
  { id: "zendesk", what: "Zendesk · P1 tickets", when: "today" },
  { id: "jira", what: "Jira · NW-212", when: "yesterday" },
];

export const ASK = "Brief me on Northwind before Thursday's renewal call";
export const AT = "10:14";

export type World = {
  reason: ClaimId | null; // a claim's why-flyout open
  list: boolean; // the "to check" flyout open
  basis: boolean; // "Based on…" open
  checking: ClaimId[]; // queued checks, first one running
  checked: ClaimId[];
  mark: boolean; // settings: underline claims that need checking
  before: boolean; // settings: check them before answering
  basisLine: boolean; // settings: say what each answer was based on
  shared: { checking: boolean; checked: boolean };
};
export const START: World = { reason: null, list: false, basis: false, checking: [], checked: [], mark: true, before: false, basisLine: true, shared: { checking: false, checked: false } };

export const ALL: ClaimId[] = CLAIMS.map((c) => c.id);
export const CHECK_MS = 1400;
