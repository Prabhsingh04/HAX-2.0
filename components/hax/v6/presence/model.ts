// Presence Boundary's state model: one source for every surface (Chat, Shared UI, State
// signal). Pure and React-free, so the rules below hold wherever it is used:
//   - a paused, pausing or disconnected agent starts no new simulated action (tick ignores it)
//   - narrowing changes what later ticks read
//   - more access needs an explicit approval; rejecting keeps the boundary as it was
//   - a one-time action approval never changes the boundary
//   - a scope change is shown as applied only after it is confirmed; a failed one keeps the old
//     boundary and is logged as failed
//   - every change is logged with who made it, when, and how it ended
//   - every action names its agent, so controls only change that agent
// Everything here is simulated with deterministic data. Nothing connects to real infrastructure.

export type AgentId = "rollback" | "triage" | "telemetry";
export type Activity = "working" | "observing" | "waiting";
export type Status = Activity | "pausing" | "paused";
/** What the agent may do. `brief` is the compact view's three-part summary of the same scope. */
export type Scope = {
  canRead: string[]; canChange: string[]; needsApproval: string[]; expires: string;
  brief: { read: string; change: string; approval: string };
  narrowed?: boolean; widened?: boolean;
};
export type Outcome = "confirmed" | "pending" | "rejected" | "failed" | "approved once" | "declined" | "done";
export type LogEntry = { id: number; at: string; actor: string; change: string; outcome: Outcome };
export type Pending =
  | { kind: "access"; by: "agent" | "person"; reason: string; before: Scope; after: Scope }
  | { kind: "action"; action: string; detail: string; diff: string[] };
export type Update =
  | { state: "idle" }
  | { state: "applying"; change: "narrow" | "widen"; next: Scope; label: string }
  | { state: "failed"; change: "narrow" | "widen"; label: string; reason: string };

export type Agent = {
  id: AgentId;
  name: string;
  initials: string;
  task: string;
  status: Status;
  resumeTo: Activity; // what it goes back to after a pause
  narrowTo?: { read: string; brief: string }; // what "Narrow" limits its reading to, when it can be narrowed
  widenTo?: Omit<Scope, "canRead" | "narrowed" | "widened" | "brief"> & { brief: Omit<Scope["brief"], "read"> }; // what "Widen" adds, when it can be widened
  activity: string;
  step: number;
  connected: boolean;
  lastSeen: string;
  scope: Scope;
  pending: Pending | null;
  update: Update;
  failNext: boolean; // demo switch: the next scope change fails
  log: LogEntry[];
  actions: number; // simulated actions started so far
};

export type World = { minute: number; seq: number; agents: Record<AgentId, Agent> };

export type Action =
  | { type: "tick" }
  | { type: "load"; world: World }
  | { type: "reset" }
  | { type: "pause"; agent: AgentId }
  | { type: "pausingDone"; agent: AgentId }
  | { type: "resume"; agent: AgentId }
  | { type: "narrow"; agent: AgentId }
  | { type: "widen"; agent: AgentId }
  | { type: "agentAsksAccess"; agent: AgentId }
  | { type: "approveAccess"; agent: AgentId }
  | { type: "rejectAccess"; agent: AgentId }
  | { type: "updateResult"; agent: AgentId }
  | { type: "retryUpdate"; agent: AgentId }
  | { type: "dismissFailure"; agent: AgentId }
  | { type: "agentAsksAction"; agent: AgentId }
  | { type: "approveOnce"; agent: AgentId }
  | { type: "declineAction"; agent: AgentId }
  | { type: "disconnect"; agent: AgentId }
  | { type: "reconnect"; agent: AgentId }
  | { type: "setFailNext"; agent: AgentId; on: boolean };

export const ROUTER = "edge-router-7";
const DRAFTS = "Create and edit rollback drafts";
const APPLY_ONE = `Apply configuration to ${ROUTER}`;

export const clock = (minute: number) => `${14 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`;
export const narrowed = (s: Scope) => !!s.narrowed;
export const widened = (s: Scope) => !!s.widened;

/** One-line access summary for the compact view: read · change · approval. */
export const summary = (s: Scope) => s.brief;

// What each agent does on a tick, depending on what it may read.
const SCRIPTS: Record<AgentId, (s: Scope) => string[]> = {
  rollback: (s) => narrowed(s)
    ? [`Reading telemetry from ${ROUTER}`, `Comparing ${ROUTER}'s config with release 2026.11.26-2`, `Drafting a rollback plan for ${ROUTER}`, "Saving the draft plan"]
    : ["Reading telemetry from 42 routers", "Comparing configs with release 2026.11.26-2", `Drafting a rollback plan for ${ROUTER}`, "Saving the draft plan"],
  triage: () => ["Watching alerts on the edge fleet", "Grouping 3 related alerts", "Watching alerts on the edge fleet"],
  telemetry: () => ["Waiting for the next sample window", "Collecting a 1-minute sample", "Waiting for the next sample window"],
};

