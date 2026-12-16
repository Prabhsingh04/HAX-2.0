// Synthesis's data: pure, with no React. Built on 16 Dec from how research modes combine many sources
// into one answer (ChatGPT's deep research and Claude's Research reading the web, Drive, Slack, email
// and connected apps):
//   · The person picks which apps to read; while it works, the agent shows each source as it reads it,
//     with Stop.
//   · The answer leads with what most sources say, and each finding says how many sources back it
//     ("4 of 6 sources"); it opens to the sources behind it, and to the ones that don't mention it.
//   · Where sources disagree, both are shown side by side with why they might differ, never averaged
//     into one number; the person can settle it.
//   · What no source covered is named ("No data on the EU team"), with a way to look further.
//   · A source can be left out, and the answer is combined again without it.
// One finding marked per claim is Citations; the list of every source is References; one source made
// shorter is Summary. The agent, the company and the people are invented. Everything is simulated.

export type AppId = "looker" | "zendesk" | "gmail" | "gong" | "slack";
export const APPS: { id: AppId; label: string; note: string }[] = [
  { id: "looker", label: "Usage dashboard", note: "Looker · Northwind workspace" },
  { id: "zendesk", label: "Zendesk", note: "Northwind's tickets" },
  { id: "gmail", label: "Gmail", note: "Your mail with northwind.com" },
  { id: "gong", label: "Gong", note: "Call recordings and transcripts" },
  { id: "slack", label: "Slack", note: "Channels you're in" },
];

export type SourceId = "dash" | "t4821" | "t4830" | "t4837" | "email" | "call" | "slack";
export type Kind = "data" | "ticket" | "mail" | "call" | "chat";
export type Source = { id: SourceId; app: AppId; kind: Kind; title: string; when: string };

export const SOURCES: Source[] = [
  { id: "dash", app: "looker", kind: "data", title: "Usage dashboard", when: "Last 30 days" },
  { id: "t4821", app: "zendesk", kind: "ticket", title: "Zendesk #4821", when: "18 Sep" },
  { id: "t4830", app: "zendesk", kind: "ticket", title: "Zendesk #4830", when: "2 Oct" },
  { id: "t4837", app: "zendesk", kind: "ticket", title: "Zendesk #4837", when: "9 Oct" },
  { id: "email", app: "gmail", kind: "mail", title: "Dana's email", when: "28 Nov" },
  { id: "call", app: "gong", kind: "call", title: "Call transcript", when: "3 Dec" },
];
/** Read only when the person searches Slack too (the EU gap). */
export const SLACK_SOURCE: Source = { id: "slack", app: "slack", kind: "chat", title: "#northwind on Slack", when: "11 Dec" };
export const sourceOf = (id: SourceId) => (id === "slack" ? SLACK_SOURCE : SOURCES.find((s) => s.id === id)!);

export type FindingId = "sso" | "reports" | "export" | "eu";
export type Finding = {
  id: FindingId;
  text: string;
  /** how the finding reads inside the one-line answer at the top */
  short: string;
  /** each source that backs it, with the words it rests on */
  backs: { id: SourceId; says: string }[];
};

export const FINDINGS: Finding[] = [
  {
    id: "sso", text: "Sign-ins broke after Northwind switched to Okta in September, and many people stopped trying.",
    short: "sign-ins broke after the Okta switch in September",
    backs: [
      { id: "dash", says: "Failed sign-ins up 6× since 14 Sep." },
      { id: "t4821", says: "\"SSO sends us back to the login page in a loop.\"" },
      { id: "t4837", says: "\"Still can't sign in since the SSO change.\"" },
      { id: "call", says: "Dana: \"Half the sales team gave up after the Okta switch.\"" },
    ],
  },
  {
    id: "reports", text: "The reporting team moved its weekly reports to Tableau.",
    short: "the reporting team moved to Tableau",
    backs: [
      { id: "dash", says: "Reports opened down 81% since August." },
      { id: "email", says: "\"Our reporting folks have moved to Tableau for now.\"" },
      { id: "call", says: "Dana: \"Reporting does its Monday pack in Tableau now.\"" },
    ],
  },
  {
    id: "export", text: "Large Excel exports time out, which may have pushed reporting away.",
    short: "large exports time out",
    backs: [{ id: "t4830", says: "\"Exporting the full workspace to Excel times out every time.\"" }],
  },
  {
    id: "eu", text: "The EU team paused its rollout until the data processing agreement is signed.",
    short: "the EU team paused its rollout",
    backs: [{ id: "slack", says: "Jordan: \"Berlin is on hold until legal signs the DPA.\"" }],
  },
];

