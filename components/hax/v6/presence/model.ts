// Presence Boundary's state model: pure, with no React. It follows the pattern's v6 description
// (components/hax/v6/patterns/data.json), the way Claude, Claude Code and Codex show an agent at work
// between chat turns:
//   1. Update activity: each move between idle, observing, working, waiting and acting, as one short
//      activity line ("Reading…", "Searching…", "Opening…", "Changing…").
//   2. Expose the boundary: what the agent may look at, kept apart from what it may change, and
//      whether it asks first (its mode: Read only, Ask before acting, Act without asking).
//   3. Apply a decision: stop or resume it right on the line, narrow its mode, or explicitly widen it,
//      then show the resulting state and boundary.
// One model drives Chat, Shared UI and the State signal. The data is simulated and deterministic.

export type State = "idle" | "observing" | "working" | "waiting" | "acting";
/** The five states, plus stopped: the person paused it, so nothing new starts. */
export type Phase = State | "stopped";
export type Kind = "think" | "read" | "search" | "tool" | "browse" | "edit" | "run";
export type Mode = "read" | "ask" | "auto";

export type Step = {
  kind: Kind;
  /** The activity line while it runs. */
  text: string;
  /** The boundary item it uses, e.g. "logs" or "config". */
  uses?: string;
  secs: number;
  /** For a change: what the person is asked to allow, and a short name for the record. */
  ask?: string;
  what?: string;
};
/** What it may look at, what it may change, and the change in words ("change … and restart it"). */
export type Scope = { looks: string[]; changes: string[]; does?: string };
export type Change = { by: string; text: string; at: number };

export type AgentId = "checkout" | "metrics" | "release";
export type Agent = {
  id: AgentId;
  name: string;
  scope: Scope;
  script: Step[];
  /** Watching agents loop their steps and never finish. */
  loop?: boolean;
  /** The step it is on; script.length means it has finished. */
  step: number;
  /** When the current step started (a simulated second). */
  started: number;
  mode: Mode;
  stopped: { by: string; at: number } | null;
  /** Waiting for the person: a change in Ask before acting, or a change it may not make in Read only. */
  pending: "ask" | "blocked" | null;
  /** The person allowed the current change once. */
  allowed: boolean;
  /** A wider mode picked from the menu, waiting for an explicit yes. */
  confirm: Mode | null;
  /** The change the person turned down; it finished without making it or anything after it. */
  denied: string | null;
  /** Seconds of work so far, without stops and waits. */
  elapsed: number;
  /** Who stopped, resumed, narrowed or widened it, newest first. */
  changes: Change[];
};
export type World = { sec: number; agents: Record<AgentId, Agent> };

export const MODES: Record<Mode, { label: string; menu: string }> = {
  read: { label: "Read only", menu: "Looks only. Changes nothing." },
  ask: { label: "Ask before acting", menu: "Asks you before each change." },
  auto: { label: "Act without asking", menu: "Makes changes on its own." },
};
const RANK: Record<Mode, number> = { read: 0, ask: 1, auto: 2 };
export const MODE_ORDER: Mode[] = ["read", "ask", "auto"];

const STATE_OF: Record<Kind, State> = { think: "working", read: "observing", search: "observing", tool: "observing", browse: "observing", edit: "acting", run: "acting" };
const acts = (s: Step) => STATE_OF[s.kind] === "acting";

// The checkout agent: the incident from the other v6 previews (INC-4821, checkout-api, release 2.18.5).
const CHECKOUT: Step[] = [
  { kind: "think", text: "Working out what changed in 2.18.5", secs: 3 },
  { kind: "read", text: "Reading the 2.18.5 release notes", uses: "release notes", secs: 3 },
  { kind: "search", text: "Searching checkout-api logs for 5xx errors", uses: "logs", secs: 3 },
  { kind: "tool", text: "Checking the checkout error rate in metrics", uses: "metrics", secs: 3 },
  { kind: "browse", text: "Opening the checkout page to try a test order", uses: "checkout page", secs: 3 },
  { kind: "think", text: "Matching the failed orders to the new 2s payment timeout", secs: 3 },
  { kind: "edit", text: "Changing payment_timeout from 2s to 5s in checkout-api config", uses: "config", secs: 3, ask: "Change payment_timeout from 2s to 5s in checkout-api config.", what: "the timeout change" },
  { kind: "run", text: "Restarting checkout-api to load the new timeout", uses: "restarts", secs: 3, ask: "Restart checkout-api to load the new timeout. Checkout pauses for about 20 seconds.", what: "the restart" },
  { kind: "tool", text: "Watching the error rate after the restart", uses: "metrics", secs: 3 },
];