const base = (id: AgentId, name: string, initials: string, task: string, status: Activity, scope: Scope, log: LogEntry[]): Agent => ({
  id, name, initials, task, status, resumeTo: status, activity: SCRIPTS[id](scope)[0], step: 0, connected: true, lastSeen: clock(9),
  scope, pending: null, update: { state: "idle" }, failNext: false, log, actions: 0,
});

export function initialWorld(): World {
  const scope: Scope = {
    canRead: ["Telemetry from 42 edge routers (read-only)"], canChange: [DRAFTS], needsApproval: ["Applying configuration to any router"], expires: "Until this task ends (18:30)",
    brief: { read: "Reads telemetry from 42 routers", change: "Creates drafts", approval: "Applying changes needs approval" },
  };
  return {
    minute: 9,
    seq: 4,
    agents: {
      rollback: {
        ...base("rollback", "Rollback agent", "RA", `Network ops · ${ROUTER} rollback`, "working", scope, [
          { id: 1, at: clock(2), actor: "You", change: "set the initial boundary", outcome: "confirmed" },
          { id: 2, at: clock(5), actor: "Rollback agent", change: "started the rollback task", outcome: "done" },
        ]),
        activity: `Drafting a rollback plan for ${ROUTER}`, step: 2, actions: 2,
        narrowTo: { read: `Telemetry from ${ROUTER} only (read-only)`, brief: `Reads ${ROUTER} only` },
        widenTo: {
          canChange: [DRAFTS, APPLY_ONE], needsApproval: [`Applying configuration to any router except ${ROUTER}`], expires: "60 minutes, then reverts (19:16)",
          brief: { change: `Creates drafts, applies config to ${ROUTER}`, approval: "Other routers need approval" },
        },
      },
      triage: {
        ...base("triage", "Triage agent", "TA", "Network ops · alert triage", "observing", {
          canRead: ["Alerts from the edge fleet (read-only)"], canChange: ["Alert labels"], needsApproval: ["Closing or muting alerts"], expires: "Ongoing",
          brief: { read: "Reads alerts from the edge fleet", change: "Labels alerts", approval: "Closing alerts needs approval" },
        }, [{ id: 3, at: clock(1), actor: "Ops lead", change: "set the initial boundary", outcome: "confirmed" }]),
        narrowTo: { read: `Alerts from ${ROUTER} only (read-only)`, brief: `Reads ${ROUTER} alerts only` },
      },
      telemetry: {
        ...base("telemetry", "Telemetry agent", "TE", "Network ops · fleet telemetry", "waiting", {
          canRead: ["Telemetry from 42 edge routers (read-only)"], canChange: ["Its own sample store"], needsApproval: ["Changing sample rates"], expires: "Ongoing",
          brief: { read: "Reads telemetry from 42 routers", change: "Writes its own samples", approval: "Sample-rate changes need approval" },
        }, [{ id: 4, at: clock(1), actor: "Ops lead", change: "set the initial boundary", outcome: "confirmed" }]),
        narrowTo: { read: `Telemetry from ${ROUTER} only (read-only)`, brief: `Reads ${ROUTER} only` },
      },
    },
  };
}

const log = (w: World, a: Agent, actor: string, change: string, outcome: Outcome): Agent => {
  w.seq += 1;
  const next = [...a.log, { id: w.seq, at: clock(w.minute), actor, change, outcome }];
  // keep every change of state or permission; keep only the last 10 simulated steps
  const steps = next.filter((e) => e.outcome === "done");
  const drop = new Set(steps.slice(0, Math.max(0, steps.length - 10)).map((e) => e.id));
  return { ...a, log: next.filter((e) => !drop.has(e.id)) };
};
// close the latest pending entry by this actor once its outcome is known, so nothing stays "pending"
const settle = (a: Agent, actor: string, outcome: Outcome): Agent => {
  const i = a.log.findLastIndex((e) => e.outcome === "pending" && e.actor === actor);
  return i < 0 ? a : { ...a, log: a.log.map((e, k) => (k === i ? { ...e, outcome } : e)) };
};
// the boundary if the person approves more access: only for agents that can be widened
const accessAfter = (a: Agent): Scope => ({ ...a.scope, ...a.widenTo!, brief: { ...a.scope.brief, ...a.widenTo!.brief }, widened: true });
/** Can the agent start new actions right now? */
export const running = (a: Agent) => a.connected && (a.status === "working" || a.status === "observing" || a.status === "waiting") && !a.pending;
/** Can the person change this agent right now? Controls are off while it is disconnected. */
export const reachable = (a: Agent) => a.connected;

