// Shared Vision's data: pure, with no React. Built on 14 Dec from how Claude, ChatGPT and Codex keep the
// conversation and the thing being made on screen together:
//   · Claude's artifacts: the chat on the left, the artifact in a panel on the right, a version picker
//     ("v3 ▾"), a Code / Preview switch, and each reply that changed it carrying a card that opens that
//     version. Closing the panel leaves the card in the chat, to open it again.
//   · ChatGPT's canvas: select text in the canvas and "Ask ChatGPT" about just that selection; the edit
//     changes only that part and is highlighted; arrows step back through versions and an old one can
//     be restored; a shortcuts menu in the corner (adjust length, final polish) edits the whole piece.
//   · Codex: the task's chat with the diff beside it, removed lines and added lines.
//   So both stay visible; a selection in the canvas scopes the next message; each edit makes a version
//   that shows in the canvas and is linked from the chat; the canvas can close and open again.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type ParaId = "subject" | "greet" | "intro" | "opt1" | "opt2" | "close" | "sign";
export type Doc = Record<ParaId, string>;
export const ORDER: ParaId[] = ["subject", "greet", "intro", "opt1", "opt2", "close", "sign"];

export const TITLE = "Northwind renewal email";
export const ASK = "Draft the renewal email to Dana at Northwind with both options";

export const V1: Doc = {
  subject: "Northwind's renewal: two options before 14 Feb",
  greet: "Hi Dana,",
  intro: "Thanks for the call last week. Ahead of your renewal on 14 Feb, here are two ways we could set up next year, depending on how many seats your team expects to use.",
  opt1: "1. Renew all 120 seats for a year at this year's price.",
  opt2: "2. Move to 90 seats on a two-year term, at 12% off.",
  close: "Either way, nothing changes for your team until 14 Feb. Happy to walk through both on Thursday, or to put together a third option if neither fits.",
  sign: "Best, Maya",
};

/** What each part is called in Atlas's replies. */
export const PART: Record<ParaId, string> = {
  subject: "subject line", greet: "greeting", intro: "opening", opt1: "first option", opt2: "second option", close: "closing", sign: "sign-off",
};

/** Asking about a selection: what the person asks (kept in the box), and the one part Atlas rewrites. */
export const ON_SELECTION: Record<ParaId, { ask: string; text: string }> = {
  subject: { ask: "Make the subject shorter", text: "Northwind renewal: two options" },
  greet: { ask: "Make it warmer", text: "Hi Dana, I hope the new year's off to a good start." },
  intro: { ask: "Make this one sentence", text: "Thanks for last week's call. Ahead of your renewal on 14 Feb, here are two options." },
  opt1: { ask: "Add the yearly price", text: "1. Renew all 120 seats for a year at this year's price, €212k." },
  opt2: { ask: "Say what it costs a year", text: "2. Move to 90 seats on a two-year term at 12% off: €158k a year, fixed for both years." },
  close: { ask: "Make it shorter", text: "Happy to walk through both on Thursday." },
  sign: { ask: "Use my full name", text: "Best, Maya Chen" },
};

/** The canvas's shortcuts menu (ChatGPT's corner menu): edits to the whole piece. */
export type Shortcut = "shorter" | "polish";
export const SHORTCUTS: { id: Shortcut; label: string; note: string; ask: string; edit: Partial<Doc> }[] = [
  { id: "shorter", label: "Make it shorter", note: "Tightens the opening and the closing.", ask: "Make it shorter",
    edit: { intro: "Thanks for the call last week. Ahead of your renewal on 14 Feb, here are two options.", close: "Happy to walk through both on Thursday." } },
  { id: "polish", label: "Add final polish", note: "Checks the subject and sign-off.", ask: "Add final polish",
    edit: { subject: "Your Northwind renewal: two options before 14 Feb", sign: "Best regards, Maya Chen" } },
];

