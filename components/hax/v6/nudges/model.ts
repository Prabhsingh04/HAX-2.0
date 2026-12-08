// Nudges' data: pure, with no React. Rebuilt on 8 Dec from how agent tools point people to features:
//   · Claude Code shows a short tip under its spinner while it works (a slash command, a shortcut),
//     and the tips can be turned off in settings.
//   · ChatGPT and Claude announce new features with a dismissible card or banner; ChatGPT can suggest
//     turning a request into a scheduled task.
//   · Slack's apps answer in a channel with “Only visible to you” messages, so one person's prompt
//     doesn't interrupt the team.
//   · Clippy is the counter-example: it interrupted work with help no one asked for, on a guess.
//   · So: quiet tips only while the agent works, never over the person's own typing; a stronger nudge
//     only after a task is done and only for something the person keeps doing, saying why it showed;
//     “Not now” and “Don't suggest this” as easy as yes; nothing switches on without the person
//     setting it up; in shared places, nudges are visible only to the person they're for.
// The agent, the company and the asks are invented for the example. Everything is simulated.

export const REQUEST = "Write my weekly status for the Starter launch.";
export const TIP = "Tip: type / to run a saved template.";
export const ASKED = ["24 Nov", "1 Dec", "8 Dec"];
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export const NUDGE = "You've asked for this status 3 Mondays in a row. Want Atlas to draft it every Monday morning?";
export const WHY = `You asked on ${ASKED.join(", ")}. Suggestions like this show at most once a day, and only after a task is done.`;

export type Step = "working" | "nudge" | "scheduled" | "declined";
export type World = { step: Step; setup: boolean; day: string; time: string; declined: "later" | "never" | "stopped" | null; tips: boolean; automations: boolean; often: "day" | "week" };
export const START: World = { step: "working", setup: false, day: "Mon", time: "9:00", declined: null, tips: true, automations: true, often: "day" };
export const dayName = (d: string) => ({ Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" } as Record<string, string>)[d] ?? d;
