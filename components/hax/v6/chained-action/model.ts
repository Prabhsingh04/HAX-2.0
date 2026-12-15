// Chained Action's data: pure, with no React. Built on 15 Dec from how Claude, ChatGPT and Codex let a
// person chain steps into a workflow they can see, run again and schedule:
//   · Claude's multi-tool turns: search → read → draft → send, each tool call a step whose result the
//     next one uses; and "turn this chat into a workflow" (save the steps just taken to run again).
//   · ChatGPT Tasks and scheduled tasks, and agent workflows: a trigger ("Every Monday at 9:00"), then
//     steps; a step that sends or posts can ask first; a run shows each step light up with its output.
//   · Codex and Claude Code chaining commands (`a && b && c`): if one step fails, the chain stops there
//     and keeps what the earlier steps did.
//   So: the chain is a trigger then numbered steps, joined by a line; each step names its tool and what
//   it uses from the steps before it ("uses: the 5 accounts from step 1"); steps are added from a menu,
//   moved, removed, or set to "Ask me first"; a step that needs a later step's result says so and the
//   chain can't run until the order is fixed; Run lights each step in turn with its output; a failure
//   stops the chain there and keeps the rest; Save names it and picks when it runs.
// The company, the agent and the people are invented for the example. Everything is simulated.

export type Tool = "salesforce" | "zendesk" | "gmail" | "slack" | "sheets";
export const TOOL_LABEL: Record<Tool, string> = { salesforce: "Salesforce", zendesk: "Zendesk", gmail: "Gmail", slack: "Slack", sheets: "Google Sheets" };

export type StepId = "find" | "tickets" | "draft" | "post" | "log" | "sheet" | "send";
export type Effect = "reads" | "drafts" | "updates" | "posts" | "sends";

export type StepDef = {
  id: StepId;
  title: string;
  tool: Tool;
  effect: Effect;
  /** how it works, in a few words */
  detail: string;
  /** steps whose results it uses */
  uses: StepId[];
  /** what it hands on, short ("the 5 accounts") */
  passes: string;
  /** what a run shows under it */
  output: string;
};

export const DEFS: Record<StepId, StepDef> = {
  find: { id: "find", title: "Find renewals at risk", tool: "salesforce", effect: "reads", detail: "Renewing in 60 days, active seats down 30% or more", uses: [], passes: "the 5 accounts", output: "5 accounts: Northwind, Kestrel, Brightline, Halcyon, Orca" },
  tickets: { id: "tickets", title: "Read their open support tickets", tool: "zendesk", effect: "reads", detail: "Open tickets, newest first", uses: ["find"], passes: "the 14 tickets", output: "14 open tickets; 3 are P1 (2 at Northwind)" },
  draft: { id: "draft", title: "Draft a check-in email to each contact", tool: "gmail", effect: "drafts", detail: "Saved as drafts, not sent", uses: ["find", "tickets"], passes: "the 5 drafts", output: "5 drafts in Gmail, one per account, each naming its P1s" },
  post: { id: "post", title: "Post a summary in #renewals", tool: "slack", effect: "posts", detail: "One message for the team", uses: ["find", "draft"], passes: "the summary", output: "Posted in #renewals: 5 accounts at risk, 3 P1 tickets, drafts ready" },
  log: { id: "log", title: "Log a follow-up task for each owner", tool: "salesforce", effect: "updates", detail: "Due Friday, on the account", uses: ["find"], passes: "the 5 tasks", output: "5 tasks logged, due Fri 18 Dec" },
  sheet: { id: "sheet", title: "Add the accounts to a sheet", tool: "sheets", effect: "updates", detail: "Renewals at risk, one row each", uses: ["find", "tickets"], passes: "the sheet", output: "Added 5 rows to Renewals at risk" },
  send: { id: "send", title: "Send the drafted emails", tool: "gmail", effect: "sends", detail: "From Maya's Gmail", uses: ["draft"], passes: "the sent emails", output: "Sent 5 emails" },
};

/** what the Add step menu offers (the four from the chat are already in the chain) */
export const ADDABLE: StepId[] = ["log", "sheet", "send"];
/** steps that change something outside Atlas: new ones ask first when Settings says so */
export const acts = (id: StepId) => DEFS[id].effect !== "reads" && DEFS[id].effect !== "drafts";

