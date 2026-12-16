// Describe's data: pure, with no React. Built on 16 Dec from how people ask Claude, ChatGPT and Codex
// to describe something they already have:
//   · Attach a chart or screenshot and ask "What's in this?" or "Explain this chart": the reply says
//     what the image shows, reads values off it, and says when a part is cropped or too small to read.
//   · Alt text: a one-line description to paste into a slide, a doc or a post, with Copy.
//   · Point at a part ("what's this dip?") and get an answer about only that part.
//   · Codex's "explain this file": a config or a CSV put into plain words, column by column, saying
//     what the file doesn't explain.
// Describe is asked for: the person picks how (Short, Detailed, For a screen reader, Explain the trend).
// Unlike Visual Input (attaching an image as input to some other task) and Summary (shortening a long
// source), the description is the result. The agent, the company and the people are invented.

export type Subject = "chart" | "file";
export type Mode = "short" | "detailed" | "reader" | "trend";
export type Dest = "deck" | "post";

export const MODES: { id: Mode; label: string; note: string; file?: string }[] = [
  { id: "short", label: "Short", note: "One line, for alt text.", file: "One line." },
  { id: "detailed", label: "Detailed", note: "What it shows, its values, and what can't be read." },
  { id: "reader", label: "For a screen reader", note: "Written to be heard, in reading order." },
  { id: "trend", label: "Explain the trend", note: "What changed, by how much, and what it may mean." },
];
export const modeLabel = (m: Mode) => MODES.find((x) => x.id === m)!.label;

// The chart: a cropped screenshot of the Q4 usage dashboard. The y-axis label is cut off at the left
// edge, and the note under the chart is too small to read.
export const IMAGE = { name: "q4-usage.png", size: "1280 × 640", title: "Weekly active users, Q4 2026" };
export const WEEKS = ["5 Oct", "12 Oct", "19 Oct", "26 Oct", "2 Nov", "9 Nov", "16 Nov", "23 Nov", "30 Nov", "7 Dec", "14 Dec", "21 Dec", "28 Dec"];
export const VALUES = [4.1, 4.3, 4.4, 4.7, 4.9, 5.2, 5.6, 4.8, 5.5, 5.8, 6.0, 6.2, 5.9];
export const TARGET = 5.5;

export const ASK_CHART = "What's in this chart?";
export const ASK_FILE = "Explain this file in plain words";

export type Part = { id: string; label: string; ask: string; answer: string; region?: [number, number, number, number] };

/** Parts of the chart a person can point at; region is x, y, w, h in the chart's 520 × 260 box. */
export const CHART_PARTS: Part[] = [
  { id: "dip", label: "The dip in late November", region: [282, 40, 52, 170],
    ask: "What's happening at the dip in late November?",
    answer: "In the week of 23 Nov the line falls from 5.6 to 4.8, down 14%. It's the only fall in the quarter, and it's back to 5.5 the week after. The chart doesn't say why. A holiday week is one guess; the note under the chart might explain it, but I can't read it." },
  { id: "target", label: "The dashed line", region: [40, 88, 470, 22],
    ask: "What's the dashed line?",
    answer: "A flat dashed line at 5.5, labelled Target. The usage line meets it in the week of 30 Nov and stays above it from 7 Dec. The chart doesn't say whether it's a weekly target or one for the end of the quarter." },
  { id: "yaxis", label: "The y-axis", region: [0, 28, 40, 186],
    ask: "What does the y-axis say?",
    answer: "The ticks read 4, 5 and 6. The label to their left is cut off at the edge of the screenshot: only part of one letter shows, so I can't read it. I've taken the ticks as thousands of users, but that's a guess. Attach the uncropped chart and I'll confirm." },
  { id: "footnote", label: "The note under the chart", region: [40, 236, 300, 22],
    ask: "What does the note under the chart say?",
    answer: "It's one line of very small grey text, about 40 characters long. At this size I can't make out any words, so I won't guess what it says." },
];

/** What the description can't read, shown with every chart description. */
export const UNREADABLE = [
  { part: "yaxis", text: "The y-axis label is cut off at the left edge, so I can't confirm the unit. I've read the ticks (4 to 6) as thousands of users." },
  { part: "footnote", text: "The note under the chart is too small to read." },
];

