// A profile's config, read from its file: no program of Hermes runs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { agentHome } from "./hm.mjs";

/** The profile's config as `hermes config` would show it: the fake keeps JSON; the real one YAML, read by Hermes. */
export function cfgOf(agent) {
  const f = join(agentHome(agent), "config.yaml");
  try { return JSON.parse(readFileSync(f, "utf8")); } catch { return yamlLite(f); }
}
/** Just the keys the adapter uses, read from Hermes' YAML without a parser (block style, as Hermes writes it). */
function yamlLite(f) {
  let s = "";
  try { s = readFileSync(f, "utf8"); } catch { return {}; }
  const out = {};
  const block = name => { const m = new RegExp(`^${name}:\\n((?:[ ]{2,}.*\\n?|\\s*\\n)*)`, "m").exec(s); return m ? m[1] : ""; };
  const scalar = (b, k) => { const m = new RegExp(`^  ${k}:[ ]*(.*)$`, "m").exec(b); return m ? m[1].trim().replace(/^['"]|['"]$/g, "") : undefined; };
  const m = block("model"), t = block("terminal"), a = block("agent");
  out.model = { default: scalar(m, "default"), provider: scalar(m, "provider"), base_url: scalar(m, "base_url") };
  out.terminal = { cwd: scalar(t, "cwd") };
  const dl = /^ {2}disabled_toolsets:[ ]*(\[.*\])?\n?((?:[ ]{2,}- .*\n?)*)/m.exec(a);
  const unq = x => x.trim().replace(/^['"]|['"]$/g, "");
  out.agent = { disabled_toolsets: dl ? (dl[1] ? dl[1].slice(1, -1).split(",").map(unq).filter(Boolean) : dl[2].split("\n").map(l => unq(l.replace(/^\s*- /, ""))).filter(Boolean)) : [] };
  // Each MCP server by its name, with its `url` and `enabled` when it says them.
  let server = null;
  for (const l of block("mcp_servers").split("\n")) {
    const n = /^ {2}(\S.*?):[ ]*$/.exec(l), e = /^ {4}enabled:[ ]*(\S+)/.exec(l), u = /^ {4}url:[ ]*(\S+)/.exec(l);
    if (n) (out.mcp_servers ??= {})[server = unq(n[1])] = {};
    else if (u && server) out.mcp_servers[server].url = unq(u[1]);
    else if (e && server) out.mcp_servers[server].enabled = !/^(false|no|off)$/i.test(unq(e[1]));
  }
  return out;
}
