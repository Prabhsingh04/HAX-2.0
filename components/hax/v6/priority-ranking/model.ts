// Priority Ranking's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 4 Dec from how agent tools order the work waiting for them):
//   · Claude Code queues what the person types while it works and picks it up at the next step;
//     people report the order isn't guaranteed and ask for a queue they can see and edit.
//   · Codex: Enter steers the current turn and Tab queues a follow-up; queued items run in the order
//     they were added.
//   · ChatGPT Pulse learned what to show from thumbs and "curate" feedback; people found the thumbs
//     too coarse, it didn't say what it had learned, and it is being retired.
//   · Work runs in the order it arrived, or the order the person typed it. Nothing says why one
//     thing comes before another, a reorder teaches the agent nothing the person can see, and new
//     urgent work pushes other work down without saying so. Here the agent ranks the pending work
//     with the factors behind each place; when the person moves something, it asks why and turns the
//     answer into a named rule, or keeps it to this time; and when urgent work arrives, it says what
//     it pushed down, with undo.
// The incident, tasks and teams are invented for the example. Everything is simulated.

export type Factor = { label: string; tone?: "warning" | "secondary" | "outline" };
export type Task = { id: string; title: string; reason: string; factors: Factor[] };

export const TASKS: Task[] = [
  { id: "restart", title: "Restart payments-svc in eu-central", reason: "Checkout errors are rising; every minute costs orders.", factors: [{ label: "Customers affected now", tone: "warning" }, { label: "Due now" }, { label: "~5 min" }] },
  { id: "key", title: "Rotate the expiring API key", reason: "It expires in 2 days and would stop the nightly sync.", factors: [{ label: "High impact if missed" }, { label: "Due in 2 days" }, { label: "~20 min" }] },
  { id: "runbook", title: "Update the runbook for retry limits", reason: "No one is waiting on it; it can wait for a quiet hour.", factors: [{ label: "Low impact" }, { label: "No deadline" }, { label: "~30 min" }] },
  { id: "vendor", title: "Reply to the vendor about the invoice", reason: "No deadline this week.", factors: [{ label: "Low impact" }, { label: "No deadline" }, { label: "~10 min" }] },
];
export const AGENT_ORDER = TASKS.map((t) => t.id);

// the person moves the vendor reply above the runbook; the agent asks why
export const MOVED = "vendor";
export const PERSON_ORDER = ["restart", "key", "vendor", "runbook"];
export type Why = "blocked" | "quick" | "once";
export const WHYS: { id: Why; label: string; rule?: string }[] = [
  { id: "blocked", label: "Someone is waiting on it", rule: "Work someone else is waiting on goes above work no one is waiting on." },
  { id: "quick", label: "It's quick, so get it done", rule: "Tasks under 15 minutes go above longer ones with the same deadline." },
  { id: "once", label: "Just this time" },
];

export const ARRIVAL: Task = {
  id: "refunds",
  title: "Refund 40 customers charged twice",
  reason: "They were charged twice during the outage; the card network's dispute window opens tomorrow.",
  factors: [{ label: "Customers affected now", tone: "warning" }, { label: "Due today" }, { label: "~15 min" }],
};
export const ARRIVED_AT = 1; // second place: after the restart, above the key rotation
