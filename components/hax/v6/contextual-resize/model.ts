// Contextual Resize's data: pure, with no React. Built on 17 Dec from how Claude, ChatGPT and Codex
// change the layout when a reply turns into something long, and hand the person the controls:
//   · ChatGPT opens canvas beside the chat when a reply becomes a long document or code; the chat
//     narrows to a column on the left.
//   · Claude opens the artifact in a panel on the right; it can go full screen or close, leaving a
//     card in the chat that opens it again.
//   · Codex shows the diff or terminal panel only while it's relevant, and folds it away after.
//   · The split can be dragged to a new width, and the apps remember it; on a phone or a narrow
//     window the panel is a full-screen view with Back.
// So the layout change is offered (or made, with a one-line reason and Undo, if the person chose
// that), sized by drag, keys or presets, made full width or folded back into a card, and remembered.
// The agent, the company and the people are invented for the example. Everything is simulated.

/** Where the proposal is: in the reply, beside the chat, full width, or folded into a card. */
export type Layout = "inline" | "split" | "full" | "chip";
export type LongDocs = "ask" | "always" | "never";

export type World = {
  layout: Layout;
  /** the "Open side by side?" offer under the reply (inline only) */
  offer: boolean;
  /** who opened the panel: the person, after the offer, or Atlas, as the person chose */
  by: "person" | "atlas" | null;
  /** the one-line reason with Undo is still showing */
  reason: boolean;
  /** the document panel's share of the width, in percent (33 to 67) */
  size: number;
  /** a narrow window, such as a phone: the panel becomes a full-screen view with Back */
  narrow: boolean;
  /** "Always do this" was picked from the reason line */
  remembered: boolean;
  settings: { longDocs: LongDocs; rememberSize: boolean };
  shared: { opened: "beside" | "full" | null };
};

export const MIN = 33;
export const MAX = 67;
export const PRESETS = [
  { size: 33, label: "1/3", note: "More room for the chat" },
  { size: 50, label: "1/2", note: "Even split" },
  { size: 67, label: "2/3", note: "More room to read" },
] as const;

/** The width in words: a preset's fraction, or a percent between them. */
export const sizeLabel = (n: number) => PRESETS.find((p) => Math.abs(p.size - n) <= 1)?.label ?? `${Math.round(n)}%`;
export const clamp = (n: number) => Math.max(MIN, Math.min(MAX, Math.round(n)));
/** Dragging snaps to a preset within 3 points of it. */
export const snap = (n: number) => PRESETS.find((p) => Math.abs(p.size - n) <= 3)?.size ?? clamp(n);

export const START: World = {
  layout: "inline", offer: true, by: null, reason: false, size: 50, narrow: false, remembered: false,
  settings: { longDocs: "ask", rememberSize: true },
  shared: { opened: null },
};

export const ASK = "Write the Northwind renewal proposal for Dana: both options, pricing and next steps";
export const INTRO = "Here's the proposal, with both options, pricing and next steps.";
export const TITLE = "Northwind renewal proposal";
export const META = "Document · 6 sections · about 1,100 words";

export const DOC: { h: string; p: string }[] = [
  { h: "Summary", p: "Northwind renews on 14 Feb. We propose two ways to set up next year, both keeping the support team Dana's people rely on." },
  { h: "Where things stand", p: "Northwind uses 74 of its 120 seats, down from 112 in March. Two of the six open tickets are P1s; both close this month." },
  { h: "Option 1: renew as is", p: "120 seats for one year at this year's price, €184k. Nothing changes for Dana's team." },
  { h: "Option 2: right-size for two years", p: "90 seats on a two-year term at 12% off, €158k a year. Seats can be added later at the same rate." },
  { h: "Pricing", p: "Both options are within the 2027 price list. Option 2's discount is the most allowed without approval." },
  { h: "Next steps", p: "Walk Dana through both options on Thursday, then send the order form by 7 Feb." },
];

/** Why Atlas offers the layout change: the reply is long, and how Maya has read long ones before. */
export const OFFER = {
  title: "Open the proposal side by side?",
  why: "It's long, and you opened your last 3 long documents beside the chat.",
};
export const REASON = {
  person: "Opened beside the chat because the proposal is long.",
  atlas: "Opened beside the chat, as you chose for long documents.",
  narrow: "Opened full screen because the window is narrow.",
};

/** Shared UI: Maya shared the proposal in #deals; Jordan opens it in his own layout. */
export const SHARE = {
  channel: "#deals",
  message: "Northwind proposal for a look before Thursday.",
};
