// Executor channel.topics on WhatsApp (OpenClaw), the verb `bind { kind: "channel", provider: "whatsapp", args: { topics:
// true, names, agents? } }`: a WhatsApp community of the owner, with one group per agent. A message the owner writes in an
// agent's group goes to that agent; the general group goes to the main agent. WhatsApp has no topics inside a group: a
// community is what holds several under one name.
//
// - Alta makes the groups itself, on the link OpenClaw holds (../plugin/community.mjs), with nobody but the owner in them.
//   Nothing to do on the phone. Each address is kept at once, so a group is never made twice; one the owner deleted is made
//   again. `agents`: the runtime names of the agents that get a group; absent, every agent OpenClaw lists.
// - OpenClaw answers in these groups only, and to the owner only: `groupPolicy: "allowlist"`, `groups` holds them and
//   nothing else (a group listed before by hand goes), `groupAllowFrom` the number linked. Somebody else in one of them, or
//   the owner in any other group, gets nothing (seen on a real OpenClaw 2026.12.19, scripts/ci/live-whatsapp.mjs).
//
//   probe   agents list; channels status (linked, the number); config get channels.whatsapp, bindings; the map; the groups
//           still there (gateway call alta-link.whatsapp.groups { op: "here" })
//   run     the Gateway restarted when the plugin does not see the connection; gateway call alta-link.whatsapp.groups, once per group to make; then one `config set --batch-json`
//   undo    the config as it was: the groups are closed again. They stay in WhatsApp, and in the map (used again)

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { errorLine, oc, ocJson, say, shown, why } from "../lib/oc.mjs";
import { jsonOut } from "../lib/whatsapp.mjs";
import { GROUPS as KEPT, together } from "../lib/whatsapp-reading.mjs";
import { AGENT } from "./agent-chart.mjs";
import { ownNumber } from "./channel-default.mjs";
import lock from "./link.mjs";

const MAIN = "main", GROUP = /^\d+(-\d+)?@g\.us$/, NAME = /^[^\x00-\x1f\x7f]{1,128}$/;
const METHOD = "alta-link.whatsapp.groups";
/** Between two groups made: WhatsApp limits how fast an account makes them. */
const PAUSE_MS = () => Number(process.env.ALTA_WA_GROUP_PAUSE_MS ?? 2000);
/** How long WhatsApp may take to connect after a restart. */
const SEEN_MS = 60000;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const home = () => runtimeHome(manifest);

