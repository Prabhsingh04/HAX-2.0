// Permission Mode's state model: pure, with no React. From the pattern's spec on the HAX Components
// board (split out of Presence Boundary, 30 Nov) and the products it names:
//   1. Show the mode: the current mode stays in view next to where the person types, named for what
//      the agent may read and change without asking.
//   2. Switch: one control changes it at any moment, even mid-task; the new mode applies from the
//      agent's next action. A plan can be approved straight into a mode ("Yes, accept edits").
//   3. Guard the open end: Full access, which skips every check, stays out of the menu until it is
//      turned on, and says plainly what it allows.
// Claude Code's modes (Manual, Accept edits, Plan, Auto, Bypass permissions) and Codex's (Ask for
// approval, Approve for me, Full access) are the references. The run is simulated and deterministic.

export type ModeId = "ask" | "edits" | "plan" | "auto" | "full";
export type Kind = "read" | "edit" | "run";
/** What a mode does with an action: runs it, asks first, only plans it, or runs it after a safety check. */
export type Policy = "runs" | "asks" | "plans" | "checks";

export const MODES: Record<ModeId, { label: string; menu: string; signal: string }> = {
  ask: { label: "Ask first", menu: "Reads on its own. Asks before it edits a file, runs a command or goes online.", signal: "ask_first" },
  edits: { label: "Accept edits", menu: "Reads and edits files on its own. Asks before commands and web access.", signal: "accept_edits" },
  plan: { label: "Plan only", menu: "Reads and plans. Changes nothing until you approve the plan.", signal: "plan_only" },
  auto: { label: "Auto", menu: "Acts on its own. A safety check reviews each action and stops risky ones.", signal: "auto" },
  full: { label: "Full access", menu: "Does anything without asking, even outside this project. Only for a sandbox.", signal: "full_access" },
};
export const MODE_ORDER: ModeId[] = ["ask", "edits", "plan", "auto", "full"];

export function policy(mode: ModeId, kind: Kind): Policy {
  if (kind === "read") return "runs";
  if (mode === "plan") return "plans";
  if (mode === "full") return "runs";
  if (mode === "auto") return "checks";
  if (mode === "edits") return kind === "edit" ? "runs" : "asks";
  return "asks";
}

const KIND_WORDS: Record<Kind, string> = { read: "read files", edit: "edit files", run: "run commands" };
/** What a mode waits on, in a sentence: "Ask first waits for your OK on edits." */
export const KIND_NOUN: Record<Kind, string> = { read: "reads", edit: "edits", run: "commands" };

export type Step = { id: string; kind: Kind; text: string; live: string; result: string; ask: string; change?: string };

// the checkout fix from the other v6 previews (release 2.18.5 cut the payment timeout to 2s)
export const STEPS: Step[] = [
  { id: "read", kind: "read", text: "Read src/payment/config.ts", live: "Reading src/payment/config.ts", result: "payment_timeout is 2s", ask: "Read src/payment/config.ts" },
  { id: "edit", kind: "edit", text: "Edited src/payment/config.ts", live: "Editing src/payment/config.ts", result: "payment_timeout 2s → 5s", ask: "Edit src/payment/config.ts", change: "payment_timeout 2s → 5s" },
  { id: "test", kind: "run", text: "Ran npm test payment", live: "Running npm test payment", result: "48 passed", ask: "Run npm test payment" },
];

/** A change of mode: who made it, and how many steps had run when it happened. */
export type Switch = { to: ModeId; by: string; via?: "plan"; after: number };

export type World = {
  mode: ModeId;
  /** The setting that puts Full access in the menu. */
  fullAllowed: boolean;
  /** The guard for turning Full access on is open. */
  confirmFull: boolean;
  /** Steps that ran, in order. */
  done: string[];
  running: string | null;
  /** Steps the person allowed once. */
  allowed: string[];
  denied: string | null;
  /** In Plan only, the person chose to keep planning. */
  keepPlanning: boolean;
  switches: Switch[];
  sec: number;
};

export function initialWorld(): World {
  return { mode: "ask", fullAllowed: false, confirmFull: false, done: [], running: null, allowed: [], denied: null, keepPlanning: false, switches: [], sec: 0 };
}

export const nextStep = (w: World) => STEPS.find((s) => !w.done.includes(s.id) && s.id !== w.running);
export const finished = (w: World) => w.done.length === STEPS.length;

