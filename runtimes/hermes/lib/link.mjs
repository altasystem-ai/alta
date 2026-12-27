// Alta's plugin in Hermes, `alta-link` (../plugin; docs/standards/alta-runtime-0.1.md §3.7, §3.8), seen on Hermes Agent
// v1.0.8 (runtimes/hermes/README.md). Hermes loads plugins per profile, so each agent has its own copy in
// <profile>/plugins/alta-link/, turned on in that profile's config; they all write to one folder, ~/.hermes/alta/.
//
//   events { after? }        the facts the plugins wrote down since `after`, or "unknown" when none ever ran here
//   limits.set { limits }    the owner's caps, for the plugins to hold between agents
//   skill.learned            the skills an agent wrote itself: <profile>/skills/.usage.json names who made each one
//   linkOf(agent)            is the plugin of that agent loaded in the gateway, in the version this adapter ships?
//   link(agent)              puts it there: the folder is copied, then `hermes -p <agent> plugins enable alta-link`,
//                            which a running gateway loads at once: no restart
//   setPeers(agent, agents)  <profile>/alta-peers.json, the agents its tool `agent_send` may write to

import { existsSync, readdirSync } from "node:fs";
import { cp, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { alive, factsSince, json, PLUGIN, read, writeLimits } from "../../lib/link.mjs";
import { agentHome, hermesHome, hm, pflag, say, why } from "./hm.mjs";

const SOURCE = join(dirname(fileURLToPath(import.meta.url)), "..", "plugin");
const NAME = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const LOAD_MS = 20000;

const folder = () => join(hermesHome(), "alta");
const versionIn = dir => /^version:\s*"?([^"\n]+)"?\s*$/m.exec(read(join(dir, "plugin.yaml")) ?? "")?.[1] ?? null;
export const shipped = () => versionIn(SOURCE);
const place = agent => join(agentHome(agent), "plugins", PLUGIN);
const linkFile = agent => join(folder(), "link", `${agent}.json`);

export const events = i => (existsSync(join(folder(), "link")) ? factsSince(folder(), i) : "unknown");
export const setLimits = i => writeLimits(folder(), i);

/** The profiles of Hermes, by agent id: `main`, then the others. */
const profiles = () => {
  let named = [];
  try { named = readdirSync(join(hermesHome(), "profiles")).filter(n => NAME.test(n)).sort(); } catch { /* no other profile */ }
  return ["main", ...named].filter(a => existsSync(join(agentHome(a), "config.yaml")));
};
/** The agents that carry the plugin: Hermes' default profile, and the ones Alta made. */
export const linkedAgents = () => profiles().filter(a => a === "main" || existsSync(join(agentHome(a), "alta-files.json")));

/**
 * "linked"; "absent" (not in the profile); "old" (another version than the one shipped); "stopped" (there, but no
 * running gateway has it loaded); "none" (no such profile).
 * @returns {string}
 */
export function linkOf(agent) {
  if (!existsSync(join(agentHome(agent), "config.yaml"))) return "none";
  const there = versionIn(place(agent));
  if (!there) return "absent";
  if (there !== shipped()) return "old";
  const l = json(read(linkFile(agent)));
  const gateway = json(read(join(hermesHome(), "gateway_state.json")));
  return l?.version === there && Number.isInteger(l.pid) && l.pid === gateway?.pid && alive(l.pid) ? "linked" : "stopped";
}

/** The link of the whole runtime: the first of its agents' that is not "linked", what a repair can mend first. */
export function linkState() {
  const states = linkedAgents().map(linkOf);
  return !states.length ? "none" : ["absent", "old", "stopped"].find(s => states.includes(s)) ?? "linked";
}

/**
 * Puts the plugin in an agent's profile, or loads it again. Hermes loads a plugin when it is turned on: one that is on
 * already is turned off first.
 * @param {string} agent @param {import("../../lib/home.mjs").RunCtx} [ctx]
 */
export async function link(agent, { signal, log } = {}) {
  const to = place(agent), state = linkOf(agent);
  if (state === "absent" || state === "old") {
    const tmp = `${to}.${process.pid}.tmp`;
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    await rm(tmp, { recursive: true, force: true });
    await cp(SOURCE, tmp, { recursive: true, filter: src => !src.includes("__pycache__") });
    await rm(to, { recursive: true, force: true });   // the engine's own files, never the owner's
    await rename(tmp, to);
  }
  if ((read(join(agentHome(agent), "config.yaml")) ?? "").includes(PLUGIN)) await hm([...pflag(agent), "plugins", "disable", PLUGIN], { signal, timeout: 60000 });
  const r = await hm([...pflag(agent), "plugins", "enable", PLUGIN], { signal, timeout: 60000 });
  if (!r.ok) return { ok: false, error: why(r, "Hermes did not turn Alta's plugin on") };
  log?.(`Alta's plugin is on for ${agent}`);
  return { ok: true };
}

