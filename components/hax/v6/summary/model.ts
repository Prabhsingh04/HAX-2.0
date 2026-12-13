// Summary's data: pure, with no React. Built on 13 Dec from how agentic tools summarize a long source:
//   · Claude and ChatGPT take a PDF dropped in the prompt box (a chip with its name and page count),
//     read it, and answer with the main point first, then the key points.
//   · Claude and ChatGPT both cite the part of a file an answer came from; here each key point carries
//     the page it came from, which opens the passage in place.
//   · ChatGPT's answer menu rewrites an answer shorter or longer (Try again ▸ Shorter / Longer), keeping
//     the first as 1 / 2; Claude's styles (Concise, Explanatory) set the default length.
//   · Both say when part of a file couldn't be read (scanned pages with no text, images).
//   · Codex ends a task with a summary of what changed, file by file, before the diff.
//   So: the PDF is a chip in the box; while reading, one live line counts the pages and Send is Stop;
//   the summary leads with the main point, then 3 to 5 key points, each with its page; a note says what
//   was left out or couldn't be read; Adjust (a menu on the answer) writes a shorter, longer or prose
//   version and keeps the first; follow-up chips dig into a section; in a channel the summary is posted
//   with its pages and its gaps, and anyone can ask about the report in the thread.
// The agent, the company, the report and the people are invented for the example. Everything is simulated.

export const DOC = { name: "Q4 Customer Health Report.pdf", pages: 42, size: "3.1 MB" };
export const ASK = "Summarize this for Thursday's review";

export type Length = "short" | "medium" | "detailed";
export type Format = "bullets" | "prose";
export type Version = { length: Length; format: Format };

export const LEAD = "Churn risk is concentrated: three accounts hold €320k of the €410k at risk, and all three renew before the end of March.";

export type Point = { text: string; page: number; detail: string; section: string; quote: string };
export const POINTS: Point[] = [
  { text: "Northwind and Bluefin cut active seats by more than 30% since November.", page: 6, section: "Account health",
    detail: "Northwind went from 412 to 255 seats, Bluefin from 180 to 124; both cuts followed the billing change.",
    quote: "Northwind: 412 → 255 active seats (−38%). Bluefin: 180 → 124 (−31%). Both declines begin the week of the 18 Nov billing release." },
  { text: "Kestrel's champion left in January, and no new sponsor is named.", page: 9, section: "Stakeholders",
    detail: "Their renewal call on 21 Mar has no owner on Kestrel's side yet.",
    quote: "Kestrel: executive sponsor (Head of Ops) departed 8 Jan. No replacement sponsor identified as of report date." },
  { text: "Net revenue retention fell from 104% to 97% over the quarter.", page: 3, section: "Summary metrics",
    detail: "Expansion held steady; the drop is almost all from contraction in the three accounts above.",
    quote: "NRR: 104% (Q3) → 97% (Q4). Gross expansion flat at 6%; contraction up from 2% to 9%." },
  { text: "Support tickets from at-risk accounts doubled, mostly about the new billing page.", page: 14, section: "Support",
    detail: "62 of the 118 tickets mention invoices or seat counts.",
    quote: "At-risk cohort tickets: 57 (Q3) → 118 (Q4). Top theme: billing page (62 tickets, 53%)." },
  { text: "The report recommends an executive call with each of the three before renewal.", page: 28, section: "Recommendations",
    detail: "It also suggests freezing further billing changes until February.",
    quote: "Recommendation 1: executive-level call with Northwind, Bluefin and Kestrel ahead of renewal. Recommendation 2: freeze billing UI changes until February." },
];
/** Short keeps the three that carry the main point. */
const SHORT = [0, 1, 4];
export const pointsOf = (v: Version) => (v.length === "short" ? SHORT.map((i) => POINTS[i]) : POINTS);

export const LEFT_OUT = { scanned: "31–34", appendix: "38–42" };
export const leftOut = (pages: boolean) =>
  `I couldn't read pages ${LEFT_OUT.scanned}: they're scanned images with no text. I left out the appendix usage tables${pages ? ` (pp. ${LEFT_OUT.appendix})` : ""}.`;

export const LENGTH_LABEL: Record<Length, string> = { short: "Short", medium: "Medium", detailed: "Detailed" };
export const versionLabel = (v: Version) => `${LENGTH_LABEL[v.length]} · ${v.format === "prose" ? "prose" : `${pointsOf(v).length} points`}`;

/** The summary's text, for word counts and Copy. */
export const textOf = (v: Version) => {
  const pts = pointsOf(v).map((p) => (v.length === "detailed" ? `${p.text} ${p.detail}` : p.text));
  return [LEAD, ...pts].join(" ");
};
export const wordsOf = (v: Version) => textOf(v).split(/\s+/).filter(Boolean).length;

export type FollowId = "northwind" | "q3" | "actions";
export type Follow = { id: FollowId; label: string; answer: string; pages: number[] };
export const FOLLOWS: Follow[] = [
  { id: "northwind", label: "Dig into Northwind (pp. 6–8)", pages: [6, 7, 8],
    answer: "Northwind's drop is in two teams: Support went from 160 to 70 seats and Finance from 90 to 40. The report links both to the billing release on 18 Nov, and their renewal is on 14 Feb, the first of the three." },
  { id: "q3", label: "What changed since Q3?", pages: [3, 14],
    answer: "Three things moved: retention fell from 104% to 97%, contraction rose from 2% to 9%, and support tickets from at-risk accounts doubled. Expansion stayed at 6%." },
  { id: "actions", label: "List the recommended actions", pages: [28, 29],
    answer: "1. An executive call with Northwind, Bluefin and Kestrel before each renewal. 2. Freeze billing page changes until February. 3. Name a new sponsor at Kestrel by the end of January." },
];
export const followOf = (id: FollowId) => FOLLOWS.find((f) => f.id === id)!;

/** Reading moves this many pages per tick. */
export const PAGES_PER_TICK = 6;

export type Phase = "attached" | "reading" | "stopped" | "done";
export type World = {
  phase: Phase;
  read: number; // pages read so far
  versions: Version[];
  shown: number;
  source: number | null; // a point's page open (its index in POINTS)
  asked: FollowId[];
  // settings
  length: Length;
  format: Format;
  pages: boolean; // show the page for each point
  // shared
  thread: boolean; // Jordan asked in the thread
};
export const START: World = { phase: "attached", read: 0, versions: [], shown: 0, source: null, asked: [], length: "medium", format: "bullets", pages: true, thread: false };

/** The next version from Adjust; earlier versions are kept. */
export const adjust = (v: Version, how: "shorter" | "longer" | "format"): Version =>
  how === "shorter" ? { ...v, length: v.length === "detailed" ? "medium" : "short" }
  : how === "longer" ? { ...v, length: v.length === "short" ? "medium" : "detailed" }
  : { ...v, format: v.format === "prose" ? "bullets" : "prose" };
