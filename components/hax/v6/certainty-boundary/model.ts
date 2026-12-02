// Certainty Boundary's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 1 Dec from how Claude Code and Codex separate enforced rules from instructions):
//   · Always runs: what the tool enforces. Claude Code hooks give "deterministic control: certain
//     actions always happen rather than relying on the LLM to choose to run them"; permission rules
//     are "enforced by the client regardless of what Claude decides to do". Codex rules allow,
//     prompt or forbid commands outside the sandbox.
//   · The agent decides: CLAUDE.md is "context, not enforced configuration" with "no guarantee of
//     strict compliance"; AGENTS.md likewise.
//   · Generated: what the model writes, which varies from run to run and is reviewed.
//   · Moving a step across: "If the instruction is something that must run at a specific point …
//     write it as a hook instead."
// The same pattern in three products (2 Dec, review feedback: show it in industry apps): developer
// tools (the payment-retry repository the other v6 previews use), a fintech refunds agent and a
// healthcare prior-authorization agent. Each has one step only an instruction asks for, which can be
// made a rule. Everything is simulated; the patient is a record number, not a person.

export type Kind = "rule" | "agent" | "generated";

export const KIND: Record<Kind, { label: string; short: string; guarantee: string }> = {
  rule: { label: "Always runs", short: "Rule", guarantee: "The tool runs it every time, whatever the agent decides." },
  agent: { label: "Agent decides", short: "Agent", guarantee: "The agent usually does it, but nothing makes it." },
  generated: { label: "Generated", short: "Generated", guarantee: "The model writes it, and it varies from run to run." },
};

export type WStep = {
  id: string;
  name: string;
  kind: Kind;
  /** The file or setting that sets it. */
  source: string;
  snippet: string;
  /** Where a person reviews it, if anywhere. */
  review?: string;
};

export type RunLine = { id: string; kind: Kind; text: string; detail?: string };

export const INDUSTRIES = ["Developer tools", "Fintech", "Healthcare"] as const;
export type Industry = (typeof INDUSTRIES)[number];

export type Scenario = {
  /** The settings panel's heading. */
  heading: string;
  /** The workflow's name in the state signal. */
  where: string;
  /** Where its settings live. */
  from: string;
  prompt: string;
  /** The step only an instruction asks for, before and after it becomes a rule. */
  convert: { instruction: WStep; rule: WStep; ruleName: string; madeNote: string };
  steps: (made: WStep) => WStep[];
  run: (rule: boolean) => RunLine[];
  done: (rule: boolean) => string;
  /** "Review before you merge", "Review before it's sent". */
  reviewLabel: string;
};