/** The agents `agent` may write to, itself aside; none when its input names no instance. */
export const peersOf = (agent, agents) => [...new Set((agents ?? []).filter(a => typeof a === "string" && NAME.test(a) && a !== agent))].sort();
const peersFile = agent => join(agentHome(agent), "alta-peers.json");
export const peersDiffer = (agent, agents) => JSON.stringify(json(read(peersFile(agent)))?.agents ?? []) !== JSON.stringify(peersOf(agent, agents));
/** Answers whether the plugin must be loaded again: it gives its tool only to an agent that has someone to write to. */
export async function setPeers(agent, agents) {
  const before = json(read(peersFile(agent)))?.agents ?? [], now = peersOf(agent, agents);
  await writeFile(peersFile(agent), JSON.stringify({ agents: now }) + "\n", { mode: 0o600 });
  return !before.length !== !now.length;
}

// ---------------------------------------------------------------- repair runtime.link

export const repair = {
  probe: () => ({ state: linkState() }),
  plan(probe) {
    const already = probe?.state === "linked";
    return {
      summary: "Link Alta to Hermes",
      title: say("Link Alta to Hermes", "Relier Alta à Hermes"),
      body: say(
        "A small plugin of Alta goes in Hermes. It tells Alta when a turn fails, when a command waits for an approval, when an automation ends and when an agent learns a skill or gives another one work; it lets the agents of a chart write to each other, and holds the daily cap of messages between them. It never writes down the words of a conversation and sends nothing out of this machine.",
        "Un petit plugin d'Alta s'installe dans Hermes. Il dit à Alta quand un tour échoue, quand une commande attend une autorisation, quand une automatisation se termine et quand un agent apprend une compétence ou confie un travail à un autre ; il permet aux agents d'un chart de s'écrire, et applique le plafond quotidien de messages entre eux. Il ne note jamais les mots d'une conversation et n'envoie rien hors de cette machine."),
      command: `hermes plugins enable ${PLUGIN}`,
      writes: already ? [] : [say(`Hermes' plugin ${PLUGIN}`, `le plugin ${PLUGIN} de Hermes`)],
      ...(already ? { already: true } : {}),
      undo: { how: "command", command: `hermes plugins disable ${PLUGIN}`, text: say("Hermes turns the plugin off.", "Hermes éteint le plugin.") },
    };
  },
  /** @param {import("../../lib/home.mjs").RunCtx} [ctx] */
  async run(ctx = {}) {
    const agents = linkedAgents().filter(a => linkOf(a) !== "linked");
    if (!agents.length) { ctx.log?.("nothing to do"); return { ok: true, changed: false }; }
    for (const a of agents) { const r = await link(a, ctx); if (!r.ok) return r; }
    for (const until = Date.now() + LOAD_MS; Date.now() < until && !ctx.signal?.aborted;) {
      if (linkState() === "linked") return { ok: true, changed: true };
      await new Promise(res => setTimeout(res, 250));
    }
    return { ok: false, error: "the plugin is installed, but Hermes' gateway did not load it" };
  },
};

/** The check `runtime { state: "linked" }`. */
export function linkCheck(via = "") {
  const s = linkState();
  return s === "linked" ? { status: "pass", detail: `Hermes tells Alta what happens${via}` }
    : s === "none" || s === "stopped" ? { status: "unverifiable", detail: `${s === "none" ? "Hermes is not set up yet" : "no running gateway has Alta's plugin loaded"}${via}` }
    : s === "old" ? { status: "fail", reason: "outdated", detail: `Alta's plugin in Hermes is not the current one${via}` }
    : { status: "fail", detail: `Alta's plugin is not in Hermes${via}` };
}

// ---------------------------------------------------------------- skill.learned

/** Where a skill is in a profile: skills/<name>/ or skills/<category>/<name>/; null when absent. */
export function skillAt(agent, name) {
  const root = join(agentHome(agent), "skills");
  if (existsSync(join(root, name, "SKILL.md"))) return join(root, name);
  try { for (const c of readdirSync(root)) if (existsSync(join(root, c, name, "SKILL.md"))) return join(root, c, name); } catch { /* no skills folder: not found */ }
  return null;
}

/** `skill.learned`: one skill as it is now, or every skill an agent wrote itself (`created_by`). Files only. */
export function learned(i) {
  if (i?.skill !== undefined) {
    const dir = NAME.test(String(i.agent)) && NAME.test(String(i.skill)) ? skillAt(i.agent, i.skill) : null;
    return { skills: dir ? [{ agent: i.agent, skill: i.skill, dir }] : [] };
  }
  const skills = [];
  for (const agent of profiles()) {
    const usage = json(read(join(agentHome(agent), "skills", ".usage.json"))) ?? {};
    for (const [skill, u] of Object.entries(usage)) {
      const dir = (u?.created_by === "agent" || u?.created_by === "learn") && u.state !== "archived" && NAME.test(skill) ? skillAt(agent, skill) : null;
      if (dir) skills.push({ agent, skill, dir });
    }
  }
  return { skills };
}