export type Step = { id: StepId; ask: boolean };

export type RunStatus = "idle" | "running" | "asking" | "failed" | "stopped" | "done";
export type Run = {
  status: RunStatus;
  /** index of the step that's running, asking, failed or next */
  at: number;
  /** steps that finished in this run */
  done: StepId[];
  /** "Ask me first" steps the person let run in this run */
  approved: StepId[];
};

export type Schedule = "manual" | "monday" | "weekdays";
export const SCHEDULES: { id: Schedule; label: string; trigger: string; next: string | null }[] = [
  { id: "manual", label: "Only when I run it", trigger: "When you press Run", next: null },
  { id: "monday", label: "Every Monday at 9:00", trigger: "Every Monday at 9:00", next: "Mon 21 Dec, 9:00" },
  { id: "weekdays", label: "Every weekday at 9:00", trigger: "Every weekday at 9:00", next: "Wed 16 Dec, 9:00" },
];
export const scheduleOf = (s: Schedule) => SCHEDULES.find((x) => x.id === s)!;

export type World = {
  steps: Step[];
  run: Run;
  /** Zendesk's sign-in: when expired, the tickets step fails */
  zendesk: "ok" | "expired";
  saved: { name: string; schedule: Schedule } | null;
  /** the last thing the person said in the prompt box, and Atlas's reply */
  said: { you: string; atlas: string } | null;
  settings: { askActs: boolean; notify: "every" | "needs" };
  shared: { copied: boolean };
};

export const NAME = "Monday renewals at risk";
export const IDLE: Run = { status: "idle", at: 0, done: [], approved: [] };
export const FIRST: Step[] = [
  { id: "find", ask: false }, { id: "tickets", ask: false }, { id: "draft", ask: false }, { id: "post", ask: true },
];

export const START: World = {
  steps: FIRST, run: IDLE, zendesk: "ok", saved: null, said: null,
  settings: { askActs: true, notify: "needs" },
  shared: { copied: false },
};

/** the chat that the workflow was made from */
export const EARLIER = "Find my renewals at risk, check their support tickets, draft a check-in to each, and post a summary in #renewals.";
export const EARLIER_TOOLS = ["Searched Salesforce", "Read 14 Zendesk tickets", "Drafted 5 emails", "Posted in #renewals"];
export const ASK = "Turn this into a workflow I can run every week.";
export const REPLY = "Here are the 4 steps I just took, as a workflow. Each step passes what it found to the next. Nothing runs until you press Run, and posting in #renewals asks you first.";

export const FAIL = {
  why: "Couldn't reach Zendesk: its sign-in expired on 12 Dec.",
  code: "zendesk · 401 token_expired",
};

/** a problem with the chain as it stands: a step uses a result that comes later, or that's gone */
export type Issue = { at: number; id: StepId; need: StepId; kind: "later" | "removed"; needAt: number };
export function issues(steps: Step[]): Issue[] {
  const out: Issue[] = [];
  steps.forEach((s, i) => {
    for (const u of DEFS[s.id].uses) {
      const j = steps.findIndex((x) => x.id === u);
      if (j < 0) out.push({ at: i, id: s.id, need: u, kind: "removed", needAt: -1 });
      else if (j > i) out.push({ at: i, id: s.id, need: u, kind: "later", needAt: j });
    }
  });
  return out;
}

/** "the 5 accounts from step 1, the 14 tickets from step 2" (only the steps that come before it) */
export function usesText(steps: Step[], i: number): string | null {
  const parts = DEFS[steps[i].id].uses
    .map((u) => ({ u, j: steps.findIndex((x) => x.id === u) }))
    .filter((x) => x.j >= 0 && x.j < i)
    .map((x) => `${DEFS[x.u].passes} from step ${x.j + 1}`);
  return parts.length ? parts.join(", ") : null;
}

/** what typing a step in the prompt box adds */
export function inferStep(text: string): StepId | null {
  const t = text.toLowerCase();
  if (/sheet|spreadsheet/.test(t)) return "sheet";
  if (/task|follow.?up|log/.test(t)) return "log";
  if (/send/.test(t)) return "send";
  return null;
}