const METRICS: Step[] = [
  { kind: "tool", text: "Watching the checkout error rate, now 4.1%", uses: "metrics", secs: 4 },
  { kind: "read", text: "Reading checkout latency by region", uses: "metrics", secs: 3 },
  { kind: "think", text: "Checking whether EU and US fail the same way", secs: 3 },
];

const RELEASE: Step[] = [
  { kind: "think", text: "Planning release 2.18.6 with the old timeout", secs: 3 },
  { kind: "edit", text: "Reverting the timeout change on the release branch", uses: "release branch", secs: 3, ask: "Revert the timeout change on the release branch.", what: "the revert" },
  { kind: "run", text: "Starting the 2.18.6 build", uses: "builds", secs: 3, ask: "Start the 2.18.6 build.", what: "the build" },
];

function agent(id: AgentId, name: string, scope: Scope, script: Step[], mode: Mode, extra: Partial<Agent> = {}): Agent {
  return { id, name, scope, script, mode, step: 0, started: 0, stopped: null, pending: null, allowed: false, confirm: null, denied: null, elapsed: 0, changes: [], ...extra };
}

export function initialWorld(): World {
  return {
    sec: 0,
    agents: {
      checkout: agent("checkout", "Checkout agent", { looks: ["release notes", "logs", "metrics", "checkout page"], changes: ["config", "restarts"], does: "change checkout-api config and restart it" }, CHECKOUT, "ask"),
      metrics: agent("metrics", "Metrics agent", { looks: ["metrics", "logs"], changes: [] }, METRICS, "read", { loop: true }),
      // L4: another person stopped this one two minutes ago
      release: agent("release", "Release agent", { looks: ["release branch", "build logs"], changes: ["release branch", "builds"], does: "change the release branch and start builds" }, RELEASE, "auto", {
        stopped: { by: "On-call lead", at: -120 },
        changes: [{ by: "On-call lead", text: "stopped it", at: -120 }],
      }),
    },
  };
}

export const done = (a: Agent) => !a.loop && a.step >= a.script.length;
export const current = (a: Agent): Step | undefined => a.script[a.step];

export function phase(a: Agent): Phase {
  if (done(a)) return "idle";
  if (a.pending) return "waiting";
  if (a.stopped) return "stopped";
  return STATE_OF[a.script[a.step].kind];
}

/** A change the agent may not make without the person, at the current step. When a wait ends,
 *  the step's clock starts again, so the change itself still takes its time. */
function gate(a: Agent, sec: number): Agent {
  const s = current(a);
  if (!s || a.stopped || !acts(s) || a.allowed || a.mode === "auto") return a.pending ? { ...a, pending: null, started: sec } : a;
  return { ...a, pending: a.mode === "read" ? "blocked" : "ask" };
}

function start(a: Agent, step: number, sec: number): Agent {
  const next = a.loop ? step % a.script.length : step;
  return gate({ ...a, step: next, started: sec, allowed: false, pending: null }, sec);
}

function logged(a: Agent, text: string, sec: number, by = "You"): Agent {
  return { ...a, changes: [{ by, text, at: sec }, ...a.changes].slice(0, 6) };
}

function tickAgent(a: Agent, sec: number): Agent {
  if (done(a) || a.stopped || a.pending) return a;
  const s = a.script[a.step];
  const b = { ...a, elapsed: a.elapsed + 1 };
  return sec - b.started >= s.secs ? start(b, b.step + 1, sec) : b;
}

export type Action =
  | { type: "tick" }
  | { type: "stop"; agent: AgentId }
  | { type: "resume"; agent: AgentId }
  | { type: "allow"; agent: AgentId }
  | { type: "allowAlways"; agent: AgentId }
  | { type: "deny"; agent: AgentId }
  | { type: "pickMode"; agent: AgentId; mode: Mode }
  | { type: "confirmMode"; agent: AgentId }
  | { type: "cancelMode"; agent: AgentId }
  | { type: "load"; world: World };

