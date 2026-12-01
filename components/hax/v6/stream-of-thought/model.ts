// Stream of Thought's state model: pure, with no React. From the pattern's spec on the HAX
// Components board (30 Nov, now also holding Presence Boundary's live activity line):
//   1. Begin: a stream marked as ongoing, with one live line that says what the agent is doing now,
//      how long it has run and how to stop it.
//   2. Reveal: each step stays visible as it finishes, a thought or an action with its result once
//      the result is in. Repeated steps fold together and open for details.
//   3. Yield: stop keeps the work done so far; a redirect is acknowledged and the work continues from
//      it; a long command can move to the background; "Answer now" cuts the work short.
// Claude Code's transcript (each tool call one line with its result, Esc to stop, Ctrl+B to send a
// command to the background) and the AI UX Pattern file's Streaming, Thought process and Task group
// components are the references. The run is simulated and deterministic.

export type Kind = "think" | "read" | "search" | "run" | "edit";

export type Step = {
  id: string;
  kind: Kind;
  /** The finished line ("Ran npm test payment"). */
  text: string;
  /** The live line while it runs ("Running npm test payment"). */
  live: string;
  secs: number;
  result?: string;
  /** A thought's reasoning, shown when the line is opened. */
  detail?: string;
  /** Folded repeats, shown when the line is opened. */
  repeats?: string[];
  /** A long command, which can move to the background. */
  long?: boolean;
};

// the checkout investigation the other v6 previews use (release 2.18.5 cut the payment timeout to 2s)
export const SCRIPT: Step[] = [
  { id: "t1", kind: "think", text: "Thought for 3s", live: "Thinking", secs: 3, detail: "Errors rose right after release 2.18.5, so I'll start with what that release changed." },
  { id: "r1", kind: "read", text: "Read the 2.18.5 release notes", live: "Reading the 2.18.5 release notes", secs: 2, result: "payment_timeout went from 5s to 2s" },
  { id: "s1", kind: "search", text: "Searched checkout-api logs 3 times", live: "Searching checkout-api logs", secs: 3, result: "412 payment timeouts since the release", repeats: ["5xx errors in the payment step", "Timeouts by region", "Card checks slower than 2s"] },
  { id: "c1", kind: "run", text: "Ran npm test payment", live: "Running npm test payment", secs: 6, result: "3 of 48 failed, all slow card checks", long: true },
  { id: "t2", kind: "think", text: "Thought for 4s", live: "Thinking", secs: 4, detail: "The failing tests and the timeouts both start at 2s. Setting the timeout back to 5s should fix both." },
  { id: "e1", kind: "edit", text: "Edited config/payment.yaml", live: "Editing config/payment.yaml", secs: 2, result: "payment_timeout: 2s → 5s" },
  { id: "c2", kind: "run", text: "Ran npm test payment again", live: "Running npm test payment again", secs: 3, result: "48 passed" },
];

/** What a redirect adds: the person's note, then the step it asked for. */
export const REDIRECT_NOTE = "Check the EU region too.";
const REDIRECT_STEP: Step = { id: "x1", kind: "search", text: "Searched the EU checkout logs", live: "Searching the EU checkout logs", secs: 2, result: "EU fails the same way: 131 timeouts" };

export type Phase = "running" | "stopped" | "redirecting" | "done";

export type World = {
  script: Step[];
  /** The step in the foreground; script.length when every step has left it. */
  at: number;
  /** When the foreground step started (a simulated second). */
  started: number;
  sec: number;
  phase: Phase;
  /** Steps moved to the background, and the second each one finishes. */
  background: { id: string; until: number }[];
  /** The person's redirects, placed after the steps that had finished. */
  notes: { after: number; text: string }[];
  /** "Answer now" cut the work short. */
  early: boolean;
  /** Seconds of work, without stops. */
  worked: number;
};

export function initialWorld(): World {
  return { script: SCRIPT, at: 0, started: 0, sec: 0, phase: "running", background: [], notes: [], early: false, worked: 0 };
}

export const current = (w: World): Step | undefined => (w.phase === "done" ? undefined : w.script[w.at]);
export const inBackground = (w: World, id: string) => w.background.some((b) => b.id === id && b.until > w.sec);

export type Action =
  | { type: "tick" }
  | { type: "stop" }
  | { type: "resume" }
  | { type: "redirect" }
  | { type: "cancelRedirect" }
  | { type: "sendRedirect"; text: string }
  | { type: "background" }
  | { type: "answerNow" }
  | { type: "load"; world: World };

function finishIfDone(w: World): World {
  return w.at >= w.script.length && !w.background.some((b) => b.until > w.sec) ? { ...w, phase: "done" } : w;
}

