// Restructure's data: pure, with no React. Built on 16 Dec from how Claude, ChatGPT and Codex put
// something in a better order without changing what it says:
//   · ChatGPT (canvas) and Claude: "reorganise this by priority", "group these by owner", "put the
//     decision first", "turn this into sections with headings". The new version keeps the wording.
//   · Codex: reorganising a file (moving functions, splitting a module) comes back as a diff that
//     shows blocks moved, not lines changed (+0 −0), and the tests still pass.
//   So: Maya pastes her long, out-of-order Northwind call notes (14 points). Reorganise, in the
//   prompt box, offers orders. The new version marks where each point came from ("from ¶7"), and a
//   check line says nothing was added or dropped ("Same 14 points, new order"); a merge or a new
//   heading is named. She can compare the old and new outline, move points herself (drag, or Move
//   up / down from a menu or Alt+arrow keys), accept, and undo.
// Different from Transform (changes the format), Restyle (changes the tone) and Draft Mode (an
// outline before anything is written). The cast is invented. Everything is simulated.

export type Scene = "notes" | "code";
export type Order = "priority" | "owner" | "decision" | "time" | "sections";
export type Kind = "decision" | "action" | "risk" | "context";
export type Pri = "high" | "medium" | "low";

export type Point = { id: number; text: string; kind: Kind; pri: Pri; owner: string | null; time: string };

// Maya's notes as she pasted them: typed in a hurry, with things added later, out of order.
export const POINTS: Point[] = [
  { id: 1, text: "Dana's team moves offices in March.", kind: "context", pri: "low", owner: null, time: "10:24" },
  { id: 2, text: "Send Dana both options by 7 Feb (Maya).", kind: "action", pri: "high", owner: "Maya", time: "10:31" },
  { id: 3, text: "Decided: option 2 is 90 seats on a two-year term.", kind: "decision", pri: "high", owner: "Maya", time: "10:18" },
  { id: 4, text: "Only 74 of the 120 seats are active.", kind: "context", pri: "medium", owner: null, time: "10:06" },
  { id: 5, text: "Dana wants a named support contact, or she'll escalate.", kind: "risk", pri: "medium", owner: null, time: "10:12" },
  { id: 6, text: "Close the two open P1 tickets by 10 Feb (Priya).", kind: "action", pri: "high", owner: "Priya", time: "10:14" },
  { id: 7, text: "Renewal date is 14 Feb.", kind: "context", pri: "high", owner: null, time: "10:02" },
  { id: 8, text: "Two years only works for her at 12% off.", kind: "context", pri: "medium", owner: null, time: "10:16" },
  { id: 9, text: "Decided: option 1 is 120 seats for a year at today's price.", kind: "decision", pri: "high", owner: "Maya", time: "10:19" },
  { id: 10, text: "She liked the new dashboard beta.", kind: "context", pri: "low", owner: null, time: "10:26" },
  { id: 11, text: "Check with finance that 12% needs no approval (Maya).", kind: "action", pri: "medium", owner: "Maya", time: "10:21" },
  { id: 12, text: "Named contact for support: Jordan?", kind: "action", pri: "medium", owner: "Jordan", time: "10:29" },
  { id: 13, text: "Risk: if the P1s stay open, she may drop to 90 seats or leave.", kind: "risk", pri: "high", owner: "Priya", time: "10:15" },
  { id: 14, text: "Book a follow-up call for Thursday (Jordan).", kind: "action", pri: "low", owner: "Jordan", time: "10:33" },
];
export const pointOf = (id: number) => POINTS.find((p) => p.id === id)!;
/** ¶12 says what ¶5 says; merged, ¶5 keeps its words and shows ¶12's under it. */
export const REPEAT = { keep: 5, drop: 12 };
export const short = (id: number) => pointOf(id).text.split(" ").slice(0, 6).join(" ").replace(/[.,:]$/, "") + "…";

export const ORDERS: { id: Order; label: string; ask: string; note: string; done: string }[] = [
  { id: "priority", label: "By priority", ask: "Reorganise by priority", note: "Deadlines, decisions and risks first.", done: "by priority" },
  { id: "owner", label: "By owner", ask: "Group these by owner", note: "Each person's points together.", done: "by owner" },
  { id: "decision", label: "Decision first", ask: "Put the decisions first", note: "What was decided, then the rest as written.", done: "decision first" },
  { id: "time", label: "Chronological", ask: "Put them in the order they came up", note: "In the order they came up in the call.", done: "in call order" },
  { id: "sections", label: "Sections with headings", ask: "Turn this into sections with headings", note: "Decisions, next steps, risks, background.", done: "in sections" },
];
export const orderInfo = (o: Order) => ORDERS.find((x) => x.id === o)!;

