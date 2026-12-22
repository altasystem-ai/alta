// Executor mcp.add (OpenClaw), the verb `mcp.set` (alta-runtime §3): registers one MCP server of a chart (alta-chart §10a)
// in OpenClaw's `mcp.servers`, from the McpInput the server resolved (server/runtimes/mcp-input.mjs). Commands, seen in
// `openclaw mcp --help` and docs/cli/mcp/registry.md of OpenClaw 2026.12.8 (each works while the Gateway runs; `mcp add`
// would probe, so it is not used):
//
//   probe   openclaw mcp show <name> --json        what is saved now (OpenClaw redacts env values and headers)
//   run     openclaw mcp set <name> <json>         the server, with `${VAR}` in place of each secret
//           openclaw gateway restart               only when a secret was written: the Gateway reads its .env at start
//   undo    openclaw mcp set <name> <before>       the entry before, as OpenClaw showed it; or `openclaw mcp unset <name>`
//
// Secrets. A value the run carries (`{ secret: "secret1" }`, typed in the page) is never in the JSON, the argv or a log:
// it goes to OpenClaw's global environment file `<home>/.env` (mode 0600, written whole then renamed), under the name
// ALTA_MCP_<SERVER>_<KEY>, and the entry says `${ALTA_MCP_<SERVER>_<KEY>}` (docs/gateway/config-secrets-env.md, "Env var
// substitution"; the same file the engine keeps the memory's token in). A secret not given again keeps the one written
// before; one never given stops the run. A server OpenClaw did not save leaves the file as it was, and a secret a new
// version of the chart no longer asks for leaves it. The undo takes the lines it wrote away.
//
// Names. OpenClaw cuts the server's part of a tool's name to 30 characters (and the whole `<server>__<tool>` to 64), and
// matches its tool policy on the cut name: a server is registered only under a name of 30 characters at most, starting
// with a letter, so the agents' switches (`<name>__<tool>`, exec/agent-chart.mjs) name it exactly. `codex.agents`: the
// agents the server is handed to on OpenClaw's Codex harness (omitted, every Codex agent gets it), from McpInput.agents,
// the instance's agents that allow one of its tools; on the embedded harness each agent's `tools.allow` keeps it.
//
// What the adapter registered, and for which chart, is kept in its own file <home>/alta-mcp.json (0600): { <name>:
// { chart, revision, vars, entry, space?, share? } } (`entry`: the entry saved, `${VAR}` in place of each secret). The undo
// of a step that changed this chart's own server puts that entry back; the secret typed last stays. A name registered by hand or by another chart is replaced only after the
// card says so, and its entry before goes back on undo (a value OpenClaw hid cannot come back: it is typed again). A
// server of a space (its owner label says `share: "space"`, alta-runtime §3.2) is the space's: any instance of that
// space changes it or takes it away, whichever chart registered it.

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

const NAME = /^[a-z][a-z0-9-]{0,29}$/;
/** An agent's runtime name (exec/agent-chart.mjs AGENT). */
const AGENT = /^[a-z][a-z0-9-]{0,63}$/;
const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const ARG = /^secret[1-4]$/;
const KEY = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
export const RECORD = "alta-mcp.json";

const home = () => runtimeHome(manifest);
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

/** The name of the environment variable a secret goes under: ALTA_MCP_<SERVER>_<KEY>, upper case. */
export const varName = (name, key) => `ALTA_MCP_${name}_${key}`.toUpperCase().replace(/[^A-Z0-9_]/g, "_");

