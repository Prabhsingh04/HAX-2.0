// Lineage View's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 4 Dec from how agent tools show where a result came from and what rests on it):
//   · ChatGPT deep research cites its sources and keeps an activity history of how the research
//     went; Claude cites sources; Codex cites terminal logs and test output for each step.
//   · Claude Code agent teams share a task list where a task waits for the tasks it depends on:
//     the order of work, not which output used which figure.
//   · Data tools (dbt's column-level lineage, DataHub, Unity Catalog's impact analysis) list
//     everything downstream of a source before it changes.
//   · Agent tools point upstream only. None shows what rests on an agent's output, or follows a
//     correction to it. Here a disputed output shows where it came from and everything that used it,
//     directly or through other work; what leaves the company is held while it's disputed; and once
//     the person accepts the correction, the agents redo what they can and bring the person the
//     decisions that are theirs.
// The sale, teams and figures are invented for the example. Everything is simulated.

export const SOURCE = {
  ticket: "SALE-104",
  item: "Trail Bottle",
  agent: "Inventory agent",
  reported: 120,
  corrected: 12,
  reportedAt: "09:40",
  from: "Warehouse system snapshot, read at 09:40",
  recount: { by: "Luis Ortega, warehouse", at: "10:15", note: "The other 108, in bin B4, were damaged by a leak on Tuesday and never marked." },
  person: "Priya Shah",
  role: "sales lead",
};

export type Redo = "agent" | "person" | "outgoing";
export type Dep = {
  id: string;
  title: string;
  kind: "Decision" | "Reservation" | "Forecast" | "Email";
  agent: string;
  /** The item it used the count through; none means it used the count directly. */
  via?: string;
  /** What it assumed from 120. */
  assumed: string;
  redo: Redo;
};

export const DEPS: Dep[] = [
  { id: "promo", title: "Weekend promotion", kind: "Decision", agent: "Sales agent", assumed: "Offers 100 units at 20% off. Approved by Priya at 09:55.", redo: "person" },
  { id: "alloc", title: "Stock reserved for the sale", kind: "Reservation", agent: "Fulfillment agent", assumed: "Reserves 100 units for weekend orders.", redo: "agent" },
  { id: "forecast", title: "Weekend revenue forecast", kind: "Forecast", agent: "Finance agent", via: "alloc", assumed: "$4,800 from 100 units.", redo: "agent" },
  { id: "email", title: "Launch email to 8,400 customers", kind: "Email", agent: "Marketing agent", via: "promo", assumed: "Announces 100 bottles at 20% off. Sends at 18:00.", redo: "outgoing" },
];

export const AFTER: Record<"alloc" | "forecast", string> = {
  alloc: "Re-ran: reserves 12 units and releases 88.",
  forecast: "Re-ran: $576 from 12 units (was $4,800).",
};

export type Decision = "offer" | "cancel";
export const DECISIONS: { id: Decision; label: string; result: string; email: string }[] = [
  { id: "offer", label: "Offer the 12 units", result: "Offers 12 units at 20% off, while they last. Decided by you.", email: "Redrafted for 12 units, while they last. Sends at 18:00." },
  { id: "cancel", label: "Cancel the promotion", result: "Cancelled by you.", email: "Cancelled: it won't send." },
];

/** The chain from the count to an item, e.g. ["Stock count", "Weekend promotion", "Launch email…"]. */
export function path(d: Dep): string[] {
  const parent = d.via ? DEPS.find((x) => x.id === d.via) : undefined;
  return [`Stock count (${SOURCE.reported})`, ...(parent ? [parent.title] : []), d.title];
}
