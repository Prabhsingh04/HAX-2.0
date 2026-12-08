// Structured Input's data: pure, with no React. Rebuilt on 8 Dec from how agents ask for missing details:
//   · Claude Code's AskUserQuestion shows each question with a set of choices, one or several, and the
//     Agent SDK docs suggest adding “Other” so people can answer in their own words.
//   · Codex asks structured questions (request_user_input) in Plan mode; its CLI takes one choice per
//     question, per a third-party comparison.
//   · ChatGPT's deep research may ask clarifying questions before it starts, and shows a research plan to
//     review and edit.
//   So: when a request is missing details, the agent asks only for those, as labeled choices with
//   “Other” and a way to answer in words instead; what it already knows is filled in, with where it came
//   from; a missing answer is pointed out next to its question; the answers are shown back before
//   anything starts; and in a shared channel, each detail goes to the person who owns it.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const ASK = "Set up the launch email.";
export const AUDIENCES = ["All customers", "Trial users", "Customers in the EU"] as const;
export const DATES = ["Thu 10 Dec", "Fri 11 Dec"] as const;
export const INCLUDES = ["Pricing", "A customer quote", "A discount code"] as const;
export const OTHER = "Other";

export type Answers = { audience: string | null; audienceOther: string; date: string | null; dateOther: string; include: string[] };
export const EMPTY: Answers = { audience: null, audienceOther: "", date: DATES[0], dateOther: "", include: [] };
export const FULL: Answers = { audience: AUDIENCES[1], audienceOther: "", date: DATES[0], dateOther: "", include: [INCLUDES[0], INCLUDES[1]] };

export type Step = "asking" | "review" | "drafting" | "words";
export type World = {
  step: Step;
  a: Answers;
  tried: boolean; // pressed Continue with something missing
  words: string;
  choices: boolean; // setting: ask with choices
  most: "one" | "all";
  prefill: boolean;
  qi: number; // the question shown, when asking one at a time
  reminded: boolean;
};
export const START: World = { step: "asking", a: EMPTY, tried: false, words: "", choices: true, most: "all", prefill: true, qi: 0, reminded: false };

export const value = (picked: string | null, other: string) => (picked === OTHER ? other.trim() || null : picked);
export const missing = (a: Answers) => ({
  audience: !value(a.audience, a.audienceOther),
  date: !value(a.date, a.dateOther),
  include: a.include.length === 0,
});
export const complete = (a: Answers) => !Object.values(missing(a)).some(Boolean);
