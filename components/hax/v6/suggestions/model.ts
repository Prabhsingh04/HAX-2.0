// Suggestions' data: pure, with no React. Rebuilt on 8 Dec from how agents offer a next step:
//   · Claude Code guesses your next prompt after a reply and shows it as grey text in the empty box; Tab
//     puts it in the box to edit, and Enter on an empty box no longer runs it by accident. It can be
//     turned off in /config or the desktop app's settings.
//   · ChatGPT ends many answers with an offer (“Want me to…?”) and can show follow-up suggestions; people
//     report the “Show follow up suggestions in chats” toggle doesn't always stop them.
//   · The Codex app offers the next step as a button after a task (Create PR, with a draft option).
//   So: a few next steps, tied to this answer and set apart from it; a prompt fills the box to edit and is
//   never sent on its own; an action says what it will do and who it reaches, and asks first; a used
//   suggestion goes away, and the row can be hidden; the grey suggestion in the box takes Tab or a Use
//   button, never Enter; the off switch really turns them off; and in a shared channel only the person
//   who asked sees them.
// The agent, the company and the people are invented for the example. Everything is simulated.

export const ASK = "What did people say about the Starter launch?";
export const ANSWER_LEAD = "From this week's 42 replies:";
export const POINTS = [
  "Setup takes under 10 minutes for most teams.",
  "CSV export drops rows past 5,000. Six customers reported it, Acme among them.",
  "Several people asked for a yearly plan.",
];
export const OFFER_LINE = "Want me to create an issue for the export bug?";

export type Kind = "prompt" | "action";
export type Suggestion = { id: string; kind: Kind; label: string; fill?: string; does?: string };
export const SUGGESTIONS: Suggestion[] = [
  { id: "compare", kind: "prompt", label: "Compare with the Pro launch", fill: "Compare this with the feedback on the Pro launch in June." },
  { id: "reports", kind: "prompt", label: "Show the six export reports", fill: "Show me the six reports about CSV export, newest first." },
  { id: "issue", kind: "action", label: "Create an issue for the export bug", does: "Creates an issue on the Launch board and assigns it to Jordan Lee." },
];
export const ISSUE = { key: "LAUNCH-128", title: "CSV export drops rows past 5,000", board: "Launch", who: "Jordan Lee" };
export const GHOST = "Which customers reported the export bug?";

export type Step = "shown" | "filled" | "confirm" | "done";
export type World = {
  step: Step;
  used: string[]; // suggestions already used, which go away
  text: string; // the box
  hidden: boolean; // the row hidden for this chat
  sent: string | null;
  // settings
  next: boolean; // next steps under answers
  ghost: boolean; // grey suggestion in the box
  offers: boolean; // end answers with “Want me to…?”
  // Shared UI
  shared: "shown" | "confirm" | "posted";
};
export const START: World = { step: "shown", used: [], text: "", hidden: false, sent: null, next: true, ghost: true, offers: false, shared: "shown" };

export const left = (w: World) => SUGGESTIONS.filter((s) => !w.used.includes(s.id));