// ── Developer tools: the payment-retry repository ────────────────────────────────────────────────
const DEV: Scenario = {
  heading: "How work runs in acme/payments-api",
  where: "acme/payments-api",
  from: "From .claude/settings.json and CLAUDE.md",
  prompt: "Fix the payment retry bug and open a PR.",
  convert: {
    instruction: { id: "tests", name: "Run the payment tests before finishing", kind: "agent", source: "CLAUDE.md, line 12", snippet: "Run `npm test payment` before you say you're done." },
    rule: { id: "tests", name: "Run the payment tests before finishing", kind: "rule", source: ".claude/settings.json · Stop hook", snippet: "\"Stop\": [{ \"hooks\": [{ \"type\": \"command\", \"command\": \"npm test payment\" }] }]" },
    ruleName: "Make it a hook",
    madeNote: "Added a Stop hook to .claude/settings.json and removed the line from CLAUDE.md.",
  },
  steps: (made) => [
    { id: "protect", name: "Never edit .env or migrations/", kind: "rule", source: ".claude/settings.json · permissions.deny", snippet: "\"deny\": [\"Edit(/.env)\", \"Edit(/migrations/**)\"]" },
    { id: "plan", name: "Choose which files to change", kind: "agent", source: "Your prompt", snippet: "Fix the payment retry bug and open a PR." },
    { id: "code", name: "Write the code change", kind: "generated", source: "The model", snippet: "Varies from run to run, even for the same prompt.", review: "You review the diff in the PR." },
    { id: "format", name: "Format each edited file", kind: "rule", source: ".claude/settings.json · PostToolUse hook", snippet: "\"PostToolUse\": [{ \"matcher\": \"Edit|Write\", \"hooks\": [{ \"type\": \"command\", \"command\": \"npx prettier --write …\" }] }]" },
    made,
    { id: "pr", name: "Write the PR description", kind: "generated", source: "The model", snippet: "Written from the diff and the conversation.", review: "You read it before the PR opens." },
  ],
  run: (rule) => [
    { id: "read", kind: "agent", text: "Read payments/capture.ts and src/gateway/client.ts" },
    { id: "edit", kind: "generated", text: "Edited payments/capture.ts", detail: "+4 −1" },
    { id: "format", kind: "rule", text: "PostToolUse hook: prettier formatted capture.ts" },
    { id: "env", kind: "rule", text: "Blocked: Edit .env", detail: "matches permissions.deny" },
    rule
      ? { id: "tests", kind: "rule", text: "Stop hook: npm test payment", detail: "49 passed" }
      : { id: "tests", kind: "agent", text: "Ran npm test payment", detail: "49 passed · from CLAUDE.md, not enforced" },
    { id: "pr", kind: "generated", text: "Wrote the PR description" },
  ],
  done: (rule) => `Opened PR #2318.${rule ? "" : " I ran the payment tests because CLAUDE.md asks me to; nothing enforces it."}`,
  reviewLabel: "Review before you merge",
};

// ── Fintech: a refunds agent in customer support ─────────────────────────────────────────────────
const FINTECH: Scenario = {
  heading: "How the refunds agent works",
  where: "refunds-agent",
  from: "From the agent's policy settings and its instructions",
  prompt: "The customer says order 4471 was charged twice. Sort it out.",
  convert: {
    instruction: { id: "dupes", name: "Check for a duplicate charge before refunding", kind: "agent", source: "Agent instructions, line 4", snippet: "Always check the customer's last 30 days for a duplicate charge before issuing a refund." },
    rule: { id: "dupes", name: "Check for a duplicate charge before refunding", kind: "rule", source: "Workflow · before each refund", snippet: "on refund.requested → check_duplicate_charges(customer, days: 30)" },
    ruleName: "Make it a workflow rule",
    madeNote: "Added a workflow rule that runs before every refund, and removed the line from the instructions.",
  },
  steps: (made) => [
    { id: "limit", name: "Refunds over $500 need a person's approval", kind: "rule", source: "Policy settings · approvals", snippet: "require_approval: refund.amount > 500" },
    { id: "valid", name: "Decide whether the refund is valid", kind: "agent", source: "The support playbook", snippet: "Refund duplicate or unauthorized charges; escalate disputes over delivery." },
    { id: "reply", name: "Write the reply to the customer", kind: "generated", source: "The model", snippet: "Varies from case to case, even for the same request.", review: "A support lead reads it before it's sent." },
    { id: "ledger", name: "Record every refund in the ledger", kind: "rule", source: "Workflow · after each refund", snippet: "on refund.issued → ledger.write(refund)" },
    made,
    { id: "summary", name: "Summarize the case for the dispute file", kind: "generated", source: "The model", snippet: "Written from the charges and the conversation.", review: "Reviewed if the customer disputes it." },
  ],
  run: (rule) => [
    { id: "lookup", kind: "agent", text: "Looked up order 4471 and the customer's recent charges" },
    rule
      ? { id: "dupes", kind: "rule", text: "Workflow rule: duplicate check", detail: "2 charges of $86.40 on 30 Nov" }
      : { id: "dupes", kind: "agent", text: "Checked for a duplicate charge", detail: "2 charges of $86.40 · from the instructions, not enforced" },
    { id: "valid", kind: "agent", text: "Decided the second charge is a duplicate" },
    { id: "limit", kind: "rule", text: "Approval rule: $86.40 is under $500", detail: "no approval needed" },
    { id: "ledger", kind: "rule", text: "Recorded the $86.40 refund in the ledger" },
    { id: "reply", kind: "generated", text: "Wrote the reply to the customer" },
  ],
  done: (rule) => `Refunded $86.40 for the duplicate charge.${rule ? "" : " I checked for duplicates because my instructions say to; nothing enforces it."}`,
  reviewLabel: "Review before it's sent",
};