/** The addresses: { owner, community, groups: { <agent>: <address> } }. */
export function kept() {
  try { const x = JSON.parse(readFileSync(join(home().home, KEPT), "utf8")); return isObj(x) && isObj(x.groups) ? x : null; } catch { return null; }
}
function keep(v) {
  mkdirSync(home().home, { recursive: true });
  const p = join(home().home, KEPT), tmp = `${p}.alta-tmp`;
  writeFileSync(tmp, JSON.stringify(v, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
}

/** One operation of the plugin on the live link: its answer, or { error }. */
async function ask(params, signal) {
  const r = await oc(["gateway", "call", METHOD, "--admin", "--json", "--timeout", "90000", "--params", JSON.stringify(params)], { signal, timeout: 100000 });
  const j = jsonOut(r.out);
  if (r.ok && (params.op === "here" ? Array.isArray(j?.ids) : GROUP.test(String(j?.id)))) return j;
  return { error: r.aborted ? "cancelled" : String(j?.error?.message ?? errorLine(r.err) ?? "no answer").slice(0, 200) };
}

/** The plugin answers, but sees no WhatsApp connection. */
const unseen = async signal => /WhatsApp is not connected/.test((await ask({ op: "here", ids: [] }, signal)).error ?? "");

/** A config value; null when it is not set, undefined when OpenClaw did not answer. */
async function read(path, signal) {
  const r = await ocJson(["config", "get", path, "--json"], { signal, timeout: 20000 });
  if (isObj(r.json) && r.json.ok === false) return null;
  if (r.ok) return r.json;
  return r.code === 1 && !r.out.trim() ? null : undefined;
}

async function agentsOf(a, signal) {
  const r = await ocJson(["agents", "list", "--json"], { signal, timeout: 20000 });
  const list = Array.isArray(r.json) ? r.json : r.json?.agents;
  if (!r.ok || !Array.isArray(list)) return null;
  return list.filter(x => typeof x?.id === "string" && x.id !== MAIN && AGENT.test(x.id))
    .map(x => ({ agent: x.id, name: [a.names?.[x.id], x.identityName, x.name].find(n => typeof n === "string" && NAME.test(n.trim()))?.trim() ?? x.id }));
}
const chosen = (a, agents) => (a.agents === undefined ? agents : agents.filter(x => a.agents.split(",").includes(x.agent)));

const isOurs = (b, ids) => b?.match?.channel === "whatsapp" && b.match.peer?.kind === "group" && ids.includes(b.match.peer.id);
const route = (agent, id) => ({ agentId: agent, match: { channel: "whatsapp", peer: { kind: "group", id } } });
/** What OpenClaw's config says when these groups, and no other, are open to the owner alone. */
const wanted = (groups, owner) => ({ groupPolicy: "allowlist", groupAllowFrom: [`+${owner.replace(/^\+/, "")}`], groups: Object.fromEntries(Object.values(groups).map(id => [id, { requireMention: false }])) });
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const open = (cfg, bindings, groups, owner) => {
  const w = wanted(groups, owner);
  return isObj(cfg) && cfg.groupPolicy === "allowlist" && same(cfg.groupAllowFrom, w.groupAllowFrom) && same(Object.keys(cfg.groups ?? {}).sort(), Object.keys(w.groups).sort())
    && Object.keys(w.groups).every(id => cfg.groups[id]?.requireMention === false)
    && Object.entries(groups).every(([agent, id]) => (Array.isArray(bindings) ? bindings : []).find(b => isOurs(b, [id]))?.agentId === agent);
};

/** Where things are now: read only. `stop`: why nothing can be done, in both languages. */
async function look(a, signal) {
  const owner = await ownNumber(signal);
  if (!owner) return { stop: say("No phone is linked to WhatsApp yet: show the QR code and scan it first.", "Aucun téléphone n'est encore relié à WhatsApp : afficher le QR code et le scanner d'abord.") };
  const [agents, cfg, bindings] = await Promise.all([agentsOf(a, signal), read("channels.whatsapp", signal), read("bindings", signal)]);
  if (!agents || cfg === undefined || bindings === undefined) return { stop: say("OpenClaw did not answer: start it, then try again.", "OpenClaw n'a pas répondu : le démarrer, puis réessayer.") };
  // Another number linked since: its groups are not this one's.
  const k = kept(), mine = k?.owner === owner && GROUP.test(String(k.community)) ? k : null;
  const groups = Object.fromEntries(Object.entries(mine?.groups ?? {}).filter(([agent, id]) => GROUP.test(String(id)) && (agent === MAIN || agents.some(x => x.agent === agent))));
  let community = mine?.community;
  if (community) {
    const still = await ask({ op: "here", ids: [community, ...Object.values(groups)] }, signal);
    // Unread is not gone: a group is never made again on a doubt.
    if (still.error) return { stop: say("WhatsApp does not answer now: try again in a moment.", "WhatsApp ne répond pas pour l'instant : réessayer dans un moment.") };
    if (!still.ids.includes(community)) community = undefined;
    for (const [agent, id] of Object.entries(groups)) if (!community || !still.ids.includes(id)) delete groups[agent];
  }
  return { owner, agents, cfg, bindings: Array.isArray(bindings) ? bindings : [], community, groups };
}

export default {
  id: "channel.topics",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["channel", "topics", "names", "agents"].includes(k)).map(k => `unknown argument ${k}`);
    if (a?.names !== undefined && (!isObj(a.names) || Object.values(a.names).some(n => typeof n !== "string" || !NAME.test(n)))) p.push("names: the name of each agent, by its runtime name");
    if (a?.agents !== undefined && (typeof a.agents !== "string" || !a.agents.split(",").every(x => AGENT.test(x)))) p.push("agents: the runtime names of agents, separated by commas");
    return p;
  },
  /** Which agents have their group, never an address nor the number. */
  async probe(a) {
    const s = await look(a);
    if (s.stop) return { stop: s.stop };
    const asked = [MAIN, ...chosen(a, s.agents).map(x => x.agent)];
    return { agents: s.agents, made: Object.keys(s.groups), begun: !!s.community, done: asked.every(x => s.groups[x]) && open(s.cfg, s.bindings, s.groups, s.owner) };
  },
  plan(a, probe) {
    const agents = probe?.agents ?? [], made = new Set(probe?.made ?? []), todo = chosen(a, agents).filter(x => !made.has(x.agent)).length + (made.has(MAIN) ? 0 : 1);
    return {
      summary: `One WhatsApp group per agent (${todo} to make)`,
      title: say("One group per agent", "Un groupe par agent"),
      lead: say("Alta makes a WhatsApp community: a general group for the main agent, and a group for each agent chosen. Nothing to do on the phone.",
        "Alta crée une communauté WhatsApp : un groupe général pour l'agent principal, et un groupe pour chaque agent choisi. Rien à faire sur le téléphone."),
      body: say("The groups are made with the linked number, and the owner is their only member. A message written there goes to the group's agent, with no @mention. The other groups of the phone stay closed to the agents, and somebody else in one of these groups gets no answer.",
        "Les groupes sont créés avec le numéro relié, et le propriétaire en est le seul membre. Un message écrit là va à l'agent du groupe, sans @mention. Les autres groupes du téléphone restent fermés aux agents, et une autre personne présente dans un de ces groupes ne reçoit aucune réponse."),
      items: [{ id: MAIN, name: say("General", "Général"), what: say("the main agent", "l'agent principal"), ...(made.has(MAIN) ? { done: true } : {}) },
        ...agents.map(x => ({ id: x.agent, name: x.name, what: say("its own group", "son propre groupe"), ...(made.has(x.agent) ? { done: true } : {}) }))],
      command: [...(todo ? [`openclaw gateway call ${METHOD} --admin   (× ${todo + (probe?.begun ? 0 : 1)}: the community, then its groups)`] : []), shown(["config", "set", "--batch-json", "<channels.whatsapp: these groups, open to the owner alone; bindings: each group and its agent>"])].join("\n"),
      writes: [...(todo ? [say(`WhatsApp: ${todo} groups in the community “Alta”`, `WhatsApp : ${todo} groupes dans la communauté « Alta »`)] : []), "OpenClaw's config: channels.whatsapp, bindings", `${home().shown}/${KEPT}`],
      reversible: true,
      undo: { how: "auto", text: say("The agents stop answering in these groups. The groups stay in WhatsApp.", "Les agents ne répondent plus dans ces groupes. Les groupes restent dans WhatsApp.") },
      ...(probe?.done ? { already: true } : {}),
      ...(probe?.stop ? { blocked: probe.stop } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    // The plugin makes the groups, and holds what an agent writes anywhere else.
    const held = await lock.run({}, { signal, log });
    if (!held.ok) return held;
    // The plugin put in while the Gateway ran does not see WhatsApp's connection (../lib/whatsapp-reading.mjs).
    if (await unseen(signal) && await ownNumber(signal)) {
      const seen = await together({ signal, log });
      if (!seen.ok) return seen;
      for (const until = Date.now() + SEEN_MS; Date.now() < until && !signal?.aborted && await unseen(signal);) await sleep(1000, undefined, { signal }).catch(() => {});
    }
    const s = await look(a, signal);
    if (s.stop) return { ok: false, error: s.stop.en, fix: s.stop };
    const { owner, groups } = s;
    let { community } = s, made = 0;
    const keepNow = () => keep({ owner, community, groups });
    const refused = error => (error === "cancelled" ? { ok: false, error } : { ok: false, error: `WhatsApp did not make the group (${error})`, fix: say(`WhatsApp did not make the group: ${error}. What is made is kept; try again in a few minutes.`, `WhatsApp n'a pas créé le groupe : ${error}. Ce qui est créé est gardé ; réessayer dans quelques minutes.`) });
    if (!community) {
      const c = await ask({ op: "community", name: "Alta", about: "" }, signal);
      if (c.error) return refused(c.error);
      community = c.id;
      if (c.general) groups[MAIN] = c.general;
      keepNow();
      log?.("community made");
    }
    for (const x of [{ agent: MAIN, name: "Alta" }, ...chosen(a, s.agents)]) {
      if (groups[x.agent]) continue;
      if (made++) await sleep(PAUSE_MS(), undefined, { signal }).catch(() => {});
      const g = await ask({ op: "group", name: x.name, parent: community }, signal);
      if (g.error) return refused(g.error);
      groups[x.agent] = g.id;
      keepNow(); // kept at once: never made twice
      log?.("group made", { agent: x.agent });
    }
    const before = { whatsapp: Object.fromEntries(["groupPolicy", "groupAllowFrom", "groups"].map(k => [k, s.cfg?.[k] ?? null])), bindings: s.bindings };
    if (!open(s.cfg, s.bindings, groups, owner)) {
      const ids = Object.values(groups);
      const ops = [...Object.entries(wanted(groups, owner)).map(([k, value]) => ({ path: `channels.whatsapp.${k}`, value })),
        { path: "bindings", value: [...Object.entries(groups).map(([agent, id]) => route(agent, id)), ...s.bindings.filter(b => !isOurs(b, ids))] }];
      const r = await oc(["config", "set", "--batch-json", JSON.stringify(ops)], { signal, timeout: 60000 });
      // A Gateway that reloads may answer late: what counts is what its config now says.
      if (!open(await read("channels.whatsapp", signal), await read("bindings", signal), groups, owner)) return { ok: false, error: r.ok ? "OpenClaw did not keep the groups" : why(r, "the groups were not routed") };
    }
    log?.("groups routed", { groups: Object.keys(groups).length });
    return { ok: true, made, topics: Object.keys(groups).length, before };
  },
  async verify(a) {
    const p = await this.probe(a);
    return { ok: p.done === true };
  },
  /**
   * @param {any} _a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(_a, { result, signal } = {}) {
    const b = result?.before;
    if (!result?.ok || !isObj(b?.whatsapp) || !Array.isArray(b.bindings)) return { ok: false, error: "nothing to undo" };
    // Only the routes of these groups go back: those another channel got since stay.
    const w = b.whatsapp, got = await read("bindings", signal), now = Array.isArray(got) ? got : [], ids = Object.values(kept()?.groups ?? {});
    if (got === undefined) return { ok: false, error: "openclaw config get did not answer" };
    const ops = [{ path: "channels.whatsapp.groupPolicy", value: w.groupPolicy ?? "disabled" }, { path: "channels.whatsapp.groupAllowFrom", value: w.groupAllowFrom ?? [] }, { path: "channels.whatsapp.groups", value: w.groups ?? {} },
      { path: "bindings", value: [...b.bindings.filter(x => isOurs(x, ids)), ...now.filter(x => !isOurs(x, ids))] }];
    const r = await oc(["config", "set", "--batch-json", JSON.stringify(ops)], { signal, timeout: 60000 });
    return r.ok ? { ok: true } : { ok: false, error: why(r, "the groups were not closed") };
  },
};
