// What every adapter does the same with an McpInput (alta-runtime §3, the verb `mcp.set`): its problems, where its secrets
// are and the variable each goes under, and whose server it is. An adapter adds how its runtime saves it.

const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const SERVER_ID = /^[a-z][a-z0-9-]{0,27}$/;
/** An agent's runtime name. */
const AGENT = /^[a-z][a-z0-9-]{0,63}$/;
const ARG = /^secret[1-4]$/;
const KEY = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
/** The name of a server a runtime registers. */
export const NAME = /^[a-z][a-z0-9-]{0,29}$/;
export const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * The name of the environment variable a secret goes under: ALTA_MCP_<SERVER>_<KEY>, upper case. A dash of the server's
 * name is written `__`: the key `API-KEY` of `acme` and the key `KEY` of `acme-api` are two variables, never one secret
 * sent to both servers.
 */
export const varName = (name, key) => `ALTA_MCP_${name.replaceAll("-", "__")}_${key}`.toUpperCase().replace(/[^A-Z0-9_]/g, "_");

/** The secret values of the entry: [where, key, arg] for each `{ secret }`. */
export function secretSlots(a) {
  const out = [];
  for (const [where, m] of [["env", a?.stdio?.env], ["headers", a?.http?.headers]]) for (const [k, v] of Object.entries(isObj(m) ? m : {})) if (isObj(v)) out.push([where, k, v.secret]);
  return out;
}
/** A map of `env` or `headers` with `${VAR}` for each secret, never its value. */
export const refs = (name, m) => Object.fromEntries(Object.entries(isObj(m) ? m : {}).map(([k, v]) =>
  [k, isObj(v) ? `${v.prefix === "Bearer " ? "Bearer " : ""}\${${varName(name, k)}}` : String(v)]));

/** Problems of the McpInput the server resolved (never a secret in it). `long`: what the runtime does with a longer name. */
export function inputProblems(a, long) {
  if (a?.error) return [String(a.error)];
  const p = [];
  if (typeof a?.name !== "string" || !NAME.test(a.name)) p.push(`name: an MCP server name, 30 characters at most${long ? ` (${long})` : ""}`);
  if (a?.agents !== undefined && (!Array.isArray(a.agents) || a.agents.some(x => typeof x !== "string" || !AGENT.test(x)))) p.push("agents: the runtime names of agents");
  if (!!a?.stdio === !!a?.http) p.push("a server the runtime starts (stdio) or an online one (http), one of them");
  if (a?.stdio && (typeof a.stdio.command !== "string" || !a.stdio.command || !Array.isArray(a.stdio.args) || a.stdio.args.some(x => typeof x !== "string"))) p.push("stdio: { command, args, env }");
  if (a?.http) { try { const u = new URL(String(a.http.url)); if (u.protocol !== "https:" && !(u.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname))) p.push("http.url: https"); } catch { p.push("http.url: an address"); } }
  for (const [, k, arg] of secretSlots(a)) { if (!KEY.test(k)) p.push(`${k}: a variable or header name`); if (!ARG.test(String(arg))) p.push(`${k}: a secret is one of the run's arguments secret1 … secret4`); }
  return p;
}

/** Problems of the arguments of the step: { chart, server, secret1? … secret4? } (the secrets are the run's, never values here). */
export function stepProblems(a, { secrets = true } = {}) {
  const p = [];
  for (const k of Object.keys(a ?? {})) if (!["chart", "server"].includes(k) && !(secrets && ARG.test(k))) p.push(`unknown argument ${k}`);
  if (typeof a?.chart !== "string" || !CHART_ID.test(a.chart)) p.push("chart: a chart id");
  if (typeof a?.server !== "string" || !SERVER_ID.test(a.server)) p.push("server: an MCP server id of the chart");
  return p;
}

/**
 * Whether the record of a registered server is this step's to change or take away: the chart that registered it, or,
 * for a server of a space (`owner.share: "space"`, alta-runtime §3.2), any instance of that space.
 */
export const isOurs = (rec, a) => !!rec && (rec.chart === a.chart || (rec.share === "space" && a.owner?.share === "space" && typeof rec.space === "string" && rec.space === a.owner.space));

/** What an adapter keeps of a server it registered, beside its own entry and variables. */
export const ownerFields = a => ({ chart: a.chart, ...(a.owner?.revision ? { revision: a.owner.revision } : {}), ...(a.owner?.share === "space" && typeof a.owner.space === "string" ? { space: a.owner.space, share: "space" } : {}) });

/** A secret of the run without the spaces around it, as a view of its Buffer; null: none given; undefined: not one line of text. */
export function secretValue(raw) {
  const buf = raw === null || raw === undefined ? null : Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), "utf8");
  if (!buf?.length) return null;
  let s = 0, e = buf.length;
  while (s < e && (buf[s] === 0x20 || buf[s] === 0x09)) s++;
  while (e > s && [0x20, 0x09, 0x0a, 0x0d].includes(buf[e - 1])) e--;
  const val = buf.subarray(s, e);
  if (val.length && !val.some(b => b === 0x0a || b === 0x0d || b === 0x00)) return val;
  buf.fill(0);
  return undefined;
}