export type Version = {
  n: number;
  doc: Doc;
  /** what the person asked, or did, to make it */
  ask: string;
  kind: "draft" | "selection" | "shortcut" | "whole" | "restore";
  /** the part the person had selected when they asked */
  scope: ParaId | null;
  changed: ParaId[];
  note: string;
};

export const changedParts = (a: Doc, b: Doc) => ORDER.filter((id) => a[id] !== b[id]);
export const words = (d: Doc) => ORDER.filter((id) => id !== "subject").map((id) => d[id]).join(" ").split(/\s+/).filter(Boolean).length;
export const changeLabel = (v: Version) =>
  v.kind === "draft" ? "First draft" : v.kind === "restore" ? v.note : v.changed.length === 1 ? `Changed the ${PART[v.changed[0]]}` : `Changed ${v.changed.length} parts`;

export const FIRST: Version = { n: 1, doc: V1, ask: ASK, kind: "draft", scope: null, changed: [], note: "First draft" };

/** A new version made by asking about one selected part. */
export function editSelection(prev: Version, id: ParaId, ask: string): Version {
  const doc = { ...prev.doc, [id]: ON_SELECTION[id].text };
  return { n: prev.n + 1, doc, ask, kind: "selection", scope: id, changed: changedParts(prev.doc, doc), note: `Changed the ${PART[id]}` };
}

/** A new version from a shortcut (or a message with nothing selected). */
export function editWhole(prev: Version, s: Shortcut, ask?: string): Version {
  const sc = SHORTCUTS.find((x) => x.id === s)!;
  const doc = { ...prev.doc, ...sc.edit };
  return { n: prev.n + 1, doc, ask: ask ?? sc.ask, kind: ask ? "whole" : "shortcut", scope: null, changed: changedParts(prev.doc, doc), note: sc.label };
}

export function restore(prev: Version, from: Version): Version {
  return { n: prev.n + 1, doc: from.doc, ask: `Restored v${from.n}`, kind: "restore", scope: null, changed: changedParts(prev.doc, from.doc), note: `Restored v${from.n}` };
}

/** Atlas's reply under each version: what it changed, in a sentence. */
export function replyOf(v: Version) {
  if (v.kind === "draft") return "I drafted the email in the canvas, with both options. Edit it there, or select any part and ask me about just that.";
  if (v.kind === "selection") return `Changed only the ${PART[v.scope!]}, as you asked. The rest is as it was.`;
  if (v.kind === "restore") return `v${v.n} is v${v.ask.replace(/\D/g, "")} again. The versions in between are kept.`;
  if (!v.changed.length) return "Nothing needed changing, so this version matches the last one.";
  return `${v.note === "Make it shorter" ? `Made it shorter: ${words(v.doc)} words now.` : "Polished it."} I changed the ${v.changed.map((id) => PART[id]).join(" and ")}; the options are as they were.`;
}

export type World = {
  versions: Version[];
  /** the version on show in the canvas */
  viewing: number;
  /** the canvas is open beside the chat (closed: the chat takes the width and keeps the cards) */
  open: boolean;
  view: "preview" | "code";
  /** removed and added text shown against the version before */
  changes: boolean;
  /** text selected in the canvas; attached once the person picks Ask Atlas, so it scopes the next message */
  selection: { id: ParaId; attached: boolean } | null;
  draft: string;
  settings: { openWhen: "long" | "ask"; split: "wide" | "even"; highlight: boolean };
  shared: { opened: boolean; copied: boolean };
};

export const START: World = {
  versions: [FIRST], viewing: 1, open: true, view: "preview", changes: false, selection: null, draft: "",
  settings: { openWhen: "long", split: "wide", highlight: true },
  shared: { opened: false, copied: false },
};

/** The email as Markdown, for the Code view. */
export const lineOf = (d: Doc, id: ParaId) => (id === "subject" ? `Subject: ${d[id]}` : d[id]);

// Shared UI: Maya shares the canvas, not the chat, in #deals; Jordan sees the latest version.
export const SHARE = {
  channel: "#deals",
  message: "Email to Dana before I send it tomorrow. Shout if the numbers look off.",
};
