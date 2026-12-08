// Iconography's data: pure, with no React. Rebuilt on 8 Dec from how AI products use icons:
//   · The sparkle has become the common mark for "AI does this": Gemini in Google Workspace, Microsoft
//     Copilot, Notion AI and Zoom put it on AI entry points. Nielsen Norman Group has written that it
//     doesn't carry a clear meaning on its own, least of all when it's on everything.
//   · Agent tools show what the agent is doing step by step: Claude Code and Codex list each read,
//     edit and command with its own label; ChatGPT's agent shows when it's browsing, using its
//     terminal or waiting for you to take over.
//   · Icons that carry meaning there are about effect: whether a step only reads, changes your work,
//     or reaches outside (sends, posts, pays, deletes).
//   · So: the sparkle only on controls that start AI work, never as decoration; one icon per effect,
//     the same in the chat, the shared doc and the permission settings; status icons distinct from
//     effect icons; and every icon paired with words, never alone or only in a tooltip.
// The agent, the company and the renewal are invented for the example. Everything is simulated.

export type Effect = "reads" | "changes" | "sends" | "deletes";
export type IconId = "sparkle" | "read" | "search" | "edit" | "send" | "delete";
export type StatusId = "pending" | "working" | "needs" | "done" | "failed" | "skipped";

/** One icon, one meaning: the key shown in the chat and used in every place. */
export const KEY: { id: IconId; label: string; meaning: string; effect: Effect | null }[] = [
  { id: "sparkle", label: "Ask Atlas", meaning: "Starts AI work. Only on controls that do.", effect: null },
  { id: "read", label: "Reads", meaning: "Opens a file or mail. Changes nothing.", effect: "reads" },
  { id: "search", label: "Searches", meaning: "Looks something up on the web. Changes nothing.", effect: "reads" },
  { id: "edit", label: "Changes", meaning: "Edits your work. You can undo it.", effect: "changes" },
  { id: "send", label: "Sends", meaning: "Reaches someone outside. Can't be undone.", effect: "sends" },
  { id: "delete", label: "Deletes", meaning: "Removes something. Asks first.", effect: "deletes" },
];
export const STATUS_KEY: { id: StatusId; label: string }[] = [
  { id: "working", label: "Working" },
  { id: "needs", label: "Needs you" },
  { id: "done", label: "Done" },
  { id: "failed", label: "Didn't work" },
];

export const REQUEST = "Get the Northwind renewal ready, and email Jordan the summary.";

export type StepRow = { id: string; icon: IconId; title: string; effect: string };
export const STEPS: StepRow[] = [
  { id: "contract", icon: "read", title: "Read the Northwind contract", effect: "Only reads" },
  { id: "news", icon: "search", title: "Searched news about Northwind Supply", effect: "Only reads" },
  { id: "draft", icon: "edit", title: "Edited the renewal draft: 3 changes", effect: "Changes the renewal doc" },
  { id: "email", icon: "send", title: "Email Jordan Lee the summary", effect: "Sends to Northwind Supply" },
];

export type Step = "working" | "needs" | "failed" | "done";
export type World = { step: Step; sent: boolean | null; ask: boolean };
export const START: World = { step: "working", sent: null, ask: false };

export function statuses(w: World): Record<string, StatusId> {
  if (w.step === "working") return { contract: "done", news: "done", draft: "working", email: "pending" };
  if (w.step === "failed") return { contract: "done", news: "failed", draft: "pending", email: "pending" };
  if (w.step === "needs") return { contract: "done", news: "done", draft: "done", email: "needs" };
  return { contract: "done", news: "done", draft: "done", email: w.sent === false ? "skipped" : "done" };
}

export const PERMISSIONS: { icon: IconId; label: string; on: boolean }[] = [
  { icon: "read", label: "Read files and mail", on: true },
  { icon: "search", label: "Search the web", on: true },
  { icon: "edit", label: "Edit drafts", on: true },
  { icon: "send", label: "Send email", on: false },
  { icon: "delete", label: "Delete files", on: false },
];
