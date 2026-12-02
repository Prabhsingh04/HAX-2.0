// Capability Manifest's data: pure, with no React. From the pattern's spec on the HAX Components
// board (rewritten 2 Dec from how agent tools show what an agent can do):
//   · Claude Code: /mcp lists each server with a status ("✔ Connected", "! Needs authentication",
//     "✘ Failed to connect", "⊘ Disabled for this project") and its tool count; "3 of 13 tools
//     available" means Claude can't use the other 10. Allow, ask and deny rules, "evaluated in order:
//     deny, then ask, then allow", apply "starting with Claude's next tool call".
//   · Codex: /mcp lists the tools it can call; the sandbox (what it can technically do) is separate
//     from the approval policy (when it asks first).
//   · ChatGPT: asks for confirmation "based on app permissions"; some actions are blocked instead.
// The agent and its abilities are the draft's (Data Analyst: read-only SQL, charts, file export,
// schema changes that need approval, direct writes restricted, a rate limit), placed on the servers
// they would come from. Everything is simulated.

export type ServerStatus = "connected" | "needs-auth" | "failed" | "connecting" | "off";
export type Perm = "allow" | "ask" | "block";
export type Does = "reads" | "changes";

export type Tool = { id: string; name: string; label: string; does: Does };
export type Server = { id: string; name: string; kind: string; tools: Tool[] };

export const AGENT = { name: "Data Analyst", version: "v2.1", project: "q4-revenue" };

export const SERVERS: Server[] = [
  { id: "warehouse", name: "analytics-warehouse", kind: "MCP server · Postgres", tools: [
    { id: "run_query", name: "run_query", label: "Run SQL queries", does: "reads" },
    { id: "describe_schema", name: "describe_schema", label: "Read table schemas", does: "reads" },
    { id: "alter_table", name: "alter_table", label: "Change a table's schema", does: "changes" },
    { id: "insert_rows", name: "insert_rows", label: "Write rows to a table", does: "changes" },
  ] },
  { id: "charts", name: "Charts", kind: "Built in", tools: [
    { id: "make_chart", name: "make_chart", label: "Make charts and graphs", does: "reads" },
  ] },
  { id: "drive", name: "Google Drive", kind: "Connector", tools: [
    { id: "export_file", name: "export_file", label: "Save exports (CSV, JSON, PDF)", does: "changes" },
  ] },
  { id: "slack", name: "Slack", kind: "Connector", tools: [
    { id: "post_message", name: "post_message", label: "Post to #data-team", does: "changes" },
  ] },
];

export const DEFAULT_PERMS: Record<string, Perm> = {
  run_query: "allow", describe_schema: "allow", alter_table: "ask", insert_rows: "block",
  make_chart: "allow", export_file: "ask", post_message: "ask",
};

export const PERM_LABEL: Record<Perm, string> = { allow: "Always allowed", ask: "Asks first", block: "Blocked" };

export const STATUS_LABEL: Record<ServerStatus, string> = {
  connected: "Connected", "needs-auth": "Needs sign-in", failed: "Failed to connect", connecting: "Connecting…", off: "Off for this project",
};

export const RATE_LIMIT = { text: "100 queries a minute at peak hours", until: "14:30" };

export type World = {
  status: Record<string, ServerStatus>;
  perms: Record<string, Perm>;
  rateLimited: boolean;
};

export const INITIAL: World = {
  status: { warehouse: "connected", charts: "connected", drive: "needs-auth", slack: "failed" },
  perms: DEFAULT_PERMS,
  rateLimited: false,
};

export const allTools = () => SERVERS.flatMap((s) => s.tools.map((t) => ({ ...t, server: s })));

// why a tool can't be used now, and the one thing that fixes it; null when it can be used
export const blocker = (w: World, serverId: string, toolId: string): { why: string; fix: string } | null => {
  const s = w.status[serverId];
  const server = SERVERS.find((x) => x.id === serverId)!;
  if (s === "needs-auth") return { why: `${server.name} needs sign-in`, fix: "Sign in" };
  if (s === "failed") return { why: `${server.name} failed to connect`, fix: "Reconnect" };
  if (s === "connecting") return { why: `${server.name} is connecting`, fix: "" };
  if (s === "off") return { why: `${server.name} is off for this project`, fix: "Turn on" };
  if (w.perms[toolId] === "block") return { why: "blocked by a permission rule", fix: "Change permission" };
  return null;
};

export const counts = (w: World) => {
  const tools = allTools();
  const usable = tools.filter((t) => !blocker(w, t.server.id, t.id));
  const attention = SERVERS.filter((s) => w.status[s.id] === "needs-auth" || w.status[s.id] === "failed").length;
  return { total: tools.length, usable: usable.length, attention };
};
