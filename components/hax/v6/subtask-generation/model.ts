// Subtask Generation's data: pure, with no React. From the pattern's spec on the HAX Components
// board (rewritten 4 Dec from how agent tools break big work into pieces):
//   · Claude Code's plan mode presents a plan to approve as a whole, or to keep planning with
//     feedback; independent parts can then run as parallel subagents.
//   · Codex's Ask mode used to return suggested tasks, each with its own "Start task" button; users
//     report it went when Ask and Code were merged. Cloud tasks run in parallel.
//   · ChatGPT deep research shows a research plan the person can change before it starts.
//   · A breakdown is approved as one block of text. Nobody sees what can run in parallel and what
//     waits, who does each piece, or which piece needs a person's go-ahead, and removing a step
//     doesn't show what depended on it. Here the subtasks are laid out in stages, each with its
//     owner, what done means, what it waits on and whether it needs the person's go-ahead; removing
//     one says what depended on it; and accepting starts the first stage.
// The migration, agents and figures are invented for the example. Everything is simulated.

export const PARENT = { title: "Migrate checkout to the new payments service", due: "Wed 9 Dec", agent: "Planning agent", person: "Ana Ruiz" };

export type Sub = {
  id: string;
  n: number;
  title: string;
  owner: string;
  done: string;
  after: string[];
  /** Needs the person's go-ahead before it starts. */
  gate?: boolean;
  est: string;
  /** What removing it costs. */
  ifRemoved: string;
};

export const SUBS: Sub[] = [
  { id: "tokens", n: 1, title: "Copy saved card tokens to the new vault", owner: "Migration agent", done: "All 1.2M tokens match between the old and new vaults.", after: [], est: "~2 h", ifRemoved: "Saved cards won't work on the new service." },
  { id: "runbook", n: 2, title: "Write the rollback runbook", owner: "Docs agent", done: "Steps to send traffic back within 5 minutes, reviewed by Platform.", after: [], est: "~1 h", ifRemoved: "There'll be no written way back if the move goes wrong." },
  { id: "canary", n: 3, title: "Send 5% of checkout traffic to the new service", owner: "Release agent", done: "Error rate within 0.1% of the old service for one hour.", after: ["tokens"], est: "~1 h", ifRemoved: "All traffic would move without a small test first." },
  { id: "full", n: 4, title: "Move all checkout traffic", owner: "Release agent", done: "100% on the new service; error rate steady for 24 hours.", after: ["canary", "runbook"], gate: true, est: "~24 h", ifRemoved: "Only 5% of checkout would ever move." },
  { id: "retire", n: 5, title: "Retire the old service", owner: "Platform agent", done: "No requests to the old service for 24 hours, then shut down.", after: ["full"], est: "~1 day", ifRemoved: "The old service keeps running, and costing, alongside the new one." },
];

/** Stage of each subtask: 1 + the longest chain of subtasks it waits on (among those kept). */
export function stages(kept: Sub[]): Record<string, number> {
  const ids = new Set(kept.map((s) => s.id));
  const memo: Record<string, number> = {};
  const st = (s: Sub): number => memo[s.id] ?? (memo[s.id] = 1 + Math.max(0, ...s.after.filter((a) => ids.has(a)).map((a) => st(kept.find((k) => k.id === a)!))));
  kept.forEach(st);
  return memo;
}
