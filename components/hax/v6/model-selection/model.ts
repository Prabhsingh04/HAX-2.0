// Model Selection's data: pure, with no React. Rebuilt on 10 Dec from how products let people pick a model:
//   · Claude's model menu gives each model one line on what it's for (“For your toughest challenges”,
//     “Most efficient for simpler tasks”, “Fastest for quick answers”), flags one as “Requires usage
//     credits” with Buy credits, and keeps others under More models; Effort sits in the same menu.
//   · ChatGPT's model menu starts on Latest, lists older models, and marks one “Leaving on December 23”.
//   · Codex has a model picker shared by its app, CLI and IDE extension.
//   · The catalog's own brief: default to automatic selection; let people open the choices and compare
//     speed, quality and cost in plain language.
//   So: Auto by default, and it says which model it picked and why; each model says what it's for, how
//   fast, how good and what it costs, in words; one that costs extra asks first, with an estimate; any
//   answer can be compared side by side with another model's, keeping the one you want; a model that's
//   leaving says when and what replaces it; and in a shared space the workspace's allowed models apply.
// The models, the agent, the company and the people are invented for the example. Everything is simulated.

export type ModelId = "orion" | "vega" | "lyra" | "vega1";
export type Model = { id: ModelId; name: string; what: string; speed: string; quality: string; cost: string; extra?: boolean; leaving?: string; recommended?: boolean };
export const MODELS: Model[] = [
  { id: "orion", name: "Orion", what: "For long, hard work", speed: "Slowest", quality: "Most thorough", cost: "Uses extra credits", extra: true },
  { id: "vega", name: "Vega", what: "Good for most work", speed: "Quick", quality: "Strong", cost: "Included", recommended: true },
  { id: "lyra", name: "Lyra", what: "Fastest, for quick answers", speed: "Fastest", quality: "Good for short tasks", cost: "Uses the least" },
  { id: "vega1", name: "Vega 1", what: "The older Vega", speed: "Quick", quality: "Strong", cost: "Included", leaving: "23 Dec" },
];
export const modelOf = (id: ModelId) => MODELS.find((m) => m.id === id)!;

export const ASK = "Summarize the 40-page security review for the leadership meeting";
export const AUTO_PICK: ModelId = "vega";
export const AUTO_WHY = "a long document, but a summary";
export const ORION_COST = "about 40 credits for this";
export const ANSWERS: Record<ModelId, { text: string; took: string }> = {
  vega: { text: "Three findings need action before launch: admin accounts without two-factor sign-in, an exposed staging database, and logs kept for only 7 days. Everything else is low risk.", took: "18 s" },
  orion: { text: "Three findings need action before launch, in this order: the exposed staging database (customer emails were readable for 11 days), admin accounts without two-factor sign-in (14 of 31), and 7-day log retention, which breaks the 90-day rule in our SOC 2 report. The 9 other findings are low risk; two of them repeat last year's.", took: "1 min 05 s" },
  lyra: { text: "Three issues to fix: two-factor sign-in for admins, the staging database, and log retention.", took: "5 s" },
  vega1: { text: "The review lists twelve findings; three are high risk: two-factor sign-in, the staging database and log retention.", took: "20 s" },
};

export type World = {
  pick: ModelId | "auto"; // for the next message
  open: boolean; // the model menu
  asked: boolean;
  first: ModelId | null; // the model that answered
  firstAuto: boolean;
  confirm: ModelId | null; // waiting to confirm extra cost
  compare: ModelId | null; // second model, side by side
  kept: ModelId | null; // which of the two was kept
  convo: ModelId | null; // the conversation's model when it is a leaving one
  askExtra: boolean; // settings: ask before a model that costs extra
  fallback: ModelId | "auto"; // settings: default
  shared: "asked" | "requested";
};
export const START: World = { pick: "auto", open: false, asked: false, first: null, firstAuto: false, confirm: null, compare: null, kept: null, convo: null, askExtra: true, fallback: "auto", shared: "asked" };
