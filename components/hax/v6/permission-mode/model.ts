// Permission Mode: which mode the agent works in, meaning what it may do without asking. Modelled on
// Claude Code's mode menu (Auto, Manual, Accept edits, Plan, Bypass permissions; a check on the
// current one, number keys, shift+tab to cycle) and Codex's permissions menu (Ask for approval,
// Approve for me, Full access in red). Pure, with no React.

export type ModeId = "ask" | "edits" | "plan" | "auto" | "full";

export const MODES: Record<ModeId, { label: string; menu: string; signal: string; runs: string[]; asks: string[] }> = {
  ask: { label: "Ask first", menu: "Always asks before making changes", signal: "ask_first", runs: ["read files"], asks: ["edit files", "run commands", "go online"] },
  edits: { label: "Accept edits", menu: "Edits files on its own, asks before commands", signal: "accept_edits", runs: ["read files", "edit files"], asks: ["run commands", "go online"] },
  plan: { label: "Plan", menu: "Makes a plan before changing anything", signal: "plan", runs: ["read files"], asks: [] },
  auto: { label: "Auto", menu: "Decides for itself, a safety check stops risky actions", signal: "auto", runs: ["read files", "edit files", "run commands", "go online"], asks: [] },
  full: { label: "Full access", menu: "Anything on this computer and the internet, without asking", signal: "full_access", runs: ["read files", "edit files", "run commands", "go online"], asks: [] },
};
export const MODE_ORDER: ModeId[] = ["ask", "edits", "plan", "auto", "full"];

export const next = (m: ModeId): ModeId => MODE_ORDER[(MODE_ORDER.indexOf(m) + 1) % MODE_ORDER.length];

export const STATES = ["Ask first", "Accept edits", "Plan", "Auto", "Full access", "Choosing a mode"] as const;
export type StateLabel = (typeof STATES)[number];

export function signal(mode: ModeId, changedBy: string | null) {
  const m = MODES[mode];
  return {
    agent: "checkout-agent",
    mode: m.signal,
    runs_without_asking: m.runs,
    asks_first: m.asks,
    plans_before_changes: mode === "plan",
    safety_check: mode === "auto",
    last_change: changedBy ? { by: changedBy, to: m.signal } : null,
  };
}