export function reduce(w: World, a: Action): World {
  switch (a.type) {
    case "load":
      return a.world;
    case "tick": {
      if (w.phase === "done") return w;
      const sec = w.sec + 1;
      // background commands keep running while the person stops or redirects the foreground
      if (w.phase !== "running") return { ...w, sec };
      let n: World = { ...w, sec, worked: w.worked + 1 };
      const s = w.script[w.at];
      if (s && sec - w.started >= s.secs) n = { ...n, at: w.at + 1, started: sec };
      return finishIfDone(n);
    }
    case "stop":
      return w.phase === "running" ? { ...w, phase: "stopped" } : w;
    case "resume":
      return w.phase === "stopped" ? { ...w, phase: "running", started: w.sec } : w;
    case "redirect":
      return w.phase === "running" || w.phase === "stopped" ? { ...w, phase: "redirecting" } : w;
    case "cancelRedirect":
      return w.phase === "redirecting" ? { ...w, phase: "stopped" } : w;
    case "sendRedirect": {
      if (w.phase !== "redirecting") return w;
      // acknowledged: the note goes into the stream and the asked-for step runs next
      const script = [...w.script.slice(0, w.at), REDIRECT_STEP, ...w.script.slice(w.at)];
      return { ...w, script, phase: "running", started: w.sec, notes: [...w.notes, { after: w.at, text: a.text }] };
    }
    case "background": {
      const s = w.script[w.at];
      if (w.phase !== "running" || !s?.long) return w;
      return finishIfDone({ ...w, background: [...w.background, { id: s.id, until: w.started + s.secs }], at: w.at + 1, started: w.sec });
    }
    case "answerNow":
      return w.phase === "done" ? w : { ...w, phase: "done", early: true };
  }
}

// ── the side panel's states, each reached through the same rules as clicks and ticks ─────────

export const STATES = ["Thinking", "Working", "In the background", "Stopped", "Redirecting", "Redirected", "Answered now", "Done"] as const;
export type StateLabel = (typeof STATES)[number];

function until(w: World, ok: (w: World) => boolean): World {
  for (let i = 0; i < 120 && !ok(w); i++) w = reduce(w, { type: "tick" });
  return w;
}

export function situation(s: StateLabel): World {
  const w0 = initialWorld();
  const working = until(w0, (w) => w.at === 3 && w.sec - w.started >= 2);
  switch (s) {
    case "Thinking": return until(w0, (w) => w.sec >= 1);
    case "Working": return working;
    case "In the background": return until(reduce(working, { type: "background" }), (w) => w.sec - w.started >= 1);
    case "Stopped": return reduce(working, { type: "stop" });
    case "Redirecting": return reduce(reduce(working, { type: "stop" }), { type: "redirect" });
    case "Redirected": return until(reduce(reduce(working, { type: "redirect" }), { type: "sendRedirect", text: REDIRECT_NOTE }), (w) => w.sec - w.started >= 1);
    case "Answered now": return reduce(until(w0, (w) => w.at === 4 && w.sec - w.started >= 1), { type: "answerNow" });
    case "Done": return until(w0, (w) => w.phase === "done");
  }
}

export function label(w: World): StateLabel {
  if (w.phase === "done") return w.early ? "Answered now" : "Done";
  if (w.phase === "redirecting") return "Redirecting";
  if (w.phase === "stopped") return "Stopped";
  if (w.background.some((b) => b.until > w.sec)) return "In the background";
  if (w.notes.length) return "Redirected";
  return current(w)?.kind === "think" ? "Thinking" : "Working";
}

// ── what peer agents and an orchestrator receive ──────────────────────────────────────────────

export function signal(w: World) {
  const s = current(w);
  return {
    agent: "checkout-agent",
    state: w.phase === "done" ? "done" : w.phase === "running" ? (s?.kind === "think" ? "thinking" : "working") : "stopped",
    now: s && w.phase !== "done" ? { kind: s.kind, activity: s.live, seconds: w.sec - w.started } : null,
    steps_done: w.script.slice(0, w.at).filter((x) => !inBackground(w, x.id)).length,
    in_background: w.script.filter((x) => inBackground(w, x.id)).map((x) => x.live),
    redirects: w.notes.map((n) => n.text),
    worked_seconds: w.worked,
    can: w.phase === "done" ? [] : w.phase === "running" ? ["stop", "redirect", ...(s?.kind === "think" ? ["answer_now"] : []), ...(s?.long ? ["background"] : [])] : ["resume", "redirect"],
  };
}

export function fmt(secs: number) {
  return secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, "0")}s`;
}
