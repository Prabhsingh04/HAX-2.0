// Memory Commitment Review's data: pure, with no React. From the pattern's spec on the HAX Components
// board (rewritten 3 Dec from how agent tools decide what to remember):
//   · ChatGPT may save a memory "without you needing to ask"; a "Memory updated" note links to
//     Manage memories. Deleting a memory doesn't delete the chat it came from.
//   · Claude keeps memory per project, grouped by topic in Settings, where it can be edited or
//     deleted; an incognito chat isn't saved to memory, and memory can be off for one chat.
//   · Claude Code's auto memory is notes Claude writes for itself (MEMORY.md and its files); /memory
//     opens them in an editor afterwards.
//   · Codex memories summarise past sessions in the background; they're Codex-managed, not edited by
//     hand, and team rules belong in AGENTS.md.
//   · All of them save first and let the person look later. None shows what the agent is about to
//     keep, where it learned it and who will see it, or which earlier memory it replaces, before it
//     is saved. Here it does: nothing from the session is kept until the person saves it.
// The reconciliation agent and its memories are invented for the example. Everything is simulated.

export type Scope = "you" | "project" | "team";
export type Kind = "new" | "replaces" | "changed" | "leave-out";

export type Proposal = {
  id: string;
  text: string;
  kind: Kind;
  source: string;
  at: string;
  scope: Scope;
  /** The agent's suggestion; the person decides. */
  keep: boolean;
  /** The memory this one replaces, or what the agent believed earlier in the session. */
  before?: string;
  /** Why it changed during the session. */
  because?: string;
  /** Why the agent suggests leaving it out. */
  why?: string;
};

export type Memory = { id: string; text: string; scope: Scope; source: string; replaces?: string };

export const AGENT = { name: "Reconciliation agent", you: "Maya Chen", project: "Month-end reconciliation", team: "Finance team", session: "Today, 13:40–14:30" };

export const SCOPE_LABEL: Record<Scope, string> = { you: "Just you", project: "This project", team: "Finance team" };
export const SCOPE_WHO: Record<Scope, string> = { you: "Only you", project: "Anyone in Month-end reconciliation", team: "Everyone on the finance team" };

export const KIND_LABEL: Record<Kind, string> = { new: "New", replaces: "Replaces a memory", changed: "Changed today", "leave-out": "I'd leave this out" };

// what the agent remembers already
export const EXISTING: Memory[] = [
  { id: "m1", text: "Maya wants summaries as a table, largest variance first.", scope: "you", source: "Chat, 12 Nov" },
  { id: "m2", text: "The Chase operating account's bank feed arrives at 06:00 UTC.", scope: "project", source: "Bank feed log, 4 Nov" },
  { id: "m3", text: "Month-end close is on the 3rd business day.", scope: "team", source: "Close calendar 2025" },
];

// what it learned this session, proposed for memory
export const PROPOSALS: Proposal[] = [
  {
    id: "p1", kind: "new", scope: "you", keep: true,
    text: "Group variances under $50 into one line instead of listing each.",
    source: "You said: “just lump the small ones together”", at: "14:05",
  },
  {
    id: "p2", kind: "replaces", scope: "team", keep: true,
    text: "From January, month-end close is on the 2nd business day.",
    before: "Month-end close is on the 3rd business day.",
    source: "Close calendar 2026, read during the session", at: "13:52",
  },
  {
    id: "p3", kind: "changed", scope: "project", keep: true,
    text: "EU Stripe payouts settle in 3 business days; US payouts in 2.",
    before: "Stripe payouts settle in 2 business days.",
    because: "The November settlement report showed EU payouts arriving a day later",
    source: "Stripe settlement report, Nov", at: "14:18",
  },
  {
    id: "p4", kind: "leave-out", scope: "project", keep: false,
    text: "Acme Corp's account is under fraud review.",
    why: "It's about one customer, it's sensitive, and it will change. I needed it for today's matching only.",
    source: "Risk note on Acme Corp", at: "14:11",
  },
];

export const SAVED_AT = "14:31";
