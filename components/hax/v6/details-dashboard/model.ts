// Details Dashboard's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 2 Dec as a KPI dashboard, from the analytics dashboards Claude Code, Claude Code
// Review, Codex and ChatGPT give the people who run their agents):
//   · Headline numbers with a comparison: "PRs with Claude Code" is a count and a share of all
//     merged PRs; Code Review shows PRs reviewed, cost this month, comments resolved, and findings
//     by severity.
//   · What a number counts: Claude's metrics are "deliberately conservative and represent an
//     underestimate"; "Cost figures in analytics can differ from your invoice".
//   · How fresh: daily updates (Claude), every 1 to 24 hours and not real time (ChatGPT).
//   · Behind a number: a repository breakdown "with estimated cost and a per-PR view".
//   · Limits: when the Code Review spend limit runs out, reviews are skipped and the PR gets a
//     comment that "names the cause and links to the usage settings".
// The agent reviews pull requests on the payments-api repository the other v6 previews use. Today
// is Wed 2 Dec; the billing period runs 19 Nov to 18 Dec. Everything is simulated.

export type Range = "Last 7 days" | "Last 30 days";
export const RANGES: Range[] = ["Last 7 days", "Last 30 days"];
export type KpiId = "reviewed" | "findings" | "fixed" | "spend";
export type Situation = "On track" | "Near the limit" | "Limit reached" | "Data delayed";
export const SITUATIONS: Situation[] = ["On track", "Near the limit", "Limit reached", "Data delayed"];

export const AGENT = { name: "Review agent", repo: "payments-api", runs: "Reviews every push to an open pull request" };
export const NOW = "14:05";
export const PERIOD = { label: "19 Nov to 18 Dec", today: 14, days: 30 }; // day 14 of 30

export const DEFINE: Record<KpiId, { title: string; counts: string; leaves: string }> = {
  reviewed: { title: "PRs reviewed", counts: "Pull requests the agent posted a review on, out of all opened in the period.", leaves: "Drafts and PRs from forks are skipped automatically and aren't counted as missed." },
  findings: { title: "Findings", counts: "Issues the agent posted, by severity: Important (could break something) and Nit (style or clarity).", leaves: "Issues the agent considered but couldn't verify aren't posted or counted." },
  fixed: { title: "Findings fixed", counts: "Findings whose comment was resolved because a developer changed the code it pointed at.", leaves: "A finding fixed without changing those lines isn't counted, so this is an underestimate." },
  spend: { title: "Spend this period", counts: "Estimated cost of every review, at list price, for 19 Nov to 18 Dec.", leaves: "An estimate: your invoice can differ after discounts or credits." },
};

export type Week = { label: string; n: number };
export const BY_RANGE: Record<Range, { reviewed: number; opened: number; prev: number; skippedAuto: number; important: number; nit: number; fixed: number; bars: Week[]; barsTitle: string }> = {
  "Last 7 days": {
    reviewed: 16, opened: 17, prev: 14, skippedAuto: 1, important: 2, nit: 9, fixed: 8,
    barsTitle: "PRs reviewed per day",
    bars: [{ label: "Thu 26", n: 3 }, { label: "Fri 27", n: 2 }, { label: "Sat 28", n: 0 }, { label: "Sun 29", n: 0 }, { label: "Mon 30", n: 4 }, { label: "Tue 1", n: 4 }, { label: "Wed 2", n: 3 }],
  },
  "Last 30 days": {
    reviewed: 64, opened: 70, prev: 58, skippedAuto: 6, important: 6, nit: 35, fixed: 32,
    barsTitle: "PRs reviewed per week",
    bars: [{ label: "2 Nov", n: 12 }, { label: "9 Nov", n: 15 }, { label: "16 Nov", n: 14 }, { label: "23 Nov", n: 16 }, { label: "30 Nov", n: 7 }],
  },
};

export type PRStatus = "Reviewing now" | "Reviewed" | "Skipped: limit reached";
export type PR = { id: string; title: string; author: string; pushes: number; important: number; nit: number; fixed: number; cost: number; status: PRStatus };

export const PRS: PR[] = [
  { id: "#482", title: "Reuse one idempotency key across retries", author: "maya", pushes: 1, important: 0, nit: 1, fixed: 0, cost: 3.2, status: "Reviewing now" },
  { id: "#481", title: "Raise the payment timeout to 10 s", author: "jonas", pushes: 2, important: 1, nit: 0, fixed: 1, cost: 6.8, status: "Reviewed" },
  { id: "#479", title: "Refactor the retry worker", author: "aisha", pushes: 3, important: 1, nit: 2, fixed: 3, cost: 11.4, status: "Reviewed" },
  { id: "#477", title: "Check webhook signatures", author: "tomas", pushes: 1, important: 0, nit: 0, fixed: 0, cost: 2.9, status: "Reviewed" },
  { id: "#476", title: "Bump stripe-node to 14.2", author: "maya", pushes: 1, important: 0, nit: 0, fixed: 0, cost: 1.1, status: "Reviewed" },
  { id: "#474", title: "Export the ledger as CSV", author: "jonas", pushes: 2, important: 0, nit: 2, fixed: 1, cost: 5.3, status: "Reviewed" },
];
export const SKIPPED: PR[] = [
  { id: "#487", title: "Add refund reason codes", author: "aisha", pushes: 1, important: 0, nit: 0, fixed: 0, cost: 0, status: "Skipped: limit reached" },
  { id: "#486", title: "Log gateway response times", author: "tomas", pushes: 2, important: 0, nit: 0, fixed: 0, cost: 0, status: "Skipped: limit reached" },
  { id: "#485", title: "Retry webhooks with backoff", author: "maya", pushes: 1, important: 0, nit: 0, fixed: 0, cost: 0, status: "Skipped: limit reached" },
];

// spend for the period, per situation; pace is dollars a day at the current review setting
export const SPEND: Record<Situation, { spent: number; asOf: string; pace: number }> = {
  "On track": { spent: 126, asOf: NOW, pace: 9 },
  "Near the limit": { spent: 205, asOf: NOW, pace: 14.6 },
  "Limit reached": { spent: 300, asOf: "13:52", pace: 14.6 },
  "Data delayed": { spent: 205, asOf: "09:10", pace: 14.6 },
};
// reviewing once per pull request instead of after every push: about 2.6 pushes per PR
export const PUSHES_PER_PR = 2.6;
export const LIMITS = { base: 300, raised: 400 };

const date = (daysFromToday: number) => {
  const d = new Date(Date.UTC(2026, 11, 2 + Math.floor(daysFromToday)));
  return `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]}`;
};

// when the pace reaches the limit, or what the period ends at if it doesn't
export function project(spent: number, limit: number, everyPushPace: number, oncePerPR: boolean): { reaches: string | null; endsAt: number } {
  const pace = oncePerPR ? everyPushPace / PUSHES_PER_PR : everyPushPace;
  const left = PERIOD.days - PERIOD.today;
  const endsAt = Math.round(spent + pace * left);
  if (spent >= limit) return { reaches: "today", endsAt };
  const days = (limit - spent) / pace;
  return { reaches: days < left ? date(days) : null, endsAt };
}

export const money = (n: number) => `$${n.toFixed(n % 1 ? 2 : 0)}`;
