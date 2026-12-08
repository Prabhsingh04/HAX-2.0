// Suggested Prompts' data: pure, with no React. Rebuilt on 8 Dec from how agent products suggest asks:
//   · ChatGPT and Claude show a few starters on an empty chat; Claude groups them under a handful of
//     categories (Write, Learn, Code…) that open a short list.
//   · Picking a starter in Claude fills the box for you to finish, rather than sending it.
//   · Perplexity and Copilot suggest follow-ups under an answer, tied to that answer.
//   · Suggestions built from someone's own mail or calendar must not show up where others can see them.
//   So: a few prompts grounded in what the person has (and saying where each comes from); categories for
//   more; a pick fills the box to edit and nothing is sent until they press Send; follow-ups tied to the
//   answer, with actions marked as asking first; in shared places, suggestions from shared content only;
//   and suggestions easy to hide or make less personal.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type Prompt = { id: string; text: string; fill: string; why?: string; asks?: boolean };

export const FOR_YOU: Prompt[] = [
  { id: "prep", text: "Prep me for my 2 PM with Jordan", fill: "Prep me for my 2 PM with Jordan Lee: what's open between us, and what he's likely to ask.", why: "From your calendar" },
  { id: "status", text: "Draft the weekly status for the Starter launch", fill: "Draft the weekly status for the Starter launch. Keep it under 150 words.", why: "You ask for this on Mondays" },
  { id: "inbox", text: "What needs a reply from me today?", fill: "What needs a reply from me today? Start with anything from customers.", why: "14 unread in your inbox" },
];
export const GENERAL: Prompt[] = [
  { id: "update", text: "Draft a project update", fill: "Draft a project update for " },
  { id: "summary", text: "Summarize a document", fill: "Summarize this document in five bullets: " },
  { id: "week", text: "Plan my week", fill: "Plan my week around " },
];

export type Cat = "write" | "plan" | "find";
export const CATS: { id: Cat; label: string; prompts: Prompt[] }[] = [
  { id: "write", label: "Write", prompts: [
    { id: "w1", text: "Reply to Priya's EU payments email", fill: "Reply to Priya's EU payments email: thank her, and ask for the staging logs." },
    { id: "w2", text: "Turn Friday's notes into a summary", fill: "Turn my notes from Friday's launch review into a one-page summary." },
    { id: "w3", text: "Draft a launch note for #general", fill: "Draft a short launch note for #general about the Starter plan." },
  ] },
  { id: "plan", label: "Plan", prompts: [
    { id: "p1", text: "Find 30 minutes with Jordan and Priya", fill: "Find a 30-minute slot with Jordan and Priya this week." },
    { id: "p2", text: "Plan my week around Thursday's launch", fill: "Plan my week around Thursday's Starter launch." },
    { id: "p3", text: "List what's due before the launch", fill: "List everything due before the Starter launch, with owners." },
  ] },
  { id: "find", label: "Find", prompts: [
    { id: "f1", text: "Find the latest Starter pricing deck", fill: "Find the latest Starter pricing deck." },
    { id: "f2", text: "What did we decide about EU payments?", fill: "What did we decide about EU payments, and when?" },
    { id: "f3", text: "Who owns the checkout bug?", fill: "Who owns the mobile checkout bug?" },
  ] },
];

export const ANSWER = "Your status is ready in Docs: 4 shipped, 1 blocked (EU payments), 3 next. 148 words.";
export const FOLLOW: Prompt[] = [
  { id: "short", text: "Make it shorter", fill: "Make the status shorter: under 100 words." },
  { id: "owner", text: "Add an owner for each blocker", fill: "Add an owner for each blocker in the status." },
  { id: "post", text: "Post it to #starter-launch", fill: "Post the status to #starter-launch.", asks: true },
];
export const SHARED: Prompt[] = [
  { id: "s1", text: "Summarize this week in Starter launch", fill: "@Atlas Summarize this week in the Starter launch project." },
  { id: "s2", text: "What's blocking EU payments?", fill: "@Atlas What's blocking EU payments?" },
  { id: "s3", text: "What's due before Thursday?", fill: "@Atlas What's due before Thursday's launch?" },
];

export type Step = "start" | "category" | "picked" | "follow";
export type World = { step: Step; cat: Cat; text: string; sent: string; on: boolean; personal: boolean; followups: boolean; channelText: string; posted: string | null };
export const START: World = { step: "start", cat: "write", text: "", sent: "", on: true, personal: true, followups: true, channelText: "", posted: null };
