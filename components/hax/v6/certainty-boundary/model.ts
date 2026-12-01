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
// The payment-retry repository is the one the other v6 previews use. Everything is simulated.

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
  /** The file that sets it, and the line. */
  source: string;
  snippet: string;
  /** Where a person reviews it, if anywhere. */
  review?: string;
};

export const REPO = "acme/payments-api";

export const TESTS_INSTRUCTION: WStep = {
  id: "tests", name: "Run the payment tests before finishing", kind: "agent",
  source: "CLAUDE.md, line 12", snippet: "Run `npm test payment` before you say you're done.",
};

export const TESTS_HOOK: WStep = {
  id: "tests", name: "Run the payment tests before finishing", kind: "rule",
  source: ".claude/settings.json · Stop hook", snippet: "\"Stop\": [{ \"hooks\": [{ \"type\": \"command\", \"command\": \"npm test payment\" }] }]",
};

export function workflow(testsHook: boolean): WStep[] {
  return [
    { id: "protect", name: "Never edit .env or migrations/", kind: "rule", source: ".claude/settings.json · permissions.deny", snippet: "\"deny\": [\"Edit(/.env)\", \"Edit(/migrations/**)\"]" },
    { id: "plan", name: "Choose which files to change", kind: "agent", source: "Your prompt", snippet: "Fix the payment retry bug and open a PR." },
    { id: "code", name: "Write the code change", kind: "generated", source: "The model", snippet: "Varies from run to run, even for the same prompt.", review: "You review the diff in the PR." },
    { id: "format", name: "Format each edited file", kind: "rule", source: ".claude/settings.json · PostToolUse hook", snippet: "\"PostToolUse\": [{ \"matcher\": \"Edit|Write\", \"hooks\": [{ \"type\": \"command\", \"command\": \"npx prettier --write …\" }] }]" },
    testsHook ? TESTS_HOOK : TESTS_INSTRUCTION,
    { id: "pr", name: "Write the PR description", kind: "generated", source: "The model", snippet: "Written from the diff and the conversation.", review: "You read it before the PR opens." },
  ];
}

// ── Chat: the run, each line marked by what produced it ──────────────────────────────────────────
export const PROMPT = "Fix the payment retry bug and open a PR.";

export type RunLine = { id: string; kind: Kind; text: string; detail?: string };

export function run(testsHook: boolean): RunLine[] {
  return [
    { id: "read", kind: "agent", text: "Read payments/capture.ts and src/gateway/client.ts" },
    { id: "edit", kind: "generated", text: "Edited payments/capture.ts", detail: "+4 −1" },
    { id: "format", kind: "rule", text: "PostToolUse hook: prettier formatted capture.ts" },
    { id: "env", kind: "rule", text: "Blocked: Edit .env", detail: "matches permissions.deny" },
    testsHook
      ? { id: "tests", kind: "rule", text: "Stop hook: npm test payment", detail: "49 passed" }
      : { id: "tests", kind: "agent", text: "Ran npm test payment", detail: "49 passed · from CLAUDE.md, not enforced" },
    { id: "pr", kind: "generated", text: "Wrote the PR description" },
  ];
}