/** The servers this adapter registered: { <name>: { chart, revision, vars } }. */
export function records() {
  const p = join(home().home, RECORD);
  try { const x = JSON.parse(readFileSync(p, "utf8")); return isObj(x) ? x : {}; } catch { return {}; }
}
function keep(all) {
  const h = home().home;
  mkdirSync(h, { recursive: true });
  const p = join(h, RECORD), tmp = `${p}.alta-tmp`;
  writeFileSync(tmp, JSON.stringify(all, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
}

/** The lines of OpenClaw's .env as Buffers (a secret never becomes a string here). */
function envLines() {
  const p = join(home().home, ".env");
  if (!existsSync(p)) return [];
  const b = readFileSync(p);
  const out = [];
  let s = 0;
  for (let i = 0; i <= b.length; i++) if (i === b.length || b[i] === 0x0a) { if (i > s) out.push(b.subarray(s, i)); s = i + 1; }
  return out;
}
const lineVar = line => { const i = line.indexOf(0x3d); return i > 0 ? line.subarray(0, i).toString("utf8").trim() : null; };
/** Writes OpenClaw's .env whole: the lines kept, the new ones; mode 0600, then renamed over the old one. */
function writeEnv(lines) {
  const h = home().home;
  mkdirSync(h, { recursive: true });
  const p = join(h, ".env"), tmp = `${p}.alta-tmp`;
  const body = Buffer.concat(lines.flatMap(l => [l, Buffer.from("\n")]));
  try {
    rmSync(tmp, { force: true }); // one a stopped run left would keep its own mode
    writeFileSync(tmp, body, { mode: 0o600, flag: "wx" });
    renameSync(tmp, p);
  } finally {
    body.fill(0);
    rmSync(tmp, { force: true });
  }
}

/** The secret values of the entry: [where, key, arg] for each `{ secret }`. */
function secretSlots(a) {
  const out = [];
  for (const [where, m] of [["env", a?.stdio?.env], ["headers", a?.http?.headers]]) for (const [k, v] of Object.entries(isObj(m) ? m : {})) if (isObj(v)) out.push([where, k, v.secret]);
  return out;
}
/** The agents the server is handed to on the Codex harness: `codex.agents`, when the input names them. */
const codex = a => (Array.isArray(a?.agents) ? { codex: { agents: [...new Set(a.agents)] } } : {});

/** The JSON OpenClaw saves: `${VAR}` for each secret, never its value. */
export function entryOf(a) {
  const ref = (k, v) => (isObj(v) ? `${v.prefix === "Bearer " ? "Bearer " : ""}\${${varName(a.name, k)}}` : String(v));
  const map = m => Object.fromEntries(Object.entries(isObj(m) ? m : {}).map(([k, v]) => [k, ref(k, v)]));
  if (a.stdio) {
    const env = map(a.stdio.env);
    return { command: a.stdio.command, args: [...a.stdio.args], ...(Object.keys(env).length ? { env } : {}), transport: "stdio", ...codex(a) };
  }
  const headers = map(a.http.headers);
  return { url: a.http.url, transport: a.http.transport ?? "streamable-http", ...(Object.keys(headers).length ? { headers } : {}), ...codex(a) };
}

/** Problems of the McpInput the server resolved (never a secret in it). */
export function inputProblems(a) {
  if (a?.error) return [String(a.error)];
  const p = [];
  if (typeof a?.name !== "string" || !NAME.test(a.name)) p.push("name: an MCP server name, 30 characters at most (OpenClaw cuts a longer one in its tools' names)");
  if (a?.agents !== undefined && (!Array.isArray(a.agents) || a.agents.some(x => typeof x !== "string" || !AGENT.test(x)))) p.push("agents: the runtime names of agents");
  if (!!a?.stdio === !!a?.http) p.push("a server the runtime starts (stdio) or an online one (http), one of them");
  if (a?.stdio && (typeof a.stdio.command !== "string" || !a.stdio.command || !Array.isArray(a.stdio.args) || a.stdio.args.some(x => typeof x !== "string"))) p.push("stdio: { command, args, env }");
  if (a?.http) { try { const u = new URL(String(a.http.url)); if (u.protocol !== "https:" && !(u.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname))) p.push("http.url: https"); } catch { p.push("http.url: an address"); } }
  for (const [, k, arg] of secretSlots(a)) { if (!KEY.test(k)) p.push(`${k}: a variable or header name`); if (!ARG.test(String(arg))) p.push(`${k}: a secret is one of the run's arguments secret1 … secret4`); }
  return p;
}

/** What OpenClaw has saved under the name: { present, entry } (entry redacted by OpenClaw); null when it did not answer. */
async function saved(name, signal) {
  const r = await ocJson(["mcp", "show", name, "--json"], { signal, timeout: 20000 });
  if (r.ok && isObj(r.json) && r.json.ok !== false) return { present: true, entry: r.json };
  if (!r.ok && (isObj(r.json) && r.json.ok === false || r.code === 1)) return { present: false, entry: null };
  return null;
}

/**
 * Whether the record of a registered server is this step's to change or take away: the chart that registered it, or,
 * for a server of a space (`owner.share: "space"`, alta-runtime §3.2), any instance of that space.
 */
const isOurs = (rec, a) => !!rec && (rec.chart === a.chart || (rec.share === "space" && a.owner?.share === "space" && typeof rec.space === "string" && rec.space === a.owner.space));

export default {
  id: "mcp.add",
  /** The step's arguments: { chart, server, secret1? … secret4? } (the secrets are the run's, never values here). */
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (!["chart", "server"].includes(k) && !ARG.test(k)) p.push(`unknown argument ${k}`);
    if (typeof a?.chart !== "string" || !CHART_ID.test(a.chart)) p.push("chart: a chart id");
    if (typeof a?.server !== "string" || !/^[a-z][a-z0-9-]{0,27}$/.test(a.server)) p.push("server: an MCP server id of the chart");
    return p;
  },
  async probe(a) {
    if (inputProblems(a).length) return { error: inputProblems(a).join("; ") };
    const now = await saved(a.name);
    const rec = records()[a.name];
    return { present: now?.present ?? null, ours: isOurs(rec, a), owner: rec?.chart ?? null, known: isObj(rec?.entry), same: now?.present ? JSON.stringify(now.entry) === JSON.stringify(entryOf(a)) : false };
  },
  plan(a, probe) {
    const bad = inputProblems(a).join("; ");
    if (bad) return { summary: `Cannot connect the MCP server: ${bad}`, title: say("Connect an MCP server", "Brancher un serveur MCP"), body: say(bad, bad), blocked: say(bad, bad), writes: [], reversible: false, undo: { how: "none" } };
    const entry = entryOf(a), slots = secretSlots(a);
    const h = home();
    const where = a.stdio ? say(`OpenClaw starts it on this machine: ${[a.stdio.command, ...a.stdio.args].join(" ")}`, `OpenClaw le lance sur cette machine : ${[a.stdio.command, ...a.stdio.args].join(" ")}`)
      : say(`OpenClaw connects to ${a.http.url}`, `OpenClaw se branche sur ${a.http.url}`);
    const replaces = probe?.present && !probe.ours
      ? say(` A server of that name is already registered${probe.owner ? ` by the chart ${probe.owner}` : " by hand"}: it is replaced, and put back on undo (a hidden value, such as a key, is typed again).`,
        ` Un serveur de ce nom est déjà enregistré${probe.owner ? ` par le chart ${probe.owner}` : " à la main"} : il est remplacé, et remis à l'annulation (une valeur cachée, comme une clé, est à retaper).`)
      : say("", "");
    const secrets = slots.length ? say(` ${slots.length === 1 ? "The secret typed here goes" : "The secrets typed here go"} to ${h.shown}/.env (only this user can read it), and OpenClaw's Gateway restarts once to read ${slots.length === 1 ? "it" : "them"}.`,
      ` ${slots.length === 1 ? "Le secret tapé ici va" : "Les secrets tapés ici vont"} dans ${h.shown}/.env (lisible par ce seul utilisateur), et la passerelle d'OpenClaw redémarre une fois pour ${slots.length === 1 ? "le" : "les"} lire.`) : say("", "");
    return {
      summary: `Connect the MCP server ${a.name} to OpenClaw`,
      title: say(`Connect the MCP server ${a.name}`, `Brancher le serveur MCP ${a.name}`),
      body: say(`${where.en}. Its tools reach the agents as mcp.${a.name}.<tool>, only those a chart allows.${replaces.en}${secrets.en}`,
        `${where.fr}. Ses outils arrivent aux agents en mcp.${a.name}.<outil>, seulement ceux qu'un chart permet.${replaces.fr}${secrets.fr}`),
      command: shown(["mcp", "set", a.name, JSON.stringify(entry)]),
      writes: [`OpenClaw's config: mcp.servers.${a.name}`, ...(slots.length ? [`${h.shown}/.env: ${slots.map(([, k]) => varName(a.name, k)).join(", ")}`] : []), `${h.shown}/${RECORD}`],
      reversible: true,
      ...(probe?.ours && probe.same && !slots.length ? { already: true } : {}),
      undo: { how: "auto", command: shown(probe?.present && (!probe.ours || probe.known) ? ["mcp", "set", a.name, "<the entry before>"] : ["mcp", "unset", a.name]),
        text: say("The game puts back what was there before and takes the secrets it wrote away.", "Le jeu remet ce qu'il y avait avant et retire les secrets qu'il a écrits.") },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log, secrets } = {}) {
    const bad = inputProblems(a).join("; ");
    if (bad) return { ok: false, error: bad };
    const before = await saved(a.name, signal);
    if (!before) return { ok: false, error: "openclaw mcp show did not answer" };
    const all = records();
    const rec = all[a.name];
    const ours = isOurs(rec, a);
    // The secrets: each given now replaces its line; one not given keeps the line written before, else the run stops.
    const slots = secretSlots(a);
    const lines = envLines();
    const have = new Set(lines.map(lineVar).filter(Boolean));
    /** @type {[string, Buffer][]} */
    const given = [];
    try {
      for (const [, k, arg] of slots) {
        const v = varName(a.name, k);
        const raw = secrets?.[arg] ?? null;
        const buf = raw === null || raw === undefined ? null : Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), "utf8");
        if (buf && buf.length) {
          let s = 0, e = buf.length;
          while (s < e && (buf[s] === 0x20 || buf[s] === 0x09)) s++;
          while (e > s && [0x20, 0x09, 0x0a, 0x0d].includes(buf[e - 1])) e--;
          const val = buf.subarray(s, e);
          if (!val.length || val.some(b => b === 0x0a || b === 0x0d || b === 0x00)) { buf.fill(0); return { ok: false, error: `${k}: one line of text` }; }
          given.push([v, Buffer.concat([Buffer.from(`${v}=`), val])]);
          buf.fill(0);
        } else if (!have.has(v)) {
          const label = (a.secrets ?? []).find(x => x.arg === arg)?.label;
          return { ok: false, error: `${label?.en ?? k} is needed: type it in the step` };
        }
      }
      const vars = slots.map(([, k]) => varName(a.name, k));
      if (given.length) {
        const replaced = new Set(given.map(([v]) => v));
        writeEnv([...lines.filter(l => !replaced.has(lineVar(l))), ...given.map(([, l]) => l)]);
      }
      const r = await oc(["mcp", "set", a.name, JSON.stringify(entryOf(a))], { signal, timeout: 30000 });
      log?.(r.ok ? "MCP server saved" : "MCP server not saved", { server: a.name });
      if (!r.ok) {
        // no server saved: the secrets of this run leave with it, the lines they replaced come back
        if (given.length) {
          const wrote = new Set(given.map(([v]) => v));
          writeEnv([...envLines().filter(l => !wrote.has(lineVar(l))), ...lines.filter(l => wrote.has(lineVar(l)))]);
        }
        return { ok: false, error: why(r, "openclaw mcp set failed") };
      }
      all[a.name] = { chart: a.chart, ...(a.owner?.revision ? { revision: a.owner.revision } : {}), ...(a.owner?.share === "space" && typeof a.owner.space === "string" ? { space: a.owner.space, share: "space" } : {}), vars, entry: entryOf(a) };
      keep(all);
      // a secret the chart's new version no longer asks for leaves the file
      const unused = new Set((ours && Array.isArray(rec.vars) ? rec.vars : []).filter(v => !vars.includes(v)));
      const now = unused.size ? envLines() : [];
      const left = now.filter(l => !unused.has(lineVar(l)));
      if (left.length !== now.length) writeEnv(left);
      if (given.length || left.length !== now.length) {
        const g = await oc(["gateway", "restart"], { signal, timeout: 120000 });
        log?.(g.ok ? "Gateway restarted" : "Gateway not restarted: restart it to read its secrets again");
      }
      // The entry before (redacted by OpenClaw) goes back on undo when it was not this chart's own.
      return { ok: true, server: a.name, ...(before.present && !ours ? { before: before.entry, beforeOwner: rec?.chart ?? null } : {}), ...(ours ? { kept: true } : {}), ...(before.present && ours && isObj(rec.entry) ? { own: rec } : {}), vars };
    } finally {
      for (const [, l] of given) l.fill(0);
    }
  },
  async verify(a) { return { ok: (await saved(a.name))?.present === true }; },
  /**
   * Puts the entry before back (or removes the server), and takes away the lines of .env this chart's server used.
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(a, { result, signal, log } = {}) {
    if (!result?.ok) return { ok: false, error: "nothing to undo" };
    const name = String(result.server ?? a.name);
    if (!NAME.test(name)) return { ok: false, error: "nothing to undo" };
    // The entry that goes back: the one of another owner, or this chart's own before its change.
    const own = isObj(result.own) && isObj(result.own.entry) ? result.own : null;
    const back = own?.entry ?? result.before;
    const r = back ? await oc(["mcp", "set", name, JSON.stringify(back)], { signal, timeout: 30000 })
      : await oc(["mcp", "unset", name], { signal, timeout: 30000 });
    if (!r.ok && back) return { ok: false, error: why(r, "openclaw mcp set failed") };
    const all = records();
    const vars = new Set(Array.isArray(all[name]?.vars) ? all[name].vars : Array.isArray(result.vars) ? result.vars : []);
    for (const v of own?.vars ?? []) vars.delete(v); // the entry that goes back still reads them
    const lines = envLines();
    const left = lines.filter(l => !vars.has(lineVar(l)));
    if (left.length !== lines.length) writeEnv(left);
    if (own) all[name] = own;
    else if (result.before && result.beforeOwner) all[name] = { chart: result.beforeOwner, vars: [] };
    else delete all[name];
    keep(all);
    if (left.length !== lines.length) await oc(["gateway", "restart"], { signal, timeout: 120000 });
    log?.(back ? "the MCP server of before is back" : "MCP server taken away", { server: name });
    return { ok: true };
  },
};

/**
 * Executor mcp.remove (OpenClaw), the inverse of mcp.add in a chart's removal: `openclaw mcp unset <name>`, then the lines
 * of .env this chart's server used go away (the Gateway restarts once to forget them), and the adapter's record of it. A
 * server this chart did not register (by hand, or another chart's) is left as it is, and the card says so.
 */
