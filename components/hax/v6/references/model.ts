// References' data: pure, with no React. Built on 13 Dec from how agentic tools list the sources behind
// one answer (Citations is the marker beside a claim; this is the whole list):
//   · ChatGPT puts a “Sources” button under an answer, with the sites' icons stacked on it; it opens a
//     side panel that lists the sources it cited first, then “More” that it read but didn't cite.
//   · Claude shows “Searched the web” above the answer, which opens to each query and its results,
//     and a “Used in this session” panel listing the tools and files it used.
//   · Codex lists the files it read for a task, beside the ones it changed.
//   So: a row above the answer opens to each search and each file Atlas read; a Sources button under
//   it opens a panel in three groups (cited, read but not cited, couldn't open); every source has its
//   title, where it's from, its date and whether it was cited; the person's own files and connected
//   apps are labelled as theirs; an old source says how old; and a source can be left out, with the
//   answer written again without it. In a channel, others see the same list, but someone's own files
//   stay theirs (they can ask for access) and private email isn't shared.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Kind = "web" | "file" | "app" | "email";
export type Group = "cited" | "more" | "failed";
export type SourceId = "reuters" | "freight" | "notes" | "crm" | "pricing" | "dana" | "guide" | "ft";

export type Source = {
  id: SourceId; kind: Kind; group: Group;
  title: string; site: string; date: string;
  mark: string; // the letter on its little icon
  /** what it gave the answer, for a cited source */
  used?: string;
  /** why it couldn't be read */
  failed?: string;
  /** said beside a source that may be out of date */
  old?: string;
  /** the search that found it (web), or the tool that read it */
  via: string;
};

export const KIND_LABEL: Record<Kind, string> = { web: "Web", file: "Your file", app: "Connected app", email: "Your email" };

export const SOURCES: Source[] = [
  { id: "reuters", kind: "web", group: "cited", title: "Northwind Logistics to cut 8% of European staff", site: "reuters.com", date: "2 Dec 2026", mark: "R", via: "q1", used: "The 8% staff cut in Europe." },
  { id: "freight", kind: "web", group: "cited", title: "Northwind posts Q3 revenue up 4% on contract wins", site: "freightweekly.com", date: "14 Nov 2026", mark: "F", via: "q1", used: "Q3 revenue up 4%." },
  { id: "notes", kind: "file", group: "cited", title: "Northwind renewal notes", site: "Google Drive · Doc", date: "Edited 4 Dec 2026", mark: "D", via: "Drive", used: "Dana wants a one-year term." },
  { id: "crm", kind: "app", group: "cited", title: "Northwind · Renewal opportunity", site: "Salesforce", date: "Updated 9 Dec 2026", mark: "S", via: "Salesforce", used: "Renewal due 14 Feb, €180k a year." },
  { id: "pricing", kind: "file", group: "cited", title: "Northwind pricing 2024", site: "Google Drive · Sheet", date: "Edited 12 Mar 2024", mark: "D", via: "Drive", used: "The 10% discount given in 2024.", old: "Last edited 21 months ago" },
  { id: "dana", kind: "email", group: "more", title: "Re: Renewal timing", site: "Gmail · Dana Ito", date: "8 Dec 2026", mark: "G", via: "Gmail" },
  { id: "guide", kind: "web", group: "more", title: "Choosing a transport management system in 2026", site: "logisticsmgmt.com", date: "3 Sep 2025", mark: "L", via: "q2" },
  { id: "ft", kind: "web", group: "failed", title: "Freight forwarders squeeze software budgets", site: "ft.com", date: "28 Nov 2026", mark: "F", via: "q1", failed: "Paywall: Atlas couldn't read it, so nothing in the answer comes from it." },
];
export const sourceOf = (id: SourceId) => SOURCES.find((s) => s.id === id)!;

/** What Atlas searched, and the files and apps it read, in order: Claude's “Searched the web” row. */
export type Query = { id: "q1" | "q2"; text: string };
export const QUERIES: Query[] = [
  { id: "q1", text: "Northwind Logistics news December 2026" },
  { id: "q2", text: "Northwind Logistics transport software vendors" },
];
export const READ_STEPS: { tool: string; what: string; id: SourceId }[] = [
  { tool: "Drive", what: "Read", id: "notes" },
  { tool: "Drive", what: "Read", id: "pricing" },
  { tool: "Salesforce", what: "Looked up", id: "crm" },
  { tool: "Gmail", what: "Read", id: "dana" },
];

/** Claude's “Used in this session”: each tool, with what it was used for. */
export const USED = [
  { tool: "Web search", detail: "2 searches · 6 results" },
  { tool: "Google Drive", detail: "2 files" },
  { tool: "Salesforce", detail: "1 record" },
  { tool: "Gmail", detail: "1 thread" },
];

export const ASK = "Is Northwind likely to renew, and what should I offer?";
export const ANSWER = [
  "Likely to renew, but expect pressure on price. Northwind is cutting 8% of its European staff, though Q3 revenue was up 4%.",
  "Your notes say Dana wants a one-year term, and the renewal is due on 14 Feb at €180k a year. Offer one year with an option to extend, and keep the 10% discount from 2024.",
];
/** The answer written again without one cited source. */
export const ANSWER_WITHOUT: Partial<Record<SourceId, string[]>> = {
  reuters: [
    "Likely to renew. Q3 revenue was up 4%, and nothing I found points to cuts.",
    ANSWER[1],
  ],
  freight: [
    "Likely to renew, but expect pressure on price: Northwind is cutting 8% of its European staff.",
    ANSWER[1],
  ],
  notes: [
    ANSWER[0],
    "The renewal is due on 14 Feb at €180k a year. Without your notes I don't know what term Dana wants; offer the current term, and keep the 10% discount from 2024.",
  ],
  crm: [
    ANSWER[0],
    "Your notes say Dana wants a one-year term. Offer one year with an option to extend, and keep the 10% discount from 2024. Without Salesforce I don't have the renewal date or its value.",
  ],
  pricing: [
    ANSWER[0],
    "Your notes say Dana wants a one-year term, and the renewal is due on 14 Feb at €180k a year. Offer one year with an option to extend. Without the 2024 pricing sheet I can't suggest a discount: your notes don't name one.",
  ],
};
export const answerFor = (left: SourceId | null) => (left && ANSWER_WITHOUT[left]) || ANSWER;

export type World = {
  searches: boolean; // the “Searched the web” row opened
  panel: boolean; // the Sources panel open
  session: boolean; // “Used in this session” open
  leftOut: SourceId | null; // a source left out, the answer written again without it
  showSearches: boolean; // settings: show what Atlas searched above each answer
  showMore: boolean; // settings: list sources it read but didn't cite
  asked: boolean; // shared: Jordan asked Maya for access
};
export const START: World = { searches: false, panel: false, session: false, leftOut: null, showSearches: true, showMore: true, asked: false };

export const counts = (w: World) => {
  const live = SOURCES.filter((s) => s.id !== w.leftOut);
  return {
    cited: live.filter((s) => s.group === "cited").length,
    more: live.filter((s) => s.group === "more").length,
    failed: live.filter((s) => s.group === "failed").length,
  };
};
