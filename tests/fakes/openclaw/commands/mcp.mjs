// Fake `openclaw mcp …`, as OpenClaw 2026.12.8 answers it (docs/cli/mcp/registry.md): the saved servers live in the fake
// config ($ALTA_USER_HOME/.fake-openclaw-config.json, key `mcp.servers`, or FAKE_OPENCLAW_CONFIG). Never connects.
//
//   mcp set <name> <json>          saves one server (a JSON object; `command` or `url`, never both)
//   mcp show <name> --json         the saved server, env values and headers redacted; unknown: {ok:false} and exit 1
//   mcp unset <name>               removes it; unknown: exit 1
//   mcp status --json              { path, servers: [{ name, configured, enabled, ok, transport }] }
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { values } from "./config.mjs";

const file = env => join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-config.json");
const servers = env => ({ ...(values(env)["mcp.servers"] ?? {}) });
const save = (env, s) => {
  const f = file(env);
  const all = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
  all["mcp.servers"] = s;
  writeFileSync(f, JSON.stringify(all));
};
const NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const R = "__OPENCLAW_REDACTED__";
const redact = s => ({ ...s, ...(s.env ? { env: Object.fromEntries(Object.keys(s.env).map(k => [k, R])) } : {}), ...(s.headers ? { headers: Object.fromEntries(Object.keys(s.headers).map(k => [k, R])) } : {}) });
const unknown = (name, json) => ({ code: 1, ...(json ? { stdout: JSON.stringify({ ok: false, error: { type: "cli_error", message: `No MCP server named "${name}"` } }) + "\n" } : { stderr: `No MCP server named "${name}"\n` }) });

export default async ({ argv, env }) => {
  const [sub, name, raw] = argv;
  const json = argv.includes("--json");
  const all = servers(env);
  if (sub === "status") {
    const list = Object.entries(all).map(([n, s]) => ({ name: n, configured: true, enabled: s.enabled !== false, ok: !!(s.command || s.url), transport: s.url ? (s.transport ?? "streamable-http") : "stdio" }));
    return { stdout: JSON.stringify({ path: "~/.openclaw/openclaw.json", servers: list }) + "\n" };
  }
  if (!["set", "show", "unset"].includes(sub)) return { code: 2, stderr: "only `mcp set|show|unset|status` is faked\n" };
  if (!name || !NAME.test(name)) return { code: 1, stderr: "fake openclaw: MCP server name needed\n" };
  if (sub === "show") return all[name] ? { stdout: JSON.stringify(redact(all[name])) + "\n" } : unknown(name, json);
  if (sub === "unset") {
    if (!all[name]) return unknown(name, false);
    delete all[name]; save(env, all);
    return { stdout: `Removed MCP server "${name}".\n` };
  }
  let v;
  try { v = JSON.parse(raw ?? ""); } catch { return { code: 1, stderr: "fake openclaw: value must be a JSON object\n" }; }
  if (!v || typeof v !== "object" || Array.isArray(v) || (!v.command && !v.url) || (v.command && v.url)) return { code: 1, stderr: "fake openclaw: a server needs command or url, never both\n" };
  all[name] = v; save(env, all);
  return { stdout: `Saved MCP server "${name}".\n` };
};
