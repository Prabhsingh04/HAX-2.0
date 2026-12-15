// Regenerate's data: pure, with no React. Built on 16 Dec from how Claude, ChatGPT and Codex let a
// person ask for another result from the same prompt:
//   · ChatGPT's "Try again" under an answer opens a small menu (Try again, Add details, More concise,
//     Switch model). Claude's Retry offers "with no changes" or another model. Both write the new
//     attempt live, with Stop in the prompt box.
//   · Every attempt is kept behind a "‹ 2 / 3 ›" pager under the answer; none is lost. Each is the same
//     prompt; what changed (the model, "more concise") is the only difference.
//   · The version on screen is the one the conversation continues from. A follow-up sent from version 3
//     belongs to version 3: paging back to version 2 hides it, as ChatGPT's branches do.
//   · ChatGPT now and then shows two answers side by side ("Which response do you prefer?"). Here both
//     are kept as versions and the picked one is marked.
//   · Trying again with nothing different is always allowed: the same prompt can come out differently.
// Unlike Variations (several options on purpose) this is one answer the person asks for again; unlike
// Reply it never adds a message to the conversation.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const ASK = "Summarise today's Northwind call for Jordan in a short Slack message";
export const FOLLOW = "Post it in #deals and tag Jordan";

export type ModelId = "pro" | "lite" | "max";
export const MODELS: { id: ModelId; label: string; note: string }[] = [
  { id: "pro", label: "Atlas Pro", note: "Everyday model." },
  { id: "lite", label: "Atlas Lite", note: "Faster, shorter answers." },
  { id: "max", label: "Atlas Max", note: "Most thorough. Slower." },
];
export const modelLabel = (m: ModelId) => MODELS.find((x) => x.id === m)!.label;

/** How an attempt was asked for. The prompt is always the same. */
export type Kind = "first" | "again" | "concise" | "details" | "model";
export const HOWS: { id: Exclude<Kind, "first" | "model">; label: string; note: string }[] = [
  { id: "again", label: "Try again", note: "No changes. Each try can differ." },
  { id: "concise", label: "More concise", note: "Shorter, same facts." },
  { id: "details", label: "Add details", note: "Names, dates and next steps." },
];

export const FIRST =
  "Northwind call, 15 Dec: Dana wants to renew, but at fewer seats. Active seats are down 38% since March, so she asked for 90 seats on a two-year term. Price is the open question, as she is comparing us with one other vendor. Next step: we send both options by Friday.";
const AGAIN = [
  "Quick update on Northwind: Dana plans to renew, just smaller. With active seats down 38%, she wants 90 seats over two years instead of 120. She's weighing us against one other vendor on price. I'll send her both options by Friday.",
  "Northwind is leaning toward renewing at 90 seats on a two-year term, down from 120. Usage has dropped 38% since March. Price will decide it, since Dana is also talking to one other vendor. Action: options to Dana by Friday.",
  "Short version for Jordan: Northwind renews, but at 90 seats instead of 120, on two years if the price is right. Seats are down 38%. Dana is also looking at another vendor. Options go out Friday.",
];
const CONCISE = "Northwind will likely renew at 90 seats (from 120) for two years. Price decides it; Dana is also talking to another vendor. Options to her by Friday.";
const DETAILS =
  "Northwind call, 15 Dec, with Dana Ito (Head of Ops). She wants to renew on 14 Feb, at fewer seats: active seats are down 38% since March, mostly in support. She asked for 90 seats on a two-year term, priced for both terms, and decides by 31 Jan after seeing one other vendor. Next: Maya sends both options by Friday; Jordan books a usage review with support.";
const BY_MODEL: Record<ModelId, string> = {
  pro: AGAIN[0],
  lite: "Dana wants to renew Northwind with 90 seats for two years. Seats are down 38%. She's checking another vendor. We send options Friday.",
  max: "Northwind will renew, but smaller. Dana asked for 90 seats on two years (from 120) after a 38% drop in active seats since March. The risk is price: she's comparing us with one other vendor. Next: options to Dana by Friday, with the two-year discount up front.",
};

/** The text for a new attempt: plain retries cycle through a few, so each one reads differently. */
export function textFor(kind: Kind, model: ModelId, againCount: number): string {
  if (kind === "again") return AGAIN[againCount % AGAIN.length];
  if (kind === "concise") return CONCISE;
  if (kind === "details") return DETAILS;
  if (kind === "model") return BY_MODEL[model];
  return FIRST;
}

/** The two answers ChatGPT-style comparison shows, both from the same prompt and model. */
export const PAIR: [string, string] = [AGAIN[1], AGAIN[2]];

export const words = (t: string) => t.split(" ");
export const wordCount = (t: string) => words(t).length;

export type Status = "writing" | "done" | "stopped";
export type Attempt = {
  kind: Kind;
  model: ModelId;
  text: string;
  /** words shown so far */
  shown: number;
  status: Status;
  /** made by a comparison; true on the one the person preferred */
  pair?: boolean;
  preferred?: boolean;
};

export const howLabel = (a: Attempt) =>
  a.kind === "first" ? "First answer"
  : a.kind === "again" ? (a.pair ? (a.preferred ? "Picked in a comparison" : "From a comparison") : "Tried again, no changes")
  : a.kind === "concise" ? "More concise"
  : a.kind === "details" ? "Added details"
  : `Switched to ${modelLabel(a.model)}`;

export type World = {
  attempts: Attempt[];
  /** the version on screen, and so the one the conversation continues from */
  view: number;
  /** the Retry menu is open */
  menu: boolean;
  /** "Which response do you prefer?": two answers written side by side */
  compare: null | { shown: number; status: Status };
  compared: boolean;
  /** the follow-up, sent from this version */
  followUp: null | { on: number };
  draft: string;
  settings: { button: "again" | "menu"; compare: boolean };
  shared: { view: number; asked: boolean };
};

export const done = (kind: Kind, model: ModelId, text: string, extra: Partial<Attempt> = {}): Attempt =>
  ({ kind, model, text, shown: wordCount(text), status: "done", ...extra });

export const FIRST_ATTEMPT = done("first", "pro", FIRST);

export const START: World = {
  attempts: [FIRST_ATTEMPT], view: 0, menu: false, compare: null, compared: false, followUp: null, draft: FOLLOW,
  settings: { button: "again", compare: true },
  shared: { view: 1, asked: false },
};

/** Shared UI: the summary Atlas posted in #deals for Maya, which she then regenerated, more concise. */
export const SHARED = {
  channel: "#deals",
  versions: [
    { how: "First answer", model: "Atlas Pro", text: FIRST, when: "14:12" },
    { how: "More concise", model: "Atlas Pro", text: CONCISE, when: "14:20" },
  ],
};

export const followReply = (n: number, how: string) =>
  `Posted in #deals and tagged Jordan. I used version ${n} (${how.toLowerCase()}), the one on screen.`;
