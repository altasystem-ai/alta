// mcp { server }: an MCP server is saved in OpenClaw's `mcp.servers`, enabled and well formed (`openclaw mcp status
// --json`, read only: it reads the config and never connects to the server, docs/cli/mcp/registry.md). Nothing of the
// entry (a command, an address, a header) is sent back.

import { run } from "../../../server/checks/run.mjs";

const NAME = /^[a-z0-9][a-z0-9_-]{0,31}$/;

export default async function mcp(k, env, via = "") {
  const name = String(k.server ?? "");
  if (!NAME.test(name)) return { status: "unverifiable", detail: "malformed MCP server name" };
  const r = await run(env.openclaw, ["mcp", "status", "--json"]);
  let j = null;
  try { j = JSON.parse(r.out); } catch {}
  if (!r.ok || !j || !Array.isArray(j.servers)) return { status: "unverifiable", detail: `openclaw mcp status did not answer${via}` };
  const s = j.servers.find(x => x?.name === name);
  if (!s) return { status: "fail", detail: `MCP server ${name} not registered${via}` };
  if (s.enabled === false) return { status: "fail", detail: `MCP server ${name} is turned off${via}` };
  if (s.ok === false) return { status: "fail", detail: `MCP server ${name} is saved but not valid${via}` };
  return { status: "pass", detail: `MCP server ${name} registered${via}` };
}
