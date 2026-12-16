// Saved Styles' data: pure, with no React. Built on 16 Dec from how the tools keep a way of writing
// and reuse it on every answer:
//   · Claude's style menu: Normal, Concise, Formal, Explanatory, and "Create & edit styles", where you
//     paste or upload writing samples, Claude drafts a style as plain instructions, previews it on a
//     sample, and you edit it before saving. The chosen style stays on in the prompt box.
//   · ChatGPT: custom instructions and personality presets, applied to every chat until changed.
//   · Codex: AGENTS.md conventions applied to every task; a project's own instructions come first.
//   So: a style is drawn from the person's own samples as short rules they can read and edit, with a
//   before and after on a sample before it's saved; the style menu in the prompt box lists the
//   person's, the team's and the built-in styles with the active one checked; every answer says which
//   style it used; and a style can be edited, renamed, made the default, turned off for one message
//   or shared with the team, where only its owner edits it.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Scene = "menu" | "create" | "review" | "chat";
export type StyleId = "normal" | "concise" | "formal" | "explanatory" | "mine" | "team";
export type RuleId = "lead" | "short" | "excl" | "signoff";
export type Rule = { id: RuleId | `own-${number}`; text: string };

export const BUILT_IN: { id: StyleId; label: string; note: string }[] = [
  { id: "normal", label: "Normal", note: "Atlas's usual replies." },
  { id: "concise", label: "Concise", note: "Shorter and more direct." },
  { id: "formal", label: "Formal", note: "Clear and polished." },
  { id: "explanatory", label: "Explanatory", note: "Says why, as it answers." },
];
export const TEAM_STYLE = { name: "Support replies", owner: "Priya Shah", note: "Warm, numbered steps, a link to the help article." };
export const TEAM = { name: "Northwind account team", people: 6 };

export const MINE_NAME = "Maya's client emails";

// Maya's two past emails: what she pastes in.
export const SAMPLES = [
  "Hi Sam,\nWe'll go with the annual plan at 80 seats.\nI've attached the order form. Could you sign it by Friday?\nBest, Maya",
  "Hi Leo,\nShort answer: yes, we can move the launch to 3 March.\nThe data migration needs one more week. I'll confirm the plan on Monday.\nBest, Maya",
];
export const SAMPLE_TITLES = ["Kestrel renewal", "Launch date"];

/** what Atlas draws from the samples: plain rules, each with where it saw it */
export const DRAFT_RULES: (Rule & { seen: string })[] = [
  { id: "lead", text: "Lead with the decision or the answer.", seen: "Both emails open with it." },
  { id: "short", text: "Short paragraphs: two sentences at most.", seen: "No paragraph is longer." },
  { id: "excl", text: "No exclamation marks.", seen: "None in either email." },
  { id: "signoff", text: "Sign off \"Best, Maya\".", seen: "Both emails end this way." },
];
export const seenOf = (id: Rule["id"]) => DRAFT_RULES.find((r) => r.id === id)?.seen ?? "Added by you.";

export type Turn = { ask: string; style: StyleId | "off" };

export type World = {
  scene: Scene;
  /** the style menu is open (opened by the page, from a state chip) */
  menu: boolean;
  active: StyleId;
  samples: string[];
  name: string;
  rules: Rule[];
  saved: boolean;
  /** editing the saved style (the editor, after it was saved) */
  editing: boolean;
  shared: boolean;
  /** the next message goes without a style */
  offOnce: boolean;
  turns: Turn[];
  settings: { defaultStyle: StyleId; mark: boolean };
  team: { used: boolean; copied: boolean };
};

export const START: World = {
  scene: "menu", menu: false, active: "normal", samples: [], name: MINE_NAME, rules: DRAFT_RULES.map(({ id, text }) => ({ id, text })),
  saved: false, editing: false, shared: false, offOnce: false, turns: [],
  settings: { defaultStyle: "normal", mark: true },
  team: { used: false, copied: false },
};

export const styleName = (id: StyleId | "off", w: Pick<World, "name">) =>
  id === "off" ? "No style" : id === "mine" ? w.name : id === "team" ? TEAM_STYLE.name : BUILT_IN.find((b) => b.id === id)!.label;

