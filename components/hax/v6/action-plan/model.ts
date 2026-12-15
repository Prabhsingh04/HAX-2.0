// Action Plan's data: pure, with no React. Built on 14 Dec from how Claude, ChatGPT and Codex show a plan
// for review before any work starts:
//   · Claude Code and Codex plan mode: "Here's my plan…", then "Would you like to proceed?" with
//     "Yes, and auto-accept edits", "Yes, and manually approve edits" and "No, keep planning".
//   · ChatGPT deep research: a short research plan with Edit and Start, which starts by itself after a
//     countdown unless the person edits it.
//   · Cursor and Codex to-do lists: once the work runs, the same list ticks off step by step.
//   So: the plan is a short numbered list; each step says what it touches (which app or file, and whether
//   it reads, edits, sends or updates) and whether it will stop for the person's approval; the person can
//   reword, remove, reorder or add steps inline, or say what to change in a message; nothing runs until
//   they Start; once started, the same list becomes the progress checklist, pausing on the steps that ask.
// The company, the agent and the people are invented for the example. Everything is simulated.

export type App = "salesforce" | "drive" | "sheets" | "gmail" | "slack" | "none";
export type Effect = "reads" | "edits" | "sends" | "updates";

export type Step = {
  id: string;
  text: string;
  app: App;
  /** the file, record or channel it touches */
  target: string;
  effect: Effect;
  /** what the step asks before it runs, when it asks */
  ask: { q: string; detail: string; yes: string };
  /** marks for the person: what they or Atlas changed since the plan was proposed */
  edited?: boolean;
  added?: boolean;
  changed?: boolean;
};

export const APP_LABEL: Record<App, string> = {
  salesforce: "Salesforce", drive: "Google Drive", sheets: "Google Sheets", gmail: "Gmail", slack: "Slack", none: "No apps",
};
export const EFFECT_LABEL: Record<Effect, string> = { reads: "Reads", edits: "Edits", sends: "Sends", updates: "Updates" };

/** How the plan runs once started: Claude Code's two "Yes" answers. */
export type Approve = "edits" | "each";
export const APPROVE: { id: Approve; label: string; short: string; note: string }[] = [
  { id: "edits", label: "Yes, auto-accept edits", short: "Auto-accept edits", note: "Edits files without asking. Still asks before sending anything or updating Salesforce." },
  { id: "each", label: "Yes, approve each change", short: "Approve each change", note: "Asks before every step that edits, sends or updates." },
];
export const approveLabel = (a: Approve) => APPROVE.find((x) => x.id === a)!.short;

/** A step stops for the person when it sends or updates a record, or edits anything in "approve each". */
export const asks = (s: Step, a: Approve) => s.effect === "sends" || s.effect === "updates" || (a === "each" && s.effect === "edits");

export const ASK = "Get the Northwind renewal ready: work out the offer, add it to the tracker, email Dana and update Salesforce";
export const INTRO = "Here's my plan. Nothing runs until you start it.";

export const PLAN: Step[] = [
  { id: "account", text: "Read Northwind's account, seats and open tickets", app: "salesforce", target: "Northwind account", effect: "reads",
    ask: { q: "Read Northwind's account?", detail: "Salesforce · Northwind account", yes: "Allow" } },
  { id: "offer", text: "Work out the offer from the 2027 pricing sheet", app: "drive", target: "pricing-2027.xlsx", effect: "reads",
    ask: { q: "Open the pricing sheet?", detail: "Google Drive · pricing-2027.xlsx", yes: "Allow" } },
  { id: "tracker", text: "Add Northwind's offer to the renewals tracker", app: "sheets", target: "renewals-q1.xlsx", effect: "edits",
    ask: { q: "Add this row to renewals-q1.xlsx?", detail: "Northwind · 90 seats · 2 years · 12% off · €158k a year", yes: "Add row" } },
  { id: "email", text: "Send Dana the renewal email with both options", app: "gmail", target: "dana@northwind.com", effect: "sends",
    ask: { q: "Send this email to Dana?", detail: "Subject: Northwind's renewal: two options before 14 Feb", yes: "Send" } },
  { id: "crm", text: "Move the Northwind opportunity to Proposal sent", app: "salesforce", target: "Northwind renewal 2027", effect: "updates",
    ask: { q: "Update the opportunity in Salesforce?", detail: "Stage: Negotiation → Proposal sent · Amount: €158,000", yes: "Update" } },
];

