// Searching & Filtering's data: pure, with no React. Rebuilt on 8 Dec from how products turn plain
// requests into searches:
//   · Atlassian Intelligence in Jira turns a plain-language search into JQL, shows the query, and lets you
//     edit it before or after it runs.
//   · Issue trackers and mail clients show filters as chips you can change or remove one by one.
//   · When a word could mean more than one thing (“my team”, “last week”), a guess hidden inside a query
//     gives wrong results that look right.
//   So: the request becomes visible filters, one chip each; anything ambiguous is asked, not guessed;
//   each chip can be changed or removed and the count updates; no results says which filter to drop; the
//   query is one click away; and a shared view shows its filters and only what each person can open.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const ASK = "open checkout bugs from last week for my team";

export type Team = "Payments" | "Growth" | "both";
export type Created = "week" | "today";
export type Ticket = { id: string; title: string; type: "Bug" | "Task"; status: "Open" | "Done"; team: "Payments" | "Growth"; day: number };
// days in December; "last week" is 1–7 Dec, "today" is 8 Dec
export const TICKETS: Ticket[] = [
  { id: "PAY-214", title: "Checkout fails on retry for some cards", type: "Bug", status: "Open", team: "Payments", day: 3 },
  { id: "PAY-209", title: "EU card payments time out at checkout", type: "Bug", status: "Open", team: "Payments", day: 2 },
  { id: "PAY-198", title: "Checkout button cut off on small screens", type: "Bug", status: "Open", team: "Payments", day: -6 },
  { id: "GRO-77", title: "Checkout upsell shows twice", type: "Bug", status: "Open", team: "Growth", day: 4 },
  { id: "PAY-205", title: "Checkout receipt email arrives late", type: "Bug", status: "Done", team: "Payments", day: 1 },
  { id: "PAY-211", title: "Add Apple Pay to checkout", type: "Task", status: "Open", team: "Payments", day: 5 },
];
export const when = (d: number) => (d > 0 ? `${d} Dec` : `${30 + d} Nov`);

export type Filters = { text: boolean; type: boolean; status: boolean; created: Created | null; team: Team | null };
export const PARSED: Filters = { text: true, type: true, status: true, created: "week", team: null };

export const match = (f: Filters) =>
  f.team === null ? [] : TICKETS.filter((t) =>
    (!f.text || t.title.toLowerCase().includes("checkout")) &&
    (!f.type || t.type === "Bug") &&
    (!f.status || t.status === "Open") &&
    (f.created === null || (f.created === "week" ? t.day >= 1 && t.day <= 7 : t.day === 8)) &&
    (f.team === "both" || t.team === f.team));

export const LABEL = {
  text: "Text has “checkout”",
  type: "Type: Bug",
  status: "Status: Open",
  created: (c: Created) => (c === "week" ? "Created 1–7 Dec (last week)" : "Created today"),
};

export const jql = (f: Filters) => [
  f.text && `text ~ "checkout"`,
  f.type && `type = Bug`,
  f.status && `status = Open`,
  f.created === "week" && `created >= "2026-12-01" AND created <= "2026-12-07"`,
  f.created === "today" && `created >= startOfDay()`,
  f.team && f.team !== "both" && `team = ${f.team}`,
  f.team === "both" && `team in (Payments, Growth)`,
].filter(Boolean).join(" AND ");

export type World = { f: Filters; asked: Created; assumed: boolean; query: boolean; saved: boolean; askAmbiguous: boolean; showQuery: boolean };
export const START: World = { f: PARSED, asked: "week", assumed: false, query: false, saved: false, askAmbiguous: true, showQuery: false };
