// MCP Connectors' data: pure, with no React. Rebuilt on 10 Dec from how products let connected tools act:
//   · Claude's connector pages split a server's tools into Read-only and Write/delete, and set each one
//     to Always allow, Needs approval (asks before each use, except in Auto mode), Always ask (even in
//     Auto mode) or Blocked; read-only tools default to Always allow and write tools to Needs approval.
//     Each page also says which host the connector can send data to.
//   · The catalog's own brief: preview the tool, its inputs and its expected effect before it runs; ask
//     for approval; let people edit or block the action.
//   So: reading runs on its own and says so; anything that changes or sends shows the tool, its inputs and
//   what will happen, and waits; each can be run, edited or skipped; a blocked tool says so rather than
//   finding another way; after it runs it says whether it can be undone; and in a shared channel the
//   approval goes to the person whose account would act.
// The agent, the company and the people are invented for the example. Everything is simulated.

export type ToolId = "find" | "move" | "send" | "delete";
export type Perm = "allow" | "approve" | "blocked";
export type Tool = { id: ToolId; server: string; host: string; name: string; kind: "read" | "write"; what: string };
export const TOOLS: Tool[] = [
  { id: "find", server: "Calendar", host: "mcp.calendar.example.com", name: "Find event", kind: "read", what: "Looks up events on your calendar." },
  { id: "move", server: "Calendar", host: "mcp.calendar.example.com", name: "Update event", kind: "write", what: "Changes an event's time, place or guests, and emails the guests." },
  { id: "delete", server: "Calendar", host: "mcp.calendar.example.com", name: "Delete event", kind: "write", what: "Removes an event and emails the guests." },
  { id: "send", server: "Gmail", host: "mcp.gmail.example.com", name: "Send email", kind: "write", what: "Sends an email from your address." },
];
export const toolOf = (id: ToolId) => TOOLS.find((t) => t.id === id)!;
export const PERMS: { id: Perm; name: string; note: string }[] = [
  { id: "allow", name: "Always allow", note: "Runs without asking" },
  { id: "approve", name: "Needs approval", note: "Atlas asks before each use" },
  { id: "blocked", name: "Blocked", note: "Atlas can't use it" },
];

export const ASK = "Move the Northwind renewal call to 14 Jan and let Dana know";
export const FOUND = "Northwind renewal · Thu 9 Jan, 10:00 · You, Jordan Lee, Dana Ito";
export const BODY = "Hi Dana, we've moved the renewal call to Tuesday 14 Jan, same time (10:00). The invite is updated. Thanks, Maya";

export type Step = "waiting" | "done" | "skipped" | "undone";
export type World = {
  perms: Record<ToolId, Perm>;
  asked: boolean;
  move: Step;
  send: Step;
  editing: boolean;
  body: string;
  shared: "waiting" | "sent" | "declined";
};
export const START: World = {
  perms: { find: "allow", move: "approve", delete: "blocked", send: "approve" },
  asked: false,
  move: "waiting",
  send: "waiting",
  editing: false,
  body: BODY,
  shared: "waiting",
};
