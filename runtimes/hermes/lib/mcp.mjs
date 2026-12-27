// The verb mcp.set of the adapter hermes (alta-runtime §3): one MCP server of a chart in `mcp_servers` of the profiles
// that use it, from the McpInput the server resolved. Seen on Hermes Agent v1.0.8 (runtimes/hermes/README.md):
//
//   on    hermes [-p <agent>] config set mcp_servers.<name> <json>    with `${VAR}` in place of each secret
//   off   hermes [-p <agent>] config unset mcp_servers.<name>
//
// Which profiles. Each profile has its own servers, so a server goes to the agents the input names (`agents`), and to the
// main agent and every agent Alta made when it names none (a server shared with the space). An agent not made yet gets it when
// it is rendered (`give`, lib/agent.mjs).
//
// Secrets. A value the run carries (`{ secret: "secret1" }`) is never in the JSON, the argv or a log: it goes to the .env of
// Hermes' home and of each of those profiles (mode 600) under ALTA_MCP_<SERVER>_<KEY>. A secret not given again keeps the
// one written before; one never given stops the run. A running gateway takes a server and its secret within a minute: no restart.
//
// What was registered, and for which chart, is kept in ~/.hermes/alta-mcp.json (0600): { <name>: { chart, revision, vars,
// entry, agents?, space?, share? } }. A server of the same name registered by hand or by another chart is never replaced:
// the card says whose it is.

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NAME, inputProblems, isObj, isOurs, ownerFields, refs, secretSlots, secretValue, varName } from "../../lib/mcp.mjs";
import { cfgOf } from "./config.mjs";
import { agentHome, envHas, envOf, hermesHome, hm, pflag, say, setEnv, shown, why } from "./hm.mjs";
import { linkedAgents } from "./link.mjs";

