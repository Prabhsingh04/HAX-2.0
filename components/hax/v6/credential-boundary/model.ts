// Credential Boundary's data: pure, with no React. From the pattern's spec on the HAX Components
// board (rewritten 2 Dec from how agent tools split access):
//   · Claude Code: each subagent has its own tools and MCP servers and "runs in its own context
//     window"; only its result returns. The sandbox keeps credentials from commands, and masking
//     "substitutes the real value on outbound requests to hosts you allow".
//   · Codex cloud: secrets are "only available to setup scripts" and "removed before the agent phase
//     starts".
//   · OpenAI Agents SDK: a handoff passes the whole history unless an input_filter trims it; a
//     guardrail can withhold a tool's output.
// So each agent has a scope it reads and things it never sees; its credentials stay with the
// broker; only conclusions cross, with what was withheld named; a reach outside the scope is
// blocked and turned into a question; and a conflict is settled without pooling access. The loan
// review and its two agents are the draft's. Everything is simulated.

export type AgentId = "crime" | "credit";

export type Agent = {
  id: AgentId;
  name: string;
  reads: string[];
  never: string[];
  finding: { verdict: string; tone: "risk" | "ok"; reason: string };
};

export const CASE = { id: "L-2207", applicant: "R. Okafor", amount: "$48,000", product: "Personal loan" };
export const BROKER = "compliance broker";
export const APPROVER = "Dana Ortiz (compliance)";

export const AGENTS: Record<AgentId, Agent> = {
  crime: {
    id: "crime", name: "Financial-crime agent",
    reads: ["Transaction monitoring", "Sanctions lists", "Earlier alerts"],
    never: ["Credit bureau report", "Income documents"],
    finding: { verdict: "Risk high", tone: "risk", reason: "4 cash deposits just under the reporting threshold in 6 days: a structuring pattern." },
  },
  credit: {
    id: "credit", name: "Credit agent",
    reads: ["Credit bureau report", "Income documents", "Employment check"],
    never: ["Transaction monitoring", "Crime alerts"],
    finding: { verdict: "Approve", tone: "ok", reason: "Income and employment verified; repayments fit the income." },
  },
};

export const other = (id: AgentId): AgentId => (id === "crime" ? "credit" : "crime");

export const POLICY =
  "Each agent reads only its own sources, through credentials the compliance broker holds; agents never hold the credentials. Only conclusions and their reasons cross, through the broker. Raw records, amounts, account numbers and scores stay with the agent that holds them. Extra access is one field, read-only, for 30 minutes, approved by compliance, and expires on its own.";

export type Entry = {
  at: string;
  kind: "crossed" | "blocked" | "asked" | "requested" | "granted" | "expired" | "revoked" | "review";
  by: string;
  text: string;
  withheld?: string[];
};

export type Access = "none" | "requested" | "granted" | "revoked";
export type World = { asked: boolean; access: Access; review: boolean };
export const START: World = { asked: false, access: "none", review: false };

export const QUESTION = "Do the cash deposits come from a declared income source?";
export const GRANT = { to: "credit" as AgentId, what: "Cash deposit totals, last 30 days", scope: "Read-only · amounts only, no account numbers or counterparties", minutes: 30, from: "14:20", until: "14:50" };

// the record, built from what has happened so far
export const record = (w: World): Entry[] => {
  const e: Entry[] = [
    { at: "14:02", kind: "crossed", by: AGENTS.crime.name, text: "Risk high: structuring pattern (4 cash deposits under the threshold in 6 days)", withheld: ["account numbers", "deposit amounts", "branch"] },
    { at: "14:04", kind: "blocked", by: AGENTS.credit.name, text: "Tried to read transaction history: outside its scope. Blocked, and sent as a question to the financial-crime agent." },
    { at: "14:05", kind: "crossed", by: AGENTS.credit.name, text: "Approve: income and employment verified", withheld: ["credit score", "salary", "employer"] },
  ];
  if (w.asked) {
    e.push({ at: "14:12", kind: "asked", by: "You", text: QUESTION });
    e.push({ at: "14:13", kind: "crossed", by: AGENTS.credit.name, text: "No: no cash income is declared; income is salary by direct deposit. Withdraws its approval.", withheld: ["salary", "employer"] });
  }
  if (w.access !== "none") e.push({ at: "14:18", kind: "requested", by: "You", text: `One-time access for the credit agent: ${GRANT.what} (${GRANT.scope.toLowerCase()})` });
  if (w.access === "granted" || w.access === "revoked") {
    e.push({ at: GRANT.from, kind: "granted", by: APPROVER, text: `Granted until ${GRANT.until}` });
    e.push({ at: "14:21", kind: "crossed", by: AGENTS.credit.name, text: "Deposits ($38,000 in 6 days) are 4½ times monthly income. Withdraws its approval.", withheld: ["salary", "credit score"] });
  }
  if (w.access === "revoked") e.push({ at: "14:22", kind: "revoked", by: "You", text: "Access revoked before it expired" });
  if (w.review) e.push({ at: "14:25", kind: "review", by: "You", text: "Sent to manual review. A compliance analyst, who may see both, decides. The agents' access is unchanged." });
  return e;
};

// the agents agree once the credit agent learns, without pooling, that the deposits aren't income
export const converged = (w: World) => w.asked || w.access === "granted" || w.access === "revoked";
