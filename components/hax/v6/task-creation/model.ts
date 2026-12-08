// Task Creation's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 4 Dec from how agent tools turn requests into tracked work):
//   · Claude Code turned its to-dos into Tasks: they persist, can wait on each other, and can be
//     shared across sessions. The agent makes them for its own work as it goes.
//   · ChatGPT creates a scheduled task when asked in the conversation, confirms it there, and lists
//     it on a Scheduled page.
//   · Codex turns an @codex mention in a Slack thread into a cloud task, choosing an environment
//     from the conversation; a wrong choice is corrected by replying.
//   · None catches a commitment made in passing, says what "done" means or who signs off, shows
//     where each field came from, or checks whether the team already has the same task. Here the
//     agent proposes a task from the conversation with its name, done-when, owner, sign-off and
//     due date, each traced to where it came from; finds a similar task already on the board; and
//     the person accepts, edits, adds it to the existing task, or declines.
// The incident, people and dates are invented for the example. Everything is simulated.

export const REQUEST = "Can you write up Tuesday's payments-svc incident (INC-2231) and get it ready for Friday? Omar should sign it off.";

export type Field = { key: "name" | "done" | "owner" | "signoff" | "due"; label: string; value: string; from: string };
export const PROPOSED: Field[] = [
  { key: "name", label: "Task", value: "Write the INC-2231 incident review", from: "From your message" },
  { key: "done", label: "Done when", value: "A one-page review with the timeline, cause and follow-ups, signed off by Omar", from: "From the team's review template" },
  { key: "owner", label: "Owner", value: "Triage agent", from: "Suggested: it can draft from the incident log" },
  { key: "signoff", label: "Sign-off", value: "Omar Nasser", from: "From your message" },
  { key: "due", label: "Due", value: "Fri 11 Dec, 17:00", from: "From “ready for Friday”; 17:00 is the team's usual cut-off" },
];
export const OWNERS = ["Triage agent", "You", "Omar Nasser"] as const;
export const DUES = ["Fri 11 Dec, 17:00", "Fri 11 Dec, 12:00", "Mon 14 Dec, 10:00"] as const;

export const SIMILAR = { name: "Draft INC-2231 review", owner: "Omar Nasser", status: "Not started", created: "Tue 8 Dec", by: "Omar" };

export const BOARD = [
  { name: "Rotate the payments-svc API keys", owner: "Remediation agent", status: "In progress" },
  { name: "Update the on-call runbook", owner: "Priya Shah", status: "Not started" },
];

export type Merge = "new" | "existing";