function act(a: Agent, action: Exclude<Action, { type: "tick" } | { type: "load" }>, sec: number): Agent {
  switch (action.type) {
    case "stop":
      return done(a) || a.stopped ? a : logged({ ...a, stopped: { by: "You", at: sec }, pending: null }, "stopped it", sec);
    case "resume":
      return a.stopped ? gate(logged({ ...a, stopped: null, started: sec }, "resumed it", sec), sec) : a;
    case "allow":
      // this change only: the mode stays as it is, so the next change asks again
      return a.pending ? logged({ ...a, pending: null, allowed: true, started: sec }, `allowed ${current(a)?.what ?? "the change"} once`, sec) : a;
    case "allowAlways":
      return a.pending ? logged({ ...a, mode: "auto", confirm: null, pending: null, allowed: true, started: sec }, `widened it to ${MODES.auto.label}`, sec) : a;
    case "deny":
      // it skips the change and everything that depends on it, and finishes without changing anything
      return a.pending ? logged({ ...a, pending: null, denied: current(a)?.what ?? "the change", step: a.script.length, started: sec }, `turned down ${current(a)?.what ?? "the change"}`, sec) : a;
    case "pickMode": {
      if (action.mode === a.mode) return { ...a, confirm: null };
      // narrowing applies at once; widening waits for an explicit yes
      if (RANK[action.mode] > RANK[a.mode]) return { ...a, confirm: action.mode };
      // Read only also takes back a change allowed once, if it hasn't finished
      return gate(logged({ ...a, mode: action.mode, confirm: null, allowed: action.mode === "read" ? false : a.allowed }, `narrowed it to ${MODES[action.mode].label}`, sec), sec);
    }
    case "confirmMode":
      return a.confirm ? gate(logged({ ...a, mode: a.confirm, confirm: null }, `widened it to ${MODES[a.confirm].label}`, sec), sec) : a;
    case "cancelMode":
      return { ...a, confirm: null };
  }
}

export function reduce(w: World, action: Action): World {
  if (action.type === "load") return action.world;
  if (action.type === "tick") {
    const sec = w.sec + 1;
    const agents = { ...w.agents };
    for (const id of Object.keys(agents) as AgentId[]) agents[id] = tickAgent(agents[id], sec);
    return { sec, agents };
  }
  return { ...w, agents: { ...w.agents, [action.agent]: act(w.agents[action.agent], action, w.sec) } };
}

// ── the side panel's states, each reached through the same rules as clicks and ticks ─────────

export const STATES = ["Idle", "Observing", "Working", "Waiting", "Acting", "Stopped"] as const;
export type StateLabel = (typeof STATES)[number];
export const LABEL: Record<Phase, StateLabel> = { idle: "Idle", observing: "Observing", working: "Working", waiting: "Waiting", acting: "Acting", stopped: "Stopped" };

function until(w: World, ok: (a: Agent) => boolean): World {
  for (let i = 0; i < 200 && !ok(w.agents.checkout); i++) w = reduce(w, { type: "tick" });
  return w;
}

export function situation(s: StateLabel): World {
  const A = "checkout" as const;
  const w0 = initialWorld();
  const atStep = (n: number) => until(w0, (a) => a.step >= n);
  switch (s) {
    case "Working": return w0;
    case "Observing": return atStep(2);
    case "Stopped": return reduce(atStep(3), { type: "stop", agent: A });
    case "Waiting": return atStep(6);
    case "Acting": return reduce(atStep(6), { type: "allow", agent: A });
    case "Idle": {
      let w = reduce(atStep(6), { type: "allow", agent: A });
      w = reduce(until(w, (a) => a.pending !== null), { type: "allow", agent: A });
      return until(w, done);
    }
  }
}

// ── what peer agents and an orchestrator receive (L2) ───────────────────────────────────────────

export function signal(a: Agent, sec: number) {
  const p = phase(a);
  const s = current(a);
  const last = a.changes[0];
  return {
    agent: a.id,
    state: p === "stopped" ? "idle" : p,
    activity: p === "idle" ? null : s?.text ?? null,
    stopped: a.stopped ? { by: a.stopped.by, seconds_ago: sec - a.stopped.at } : null,
    boundary: {
      mode: a.mode === "read" ? "read_only" : a.mode === "ask" ? "ask_before_acting" : "act_without_asking",
      observe: a.scope.looks,
      change: a.mode === "read" ? [] : a.scope.changes,
      asks_first: a.mode === "ask" ? "every change" : a.mode === "read" ? "any change it would make" : "nothing",
    },
    waiting_for: a.pending ? { decision: a.pending === "ask" ? "allow_change" : "allow_change_outside_read_only", change: s?.ask ?? null } : null,
    pending_mode: a.confirm,
    last_change: last ? { by: last.by, change: last.text, seconds_ago: sec - last.at } : null,
  };
}

export function fmt(secs: number) {
  return secs < 60 ? `${secs}s` : `${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, "0")}s`;
}

export function ago(secs: number) {
  return secs < 5 ? "just now" : secs < 60 ? `${secs}s ago` : `${Math.floor(secs / 60)}m ago`;
}