export const CHART: Record<Mode, string[]> = {
  short: ["Line chart of weekly active users in Q4 2026, rising from about 4,100 to 6,200, with one dip in the week of 23 Nov."],
  detailed: [
    `A line chart titled "${IMAGE.title}". One line covers the 13 weeks from 5 Oct to 28 Dec, and a dashed line labelled Target sits at 5.5.`,
    "The line climbs from about 4.1 in early October to 5.6 in the week of 16 Nov, drops to 4.8 the next week, then recovers. It passes the target in early December, peaks at 6.2 in the week of 21 Dec, and ends at 5.9.",
    "I'm sure of the title, the dates and the shape. The values are read off the grid, so they may be off by about 0.1.",
  ],
  reader: [
    `Chart: ${IMAGE.title}. A line chart of 13 weeks, from 5 October to 28 December.`,
    "Overall, it rises from 4.1 to 5.9, with one fall.",
    "Week of 16 November: 5.6. Week of 23 November: 4.8, the only fall. Week of 21 December: 6.2, the highest.",
    "A dashed target line is at 5.5. Usage stays above it from the week of 7 December.",
  ],
  trend: [
    "Up 44% over the quarter: from about 4,100 a week in early October to 5,900 at the end of December, if the ticks are thousands.",
    "Growth is steady, about 0.25 a week, until the week of 23 Nov, which falls 14%. It recovers the week after.",
    "It has stayed above the 5.5 target since the week of 7 Dec.",
  ],
};
export const TREND_GUESS = "The dip lines up with the US Thanksgiving week. The chart doesn't say why.";

export const ALT = CHART.short[0];
export const DESTS: { id: Dest; label: string; note: string }[] = [
  { id: "deck", label: "Q4 review deck · slide 4", note: "The chart has no alt text there yet." },
  { id: "post", label: "#q4-review · Maya's post", note: "Posted this morning, without alt text." },
];
export const destLabel = (d: Dest) => DESTS.find((x) => x.id === d)!.label;

// The file: the CSV behind the chart, explained in plain words (Codex's "explain this file").
export const FILE = { name: "q4-usage.csv", size: "13 rows · 4 columns" };
export const CSV_LINES = [
  "week,wau,region,flag",
  "2026-10-05,4112,EU-W,",
  "2026-10-12,4290,EU-W,",
  "…",
  "2026-11-23,4803,EU-W,B2",
  "…",
  "2026-12-28,5911,EU-W,X",
];
export const COLUMNS = ["week", "wau", "region", "flag"];

export const FILE_PARTS: Part[] = [
  { id: "week", label: "The week column", ask: "What's in the week column?",
    answer: "The date each week starts, written year-month-day. The 13 dates run from 5 Oct to 28 Dec, one week apart, with no gaps." },
  { id: "wau", label: "The wau column", ask: "What does wau mean?",
    answer: "Weekly active users: how many people used the product that week. It's a plain count, from 4,112 to 5,911, so the chart's ticks were in thousands." },
  { id: "region", label: "The region column", ask: "What's in the region column?",
    answer: "EU-W in all 13 rows, so this file covers one region only. If the chart was meant to show every region, this isn't its full data." },
  { id: "flag", label: "The flag column", ask: "What does the flag column mean?",
    answer: "It's empty in 11 rows. The week of 23 Nov says B2 and the week of 28 Dec says X. The file has no key for these codes, so I can't tell what they mean. Whoever exports it would know." },
];

export const FILE_TEXT: Record<Exclude<Mode, "reader">, string[]> = {
  short: ["A weekly export of Q4 2026 active users for EU-W: 13 rows with the week, a user count, the region and an unexplained flag."],
  detailed: [
    "This is a weekly usage export: 13 rows, one for each week of Q4 2026, from 5 Oct to 28 Dec.",
    "Each row has the date the week starts (week), how many people used the product that week (wau), the region, and an optional flag.",
    "It's the data behind the Q4 chart: wau goes from 4,112 to 5,911, with a low of 4,803 in the week of 23 Nov.",
  ],
  trend: [
    "wau rises 44%, from 4,112 to 5,911. The one fall is the week of 23 Nov, at 4,803.",
    "That week is also the first row with a flag (B2), so the flag may mark something unusual about it.",
  ],
};
export const FILE_UNCLEAR = [
  { part: "flag", text: "flag has two codes, B2 and X, and the file has no key for them, so I can't say what they mean." },
  { part: "region", text: "region is EU-W in every row, so this may not be all of the data behind the chart." },
];

export const partsOf = (s: Subject) => (s === "chart" ? CHART_PARTS : FILE_PARTS);
export const partOf = (s: Subject, id: string | null) => partsOf(s).find((p) => p.id === id) ?? null;

export type World = {
  subject: Subject;
  sent: boolean;
  mode: Mode;
  /** the part the person pointed at, if any */
  part: string | null;
  copied: boolean;
  inserted: Dest | null;
  /** the screen-reader description's data table is open */
  data: boolean;
  settings: { mode: Exclude<Mode, "trend">; alt: boolean; readerData: boolean };
  shared: { described: boolean; asked: boolean };
};

export const START: World = {
  subject: "chart", sent: false, mode: "detailed", part: null, copied: false, inserted: null, data: false,
  settings: { mode: "detailed", alt: true, readerData: true },
  shared: { described: false, asked: false },
};

/** "The dip in late November" → "the dip in late November" */
export const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
