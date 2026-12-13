// Prompt Enhancer's data: pure, with no React. Rebuilt on 8 Dec from how products improve a request:
//   · Anthropic's Console has a prompt improver: you give a prompt and, optionally, what's going wrong;
//     it rewrites it in steps you can watch, and the docs warn the result runs longer and slower.
//   · DALL·E 3 rewrote every prompt before drawing, by default and with no way to turn it off; the
//     rewrite came back only in the API, and a study found people didn't know it happened.
//   · People ask for an “Improve prompt” button beside Send in ChatGPT (with nothing sent on its own),
//     and in Cursor; third-party Codex tools add one.
//   So: the agent offers to improve a short request and never rewrites one silently; it shows yours and
//   the improved one side by side; each addition says where it came from, guesses are marked as guesses,
//   and each can be left out; the result goes in the box to edit, not straight out; Undo brings yours
//   back; and in a shared channel the preview is only for the person writing.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const MINE = "email about the export bug";
export type AddId = "who" | "status" | "style";
export const ADDS: { id: AddId; label: string; from: string; guess?: boolean }[] = [
  { id: "who", label: "Send it to the six customers who reported it", from: "From the six reports in #support" },
  { id: "status", label: "Say the fix ships Thursday, and how to re-run an export", from: "From LAUNCH-128, due Thu 10 Dec" },
  { id: "style", label: "Friendly, under 120 words", from: "Not from your workspace, so check it", guess: true },
];

export const improved = (on: AddId[], context = true) => {
  const has = (x: AddId) => on.includes(x) && (context || x === "style");
  return `Write an email ${has("who") ? "to the six customers who reported the CSV export bug" : "about the CSV export bug"}${has("status") ? ", saying the fix ships in Thursday's release and how to re-run their export" : ""}.${has("style") ? " Keep it friendly and under 120 words." : ""}`;
};

export type Step = "typed" | "compare" | "used" | "kept";
export type World = {
  step: Step;
  text: string; // the box
  before: string; // what the person wrote, for Undo
  on: AddId[]; // additions included
  sent: string | null;
  offer: boolean; // setting: offer to improve short requests
  context: boolean; // setting: use what Atlas knows from the workspace
  shared: "draft" | "compare" | "posted";
  sharedPick: "improved" | "mine" | null;
};
export const START: World = { step: "typed", text: MINE, before: MINE, on: ["who", "status", "style"], sent: null, offer: true, context: true, shared: "draft", sharedPick: null };

export const SHARED_MINE = "@Atlas recap for the team";
export const SHARED_IMPROVED = "@Atlas post a recap of this week's Starter launch for #launch: what shipped, the CSV export bug and its Thursday fix, and what's next. Keep it to five bullets.";
