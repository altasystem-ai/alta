// mcp { server, url? }: an MCP server is saved in OpenClaw's `mcp.servers`, enabled and well formed (`openclaw mcp status
// --json`, read only: it reads the config and never connects to the server, docs/cli/mcp/registry.md); with `url`, it
// is saved at that address (`openclaw mcp show <name> --json`, whose headers and env values OpenClaw hides). Nothing of
// the entry (a command, an address, a header) is sent back.

import { run } from "../../../server/checks/run.mjs";

const NAME = /^[a-z0-9][a-z0-9_-]{0,31}$/;

export default async function mcp(k, env, via = "") {
  const name = String(k.server ?? "");
  if (!NAME.test(name)) return { status: "unverifiable", detail: "malformed MCP server name" };
  const r = await run(env.openclaw, ["mcp", "status", "--json"]);
  let j = null;
  try { j = JSON.parse(r.out); } catch { /* not JSON: no status read */ }
  if (!r.ok || !j || !Array.isArray(j.servers)) return { status: "unverifiable", detail: `openclaw mcp status did not answer${via}` };
  const s = j.servers.find(x => x?.name === name);
  if (!s) return { status: "fail", detail: `MCP server ${name} not registered${via}` };
  if (s.enabled === false) return { status: "fail", detail: `MCP server ${name} is turned off${via}` };
  if (s.ok === false) return { status: "fail", detail: `MCP server ${name} is saved but not valid${via}` };
  if (k.url !== undefined) {
    const sh = await run(env.openclaw, ["mcp", "show", name, "--json"]);
    let e = null;
    try { e = JSON.parse(sh.out); } catch { /* not JSON: no entry read */ }
    if (!sh.ok || !e || typeof e !== "object") return { status: "unverifiable", detail: `openclaw mcp show did not answer${via}` };
    if (e.url !== String(k.url)) return { status: "fail", detail: `MCP server ${name} is saved at another address than ${String(k.url)}${via}` };
  }
  return { status: "pass", detail: `MCP server ${name} registered${via}` };
}
