// Activity Record's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 1 Dec from how Claude, Codex and ChatGPT keep this record):
//   · Under the answer, the finished steps fold into one line that names them (Claude's desktop
//     app: "Opened, waited, ran page script in 3 steps"; Codex: "Explored 2 files"). The line opens
//     to each step and its result, and a step opens to its output.
//   · The answer cites the step each claim rests on (Codex cites terminal logs and test output),
//     and names what wasn't checked.
//   · The full transcript gives every step its time (Claude Code's Ctrl+O transcript viewer).
//   · Rewind restores the code, the conversation or both to before the turn (Claude Code's /rewind).
//   · Coming back: sessions wait in a list grouped by what each needs, with a one-line summary
//     (Claude Code's agent view; Codex notifies when a chat needs input or is ready for review).
// The checkout investigation is the one the other v6 previews use (release 2.18.5 cut the payment
// timeout to 2s). Everything is simulated.

export type Kind = "think" | "read" | "search" | "run" | "ask" | "edit";

export type Output =
  | { kind: "terminal"; lines: string[] }
  | { kind: "diff"; file: string; lines: string[] }
  | { kind: "list"; lines: string[] }
  | { kind: "text"; text: string };

export type Step = {
  id: string;
  kind: Kind;
  /** The finished line: "Ran npm test payment". */
  text: string;
  /** Its result, one short line: "3 of 48 failed". */
  result?: string;
  /** When it started, local time with seconds, as the transcript shows it. */
  at: string;
  output?: Output;
};

export type RunRecord = {
  /** The folded line names what the steps did. */
  title: string;
  /** How long the work took: "2m 14s". */
  took: string;
  steps: Step[];
};

/** A sentence of the answer, with the step it rests on. */
export type Claim = { text: string; cite?: string };

export const PROMPT = "The payment tests fail since 2.18.5. Fix the timeout and check they pass.";

export const TURN: RunRecord = {
  title: "Read 3 files, searched logs, edited 1 file, ran tests twice",
  took: "2m 14s",
  steps: [
    { id: "t1", kind: "think", text: "Thought for 3s", at: "10:41:02", output: { kind: "text", text: "The failures started with 2.18.5, so I'll start with what that release changed." } },
    { id: "r1", kind: "read", text: "Read 3 files", result: "2.18.5 cut payment_timeout from 5s to 2s", at: "10:41:05", output: { kind: "list", lines: ["CHANGELOG.md (2.18.5)", "config/payment.yaml", "src/payment/client.ts"] } },
    { id: "s1", kind: "search", text: "Searched checkout-api logs 3 times", result: "412 payment timeouts since the release", at: "10:41:19", output: { kind: "list", lines: ["5xx errors in the payment step", "Timeouts by region: us-east only", "Card checks slower than 2s"] } },
    {
      id: "c1", kind: "run", text: "Ran npm test payment", result: "3 of 48 failed, all slow card checks", at: "10:41:48",
      output: { kind: "terminal", lines: ["$ npm test payment", "FAIL  payment/card-check.test.ts", "  ✕ slow issuer check completes (2004 ms)", "  ✕ 3DS challenge completes (2011 ms)", "  ✕ retry after soft decline (2007 ms)", "Tests: 3 failed, 45 passed, 48 total"] },
    },
    { id: "a1", kind: "ask", text: "Asked to edit config/payment.yaml", result: "You allowed it once", at: "10:42:31" },
    { id: "e1", kind: "edit", text: "Edited config/payment.yaml", result: "+1 −1", at: "10:42:40", output: { kind: "diff", file: "config/payment.yaml", lines: [" payment:", "-  payment_timeout: 2s", "+  payment_timeout: 5s", "   retries: 2"] } },
    { id: "c2", kind: "run", text: "Ran npm test payment again", result: "48 passed", at: "10:43:09", output: { kind: "terminal", lines: ["$ npm test payment", "PASS  payment/card-check.test.ts", "Tests: 48 passed, 48 total"] } },
  ],
};

