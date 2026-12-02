// Details Dashboard's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 2 Dec from how agent tools keep the one thing being worked on in view):
//   · Claude Code desktop: "a set of cards beside the chat that show where the session runs, what it
//     changed, what it's running"; a PR shows "with the status of its CI checks", with Auto-fix and
//     Merge when ready on the card.
//   · Claude Code's status line runs again when "A new assistant message arrives" and on a timer,
//     and warns that event triggers "can go quiet when the main session is idle".
//   · Codex: a goal progress row "appears above the composer"; it can be paused or edited.
// The subject is the draft's own: payments-svc during the checkout-latency incident (p99 820 ms,
// 5xx 0.4%, 6 replicas, recovered 03:48). Everything is simulated.

export type Phase = "waiting" | "rolling" | "stopped" | "recovered";

export const SUBJECT = {
  name: "payments-svc",
  where: "production · eu-west-1",
  source: "Datadog",
  incident: "checkout-latency",
  bad: "v412",
  good: "v411",
};

export const REPLICAS = 6;
// p99 latency (ms) and 5xx rate (%) as the rollback moves 0..6 replicas back to v411
const P99 = [2400, 2100, 1700, 1400, 1100, 900, 820];
const ERR = [4.1, 3.6, 2.8, 2.0, 1.3, 0.7, 0.4];
export const LIMIT = { p99: 1000, err: 1 };
export const BEFORE = { p99: 310, err: 0.2, at: "03:12" };

export const PROMPT = "Checkout is slow. What's going on with payments-svc?";
export const START = "03:41";
export const RECOVERED_AT = "03:48";
export const WATCH_UNTIL = "04:48";

const pad = (n: number) => String(n).padStart(2, "0");
/** The incident clock: the rollback starts at 03:41 and each replica takes a minute. */
export const clock = (step: number) => `03:${pad(41 + step)}`;

export const metrics = (step: number) => ({ p99: P99[step], err: ERR[step], onGood: step });

export const fmtMs = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms} ms`);
export const fmtPct = (n: number) => `${n.toFixed(1)}%`;

export type Status = "Degraded" | "Recovering" | "Healthy" | "Unknown";
export const status = (phase: Phase, stale: boolean): Status =>
  stale ? "Unknown" : phase === "rolling" ? "Recovering" : phase === "recovered" ? "Healthy" : "Degraded";

export type Change = { at: string; text: string; by: string };

// what changed on the service, newest last
export const changes = (phase: Phase, stoppedAt: number | null, resumed: boolean): Change[] => {
  const list: Change[] = [{ at: BEFORE.at, text: `Deploy ${SUBJECT.bad} went out; p99 rose from ${fmtMs(BEFORE.p99)}`, by: "ci-bot" }];
  if (phase === "waiting") return list;
  list.push({ at: START, text: `Rollback to ${SUBJECT.good} started`, by: "the agent, approved by you" });
  if (stoppedAt !== null) list.push({ at: clock(stoppedAt), text: `Rollback stopped at ${stoppedAt} of ${REPLICAS} replicas`, by: "you" });
  if (stoppedAt !== null && resumed) list.push({ at: clock(stoppedAt), text: "Rollback resumed", by: "the agent, approved by you" });
  if (phase === "recovered") list.push({ at: RECOVERED_AT, text: `All ${REPLICAS} replicas on ${SUBJECT.good}; recovered`, by: "the agent" });
  return list;
};
