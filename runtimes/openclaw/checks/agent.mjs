// agent { id, server? }: an agent of an installed chart is in OpenClaw's list (`openclaw agents list --json`). Read
// only. The result names the agent, never its files or its model.
//
// With `server` (the runtime name of an MCP server, e.g. an instance's Alta server `alta-<10 hex>`): the agent's
// switches also let it reach a tool of that server, read in `openclaw config get agents.entries.<id>.tools --json`
// (its `allow`, OpenClaw's own names: `<server>__<tool>`, or `<server>__*`; an agent without `allow` reaches every
// tool). A tool its `deny` names is not reached. Fails when the agent cannot reach any: the proof that an agent of one
// instance does not reach another instance's server (RFC 0020 §6).

import { ask } from "../lib/oc.mjs";

const AGENT = /^[a-z][a-z0-9-]{0,63}$/;
const SERVER = /^[a-z][a-z0-9-]{0,29}$/;

/** Does a pattern of OpenClaw's tool policy (`*` a wildcard, case ignored) name a tool of `server`? */
const names = (pattern, server) => {
  const p = String(pattern).toLowerCase();
  if (p === "*") return true;
  const re = new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
  return re.test(`${server}__x`) || p.startsWith(`${server}__`);
};

export default async function agent(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!AGENT.test(id)) return { status: "unverifiable", detail: "agent: not an agent id" };
  if (k.server !== undefined && !SERVER.test(String(k.server))) return { status: "unverifiable", detail: "agent: not an MCP server name" };
  if (!env.openclaw) return { status: "unverifiable", detail: `OpenClaw is not here${via}` };
  const r = await ask(env.openclaw, ["agents", "list", "--json"], 20000);
  let list = null;
  try { const j = JSON.parse(r.out); list = Array.isArray(j) ? j : Array.isArray(j?.agents) ? j.agents : null; } catch { /* not JSON: the list stays unknown */ }
  if (!r.ok || !list) return { status: "unverifiable", detail: `openclaw agents list did not answer${via}` };
  if (!list.some(a => a?.id === id)) return { status: "fail", detail: `no agent ${id} in OpenClaw${via}` };
  if (k.server === undefined) return { status: "pass", detail: `agent ${id} is in OpenClaw${via}` };
  const server = String(k.server);
  const t = await ask(env.openclaw, ["config", "get", `agents.entries.${id}.tools`, "--json"], 20000);
  if (t.busy) return { status: "unverifiable", detail: `openclaw config get did not answer${via}` };
  let tools = null;
  try { tools = JSON.parse(t.out); } catch { /* not JSON: no tools read */ }
  const unset = !t.ok || tools === null || (typeof tools === "object" && tools?.ok === false);
  const allow = !unset && Array.isArray(tools?.allow) ? tools.allow : null;
  const deny = !unset && Array.isArray(tools?.deny) ? tools.deny : [];
  const reaches = (allow === null || allow.some(p => names(p, server))) && !deny.some(p => String(p).toLowerCase() === `${server}__*` || p === "*");
  return reaches ? { status: "pass", detail: `agent ${id} reaches the tools of ${server}${via}` } : { status: "fail", detail: `agent ${id} does not reach the tools of ${server}${via}` };
}
