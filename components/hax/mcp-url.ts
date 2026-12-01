// The HAX MCP server every website page, prompt and llms.txt points agents to. One place, so a
// domain move is one change. Override per deployment with NEXT_PUBLIC_HAX_MCP_URL (read at build).
export const HAX_MCP_URL = process.env.NEXT_PUBLIC_HAX_MCP_URL || "https://ioc-patterns.intelligaia.com/api/mcp";
export const HAX_MCP_CMD = `claude mcp add --transport http hax ${HAX_MCP_URL}`;