/** What a typed request asks for, if it names an order. */
export function orderFromText(t: string): Order | null {
  const s = t.toLowerCase();
  if (/priorit|urgent|important/.test(s)) return "priority";
  if (/owner|who |person|people/.test(s)) return "owner";
  if (/decision|decided/.test(s)) return "decision";
  if (/chrono|time|came up|order they|when/.test(s)) return "time";
  if (/section|heading/.test(s)) return "sections";
  return null;
}

const PRI_RANK: Record<Pri, number> = { high: 0, medium: 1, low: 2 };
const OWNERS = ["Maya", "Priya", "Jordan"];
export const SECTIONS: { kind: Kind; title: string }[] = [
  { kind: "decision", title: "Decisions" },
  { kind: "action", title: "Next steps" },
  { kind: "risk", title: "Risks" },
  { kind: "context", title: "Background" },
];
const KIND_RANK: Record<Kind, number> = { decision: 0, action: 1, risk: 2, context: 3 };
export const KIND_LABEL: Record<Kind, string> = { decision: "Decision", action: "Next step", risk: "Risk", context: "Background" };
export const PRI_LABEL: Record<Pri, string> = { high: "High", medium: "Medium", low: "Low" };

/** A point's owner, once ¶12 is merged into ¶5 (¶12 names Jordan). */
export const ownerOf = (id: number, merged: boolean) => (merged && id === REPEAT.keep ? "Jordan" : pointOf(id).owner);

/** The ids in an order; with merge on, ¶12 is folded into ¶5. Ties keep the order Maya wrote them in. */
export function ordered(o: Order | null, merged: boolean): number[] {
  const ids = POINTS.map((p) => p.id).filter((id) => !(merged && id === REPEAT.drop));
  if (!o) return ids;
  const key = (id: number): number | string => {
    const p = pointOf(id);
    if (o === "priority") return PRI_RANK[p.pri];
    if (o === "owner") { const ow = ownerOf(id, merged); return ow ? OWNERS.indexOf(ow) : OWNERS.length; }
    if (o === "decision") return p.kind === "decision" ? 0 : 1;
    if (o === "time") return p.time;
    return KIND_RANK[p.kind];
  };
  return [...ids].sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : a - b; });
}

/** The small tag beside a point that says why it sits where it does. */
export function tagOf(id: number, o: Order | null, merged: boolean): string | null {
  const p = pointOf(id);
  if (o === "priority") return PRI_LABEL[p.pri];
  if (o === "owner") return ownerOf(id, merged) ?? "No owner";
  if (o === "decision") return KIND_LABEL[p.kind];
  if (o === "time") return p.time;
  return null;
}

export type Step = { label: string; order: Order | null; merge: boolean; custom: number[] | null; moved: number[]; accepted: boolean };

export type World = {
  scene: Scene;
  /** null: as pasted */
  order: Order | null;
  merge: boolean;
  /** the order after the person's own moves, if any */
  custom: number[] | null;
  /** points the person moved themselves */
  moved: number[];
  compare: boolean;
  accepted: boolean;
  /** what the last request asked for, as typed or picked */
  asked: string | null;
  /** a typed request named no order and Settings says to ask */
  askWhich: boolean;
  /** Undo goes back one step at a time */
  past: Step[];
  code: { order: "purpose" | "split"; applied: boolean; compare: boolean };
  settings: { markers: boolean; fallback: "ask" | Order };
  shared: { original: boolean; mine: boolean };
};

export const START: World = {
  scene: "notes", order: null, merge: false, custom: null, moved: [], compare: false, accepted: false, asked: null, askWhich: false, past: [],
  code: { order: "purpose", applied: false, compare: false },
  settings: { markers: true, fallback: "ask" },
  shared: { original: false, mine: false },
};

export const idsOf = (w: Pick<World, "order" | "merge" | "custom">) => w.custom ?? (w.order ? ordered(w.order, w.merge) : POINTS.map((p) => p.id));
export const stepOf = (w: World, label: string): Step => ({ label, order: w.order, merge: w.merge, custom: w.custom, moved: w.moved, accepted: w.accepted });