const RECORD = () => join(hermesHome(), "alta-mcp.json");
export function records() {
  try { const x = JSON.parse(readFileSync(RECORD(), "utf8")); return isObj(x) ? x : {}; } catch { return {}; }
}
function keep(all) {
  const tmp = `${RECORD()}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(all, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, RECORD());
}

const made = agent => existsSync(join(agentHome(agent), "config.yaml"));
const has = (agent, name) => Object.hasOwn(cfgOf(agent)?.mcp_servers ?? {}, name);
/** The agents a server goes to, those not made yet left out. */
const targets = x => (Array.isArray(x.agents) ? [...new Set(x.agents)].filter(made) : linkedAgents());

/** What Hermes saves: `${VAR}` for each secret, never its value. */
export function entryOf(a) {
  if (a.stdio) { const env = refs(a.name, a.stdio.env); return { command: a.stdio.command, args: [...a.stdio.args], ...(Object.keys(env).length ? { env } : {}) }; }
  const headers = refs(a.name, a.http.headers);
  return { url: a.http.url, ...(a.http.transport === "sse" ? { transport: "sse" } : {}), ...(Object.keys(headers).length ? { headers } : {}) };
}

// The tools an agent may use of each server, as its chart says (agent.render): <profile>/alta-mcp-tools.json,
// { <server>: [tool] }; null: its chart gives it no permissions, so every tool.
const toolsFile = agent => join(agentHome(agent), "alta-mcp-tools.json");
const toolsOf = agent => { try { return JSON.parse(readFileSync(toolsFile(agent), "utf8")); } catch { return null; } };
/** The entry of one agent: the tools it may use of the server; none of them, the server is off for it. */
const entryFor = (agent, name, rec) => {
  const t = toolsOf(agent);
  if (!isObj(t)) return rec.entry;
  return t[name]?.length ? { ...rec.entry, tools: { include: t[name] } } : { ...rec.entry, enabled: false };
};

/** Gives one agent a registered server: its secrets in the profile's .env, then its entry. */
async function giveOne(agent, name, rec, /** @type {{ signal?: AbortSignal }} */ { signal } = {}) {
  if (agent !== "main" && rec.vars.length) await setEnv(agentHome(agent), await envOf(hermesHome(), rec.vars));
  const r = await hm([...pflag(agent), "config", "set", `mcp_servers.${name}`, JSON.stringify(entryFor(agent, name, rec))], { signal, timeout: 60000 });
  return r.ok ? null : why(r, "hermes config set failed");
}
async function takeOne(agent, name, vars, /** @type {{ signal?: AbortSignal }} */ { signal } = {}) {
  if (has(agent, name)) {
    const r = await hm([...pflag(agent), "config", "unset", `mcp_servers.${name}`], { signal, timeout: 60000 });
    if (!r.ok) return why(r, "hermes config unset failed");
  }
  if (vars.length) await setEnv(agentHome(agent), Object.fromEntries(vars.map(v => [v, null])));
  return null;
}

/** Did Alta register this server? */
export const registered = name => Object.hasOwn(records(), name);
/** The registered servers a rendered agent does not have as its chart says: absent, or with other tools. */
export function behind(agent, tools) {
  const t = toolsOf(agent), changed = n => JSON.stringify(t?.[n] ?? (t ? [] : null)) !== JSON.stringify(tools ? tools[n] ?? [] : null);
  return Object.entries(records()).filter(([name, r]) => NAME.test(name) && isObj(r?.entry) && (Array.isArray(r.agents) ? r.agents.includes(agent) : true) && (!has(agent, name) || changed(name)));
}
/** Gives a rendered agent the servers registered for it, with the tools its chart allows. */
export async function give(agent, tools, ctx) {
  const late = behind(agent, tools);
  writeFileSync(toolsFile(agent), JSON.stringify(tools) + "\n", { mode: 0o600 });
  for (const [name, rec] of late) { const error = await giveOne(agent, name, rec, ctx); if (error) return { ok: false, error }; }
  return { ok: true };
}

const off = i => i?.state === "off";
const nameOf = i => (typeof i?.name === "string" && NAME.test(i.name) ? i.name : null);

export const set = {
  validate: i => (off(i) ? (nameOf(i) ? [] : [String(i?.error ?? "no MCP server named")]) : inputProblems(i)),
  probe(i) {
    const name = nameOf(i);
    if (!name) return { error: String(i?.error ?? "no MCP server named") };
    const rec = records()[name], agents = targets(off(i) ? rec ?? {} : i);
    const here = linkedAgents().filter(a => has(a, name));
    return { here, ours: isOurs(rec, i), owner: rec?.chart ?? null, vars: rec?.vars ?? [],
      same: !off(i) && isObj(rec?.entry) && !inputProblems(i).length && JSON.stringify(rec.entry) === JSON.stringify(entryOf(i)) && agents.every(a => here.includes(a)) };
  },
  plan(i, p) {
    const name = nameOf(i) ?? i?.server, bad = set.validate(i).join("; ");
    const title = off(i) ? say(`Take the MCP server ${name} away`, `Retirer le serveur MCP ${name}`) : say(`Connect the MCP server ${name}`, `Brancher le serveur MCP ${name}`);
    if (bad) return { summary: `Cannot set the MCP server: ${bad}`, title, command: "", writes: [], blocked: say(bad, bad) };
    const taken = !p?.ours && (p?.here?.length || p?.owner);
    if (off(i)) return {
      summary: `Take the MCP server ${name} away from Hermes`, title,
      body: taken || !p?.ours ? say(`The MCP server ${name} was not registered by this chart: it stays.`, `Le serveur MCP ${name} n'a pas été enregistré par ce chart : il reste.`)
        : say(`Hermes forgets the server ${name}: its tools leave the agents.`, `Hermes oublie le serveur ${name} : ses outils quittent les agents.`),
      command: p?.ours ? shown(["config", "unset", `mcp_servers.${name}`]) : "", writes: p?.ours ? ["~/.hermes: mcp_servers of the agents that had it"] : [],
      reversible: false, ...(p?.ours ? {} : { already: true }),
      undo: { how: "none", text: say("Installing the chart again connects it again (its secrets are typed again).", "Réinstaller le chart le rebranche (ses secrets sont à retaper).") },
    };
    const slots = secretSlots(i);
    const where = i.stdio ? say(`Hermes starts it on this machine: ${[i.stdio.command, ...i.stdio.args].join(" ")}`, `Hermes le lance sur cette machine : ${[i.stdio.command, ...i.stdio.args].join(" ")}`)
      : say(`Hermes connects to ${i.http.url}`, `Hermes se branche sur ${i.http.url}`);
    return {
      summary: `Connect the MCP server ${name} to Hermes`, title,
      body: say(`${where.en}. Its tools reach only the agents a chart gives them to.${slots.length ? " The secrets typed here go to Hermes' .env, which only this user can read." : ""}`,
        `${where.fr}. Ses outils arrivent seulement aux agents à qui un chart les donne.${slots.length ? " Les secrets tapés ici vont dans le .env de Hermes, lisible par ce seul utilisateur." : ""}`),
      command: shown(["config", "set", `mcp_servers.${name}`, JSON.stringify(entryOf(i))]),
      writes: ["~/.hermes: mcp_servers of the agents that use it", ...(slots.length ? [`.env: ${slots.map(([, k]) => varName(i.name, k)).join(", ")}`] : []), "~/.hermes/alta-mcp.json"],
      reversible: true,
      undo: { how: "auto", text: say("The server and the secrets written for it are taken away, and the entry before comes back.", "Le serveur et les secrets écrits pour lui sont retirés, et l'entrée d'avant revient.") },
      ...(p?.ours && p.same && !slots.length ? { already: true } : {}),
      ...(taken ? { blocked: say(`Hermes already has an MCP server ${name}, registered ${p.owner ? `by the chart ${p.owner}` : "by hand"}: it has to be taken away first.`, `Hermes a déjà un serveur MCP ${name}, enregistré ${p.owner ? `par le chart ${p.owner}` : "à la main"} : il faut d'abord le retirer.`) } : {}),
    };
  },
  /** @param {any} i @param {import("../../lib/home.mjs").RunCtx} [ctx] */
  async run(i, { signal, log, secrets } = {}) {
    const bad = set.validate(i).join("; ");
    if (bad) return { ok: false, error: bad };
    const name = i.name, p = set.probe(i), all = records(), rec = all[name];
    if (off(i)) {
      if (!p.ours) return { ok: true, kept: true };
      for (const a of linkedAgents()) { const error = await takeOne(a, name, rec.vars ?? [], { signal }); if (error) return { ok: false, error }; }
      delete all[name]; keep(all);
      log?.("MCP server taken away", { server: name });
      return { ok: true, server: name };
    }
    if (!made("main")) return { ok: false, error: "Hermes is not on this machine yet" };
    if (!p.ours && (p.here.length || p.owner)) return { ok: false, error: `Hermes already has an MCP server ${name} this chart did not register` };
    const slots = secretSlots(i), vars = slots.map(([, k]) => varName(name, k));
    const have = await envHas(hermesHome(), vars);
    /** @type {Record<string, string>} */
    const given = {};
    for (const [, k, arg] of slots) {
      const v = varName(name, k), val = secretValue(secrets?.[arg]);
      if (val === undefined) return { ok: false, error: `${k}: one line of text` };
      if (val) { given[v] = val.toString("utf8"); val.fill(0); }
      else if (!have.includes(v)) return { ok: false, error: `${(i.secrets ?? []).find(x => x.arg === arg)?.label?.en ?? k} is needed: type it in the step` };
    }
    if (Object.keys(given).length) await setEnv(hermesHome(), given);
    const now = { ...ownerFields(i), ...(Array.isArray(i.agents) ? { agents: [...new Set(i.agents)] } : {}), vars, entry: entryOf(i) };
    const gone = (rec?.vars ?? []).filter(v => !vars.includes(v)), to = targets(i);
    for (const a of to) { const error = await giveOne(a, name, now, { signal }); if (error) return { ok: false, error }; }
    // An agent the server no longer goes to, a secret it no longer asks for.
    for (const a of p.here.filter(x => !to.includes(x))) { const error = await takeOne(a, name, a === "main" ? [] : rec?.vars ?? [], { signal }); if (error) return { ok: false, error }; }
    if (gone.length) for (const a of new Set(["main", ...to])) await setEnv(agentHome(a), Object.fromEntries(gone.map(v => [v, null])));
    all[name] = now; keep(all);
    log?.("MCP server saved", { server: name });
    return { ok: true, server: name, ...(rec ? { before: rec } : {}) };
  },
  async check(i) { const p = set.probe(i); return { ok: off(i) ? !p.ours : p.same === true }; },
  /** @param {any} i @param {import("../../lib/home.mjs").RunCtx} [ctx] */
  async undo(i, { result, signal, log } = {}) {
    if (!result?.ok || result.server !== i?.name || off(i)) return { ok: false, error: "nothing to undo" };
    const all = records(), rec = all[i.name], before = isObj(result.before?.entry) ? result.before : null;
    const keepVars = before?.vars ?? [];
    for (const a of linkedAgents()) { const error = await takeOne(a, i.name, (rec?.vars ?? []).filter(v => !keepVars.includes(v)), { signal }); if (error) return { ok: false, error }; }
    if (before) { for (const a of targets(before)) { const error = await giveOne(a, i.name, before, { signal }); if (error) return { ok: false, error }; } all[i.name] = before; } else delete all[i.name];
    keep(all);
    log?.(before ? "the MCP server of before is back" : "MCP server taken away", { server: i.name });
    return { ok: true };
  },
};

/** check `mcp { server, url? }`: the server is in the config of the agents it goes to, on, and at that address. */
export function mcpCheck(k, via = "") {
  const name = String(k.server ?? "");
  if (!NAME.test(name)) return { status: "unverifiable", detail: "mcp: not an MCP server name" };
  const rec = records()[name], to = rec ? targets(rec) : ["main"];
  const saved = to.map(a => cfgOf(a)?.mcp_servers?.[name]);
  if (!(rec || saved[0]) || saved.some(s => !s || s.enabled === false)) return { status: "fail", detail: `the MCP server ${name} is not in Hermes' config${via}` };
  const at = saved.map(s => s.url).concat(rec?.entry?.url ?? []).filter(Boolean);
  if (k.url !== undefined && (!at.length || at.some(u => u !== k.url))) return { status: "fail", detail: `the MCP server ${name} is saved at another address${via}` };
  return { status: "pass", detail: `the MCP server ${name} is in Hermes' config${via}` };
}