// Keep planning: the change asked for in a message, and the plan Atlas sends back.
export const REVISE = "Don't touch Salesforce yet, and cc Jordan on the email";
export const REVISED_REPLY = "Updated the plan: the Salesforce update is out, and Jordan is on cc. Nothing runs until you start it.";
export const revise = (steps: Step[]): Step[] =>
  steps.filter((s) => s.id !== "crm").map((s) => s.id === "email"
    ? { ...s, text: "Send Dana the renewal email with both options, cc Jordan Lee", target: "dana@northwind.com, cc jordan@acme.com", changed: true,
        ask: { ...s.ask, detail: "To Dana · cc Jordan Lee · Subject: Northwind's renewal: two options before 14 Feb" } }
    : s);

/** A step the person adds: Atlas works out what it touches from the words, and says so. */
export const ADD_HINT = "Post a summary in #deals";
export function inferStep(text: string, n: number): Step {
  const t = text.toLowerCase();
  const base = { id: `added-${n}`, text, added: true };
  if (/slack|#|post/.test(t)) return { ...base, app: "slack", target: "#deals", effect: "sends", ask: { q: "Post this in #deals?", detail: "Slack · #deals · seen by 8 people", yes: "Post" } };
  if (/email|mail|send/.test(t)) return { ...base, app: "gmail", target: "a new email", effect: "sends", ask: { q: "Send this email?", detail: "Gmail", yes: "Send" } };
  if (/salesforce|crm|opportunit/.test(t)) return { ...base, app: "salesforce", target: "Northwind account", effect: "updates", ask: { q: "Update Salesforce?", detail: "Salesforce · Northwind account", yes: "Update" } };
  if (/sheet|tracker|xlsx/.test(t)) return { ...base, app: "sheets", target: "renewals-q1.xlsx", effect: "edits", ask: { q: "Edit renewals-q1.xlsx?", detail: "Google Sheets · renewals-q1.xlsx", yes: "Allow" } };
  return { ...base, app: "none", target: "in this chat", effect: "reads", ask: { q: `Run "${text}"?`, detail: "No apps", yes: "Allow" } };
}

export type Phase = "ready" | "editing" | "running" | "approval" | "stopped" | "done";

export type World = {
  phase: Phase;
  /** 1 as proposed; 2 after the person asked for changes in a message */
  version: 1 | 2;
  steps: Step[];
  /** the step running, or waiting for approval */
  current: number;
  done: string[];
  skipped: string[];
  approved: string[];
  /** how this run asks: from Settings, changed in the Start menu */
  approve: Approve;
  /** deep research's auto-start: seconds left, or null when it isn't counting */
  countdown: number | null;
  /** the person's message in the box (Keep planning puts the change there) */
  draft: string;
  settings: { when: "always" | "big"; autoStart: boolean; approve: Approve };
  shared: { suggested: boolean };
};

export const COUNTDOWN = 10;
export const TICK = 1300;

export const START: World = {
  phase: "ready", version: 1, steps: PLAN, current: 0, done: [], skipped: [], approved: [], approve: "edits", countdown: null, draft: "",
  settings: { when: "always", autoStart: false, approve: "edits" },
  shared: { suggested: false },
};

/** Arriving at step i: done when past the end; waiting when the step asks; otherwise running. */
export function arrive(w: World, i: number): World {
  if (i >= w.steps.length) return { ...w, current: i, phase: "done" };
  const s = w.steps[i];
  return { ...w, current: i, phase: asks(s, w.approve) && !w.approved.includes(s.id) ? "approval" : "running" };
}

/** One tick of a running plan: the current step finishes and the next is reached. */
export const advance = (w: World): World =>
  w.phase !== "running" ? w : arrive({ ...w, done: [...w.done, w.steps[w.current].id] }, w.current + 1);

export const asking = (w: World) => w.steps.filter((s) => asks(s, w.approve));
export const appsOf = (steps: Step[]) => [...new Set(steps.filter((s) => s.app !== "none").map((s) => APP_LABEL[s.app]))];

// Shared UI: the plan as Jordan sees it in #deals, where Maya shared it.
export const CHANNEL = "#deals";
export const SUGGESTION = "Add a step: post a summary in #deals when it's done";
