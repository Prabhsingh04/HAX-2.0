// Structured Finding's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 1 Dec from how Claude, Codex and ChatGPT report findings):
//   · Most severe first, with counts at the top. Claude Code Review tags Important, Nit and
//     Pre-existing and sorts its table by severity; Claude Security rates Critical, High, Medium and
//     Low by how exploitable each finding is.
//   · Each finding is one line: severity, a one-sentence claim, its file and line, and a category
//     (Claude Code's findings list).
//   · Verified or not, apart from severity, never a confidence score: Codex Security marks a
//     finding validated when it reproduces; Codex triage says confirmed or needs review.
//   · A finding opens to what happens, the evidence by file and line, and how to fix it (Claude
//     Security's finding view).
//   · Answers: fix it, or dismiss it as a false positive, accepted risk, duplicate or another reason
//     with a note, and reopen it later (Claude Security). After a fix, each finding is reported again
//     as fixed, skipped or no change needed (Claude Code).
// The payment-retry branch is the one on the board's Code Review screenshot. Everything is simulated.

export type Severity = "Important" | "Nit" | "Pre-existing" | "Critical" | "High" | "Medium" | "Low";

/** How a severity reads: its rank (0 is most severe) and its colour. */
export const SEVERITY: Record<Severity, { rank: number; tone: "high" | "medium" | "low" }> = {
  Critical: { rank: 0, tone: "high" },
  Important: { rank: 1, tone: "high" },
  High: { rank: 1, tone: "high" },
  Medium: { rank: 2, tone: "medium" },
  Nit: { rank: 3, tone: "medium" },
  Low: { rank: 3, tone: "low" },
  "Pre-existing": { rank: 4, tone: "low" },
};

export type Evidence = { where: string; text: string };

export type Finding = {
  id: string;
  severity: Severity;
  /** The claim, one sentence. */
  title: string;
  /** File and line. */
  where: string;
  category?: string;
  /** Verified (reproduced or confirmed) or still needs review, and how. Kept apart from severity. */
  verified: { confirmed: boolean; how: string };
  /** What happens, step by step, when it goes wrong. */
  happens: string;
  evidence: Evidence[];
  fix: string;
};

/** What became of a finding after the agent fixed the list (Claude Code's report). */
export type Outcome = { kind: "fixed" | "skipped" | "no-change"; note: string };

export const byRank = (a: Finding, b: Finding) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank;

// ── Chat: /code-review on the branch ─────────────────────────────────────────────────────────────
export const REVIEW_PROMPT = "/code-review";
export const REVIEW_SCOPE = "retry-captures against main · 3 files";

export const REVIEW: Finding[] = [
  {
    id: "double", severity: "Important", category: "correctness", where: "payments/capture.ts:19",
    title: "Can charge a customer twice: a timed-out capture is retried with no idempotency key.",
    verified: { confirmed: true, how: "Confirmed: a slow-success test charged twice." },
    happens: "The gateway takes the charge but answers after 2s. capture() throws TimeoutError, retry() calls it again, and the gateway sees a new request.",
    evidence: [
      { where: "payments/capture.ts:18", text: "gateway.capture(order.id, order.total) passes no idempotencyKey" },
      { where: "src/gateway/client.ts:41", text: "The gateway only dedupes calls that carry a key" },
    ],
    fix: "Pass an idempotencyKey from payment.id on every attempt.",
  },
  {
    id: "attempts", severity: "Nit", category: "maintainability", where: "payments/capture.ts:24",
    title: "The failure log hard-codes 3 attempts, so it will drift if attempts changes.",
    verified: { confirmed: true, how: "Confirmed by reading the code." },
    happens: "Someone raises attempts to 5; the log still says \"after 3 attempts\".",
    evidence: [{ where: "payments/capture.ts:24", text: "logger.error(\"capture failed after 3 attempts\")" }],
    fix: "Log the value from the retry options.",
  },
  {
    id: "refund", severity: "Pre-existing", category: "correctness", where: "payments/refund.ts:57",
    title: "Partial refunds are checked against the order total, not what is left, so they can exceed what was paid.",
    verified: { confirmed: false, how: "Needs review: not reproduced, found by reading the code." },
    happens: "A €50 order is refunded €40, then €40 again. Each refund is under €50, so both go through.",
    evidence: [{ where: "payments/refund.ts:57", text: "if (amount > order.total) throw new RefundError(\"too_large\")" }],
    fix: "Check against order.total minus the refunds already made.",
  },
];

export const REVIEW_OUTCOMES: Record<string, Outcome> = {
  double: { kind: "fixed", note: "capture() passes payment.id as the idempotency key." },
  attempts: { kind: "fixed", note: "The log reads the attempt count from the retry options." },
  refund: { kind: "skipped", note: "It predates this branch. Fix it in its own PR." },
};

// ── Shared UI: the security findings for the repository ──────────────────────────────────────────
export const SCAN = { repo: "acme/payments-api", branch: "main", commit: "a1c9e04", at: "10:20" };

export const SECURITY: Finding[] = [
  {
    id: "amount", severity: "High", category: "authorization", where: "payments/refund.ts:41",
    title: "The refund amount comes from the request body, so a caller can refund more than was paid.",
    verified: { confirmed: true, how: "Validated: reproduced in a clean container." },
    happens: "A signed-in customer calls POST /refunds on a €50 order with amount 500. The handler passes the amount straight to the gateway, which refunds it.",
    evidence: [
      { where: "payments/refund.ts:41", text: "const amount = req.body.amount" },
      { where: "payments/refund.ts:57", text: "The only check is against order.total" },
    ],
    fix: "Read the amount from the payment record and refuse anything above what is left to refund.",
  },
  {
    id: "key", severity: "Medium", category: "secrets", where: "payments/capture.ts:24",
    title: "A failed capture logs the retry options, which include the gateway API key.",
    verified: { confirmed: false, how: "Needs review: depends on the production log formatter." },
    happens: "A capture fails three times. logger.error writes the options object, gateway client included, to the shared log index.",
    evidence: [
      { where: "payments/capture.ts:24", text: "logger.error(..., { order, options })" },
      { where: "src/gateway/client.ts:12", text: "The client keeps apiKey as a public field" },
    ],
    fix: "Log order.id and the attempt count only.",
  },
  {
    id: "replay", severity: "Low", category: "integrity", where: "webhooks/gateway.ts:12",
    title: "Webhook timestamps aren't checked, so an old signed event can be replayed.",
    verified: { confirmed: true, how: "Validated: a 2-day-old event was accepted." },
    happens: "Someone who captured a signed \"payment.succeeded\" event sends it again later; it is accepted and the order is marked paid again.",
    evidence: [{ where: "webhooks/gateway.ts:12", text: "verifySignature() ignores the t= timestamp" }],
    fix: "Reject events more than 5 minutes old.",
  },
];

export const DISMISS_REASONS = ["False positive", "Accepted risk", "Duplicate", "Other"] as const;
export type DismissReason = (typeof DISMISS_REASONS)[number];

/** What the person did with a security finding. */
export type Status = { dismissed?: { reason: DismissReason; note: string } ; fix?: string };

export const FIX_PR = "#2321";