export const remove = {
  id: "mcp.remove",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (!["chart", "server"].includes(k)) p.push(`unknown argument ${k}`);
    if (typeof a?.chart !== "string" || !CHART_ID.test(a.chart)) p.push("chart: a chart id");
    if (typeof a?.server !== "string" || !/^[a-z][a-z0-9-]{0,27}$/.test(a.server)) p.push("server: an MCP server id of the chart");
    return p;
  },
  async probe(a) {
    const name = typeof a?.name === "string" && NAME.test(a.name) ? a.name : null;
    if (!name) return { error: String(a?.error ?? "no MCP server named") };
    const rec = records()[name];
    return { name, present: (await saved(name))?.present ?? null, ours: isOurs(rec, a), owner: rec?.chart ?? null, vars: Array.isArray(rec?.vars) ? rec.vars : [] };
  },
  plan(a, probe) {
    const name = probe?.name ?? a?.name ?? a?.server;
    const h = home();
    const title = say(`Take the MCP server ${name} away`, `Retirer le serveur MCP ${name}`);
    if (probe?.error) return { summary: `Cannot take the MCP server away: ${probe.error}`, title, body: say(probe.error, probe.error), blocked: say(probe.error, probe.error), writes: [], reversible: false, undo: { how: "none" } };
    if (!probe?.ours) return { summary: `The MCP server ${name} is not this chart's: left as it is`, title, already: true,
      body: say(`The MCP server ${name} was not registered by this chart${probe?.owner ? ` (the chart ${probe.owner} did)` : ""}: it stays.`, `Le serveur MCP ${name} n'a pas été enregistré par ce chart${probe?.owner ? ` (le chart ${probe.owner} l'a fait)` : ""} : il reste.`),
      writes: [], reversible: false, undo: { how: "none" } };
    return {
      summary: `Take the MCP server ${name} away from OpenClaw`,
      title,
      body: say(`OpenClaw forgets the server ${name}: its tools leave the agents.${probe.vars.length ? ` The secrets this chart wrote leave ${h.shown}/.env, and the Gateway restarts once.` : ""}`,
        `OpenClaw oublie le serveur ${name} : ses outils quittent les agents.${probe.vars.length ? ` Les secrets écrits par ce chart quittent ${h.shown}/.env, et la passerelle redémarre une fois.` : ""}`),
      command: shown(["mcp", "unset", name]),
      writes: [`OpenClaw's config: mcp.servers.${name}`, ...(probe.vars.length ? [`${h.shown}/.env: ${probe.vars.join(", ")}`] : []), `${h.shown}/${RECORD}`],
      reversible: false,
      ...(probe.present === false && !probe.vars.length ? { already: true } : {}),
      undo: { how: "none", text: say("Installing the chart again connects it again (its secrets are typed again).", "Réinstaller le chart le rebranche (ses secrets sont à retaper).") },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const p = await remove.probe(a);
    if (p.error) return { ok: false, error: p.error };
    if (!p.ours) return { ok: true, kept: true };
    if (p.present) {
      const r = await oc(["mcp", "unset", p.name], { signal, timeout: 30000 });
      if (!r.ok) return { ok: false, error: why(r, "openclaw mcp unset failed") };
    }
    const vars = new Set(p.vars);
    const lines = envLines();
    const left = lines.filter(l => !vars.has(lineVar(l)));
    if (left.length !== lines.length) writeEnv(left);
    const all = records(); delete all[p.name]; keep(all);
    if (left.length !== lines.length) await oc(["gateway", "restart"], { signal, timeout: 120000 });
    log?.("MCP server taken away", { server: p.name });
    return { ok: true, server: p.name };
  },
  async verify(a) { const n = typeof a?.name === "string" ? a.name : a?.server; return { ok: (await saved(n))?.present === false }; },
};