/** Where two sources disagree: shown side by side, never averaged. */
export const CONFLICT = {
  topic: "Active seats",
  a: { id: "dash" as SourceId, value: "74 of 120", says: "Signed in at least once in the last 30 days." },
  b: { id: "email" as SourceId, value: "About 90", says: "\"About 90 of us still use it most weeks.\"" },
  why: "The dashboard counts sign-ins in the last 30 days. Dana may be counting everyone with a login.",
};
export type Seats = "both" | "dash" | "email";
export const SEAT_CHOICES: { id: Seats; label: string; note: string }[] = [
  { id: "both", label: "Keep both", note: "Show the two figures side by side." },
  { id: "dash", label: "Use 74 (usage dashboard)", note: "Counted from sign-ins. Dana's figure stays below." },
  { id: "email", label: "Use about 90 (Dana's email)", note: "Her estimate. The dashboard's stays below." },
];

/** What no source covered. */
export const GAPS = {
  eu: { text: "No data on the EU team, about 30 of the 120 seats.", why: "The dashboard covers the US workspace only, and Slack wasn't searched." },
  peers: { text: "Nothing on whether other customers dropped after the same Okta change." },
};

export const ASK = "Why is Northwind's usage dropping?";

export type Phase = "asking" | "reading" | "answer";

export type World = {
  phase: Phase;
  /** how many sources have been read (the reading step) */
  read: number;
  /** the reading step runs on by itself (after the person's own Send), not frozen by a state chip */
  auto: boolean;
  /** which apps Atlas reads for this question (the prompt box's Sources menu) */
  apps: Record<AppId, boolean>;
  /** sources the person left out of the answer */
  excluded: SourceId[];
  /** the finding opened to its sources */
  open: FindingId | null;
  seats: Seats;
  /** Slack was searched for the EU gap */
  slack: boolean;
  settings: { counts: boolean; single: "show" | "hide" };
  shared: { settled: Seats };
};

export const START: World = {
  phase: "asking", read: 0, auto: false,
  apps: { looker: true, zendesk: true, gmail: true, gong: true, slack: false },
  excluded: [], open: null, seats: "both", slack: false,
  settings: { counts: true, single: "show" },
  shared: { settled: "both" },
};

/** The sources in this answer: those from apps that were read, plus Slack if searched, minus any left out. */
export const readSources = (w: World) => [...SOURCES.filter((s) => w.apps[s.app]), ...(w.slack ? [SLACK_SOURCE] : [])];
export const included = (w: World) => readSources(w).filter((s) => !w.excluded.includes(s.id));
const has = (w: World, id: SourceId) => included(w).some((s) => s.id === id);

/** Each finding with the sources still backing it; a finding no included source backs drops out. */
export const findingsOf = (w: World) =>
  FINDINGS.map((f) => ({ ...f, by: f.backs.filter((b) => has(w, b.id)) }))
    .filter((f) => f.by.length > 0);

export const shown = (w: World) => {
  const all = findingsOf(w);
  return {
    main: all.filter((f) => f.by.length > 1 || w.settings.single === "show"),
    leftOut: all.filter((f) => f.by.length === 1 && w.settings.single === "hide"),
  };
};

/** The one-line answer at the top, built from the findings most sources back. */
export const headline = (w: World) => {
  const lead = findingsOf(w).filter((f) => f.by.length > 1).sort((x, y) => y.by.length - x.by.length).map((f) => f.short);
  if (!lead.length) return "The sources don't agree enough to name one main cause.";
  if (lead.length === 1) return `Usage is dropping mainly because ${lead[0]}.`;
  return `Usage is dropping mainly for two reasons: ${lead[0]}, and ${lead[1]}.`;
};

export const conflictShown = (w: World) => has(w, CONFLICT.a.id) && has(w, CONFLICT.b.id);
export const count = (n: number, total: number) => (n === 1 ? `Only 1 of ${total} sources` : `${n} of ${total} sources`);
