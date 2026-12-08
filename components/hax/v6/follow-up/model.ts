// Follow Up's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 4 Dec from how agent tools ask when a request is unclear):
//   · Claude Code asks with a question tool: one to four questions, two to four distinct options
//     each, and a free "Other" answer, when a task has more than one valid approach; it waits.
//   · ChatGPT deep research asks clarifying questions before it starts, then shows a plan the
//     person can edit; through the API it asks nothing.
//   · Codex asks mostly in Plan mode; otherwise it tends to pick an interpretation and go on.
//   · So agents either stop and ask, or guess without saying so. Options don't say what each leads
//     to, there's no recommendation with its reason, nothing goes ahead on the parts that don't
//     depend on the answer, and the same question comes back next time. Here the agent does what
//     it can first, asks the one question that changes the outcome, shows what each answer leads
//     to with its recommendation and why, takes a free answer, can go ahead on its guess only where
//     that can still be changed, and offers to remember the answer.
// The teams and the update are invented for the example. Everything is simulated.

export const REQUEST = "Send this week's update to the team.";

export const DRAFT = {
  title: "Weekly update · week 49",
  lines: ["Checkout migration moved to Wed 9 Dec; Platform agreed.", "INC-2231 retro: three follow-ups assigned.", "Next week: rollback runbook review."],
};

export type OptionId = "platform" | "checkout" | "both" | "other";
export const OPTIONS: { id: Exclude<OptionId, "other">; label: string; who: string; why?: string }[] = [
  { id: "platform", label: "Platform engineering", who: "14 people", why: "Your last 3 weekly updates went here." },
  { id: "checkout", label: "Checkout squad", who: "6 people", why: "You lead it; it hasn't had an update yet." },
  { id: "both", label: "Both teams", who: "18 people; 2 are on both" },
];
export const RECOMMENDED: OptionId = "platform";
export const GUESS_AT = "16:00";
export const QUESTION = { text: "Which team should get it?", why: "You're on two teams, and “the team” could be either. Everything else is ready." };
