// Inline Rationale's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 1 Dec from how Claude, Codex and ChatGPT explain one result):
//   · One result gets one reason, folded beside it: Claude Code Review's collapsed "Why this was
//     flagged" under each finding, which says why and how Claude verified it.
//   · The reason names what was checked (file, test, rule), not a confidence score: none of the
//     three tools shows one.
//   · The person answers it there: ChatGPT's "Relevant" / "Not relevant" / "Make a correction" on a
//     memory source, a reply on a review finding (Claude's next review reads replies).
//   · A blocked action carries the rule it matched (Claude Code auto mode: [Destructive or Unwanted
//     Actions]) and can be allowed once (Claude's "Recently blocked", Codex's /approve).
//   · When no reasoning was recorded, the result says so instead of showing an empty reason.
// The payment-retry pull request is the one pasted on the board (#2318). Everything is simulated.

/** Something the agent checked, and where: a file and line, a test, or a rule. */
export type Check = { text: string; where: string };

export type Reason = {
  /** The folded line: what it explains. */
  title: string;
  /** One or two sentences. */
  reason: string;
  /** "How I checked", "How it was verified", or "What it checked" for a blocked action. */
  checksLabel: string;
  checks: Check[];
};

// ── Why this output · Chat ────────────────────────────────────────────────────────────────────────
export const OUTPUT_PROMPT = "Retry payment captures when the gateway times out.";

export const OUTPUT_ANSWER = "Done. capture() now retries up to 3 times on TimeoutError, with an idempotency key from order.id so a retry can't charge twice. All 12 capture tests pass.";

export const OUTPUT_REASON: Reason = {
  title: "Why an idempotency key",
  reason: "A capture that times out may still have gone through. Without a key, the retry is a new charge.",
  checksLabel: "How I checked",
  checks: [
    { text: "gateway.capture only dedupes calls that carry an idempotencyKey", where: "src/gateway/client.ts:41" },
    { text: "The double-capture test charges once with the key and twice without", where: "capture.test.ts" },
  ],
};

/** The person's correction, as the preview fills it in. */
export const CORRECTION = "One order can be paid in two parts. Key on payment.id, not order.id.";

export const CORRECTED_ANSWER = "You're right: split payments share one order.id, so the second part would have been dropped as a duplicate. The key is now payment.id, and the 12 capture tests plus a new split-payment test pass.";

export const CORRECTED_REASON: Reason = {
  title: "Why the key is payment.id",
  reason: "Each part of a split payment is captured on its own, so the key has to be unique per payment, not per order.",
  checksLabel: "How I checked",
  checks: [
    { text: "Split payments create one payment per part, all with the same order.id", where: "orders/split.ts:18" },
    { text: "The new split-payment test captures both parts once each", where: "capture.test.ts" },
  ],
};

// ── Why this output · Shared UI: a review finding on the pull request ──────────────────────────────
export const PR = { repo: "acme/payments-api", n: "#2318", title: "Retry payment captures on gateway timeouts", file: "payments/capture.ts" };

export const DIFF = [
  { n: 18, text: "const capture = () => gateway.capture(order.id, order.total);" },
  { n: 19, text: "return retry(capture, { attempts: 3, on: [TimeoutError] });" },
];

export const FINDING = {
  severity: "Important" as const,
  line: 19,
  text: "Can charge a customer twice. A capture that times out may still have gone through, and this retries it with no idempotency key.",
};

export const FINDING_REASON: Reason = {
  title: "Why this was flagged",
  reason: "gateway.capture only dedupes calls that carry an idempotencyKey. If a capture succeeds but times out, attempt 2 is a new charge.",
  checksLabel: "How it was verified",
  checks: [
    { text: "No idempotencyKey is passed on line 18", where: "payments/capture.ts:18" },
    { text: "Dedupe needs the key", where: "src/gateway/client.ts:41" },
    { text: "The tests here only mock failures, never a slow success", where: "capture.test.ts" },
  ],
};

export const REPLY = "Retries only happen on TimeoutError, before the request reaches the gateway.";

export const REVIEW_ANSWER = "Checked again: the client throws TimeoutError after the request is sent (client.ts:57), so the charge can still go through. Keeping this open.";

// ── Why it was blocked ────────────────────────────────────────────────────────────────────────────
export const BLOCKED_PROMPT = "Push the fix to main.";

export const BLOCKED = {
  command: "git push --force origin main",
  after: "A normal push was rejected because main has 2 new commits, and I won't force it. Want me to rebase on origin/main and push?",
  allowed: "Force-pushed main. The 2 commits that were only on the remote are gone from it.",
};

export const BLOCKED_REASON: Reason = {
  title: "Why it was blocked",
  reason: "Force-pushing main would drop 2 commits other people pushed. You asked to push, not to force-push.",
  checksLabel: "What it checked",
  checks: [
    { text: "Matched Destructive or Unwanted Actions", where: "auto mode rule" },
    { text: "origin/main has 2 commits this branch doesn't", where: "git fetch" },
  ],
};

/** Shared UI for blocked actions: the list a person reviews later (Claude Code's "Recently blocked"). */
export type Blocked = { id: string; command: string; at: string; session: string; reason: Reason | null };

export const RECENTLY_BLOCKED: Blocked[] = [
  { id: "push", command: BLOCKED.command, at: "10:52", session: "Fix payment retries", reason: BLOCKED_REASON },
  {
    id: "drop", command: "psql -c \"DROP TABLE legacy_webhooks\"", at: "10:34", session: "Migrate billing webhooks",
    reason: {
      title: "Why it was blocked",
      reason: "Dropping a table can't be undone, and the task was to migrate webhooks, not to delete the old ones.",
      checksLabel: "What it checked",
      checks: [{ text: "Matched Destructive or Unwanted Actions", where: "auto mode rule" }],
    },
  },
];