/** Moving a point in Sections stays inside its section, so it never ends up under the wrong heading. */
export function canMove(ids: number[], id: number, dir: -1 | 1, o: Order | null): boolean {
  const i = ids.indexOf(id), j = i + dir;
  if (j < 0 || j >= ids.length) return false;
  return o !== "sections" || pointOf(ids[j]).kind === pointOf(id).kind;
}
export function move(ids: number[], id: number, to: number): number[] {
  const rest = ids.filter((x) => x !== id);
  rest.splice(Math.max(0, Math.min(to, rest.length)), 0, id);
  return rest;
}
/** Top or bottom: of the whole list, or of its section in Sections. */
export function edge(ids: number[], id: number, end: "top" | "bottom", o: Order | null): number {
  const same = o === "sections" ? ids.filter((x) => pointOf(x).kind === pointOf(id).kind) : ids;
  const target = end === "top" ? same[0] : same[same.length - 1];
  return ids.indexOf(target);
}

/** The check line: what came in, what went out, and anything that isn't just a move. */
export function check(w: World): string {
  if (!w.order) return `${POINTS.length} points, as pasted.`;
  const parts = [w.merge
    ? `13 points from 14: ¶5 and ¶12 said the same thing, so they're one point now, with both texts kept.`
    : `Same 14 points, new order.`];
  if (!w.merge) parts.push("¶12 looks like a repeat of ¶5; both are kept.");
  if (w.order === "sections") parts.push(`Added ${SECTIONS.length} headings.`);
  if (w.moved.length) parts.push(`You moved ${w.moved.length === 1 ? "1 point" : `${w.moved.length} points`} yourself.`);
  parts.push("No wording changed.");
  return parts.join(" ");
}

export const ASK_PASTE = "Here are my notes from the Northwind call. They're all over the place.";

// The code scene (Codex): pricing.py, reorganised so related functions sit together, or split.
export type Fn = { name: string; sig: string; line: number; lines: number; group: string };
export const FILE = "pricing.py";
export const REPO = "acme/pricing";
export const FNS: Fn[] = [
  { name: "format_eur", sig: "def format_eur(amount: float) -> str:", line: 1, lines: 3, group: "Formatting" },
  { name: "seat_price", sig: "def seat_price(seats: int, years: int) -> float:", line: 5, lines: 5, group: "Pricing" },
  { name: "is_p1", sig: "def is_p1(ticket: dict) -> bool:", line: 11, lines: 2, group: "Support" },
  { name: "two_year_discount", sig: "def two_year_discount(years: int) -> float:", line: 14, lines: 3, group: "Pricing" },
  { name: "renewal_risk", sig: "def renewal_risk(account: dict) -> str:", line: 18, lines: 4, group: "Renewals" },
  { name: "open_p1s", sig: "def open_p1s(tickets: list) -> list:", line: 23, lines: 2, group: "Support" },
];
export const fnOf = (n: string) => FNS.find((f) => f.name === n)!;
export const ASK_CODE = "Reorganise pricing.py so related functions sit together. Don't change any code.";
export const CODE_ORDERS: { id: World["code"]["order"]; label: string; note: string }[] = [
  { id: "purpose", label: "Group by purpose", note: "Pricing, formatting, renewals, support. One file." },
  { id: "split", label: "Split into two files", note: "Support helpers move to support.py." },
];
/** Group by purpose: one file, functions moved, not edited. */
export const PURPOSE = ["two_year_discount", "seat_price", "format_eur", "renewal_risk", "is_p1", "open_p1s"];
/** Split: the support helpers move to a new file; pricing.py imports the one it still calls. */
export const SPLIT = {
  files: [
    { name: "pricing.py", fns: ["two_year_discount", "seat_price", "format_eur", "renewal_risk"] },
    { name: "support.py", fns: ["is_p1", "open_p1s"], isNew: true },
  ],
  added: "from support import open_p1s",
};
export const TESTS = "Tests: 14 passed, as before.";
export function codeCheck(o: World["code"]["order"]): string {
  return o === "split"
    ? `Same ${FNS.length} functions, now in 2 files. 0 lines changed. Added 1 line, "${SPLIT.added}", so renewal_risk still finds it.`
    : `Same ${FNS.length} functions, 4 moved, 0 lines changed.`;
}

// Shared UI: #northwind-renewal, where Atlas posted Maya's reorganised notes; Jordan reads them.
export const CHANNEL = "#northwind-renewal";
