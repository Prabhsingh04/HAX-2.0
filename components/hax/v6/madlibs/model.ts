// Madlibs' data: pure, with no React. Rebuilt on 8 Dec from how agent tools fill a request with blanks:
//   · Claude Code's custom commands take $ARGUMENTS or $1, $2…, and an argument-hint shows what each
//     one is while you type the command.
//   · Codex's custom prompts (now deprecated for skills) fill $1–$9 and named placeholders like $FILE
//     from KEY=value pairs.
//   · ChatGPT has no saved prompts with blanks; people ask for them on the forum, and extensions add
//     {{variables}} that ask for each value when the prompt is inserted.
//   So: a request is one natural sentence with up to three blanks; each blank says what it takes,
//   offers choices and always takes your own words; a blank the agent can tell from context is filled
//   in and says where from; the whole request is shown before it's sent, with any empty blank pointed
//   out; the sentence can be edited as plain text at any time; and a shared sentence doesn't change for
//   others when someone fills it in.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Blank = "tone" | "aud" | "topic";
export const BLANKS: { id: Blank; hint: string; options: string[] }[] = [
  { id: "tone", hint: "how it sounds", options: ["short", "friendly", "formal"] },
  { id: "aud", hint: "who it's for", options: ["the Starter team", "leadership", "customers"] },
  { id: "topic", hint: "what it covers", options: ["this week's launch progress", "the CSV export fix", "next week's plan"] },
];
export const FROM_CONTEXT = { blank: "topic" as Blank, value: "this week's launch progress", source: "From #launch, where this week's updates are" };

export type Values = Record<Blank, string | null>;
export const EMPTY: Values = { tone: null, aud: null, topic: null };

export type World = {
  v: Values;
  fromContext: boolean; // the topic came from context and hasn't been changed
  open: Blank | null; // the blank being chosen
  mode: "blanks" | "text";
  text: string; // the sentence as plain text
  tried: boolean; // pressed Send with a blank empty
  sent: string | null;
  prefill: boolean; // setting
  remember: boolean; // setting
  shared: "shown" | "used";
};
export const START: World = { v: { ...EMPTY, topic: FROM_CONTEXT.value }, fromContext: true, open: null, mode: "blanks", text: "", tried: false, sent: null, prefill: true, remember: false, shared: "shown" };

export const hintOf = (b: Blank) => BLANKS.find((x) => x.id === b)!.hint;
export const empty = (v: Values) => BLANKS.filter((b) => !v[b.id]?.trim()).map((b) => b.id);
/** The sentence, with an empty blank shown as [what it takes]. */
export const sentence = (v: Values) => {
  const f = (b: Blank) => v[b]?.trim() || `[${hintOf(b)}]`;
  return `Write a ${f("tone")} update for ${f("aud")} about ${f("topic")}.`;
};