/** What happens to the next step under the current mode. */
export function waitingOn(w: World): { step: Step; policy: Policy } | null {
  if (w.running || w.denied) return null;
  const s = nextStep(w);
  if (!s) return null;
  const p = policy(w.mode, s.kind);
  return p === "asks" && w.allowed.includes(s.id) ? null : p === "asks" || p === "plans" ? { step: s, policy: p } : null;
}

export type Action =
  | { type: "tick" }
  | { type: "pick"; mode: ModeId; via?: "plan" }
  | { type: "allow"; step: string }
  | { type: "deny"; step: string }
  | { type: "keepPlanning" }
  | { type: "askFull" }
  | { type: "confirmFull" }
  | { type: "cancelFull" }
  | { type: "load"; world: World };

function switched(w: World, to: ModeId, via?: "plan"): World {
  return { ...w, mode: to, confirmFull: false, keepPlanning: false, switches: [...w.switches, { to, by: "You", via, after: w.done.length }] };
}

export function reduce(w: World, a: Action): World {
  switch (a.type) {
    case "load":
      return a.world;
    case "tick": {
      const sec = w.sec + 1;
      if (w.running) return { ...w, sec, done: [...w.done, w.running], running: null };
      if (w.denied) return { ...w, sec };
      const s = nextStep(w);
      if (!s) return { ...w, sec };
      const p = policy(w.mode, s.kind);
      // the mode is read at the moment each step starts, so a switch applies from the next action
      const go = p === "runs" || p === "checks" || (p === "asks" && w.allowed.includes(s.id));
      return go ? { ...w, sec, running: s.id } : { ...w, sec };
    }
    case "pick":
      if (a.mode === w.mode) return { ...w, confirmFull: false };
      if (a.mode === "full" && !w.fullAllowed) return { ...w, confirmFull: true };
      return switched(w, a.mode, a.via);
    case "allow":
      return { ...w, allowed: [...w.allowed, a.step] };
    case "deny":
      return { ...w, denied: a.step };
    case "keepPlanning":
      return { ...w, keepPlanning: true };
    case "askFull":
      return { ...w, confirmFull: true };
    case "confirmFull":
      return switched({ ...w, fullAllowed: true }, "full");
    case "cancelFull":
      return { ...w, confirmFull: false };
  }
}

// ── the side panel's states, each reached through the same rules as clicks and ticks ─────────

export const STATES = ["Ask first", "Accept edits", "Plan only", "Auto", "Full access", "Choosing a mode", "Turning on full access"] as const;
export type StateLabel = (typeof STATES)[number];

function settle(w: World): World {
  for (let i = 0; i < 40; i++) {
    const n = reduce(w, { type: "tick" });
    if (n.done.length === w.done.length && n.running === w.running) return w;
    w = n;
  }
  return w;
}

export function situation(s: StateLabel): World {
  const w0 = initialWorld();
  switch (s) {
    case "Ask first":
    case "Choosing a mode":
      return settle(w0);
    case "Turning on full access":
      return { ...settle(w0), confirmFull: true };
    case "Accept edits":
      return settle({ ...w0, mode: "edits" });
    case "Plan only":
      return settle({ ...w0, mode: "plan" });
    case "Auto":
      return settle({ ...w0, mode: "auto" });
    case "Full access":
      return settle({ ...w0, mode: "full", fullAllowed: true });
  }
}

// ── what peer agents and an orchestrator receive ──────────────────────────────────────────────

export function signal(w: World) {
  const kinds: Kind[] = ["read", "edit", "run"];
  const wait = waitingOn(w);
  const last = w.switches[w.switches.length - 1];
  return {
    agent: "checkout-agent",
    mode: MODES[w.mode].signal,
    runs_without_asking: kinds.filter((k) => ["runs", "checks"].includes(policy(w.mode, k))).map((k) => KIND_WORDS[k]).concat(w.mode === "auto" || w.mode === "full" ? ["go online"] : []),
    asks_first: w.mode === "plan" ? [] : kinds.filter((k) => policy(w.mode, k) === "asks").map((k) => KIND_WORDS[k]).concat(w.mode === "ask" || w.mode === "edits" ? ["go online"] : []),
    safety_check: w.mode === "auto",
    full_access_available: w.fullAllowed,
    default_mode: MODES.ask.signal,
    last_change: last ? { by: last.by, to: MODES[last.to].signal, from_plan: last.via === "plan" } : null,
    waiting_for: wait ? { step: wait.step.ask, because: wait.policy === "plans" ? "plan not approved" : `${MODES[w.mode].signal} asks first` } : null,
  };
}
