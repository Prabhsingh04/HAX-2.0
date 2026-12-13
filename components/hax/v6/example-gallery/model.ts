// Example Gallery's data: pure, with no React. Rebuilt on 8 Dec from how agent products show what
// they can do before you start:
//   · Claude's artifact gallery shows finished apps and documents; “Customize” opens the example's
//     prompt in a new chat to change. Community galleries for app builders let you open a project
//     and remix it.
//   · Codex suggests starter tasks (explain the codebase, find and fix a bug) on an empty screen.
//   · ChatGPT's GPT store shows what a GPT can do, who built it, and which actions or data it uses.
//   · For an agent, what matters before starting is what the example will touch (mail, calendar,
//     files), whether it reads, changes or sends, how long it takes, and whether a needed connection
//     is missing; and the example's result came from sample data, not yours. So each example shows
//     those, opens to show its ask, steps and result, and starts as an editable ask on your own data.
// The agent, the company and the examples are invented for the example. Everything is simulated.

export type Kind = "docs" | "data" | "email";
export const FILTERS: { id: "all" | Kind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "docs", label: "Documents" },
  { id: "data", label: "Data" },
  { id: "email", label: "Email" },
];

export type Example = {
  id: string; kind: Kind; title: string; ask: string; uses: string[]; needs?: string; effect: string; time: string;
  steps: string[]; result: string;
};

export const EXAMPLES: Example[] = [
  {
    id: "prep", kind: "docs", title: "Brief me before tomorrow's meetings",
    ask: "Brief me before tomorrow's meetings: who's coming, what we last discussed, and anything I promised.",
    uses: ["Calendar", "Mail", "Drive"], effect: "Only reads", time: "About 1 min",
    steps: ["Read tomorrow's 4 meetings in Calendar", "Read the last thread with each guest in Mail", "Read the 2 docs linked in the invites"],
    result: "4 meetings. 10:00 Northwind renewal: Jordan asked for a 2-year price; you promised a reply by Friday.",
  },
  {
    id: "pipeline", kind: "data", title: "Weekly pipeline report",
    ask: "Make this week's pipeline report: new deals, deals that moved stage, and deals at risk, as a chart and a table.",
    uses: ["Salesforce", "Sheets"], needs: "Salesforce", effect: "Reads, then makes a new sheet", time: "About 3 min",
    steps: ["Read open deals in Salesforce", "Compared them with last week's report", "Made a new sheet with a chart"],
    result: "12 new deals ($240k), 7 moved stage, 3 at risk: no reply in 14 days.",
  },
  {
    id: "followup", kind: "email", title: "Follow-up emails after a call",
    ask: "Draft follow-up emails to everyone on today's 3pm call, with the next steps we agreed.",
    uses: ["Calendar", "Mail"], effect: "Drafts; sends only with your OK", time: "About 2 min",
    steps: ["Read the 3pm call's guests in Calendar", "Read the call notes", "Drafted 3 emails, not sent"],
    result: "3 drafts, each with the two next steps you agreed and a date.",
  },
  {
    id: "quotes", kind: "docs", title: "Compare three vendor quotes",
    ask: "Compare the three vendor quotes in the Procurement folder: price, terms and what's missing.",
    uses: ["Drive"], effect: "Only reads", time: "About 2 min",
    steps: ["Read 3 quotes in Drive", "Lined up price, terms and support", "Listed what each quote leaves out"],
    result: "Brightline is cheapest over 2 years; Ostara leaves out support hours.",
  },
];

export const TEAM: { id: string; title: string; by: string; when: string; ask: string; hidden: string }[] = [
  { id: "renewal", title: "Renewal risk summary", by: "Jordan Lee", when: "3 Dec", ask: "Summarize renewal risk for accounts renewing next quarter: usage, open tickets and last contact.", hidden: "Customer names and amounts hidden" },
  { id: "onboarding", title: "New hire first-week plan", by: "Ava Patel", when: "1 Dec", ask: "Plan a new hire's first week from the onboarding checklist and their manager's calendar.", hidden: "Names hidden" },
];

export type Step = "browse" | "open" | "started";
export type World = { step: Step; filter: "all" | Kind; open: string | null; connected: boolean; draft: string; ran: boolean };
export const START: World = { step: "browse", filter: "all", open: null, connected: false, draft: "", ran: false };
export const byId = (id: string | null) => EXAMPLES.find((e) => e.id === id) ?? null;