export function reduce(prev: World, act: Action): World {
  if (act.type === "reset") return initialWorld();
  if (act.type === "load") return act.world;
  const w: World = { ...prev, agents: { ...prev.agents } };
  if (act.type === "tick") {
    w.minute += 1;
    for (const id of Object.keys(w.agents) as AgentId[]) {
      let a = w.agents[id];
      if (!running(a)) continue; // paused, pausing, disconnected or waiting on a decision: nothing new starts
      const script = SCRIPTS[id](a.scope);
      const step = (a.step + 1) % script.length;
      a = { ...a, step, activity: script[step], actions: a.actions + 1, lastSeen: clock(w.minute) };
      if (id === "rollback") a = log(w, a, a.name, script[step].charAt(0).toLowerCase() + script[step].slice(1), "done");
      w.agents[id] = a;
    }
    return w;
  }
  const a0 = w.agents[act.agent];
  if (!a0) return prev;
  // a disconnected agent can't be reached: only reconnect works, and nothing pretends otherwise
  if (!reachable(a0) && act.type !== "reconnect" && act.type !== "setFailNext" && act.type !== "updateResult") return prev;
  let a = a0;
  switch (act.type) {
    case "pause":
      if (a.status === "paused" || a.status === "pausing") return prev;
      a = log(w, { ...a, status: "pausing", resumeTo: a.status as Activity }, "You", "asked it to pause", "pending");
      break;
    case "pausingDone":
      if (a.status !== "pausing") return prev;
      a = log(w, { ...settle(a, "You", "confirmed"), status: "paused", activity: "Paused. The current step finished and was saved." }, a.name, "paused, no new actions will start", "confirmed");
      break;
    case "resume":
      if (a.status !== "paused") return prev;
      a = log(w, { ...a, status: a.resumeTo, activity: SCRIPTS[a.id](a.scope)[a.step] }, "You", "resumed it with its current permissions", "confirmed");
      break;
    case "narrow":
      if (!a.narrowTo || narrowed(a.scope) || a.update.state === "applying") return prev;
      a = log(w, { ...a, update: { state: "applying", change: "narrow", label: `Narrowing to ${ROUTER}`, next: { ...a.scope, canRead: [a.narrowTo.read], brief: { ...a.scope.brief, read: a.narrowTo.brief }, narrowed: true } } }, "You", `narrowed reading to ${ROUTER}`, "pending");
      break;
    case "widen":
      if (!a.widenTo || widened(a.scope) || a.pending) return prev;
      a = { ...a, pending: { kind: "access", by: "person", reason: `You're widening what it can change. Approve to apply it.`, before: a.scope, after: accessAfter(a) } };
      break;
    case "agentAsksAccess":
      if (!a.widenTo || widened(a.scope) || a.pending) return prev;
      a = log(w, { ...a, pending: { kind: "access", by: "agent", reason: `To test the rollback, it needs to apply configuration to ${ROUTER} only.`, before: a.scope, after: accessAfter(a) } }, a.name, `asked for access to apply config to ${ROUTER}`, "pending");
      break;
    case "approveAccess": {
      if (a.pending?.kind !== "access") return prev;
      const next = a.pending.after;
      a = log(w, { ...settle(a, a.name, "confirmed"), pending: null, update: { state: "applying", change: "widen", label: `Widening: apply config to ${ROUTER}`, next } }, "You", `approved access to apply config to ${ROUTER}`, "pending");
      break;
    }
    case "rejectAccess":
      if (a.pending?.kind !== "access") return prev;
      a = log(w, { ...settle(a, a.name, "rejected"), pending: null }, "You", `rejected access to apply config to ${ROUTER}`, "rejected");
      break;
    case "updateResult": {
      if (a.update.state !== "applying") return prev;
      const u = a.update;
      if (a.failNext || !a.connected) {
        a = log(w, { ...settle(a, "You", "failed"), failNext: false, update: { state: "failed", change: u.change, label: u.label, reason: a.connected ? "The agent didn't confirm the change in time." : "The agent disconnected before confirming." } }, "System", `${u.label.charAt(0).toLowerCase() + u.label.slice(1)} didn't apply`, "failed");
      } else {
        const what = u.change === "narrow" ? `now reads ${ROUTER} only` : `can now apply config to ${ROUTER} for 60 minutes`;
        a = log(w, { ...settle(a, "You", "confirmed"), scope: u.next, update: { state: "idle" }, activity: u.change === "narrow" ? SCRIPTS[a.id](u.next)[a.step] : a.activity }, a.name, what, "confirmed");
      }
      break;
    }
    case "retryUpdate": {
      if (a.update.state !== "failed") return prev;
      const change = a.update.change;
      a = { ...a, update: { state: "idle" } };
      w.agents[a.id] = a;
      if (change === "narrow") return reduce(w, { type: "narrow", agent: a.id });
      return reduce(w, { type: "widen", agent: a.id });
    }
    case "dismissFailure":
      if (a.update.state !== "failed") return prev;
      a = { ...a, update: { state: "idle" } };
      break;
    case "agentAsksAction":
      if (a.pending) return prev;
      a = log(w, { ...a, pending: { kind: "action", action: `Apply rollback config to ${ROUTER}`, detail: "Reverts release 2026.11.26-3 · affects 1 router", diff: ["- bgp.timers  10 30", "+ bgp.timers  5 15", "- release     2026.11.26-3", "+ release     2026.11.26-2"] } }, a.name, `asked to apply rollback config to ${ROUTER}`, "pending");
      break;
    case "approveOnce":
      if (a.pending?.kind !== "action") return prev;
      // one action, once: the boundary itself is untouched
      a = log(w, { ...settle(a, a.name, "approved once"), pending: null, activity: `Applied rollback config to ${ROUTER} (approved once)`, actions: a.actions + 1 }, "You", `approved applying rollback config to ${ROUTER}, once`, "approved once");
      break;
    case "declineAction":
      if (a.pending?.kind !== "action") return prev;
      a = log(w, { ...settle(a, a.name, "declined"), pending: null }, "You", `declined applying rollback config to ${ROUTER}`, "declined");
      break;
    case "disconnect":
      if (!a.connected) return prev;
      a = log(w, { ...a, connected: false, lastSeen: clock(w.minute) }, "System", "lost connection to the agent", "failed");
      break;
    case "reconnect":
      if (a.connected) return prev;
      a = log(w, { ...a, connected: true, lastSeen: clock(w.minute) }, "System", "reconnected; state and scope refreshed", "confirmed");
      break;
    case "setFailNext":
      a = { ...a, failNext: act.on };
      break;
  }
  w.agents[a.id] = a;
  return w;
}