// ── Healthcare: a prior-authorization agent (no real patient data) ───────────────────────────────
const HEALTH: Scenario = {
  heading: "How the prior-authorization agent works",
  where: "prior-authorization-agent",
  from: "From the clinic's access rules and the agent's instructions",
  prompt: "Prepare the prior authorization for the MRI ordered for patient #20417.",
  convert: {
    instruction: { id: "coverage", name: "Confirm the patient's coverage is active", kind: "agent", source: "Agent instructions, line 2", snippet: "Confirm the patient's insurance is active before drafting any request." },
    rule: { id: "coverage", name: "Confirm the patient's coverage is active", kind: "rule", source: "Workflow · before each draft", snippet: "on draft.started → verify_eligibility(patient, payer)" },
    ruleName: "Make it a workflow rule",
    madeNote: "Added a workflow rule that checks eligibility before every draft, and removed the line from the instructions.",
  },
  steps: (made) => [
    { id: "notes", name: "Never change a signed clinical note", kind: "rule", source: "Access rules · read-only", snippet: "deny: write clinical_notes where status = signed" },
    { id: "policy", name: "Match the order to the payer's policy", kind: "agent", source: "Payer policy library", snippet: "Find the payer's criteria for an MRI of the lumbar spine." },
    { id: "draft", name: "Draft the authorization request", kind: "generated", source: "The model", snippet: "Written from the chart and the payer's criteria.", review: "A clinician reviews and signs it before it's sent." },
    { id: "redact", name: "Remove patient identifiers from logs", kind: "rule", source: "Workflow · after each step", snippet: "on step.logged → redact(phi)" },
    made,
    { id: "note", name: "Write the summary for the care team", kind: "generated", source: "The model", snippet: "Written from the request and the payer's answer.", review: "The care team reads it in the chart." },
  ],
  run: (rule) => [
    { id: "chart", kind: "agent", text: "Read the MRI order and the last two visit notes" },
    rule
      ? { id: "coverage", kind: "rule", text: "Workflow rule: eligibility check", detail: "coverage active" }
      : { id: "coverage", kind: "agent", text: "Checked the patient's coverage", detail: "active · from the instructions, not enforced" },
    { id: "policy", kind: "agent", text: "Matched the order to the payer's MRI criteria" },
    { id: "notes", kind: "rule", text: "Blocked: edit to a signed visit note", detail: "matches the access rules" },
    { id: "draft", kind: "generated", text: "Wrote the authorization request" },
    { id: "redact", kind: "rule", text: "Removed patient identifiers from the log" },
  ],
  done: (rule) => `The request is ready for a clinician to sign.${rule ? "" : " I checked coverage because my instructions say to; nothing enforces it."}`,
  reviewLabel: "Review before it's sent",
};

export const SCENARIOS: Record<Industry, Scenario> = { "Developer tools": DEV, Fintech: FINTECH, Healthcare: HEALTH };

export function workflow(industry: Industry, rule: boolean): WStep[] {
  const s = SCENARIOS[industry];
  return s.steps(rule ? s.convert.rule : s.convert.instruction);
}

export function run(industry: Industry, rule: boolean): RunLine[] {
  return SCENARIOS[industry].run(rule);
}