// What Maya asks: a client reply first, then an internal note she wants without her client style.
export const ASKS = [
  "Reply to Dana: we can do 90 seats on a two-year term. Ask to move our call to Thursday.",
  "Now a quick note to Jordan that Dana's call moves to Thursday.",
];
export const ASK_MORE = "And a short follow-up to Dana with the order form.";

// A message, drawn by the rules that are on. Every reply is built from the same parts, so taking a rule
// out changes the preview the way it would change the answer.
type Parts = { to: string; opener: string; lead: [string, string]; more: string[]; close: string; why?: string };
export const PREVIEW: Parts = {
  to: "Dana", opener: "Great news", lead: ["The security review is done.", "I'm happy to let you know that our security review is now complete."],
  more: ["The full report is attached."], close: "Any questions, just reply here",
};
export const PREVIEW_ASK = "Tell Dana the security review is done and the report is attached.";
const DANA: Parts = {
  to: "Dana", opener: "Thanks so much for getting back to us", lead: ["We can do 90 seats on a two-year term.", "After looking at the numbers, we're happy to offer 90 seats on a two-year term."],
  more: ["Could we move our call to Thursday?", "I'll walk you through the terms then."], close: "Looking forward to it",
  why: "Two years at 90 seats keeps your price flat until 2028.",
};
const JORDAN: Parts = {
  to: "Jordan", opener: "Quick heads-up", lead: ["Dana's call moves to Thursday.", "Just letting you know that Dana's renewal call is moving to Thursday."],
  more: ["I'll share notes after."], close: "Thanks",
};
const FOLLOW: Parts = {
  to: "Dana", opener: "Hope your week is going well", lead: ["The order form is attached.", "I've gone ahead and attached the order form for you."],
  more: ["Could you sign it by Friday?"], close: "Thanks again",
};

type Opts = { lead: boolean; short: boolean; excl: boolean; sign: string; why: boolean };
const NORMAL: Opts = { lead: false, short: false, excl: false, sign: "Warm regards, Maya", why: false };

function draw(p: Parts, o: Opts): string[] {
  const bang = o.excl ? "." : "!";
  const s = [...(o.lead ? [] : [`${p.opener}${bang}`]), o.lead ? p.lead[0] : p.lead[1], ...p.more, ...(o.why && p.why ? [p.why] : []), `${p.close}${bang}`];
  const body = o.short ? s.reduce<string[]>((acc, x, i) => (i % 2 ? [...acc.slice(0, -1), `${acc[acc.length - 1]} ${x}`] : [...acc, x]), []) : [s.join(" ")];
  return [`Hi ${p.to}${o.excl ? "," : "!"}`, ...body, o.sign];
}

export const optsOf = (style: StyleId | "off", rules: Rule[]): Opts => {
  const on = (id: RuleId) => rules.some((r) => r.id === id);
  if (style === "mine") return { lead: on("lead"), short: on("short"), excl: on("excl"), sign: on("signoff") ? "Best, Maya" : NORMAL.sign, why: false };
  if (style === "concise") return { ...NORMAL, lead: true, short: true, excl: true, sign: "Maya" };
  if (style === "formal") return { ...NORMAL, excl: true, sign: "Kind regards, Maya Chen" };
  if (style === "explanatory") return { ...NORMAL, why: true };
  if (style === "team") return { ...NORMAL, sign: "Thanks, Maya" };
  return NORMAL;
};

export const previewBefore = () => draw(PREVIEW, NORMAL);
export const previewAfter = (rules: Rule[]) => draw(PREVIEW, optsOf("mine", rules));

/** the answer to the n-th message, in the style it was sent with (no style: Atlas's usual, a plain note) */
export function answerOf(n: number, t: Turn, rules: Rule[]): string[] {
  if (n === 1 && t.style === "off") return ["Heads-up: Dana's renewal call moves to Thursday. I'll share notes after."];
  return draw(n === 0 ? DANA : n === 1 ? JORDAN : FOLLOW, optsOf(t.style, rules));
}
