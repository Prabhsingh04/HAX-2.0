// Agent Memory's data: pure, with no React. From the pattern's spec on the HAX Components board
// (rewritten 4 Dec from how agent tools show memory at the moment they use it):
//   · ChatGPT shows Sources under an answer: the saved memories, past chats and instructions that
//     shaped it. Tapping a memory says why it was used, and a menu corrects it. Sources may not show
//     everything; temporary chats neither use nor change memory; deleting a chat doesn't delete
//     what was learned from it.
//   · Claude shows a search of past chats as a tool call, with links to the chats it used; memory
//     is a set of topics edited in Settings; incognito chats and memory-off chats are available.
//   · Codex's Memories are off by default, with separate switches for writing and for using them,
//     and /memories turns them on or off for one chat.
//   · None says which part of an answer a memory changed, notices when a memory may be out of
//     date, or redoes the answer once a memory is corrected. Here each part of the answer is marked
//     with the memory behind it; a memory that may be stale says why; correcting it, or not using it
//     in this chat, redoes the answer; and memory can be switched off for the chat.
// The service, contexts and dates are invented for the example. Everything is simulated.

export const REQUEST = "Write the rollback command for payments-api.";

export type MemoryId = "region" | "context" | "dryrun";
export type Memory = { id: MemoryId; n: number; text: string; source: string; used: string; stale?: string };

export const MEMORIES: Memory[] = [
  { id: "region", n: 1, text: "You deploy payments-api to eu-west.", source: "Learned in chat, 3 Nov", used: "Picked the eu-west cluster", stale: "Your deploy log has said eu-central since 1 Dec." },
  { id: "context", n: 2, text: "Your kubectl context for production is prod-payments.", source: "Learned in chat, 20 Nov", used: "Used the prod-payments context" },
  { id: "dryrun", n: 3, text: "You want a dry run before any production command.", source: "Saved by you in Settings, 12 Nov", used: "Added a dry run first" },
];

export const CORRECTED_REGION = "eu-central";
export const cluster = (region: string) => (region === "eu-west" ? "euw" : region === "eu-central" ? "euc" : region.replace(/[^a-z]/g, "").slice(0, 3));
