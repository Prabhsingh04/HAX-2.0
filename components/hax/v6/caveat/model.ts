// Caveat's data: pure, with no React. Rebuilt on 8 Dec from how assistants say their output may be
// wrong:
//   · ChatGPT ("ChatGPT can make mistakes. Check important info.") and Claude ("Claude can make
//     mistakes. Please double-check responses.") keep one quiet line under the prompt box, the same
//     for every answer. Seen every time, it's soon not read.
//   · Gemini's "Double-check response" searches Google for each statement and highlights it: green
//     where it found similar content, orange where it found different or no content, with a link.
//   · Agents that act (send, publish, merge) seldom say, at that moment, which parts of the work
//     they aren't sure of.
//   · So the warning is generic, sits far from the claim it's about, says nothing about how to
//     check, and doesn't come back at the moment the work is used. Here one quiet line stays under
//     the input; the agent marks the specific claims it isn't sure of, says why and how to check
//     each; it can check one itself and say what it found or changed; and before the work goes
//     out, it lists what is still unchecked without blocking the send.
// The report, the figures and the sheet are invented for the example. Everything is simulated.

export const AGENT = "Atlas";
export const FOOTNOTE = `${AGENT} can make mistakes. Check important details.`;
export const REQUEST = "Draft the board update on Q3 churn.";
export const TITLE = "Board update · Q3 churn";
export const AUDIENCE = { name: "the board", count: 9 };

export type ClaimId = "forecast" | "annual";
export type Claim = {
  id: ClaimId;
  text: string;
  why: string;
  how: string;
  result: { kind: "matched" | "changed"; note: string; text?: string };
};

// the update, line by line; lines with a claim id are the ones the agent isn't sure of
export const LINES: { text: string; claim?: ClaimId }[] = [
  { text: "Churn rose from 2.1% to 2.8% in Q3, mostly in the Starter plan." },
  { text: "Price was the top reason given (41% of exits)." },
  { text: "Annual plans held steady at 0.9%.", claim: "annual" },
  { text: "With the new Starter price, churn should fall below 2% by Q1.", claim: "forecast" },
];

export const CLAIMS: Claim[] = [
  {
    id: "annual",
    text: "Annual plans held steady at 0.9%.",
    why: "I worked this out from the churn sheet, and may have used the wrong rows.",
    how: "Check rows 12–18 of the Q3 churn sheet.",
    result: { kind: "matched", note: "Matches the churn sheet: 0.9% (rows 12–18)." },
  },
  {
    id: "forecast",
    text: "With the new Starter price, churn should fall below 2% by Q1.",
    why: "It's my projection from one quarter of data, not a measured figure.",
    how: "Compare it with finance's Q1 forecast, or call it a guess.",
    result: { kind: "changed", note: "Finance forecasts 2.4% for Q1, not below 2%. I changed the line and named the source.", text: "Finance forecasts churn of 2.4% in Q1 (finance plan, 2 Dec)." },
  },
];

export type Status = "open" | "checking" | "matched" | "changed" | "marked";
export type World = { status: Record<ClaimId, Status>; open: ClaimId | null; sent: boolean };
export const START: World = { status: { annual: "open", forecast: "open" }, open: null, sent: false };

export const claim = (id: ClaimId) => CLAIMS.find((c) => c.id === id)!;
export const unchecked = (w: World) => CLAIMS.filter((c) => w.status[c.id] === "open" || w.status[c.id] === "checking");
export const lineText = (w: World, l: (typeof LINES)[number]) => (l.claim && w.status[l.claim] === "changed" ? claim(l.claim).result.text! : l.text);
