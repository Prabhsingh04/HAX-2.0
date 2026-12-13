// Processing Steps' data: pure, with no React. Rebuilt on 10 Dec from how products show the stages of a
// longer task while it runs:
//   · Codex and Claude Code keep a short plan as a checklist (“Updated plan”), ticking each item off as it
//     finishes and marking the one in progress.
//   · Claude and ChatGPT show the running step as one live line (“Searching the web…”, “Reading 12
//     sources”) and, when the turn ends, fold the steps into one line (“Worked for 1m 12s”) that opens.
//   · The catalog's own brief: short labels, completed and active steps marked clearly, only the stages
//     needed to understand progress.
//   So: the plan is named up front as a short checklist; the step in progress says what it is doing now,
//   with a count where there is one, and how long it has taken; a slow step says why and about how much
//   longer; a failed step says what failed, keeps the finished steps, and offers Retry step or Skip and
//   continue (saying what skipping costs); finished steps keep their time; when the work ends the steps
//   fold into one line above the result; and in a channel one message is updated in place, with a single
//   notification when it's done.
// The company, the agent and the people are invented for the example. Everything is simulated.

export const ASK = "Build the Q4 churn report: who left, why, and how it compares with Q3";
export const TOTAL = 240; // accounts
export const SEC = 3; // simulated seconds per tick

export type StepId = "load" | "usage" | "compare" | "write";
export const STEPS: { id: StepId; label: string; result: string }[] = [
  { id: "load", label: "Load accounts from the CRM", result: "240 accounts" },
  { id: "usage", label: "Pull usage for 240 accounts", result: "Logins, seats and tickets for each" },
  { id: "compare", label: "Compare with last quarter", result: "Churn up from 5.8% in Q3" },
  { id: "write", label: "Write the report", result: "Q4 churn report.docx, in Reports" },
];

export type Phase = "ready" | "planning" | "running" | "failed" | "done" | "stopped";
export type World = {
  asked: boolean;
  phase: Phase;
  cur: number; // the step in progress (or failed, or next when stopped)
  ticks: number; // ticks spent on the current step
  prog: number; // accounts with usage pulled
  took: (number | null)[]; // simulated seconds for each finished step
  skipped: StepId[];
  slow: boolean; // the CRM is answering slowly
  show: "all" | "current"; // settings: while Atlas works, show every step or just the current one
  notify: boolean; // settings: one notification when a long task finishes
  follow: boolean; // shared: Jordan asked to be told when it's done
};
export const START: World = { asked: false, phase: "ready", cur: 0, ticks: 0, prog: 0, took: [null, null, null, null], skipped: [], slow: false, show: "all", notify: true, follow: false };

/** One tick of the simulated run. */
export function advance(w: World): World {
  if (w.phase === "planning") return { ...w, phase: "running", cur: 0, ticks: 0 };
  if (w.phase !== "running") return w;
  const ticks = w.ticks + 1;
  const id = STEPS[w.cur].id;
  const finish = (x: World): World => {
    const took = [...x.took];
    took[x.cur] = ticks * SEC;
    const cur = x.cur + 1;
    return { ...x, took, cur, ticks: 0, slow: false, phase: cur >= STEPS.length ? "done" : "running" };
  };
  if (id === "load") return ticks >= 2 ? finish(w) : { ...w, ticks };
  if (id === "usage") {
    const slow = w.prog >= 140 && w.prog < 160;
    const prog = Math.min(TOTAL, w.prog + (slow ? 5 : 20));
    const next = { ...w, ticks, prog, slow: prog >= 140 && prog < 160 };
    return prog >= TOTAL ? finish(next) : next;
  }
  if (id === "compare") return ticks >= 3 ? finish(w) : { ...w, ticks };
  return ticks >= 4 ? finish(w) : { ...w, ticks };
}

/** What the step in progress is doing now. */
export function live(w: World): string {
  const id = STEPS[w.cur]?.id;
  if (id === "load") return "Loading accounts from the CRM";
  if (id === "usage") return `Pulling usage: ${w.prog} of ${TOTAL} accounts`;
  if (id === "compare") return "Comparing with Q3 churn";
  return "Writing the report";
}

export const SLOW = "The CRM is answering slowly, so this step is taking about 10 s longer than usual.";
export const FAIL = "Couldn't open last quarter's numbers: the Q3 churn sheet timed out.";

/** 72 → “1 min 12 s”. */
export function fmt(s: number): string {
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return s % 60 ? `${m} min ${s % 60} s` : `${m} min`;
}
/** “Step 1 is kept.” / “Steps 1 and 2 are kept.” / “Steps 1 to 3 are kept.” */
export const kept = (n: number) => (n === 1 ? "Step 1 is kept." : n === 2 ? "Steps 1 and 2 are kept." : `Steps 1 to ${n} are kept.`);
export const total = (w: World) => w.took.reduce<number>((n, t) => n + (t ?? 0), 0);
export const doneCount = (w: World) => w.took.filter((t) => t !== null).length;

/** The result, shaped by what was skipped. */
export function report(w: World): { lead: string; points: string[] } {
  const compared = !w.skipped.includes("compare");
  return {
    lead: compared ? "Q4 churn was 7.5%: 18 of 240 accounts left, up from 5.8% in Q3." : "Q4 churn was 7.5%: 18 of 240 accounts left. I didn't compare with Q3, because that step was skipped.",
    points: [
      "12 of the 18 were Starter accounts in their first year.",
      "Accounts that never set up single sign-on left three times as often.",
      "Saved as Q4 churn report.docx in Reports.",
    ],
  };
}