/** The agent's state as a structured signal, for peer agents and orchestrators. */
export function signal(a: Agent) {
  const last = [...a.log].reverse().find((e) => e.actor !== a.name) ?? null;
  const p = a.pending;
  return {
    type: "presence-boundary",
    agent_id: `${a.id}-agent`,
    state: a.connected ? a.status : "disconnected",
    activity: a.activity,
    can_read: a.scope.canRead,
    can_change: a.scope.canChange,
    needs_approval: a.scope.needsApproval,
    expires: a.scope.expires,
    pending: !p ? null : p.kind === "access"
      ? { kind: "access_request", requested_by: p.by, adds: p.after.canChange.filter((x) => !p.before.canChange.includes(x)) }
      : { kind: "action_approval", action: p.action, one_time: true },
    scope_update: a.update.state === "idle" ? null : { state: a.update.state, change: a.update.label },
    last_change: last ? { actor: last.actor, at: last.at, change: last.change, outcome: last.outcome } : null,
    connection: a.connected ? "live" : `lost (last seen ${a.lastSeen})`,
    simulated: true,
  };
}

/** The situations the preview can start from, each reached through the same rules as a click
 *  (so a preset never shows a state the model couldn't produce). All act on the Rollback agent. */
export const SITUATIONS = ["Working", "Paused", "Access request", "Action approval", "Update failed", "Disconnected"] as const;
export type Situation = (typeof SITUATIONS)[number];
export function situation(name: Situation): World {
  const A = "rollback" as const;
  const steps: Record<Situation, Action[]> = {
    Working: [],
    Paused: [{ type: "pause", agent: A }, { type: "pausingDone", agent: A }],
    "Access request": [{ type: "agentAsksAccess", agent: A }],
    "Action approval": [{ type: "agentAsksAction", agent: A }],
    "Update failed": [{ type: "setFailNext", agent: A, on: true }, { type: "narrow", agent: A }, { type: "updateResult", agent: A }],
    Disconnected: [{ type: "disconnect", agent: A }],
  };
  return steps[name].reduce(reduce, initialWorld());
}
