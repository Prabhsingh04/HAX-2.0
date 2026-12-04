// Source Attribution's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 1 Dec from how Claude, Codex and ChatGPT cite sources):
//   · A citation follows the claim it supports, named by its source ("+1" for a second): Claude's
//     citation chips after each claim; Anthropic requires web citations to be visible and clickable.
//   · It opens to the exact passage the claim rests on: the Claude API returns cited_text with its
//     location in the document.
//   · Every source in one place, apart from what was found but not cited: ChatGPT's "View sources"
//     (cited sources and other relevant links), Claude Code's "Sources:" list.
//   · On a shared surface, the task summary cites files by line and terminal output (Codex).
//   · Between agents, the claim travels with its citations as data (the Claude API's citation shape).
//   · A source that can't be opened is still listed, with the reason. ChatGPT: citations "can be
//     incomplete, outdated, or incorrect", so the reader opens one to check it.
// The payment gateway (PayGate) and its pages are made up; everything is simulated.

export type Source = {
  id: string;
  /** The page or document title. */
  title: string;
  /** Short name on the citation chip. */
  short: string;
  /** Domain and path, or file path. */
  where: string;
  /** The exact passage the claim rests on. */
  quote: string;
  /** Why it can't be opened, when it can't. */
  unavailable?: string;
};

/** A part of the answer; `cite` lists the sources it rests on. Uncited parts are the agent's own. */
export type Part = { text: string; cite?: string[] };

// ── Chat: an answer from web search ──────────────────────────────────────────────────────────────
export const QUESTION = "Does PayGate dedupe a retried capture?";
export const SEARCH = { query: "PayGate idempotency capture retry", results: 4 };

export const SOURCES: Source[] = [
  { id: "idem", title: "Idempotent requests · PayGate API", short: "Idempotent requests", where: "docs.paygate.dev/api/idempotency", quote: "Send an Idempotency-Key header with any POST request. PayGate returns the original response to repeated requests with the same key." },
  { id: "window", title: "Changelog: idempotency keys kept for 24 hours", short: "Changelog", where: "docs.paygate.dev/changelog/2026-09", quote: "Idempotency keys are now kept for 24 hours, up from 1 hour." },
  { id: "capture", title: "Capture a payment · PayGate API", short: "Capture a payment", where: "docs.paygate.dev/api/captures", quote: "A capture that times out may still have succeeded. Retry it with the same idempotency key, never a new one." },
];

/** Found by the search but not cited. */
export const OTHER_RESULTS = [
  { title: "PayGate double charges on retry?", where: "stackoverflow.com/questions/7712…" },
];

export const ANSWER: Part[] = [
  { text: "Only if you send a key. PayGate dedupes a POST that carries an Idempotency-Key header", cite: ["idem"] },
  { text: " and returns the first response for 24 hours.", cite: ["window", "idem"] },
  { text: " A capture that times out may still have gone through, so retry it with the same key.", cite: ["capture"] },
  { text: " Our retry() passes no key today, so a retry can charge twice." },
];

export const REMOVED = "This page was removed. It returned 404 when checked at 10:41.";

// ── Shared UI: a task summary that cites files and terminal output (Codex) ────────────────────────
export type Excerpt =
  | { kind: "file"; path: string; lines: { n: number; text: string; cited?: boolean }[] }
  | { kind: "terminal"; command: string; lines: string[] };

export type TaskCitation = { id: string; label: string; excerpt: Excerpt };

export const TASK = { title: "Fix payment retries", state: "Ready for review", pr: "#2318", took: "2m 14s" };

export const SUMMARY: { text: string; cite: TaskCitation }[] = [
  {
    text: "capture() now passes payment.id as the idempotency key, so a retried capture can't charge twice.",
    cite: { id: "f1", label: "payments/capture.ts L18–19", excerpt: { kind: "file", path: "payments/capture.ts", lines: [
      { n: 17, text: "export async function capturePayment(payment: Payment) {" },
      { n: 18, text: "  const capture = () => gateway.capture(payment.orderId, payment.amount,", cited: true },
      { n: 19, text: "    { idempotencyKey: payment.id });", cited: true },
      { n: 20, text: "  return retry(capture, retryOptions);" },
    ] } },
  },
  {
    text: "The failure log reads the attempt count from the retry options.",
    cite: { id: "f2", label: "payments/capture.ts L24", excerpt: { kind: "file", path: "payments/capture.ts", lines: [
      { n: 23, text: "} catch (err) {" },
      { n: 24, text: "  logger.error(`capture failed after ${retryOptions.attempts} attempts`, { id: payment.id });", cited: true },
      { n: 25, text: "  throw err;" },
    ] } },
  },
];

export const TESTING: { text: string; cite: TaskCitation } = {
  text: "npm test payment: 49 passed, including a new slow-success test.",
  cite: { id: "t1", label: "npm test payment", excerpt: { kind: "terminal", command: "npm test payment", lines: [
    "PASS  payment/card-check.test.ts",
    "PASS  payment/capture.test.ts",
    "  ✓ retried capture after a slow success charges once (2012 ms)",
    "Tests: 49 passed, 49 total",
  ] } },
};

// ── Agent message: the claim with its citations as data (the Claude API's citation shape) ─────────
export const FROM = "research-agent";
export const TO = "coding-agent";
export const UNCITED = "PayGate dedupes refunds the same way.";

/** The chat's cited claims, as whole sentences for another agent. */
const MESSAGE_CLAIMS: Part[] = [
  { text: "PayGate dedupes a POST only if it carries an Idempotency-Key header.", cite: ["idem"] },
  { text: "It returns the first response to a repeated key for 24 hours.", cite: ["window", "idem"] },
  { text: "A capture that times out may still have gone through, so retry it with the same key.", cite: ["capture"] },
];

/** The message as the receiving agent gets it. */
export function message(withUncited: boolean) {
  const docs = SOURCES.map((s) => s.title);
  const block = (text: string, ids: string[] = []) => ({
    type: "text",
    text,
    ...(ids.length ? { citations: ids.map((id) => {
      const s = SOURCES.find((x) => x.id === id)!;
      return { type: "char_location", cited_text: s.quote, document_index: docs.indexOf(s.title), document_title: s.title, start_char_index: 0, end_char_index: s.quote.length };
    }) } : {}),
  });
  return {
    from: FROM,
    to: TO,
    content: [
      ...MESSAGE_CLAIMS.map((p) => block(p.text, p.cite)),
      ...(withUncited ? [block(UNCITED)] : []),
    ],
  };
}
