// Authority Gradient's data: pure, with no React. From the pattern's spec on the HAX Components
// board (rewritten 4 Dec from how agent tools let people set how much an agent decides alone):
//   · Claude Code: allow / ask / deny rules per tool and command; the strictest matching rule wins,
//     and an admin's managed settings can't be overridden. /permissions shows which file set each.
//   · Claude connectors: each tool is Always allow, Needs approval or Blocked, grouped into reads
//     and writes; an organisation role caps it, and the stricter of the two applies.
//   · Codex: the sandbox sets what is possible, the approval policy when to ask. At an approval it
//     can propose a narrow rule ("don't ask again for this command"), with a justification, which the
//     person reviews; admins enforce rules in requirements.toml.
//   · ChatGPT agent: fixed confirmations before high-impact actions and watch mode on sensitive
//     sites; the person can't set them per area.
//   · None sets levels in the terms of the work (refunds up to $1,000, not a tool name), says who set
//     each level, or turns a run of approvals into a rule scoped by the person. Here each area of
//     work has a level matched to its risk, an organisation's limit is shown where it applies and
//     can't be loosened past, and at the boundary the agent offers a narrow rule the person scopes.
// The desk, agents and amounts are invented for the example (the refunds desk of Decision Record).
// Everything is simulated.

export type Level = "alone" | "report" | "ask" | "never";

/** Loosest first. */
export const LEVELS: Level[] = ["alone", "report", "ask", "never"];
export const LEVEL: Record<Level, { label: string; does: string; json: string }> = {
  alone: { label: "Act alone", does: "Does it without telling you.", json: "act_alone" },
  report: { label: "Act, then tell me", does: "Does it and lists it in your daily summary.", json: "act_then_report" },
  ask: { label: "Ask first", does: "Stops and waits for your yes.", json: "ask_first" },
  never: { label: "Not allowed", does: "Won't do it, even when asked.", json: "not_allowed" },
};
export const rank = (l: Level) => LEVELS.indexOf(l);

export type Risk = "low" | "medium" | "high";
export const RISK: Record<Risk, { label: string; group: string }> = {
  low: { label: "Low risk", group: "Looks things up" },
  medium: { label: "Medium risk", group: "Changes it can undo" },
  high: { label: "High risk", group: "Money out, or can't be undone" },
};

export type SetBy = "default" | "you" | "policy" | "rule";
export type Area = {
  id: string;
  name: string;
  agents: string;
  risk: Risk;
  level: Level;
  setBy: SetBy;
  /** When it was set, e.g. "28 Nov". */
  when: string;
  /** The loosest level the organisation allows here; looser ones can't be chosen. */
  cap?: { level: Level; by: string };
};

export const DESK = { name: "Refunds desk", you: "Maya Chen", policy: "Finance policy" };

export const AREAS: Area[] = [
  { id: "read", name: "Read accounts, invoices and payments", agents: "Billing and Support agents", risk: "low", level: "alone", setBy: "default", when: "when the desk was set up" },
  { id: "reply", name: "Reply to customers", agents: "Support agent", risk: "medium", level: "report", setBy: "you", when: "28 Nov" },
  { id: "credit", name: "Add account credits up to $50", agents: "Billing agent", risk: "medium", level: "report", setBy: "you", when: "28 Nov" },
  { id: "refund", name: "Refunds up to $1,000", agents: "Billing agent", risk: "high", level: "ask", setBy: "you", when: "28 Nov" },
  { id: "refund-big", name: "Refunds over $1,000", agents: "Billing agent", risk: "high", level: "ask", setBy: "policy", when: "1 Nov", cap: { level: "ask", by: DESK.policy } },
  { id: "price", name: "Change a customer's price or plan", agents: "Billing agent", risk: "high", level: "never", setBy: "policy", when: "1 Nov", cap: { level: "never", by: DESK.policy } },
];

// The agent stops at "Refunds up to $1,000" (Ask first) and offers a narrower rule from a run of
// approvals; the person chooses how far it reaches.
export const ASK = {
  agent: "Billing agent",
  customer: "Northwind Traders",
  invoice: "INV-5520",
  amount: "$180",
  area: "refund",
  why: "Northwind Traders was charged twice for INV-5520, $180 each, a minute apart. The second charge is a duplicate.",
  history: "You've approved all 6 duplicate-charge refunds under $200 this week.",
};
export const RULE_CAPS = ["$100", "$200", "$500"] as const;
export type RuleCap = (typeof RULE_CAPS)[number];
export const ruleName = (cap: RuleCap) => `Duplicate-charge refunds up to ${cap}`;
export const RULE_AT = "10:42";
