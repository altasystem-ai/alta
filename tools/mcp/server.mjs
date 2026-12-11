// The MCP core of Alta OS lives with the engine (server/lib/mcp.mjs), so that the engine's own MCP servers (the events
// tools for agents, server/events/mcp.mjs) run from the copy of Alta OS a machine keeps. The profiles here import it
// from this path, as before.
export * from "../../server/lib/mcp.mjs";