export const ANSWER: Claim[] = [
  { text: "2.18.5 cut payment_timeout from 5s to 2s", cite: "r1" },
  { text: ", so slow card checks timed out and 3 tests failed", cite: "c1" },
  { text: ". I set it back to 5s", cite: "e1" },
  { text: " and all 48 payment tests pass", cite: "c2" },
  { text: "." },
];

/** What the agent didn't check, said in the answer rather than left out. */
export const NOT_CHECKED = "I didn't check the EU region: the logs I searched were us-east only.";

export const FOLLOW_UP_PROMPT = "Check the EU region too.";

export const FOLLOW_UP: RunRecord = {
  title: "Searched the EU checkout logs",
  took: "6s",
  steps: [
    { id: "s2", kind: "search", text: "Searched the EU checkout logs", result: "131 timeouts, all before the fix", at: "10:44:02", output: { kind: "list", lines: ["Timeouts in eu-west since 2.18.5", "Timeouts in eu-west after 10:42"] } },
  ],
};

export const FOLLOW_UP_ANSWER: Claim[] = [
  { text: "The EU region failed the same way: 131 timeouts, all before the fix", cite: "s2" },
  { text: ". 5s covers it too." },
];

// Coming back: the session list, grouped by what each session needs (Claude Code's agent view).
export const GROUPS = ["Needs input", "Ready for review", "Working", "Completed"] as const;
export type Group = (typeof GROUPS)[number];

export type Session = {
  id: string;
  group: Group;
  title: string;
  /** One line: the result, the question it is waiting on, or what it is doing now. */
  line: string;
  /** How long it has run, or how long it took. */
  age: string;
  pr?: { n: string; state: string };
  record: RunRecord;
};

export const SESSIONS: Session[] = [
  {
    id: "webhooks", group: "Needs input", title: "Migrate billing webhooks", line: "Asks: can I drop the legacy_webhooks table?", age: "12m",
    record: {
      title: "Read the schema, ran a dry run, asked once", took: "12m",
      steps: [
        { id: "w1", kind: "read", text: "Read db/schema.sql", result: "legacy_webhooks has had no writes in 30 days", at: "10:30:11" },
        { id: "w2", kind: "run", text: "Ran the migration as a dry run", result: "2 tables changed, no errors", at: "10:33:40" },
        { id: "w3", kind: "ask", text: "Asked to drop legacy_webhooks", result: "Waiting for you", at: "10:34:02" },
      ],
    },
  },
  { id: "timeout", group: "Ready for review", title: "Fix payment timeout", line: "payment_timeout is back to 5s and 48 payment tests pass. EU region not checked.", age: "2m 14s", pr: { n: "#2318", state: "checks passed" }, record: TURN },
  {
    id: "sdk", group: "Working", title: "Upgrade checkout SDK to 4.2", line: "Running npm install", age: "1m",
    record: { title: "Read 1 file so far", took: "1m", steps: [{ id: "k1", kind: "read", text: "Read package.json", result: "checkout-sdk 4.1.3", at: "10:45:20" }] },
  },
  {
    id: "digest", group: "Completed", title: "Summarize Friday's incidents", line: "3 incidents, all resolved. No action needed.", age: "4m",
    record: {
      title: "Searched incidents, wrote a summary", took: "4m",
      steps: [
        { id: "d1", kind: "search", text: "Searched the incident tracker", result: "3 incidents on Friday", at: "09:12:05" },
        { id: "d2", kind: "think", text: "Thought for 6s", at: "09:13:30", output: { kind: "text", text: "All three closed with a fix linked, so none needs follow-up." } },
      ],
    },
  },
];

/** A claim's citation number: the cited step's place in the record, from 1. */
export const citeNumber = (r: RunRecord, id: string) => r.steps.findIndex((s) => s.id === id) + 1;
