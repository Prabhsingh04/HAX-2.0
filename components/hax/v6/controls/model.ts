// Controls' data: pure, with no React. Rebuilt on 10 Dec from how products let people interrupt an agent
// while it works:
//   · Claude, ChatGPT and Codex turn Send into Stop while a reply or task runs; stopping keeps what was
//     already written and asks nothing. Claude Code stops on Esc, and the next message redirects it.
//   · Codex and Claude Code let people type while a task runs: the message waits for the next step
//     (queued, shown above the box, withdrawable) or steers the work from there.
//   · ChatGPT's agent can be paused, taken over or stopped, and asks before anything consequential.
//   · The catalog's own brief: Stop on every generation and agentic task, Pause for long runs, controls
//     where the work is happening.
//   So: Stop sits in the box and Esc works there too, with no confirmation; Pause waits for the current
//   item to finish, so nothing is left half-done; a stop says exactly what's kept, what was discarded and
//   what never started, with Resume and Undo; a correction typed mid-run says which item it applies from
//   and can be withdrawn until then; sending always waits for the person; and in a shared run only the
//   person who started it (or an admin) can stop it, unless the team allows anyone, and it says who did.
// The company, the agent and the people are invented for the example. Everything is simulated.

export const ACCOUNTS = [
  "Acme Freight", "Bluebird Health", "Cobalt Labs", "Dunmore & Co", "Elm Street Bank", "Fairway Foods",
  "Granite Systems", "Northwind", "Orchard Retail", "Pinecrest Media", "Quill Legal", "Riverside Clinics",
] as const;
export const TOTAL = ACCOUNTS.length;
export const account = (n: number) => ACCOUNTS[Math.min(Math.max(n, 1), TOTAL) - 1];

export const ASK = "Draft renewal emails for the 12 accounts renewing in January. Save them as Gmail drafts; don't send anything.";
export const STEER = "Mention the 5% discount for two-year renewals";

export type Run = "idle" | "running" | "pausing" | "paused" | "stopped" | "undone" | "done";
export type Steer = { text: string; from: number; status: "queued" | "applied" };
export type Who = "you" | "Jordan Lee";

export type World = {
  run: Run;
  done: number; // drafts finished and saved
  steers: Steer[];
  stoppedBy: Who | null;
  stoppedAt: number | null; // the email that was half-written when it stopped
  resumedFrom: number | null;
  onStop: "keep" | "undo"; // settings: when a run is stopped
  who: "owner" | "anyone"; // settings: who can pause or stop a shared run
  asked: boolean; // shared: Jordan asked Maya to pause
};
export const START: World = { run: "idle", done: 0, steers: [], stoppedBy: null, stoppedAt: null, resumedFrom: null, onStop: "keep", who: "owner", asked: false };

export const working = (r: Run) => r === "running" || r === "pausing";
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One tick of the run: the email being written is finished and saved; a pause takes effect; a queued
 *  correction starts applying when its email begins. */
export function tick(w: World): World {
  if (!working(w.run)) return w;
  const done = Math.min(w.done + 1, TOTAL);
  const run: Run = done >= TOTAL ? "done" : w.run === "pausing" ? "paused" : "running";
  const steers = w.steers.map((s) => (s.status === "queued" && done + 1 >= s.from ? { ...s, status: "applied" as const } : s));
  return { ...w, done, run, steers };
}
