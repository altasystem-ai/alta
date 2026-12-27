// Executor channel.topics (OpenClaw), the verb `bind { kind: "channel", provider: "telegram", args: { topics: true,
// names, owner?, kept? } }`: the owner's own Telegram group, one forum topic per agent, on the bot already connected. A message
// written in an agent's topic goes to that agent; the group's General topic goes to the main agent. Read in OpenClaw's
// docs (2026.12.19, docs/channels/telegram/groups.md "Forum topics": General is the topic "1") and seen on a real one.
//
// - What a person does in Telegram (create the group, add the bot, Topics on, the right "Manage topics") is the card's
//   `todo` (core/runs/card.ts), each ticked from what Telegram and OpenClaw say now. Planning is read only: the page plans
//   again to see the next step. The card is `blocked` until everything is ticked, so a run never waits for a person.
// - The group: the one kept in the adapter's map (exec/channel-group.mjs, under "*"), else one OpenClaw's config already
//   allows that is no space's group, else the newest one OpenClaw met with the owner in it (lib/telegram.mjs ownerGroup).
// - A topic is made once: its id is kept at once, and an agent that already has a topic of this group in OpenClaw's config
//   keeps it, whoever made it. So the run may go again for an agent added later; it makes only the topics missing.
//
// - Every agent OpenClaw lists gets a topic, except main, and except one that already has its place in a space's group.
//   `names`: the name of an agent Alta knows; else the one OpenClaw gives it. `kept`: only when the group is known already
//   (an agent just added): else nothing to do.
//
//   probe   agents list; config get channels.telegram.groups; getMe, getChat, getChatMember; openclaw logs --json (no group known)
//   run     createForumTopic per agent with none; one `config set --batch-json`: channels.telegram.groups.<chat>
//           .requireMention false, .allowFrom [<owner>], .topics.<topic>.agentId <agent>, .topics.1.agentId main
//   undo    the group's key as it was; the topics made stay in Telegram, and in the map (used again by the next run)

import { ocJson, oc, say, setting, shown, why } from "../lib/oc.mjs";
import { tg } from "../../lib/telegram.mjs";
import { botTokenKept, groupTodo, missing, ownerGroup, tgWaiting } from "../lib/telegram.mjs";
import { AGENT } from "./agent-chart.mjs";
import { GROUPS, USER, groupMap, keepMap } from "./channel-group.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";

/** The owner's own group in the adapter's map: no runtime name can be "*". */
export const OWN = "*";
/** Telegram's General topic, as OpenClaw names it, and the agent it goes to. */
const GENERAL = "1", MAIN = "main";
const TOPIC = /^[1-9][0-9]{0,9}$/, NAME = /^[^\x00-\x1f\x7f]{1,128}$/;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const key = chat => `channels.telegram.groups.${chat}`;
const mine = () => { const e = groupMap()[OWN]; return isObj(e) ? e : null; };
const keep = entry => keepMap({ ...groupMap(), [OWN]: entry });

/** OpenClaw's own list of groups ({} when it has none), or null when it did not answer. */
async function groupsIn(signal) {
  const r = await setting("channels.telegram.groups", signal);
  return r && (r.set ? (isObj(r.value) ? r.value : null) : {});
}

/** The agents that get a topic, with their names, or null when OpenClaw did not answer. */
async function agentsOf(a, signal) {
  const r = await ocJson(["agents", "list", "--json"], { signal, timeout: 20000 });
  const list = Array.isArray(r.json) ? r.json : r.json?.agents;
  if (!r.ok || !Array.isArray(list)) return null;
  const placed = new Set(Object.entries(groupMap()).filter(([g, e]) => g !== OWN && isObj(e)).flatMap(([, e]) => [e.agent, ...Object.keys(isObj(e.topics) ? e.topics : {})]));
  return list.filter(x => typeof x?.id === "string" && x.id !== MAIN && AGENT.test(x.id) && !placed.has(x.id))
    .map(x => ({ agent: x.id, name: [a.names?.[x.id], x.identityName, x.name].find(n => typeof n === "string" && NAME.test(n.trim()))?.trim() ?? x.id }));
}

/** The topic of each agent in this group: OpenClaw's config first, then the map (a topic made whose route was not written). */
function topicsOf(cfg, chat) {
  const out = {};
  const kept = mine();
  if (kept?.chat === chat && isObj(kept.topics)) for (const [a, t] of Object.entries(kept.topics)) if (TOPIC.test(String(t))) out[a] = String(t);
  for (const [t, v] of Object.entries(isObj(cfg?.topics) ? cfg.topics : {})) if (typeof v?.agentId === "string" && TOPIC.test(t) && t !== GENERAL) out[v.agentId] = t;
  return out;
}
const routed = (cfg, topics, owner, agents) => cfg?.requireMention === false && Array.isArray(cfg.allowFrom) && cfg.allowFrom.map(String).includes(owner)
  && cfg.topics?.[GENERAL]?.agentId === MAIN && agents.every(x => topics[x.agent] && cfg.topics?.[topics[x.agent]]?.agentId === x.agent);

/** Where things are now, for the card and for the run: read only. `stop`: why nothing can be done, in both languages. */
async function look(a, token, signal) {
  if (!token) return { stop: say("Alta does not keep the bot's token: connect the bot again with its token.", "Alta ne garde pas le jeton du bot : connecter à nouveau le bot avec son jeton.") };
  if (!a.owner) return { stop: say("Nobody is paired on the bot yet: write to the bot in Telegram, then enter the code it answers.", "Personne n'est encore appairé sur le bot : lui écrire dans Telegram, puis saisir le code qu'il répond.") };
  const me = await tg(token, "getMe", {}, { signal });
  if (!me.ok) return { stop: me.code === 401
    ? say("Telegram refuses the bot's token: connect the bot again with a new token from BotFather.", "Telegram refuse le jeton du bot : connecter à nouveau le bot avec un nouveau jeton de BotFather.")
    : say(`Telegram did not answer (${me.error}).`, `Telegram n'a pas répondu (${me.error}).`) };
  const [cfg, agents] = await Promise.all([groupsIn(signal), agentsOf(a, signal)]);
  if (!cfg || !agents) return { stop: say("OpenClaw did not answer: start it, then try again.", "OpenClaw n'a pas répondu : le démarrer, puis réessayer.") };
  const others = new Set(Object.entries(groupMap()).filter(([g, e]) => g !== OWN && isObj(e)).map(([, e]) => String(e.chat)));
  const known = [...new Set([mine()?.chat, ...Object.keys(cfg)].filter(c => typeof c === "string" && /^-[1-9][0-9]{4,20}$/.test(c) && !others.has(c)))];
  const found = await ownerGroup({ token, me: me.result, owner: a.owner, known, skip: others, signal });
  if (found.silent) return { stop: say("Telegram did not answer: try again in a moment.", "Telegram n'a pas répondu : réessayer dans un instant.") };
  if (!found.ok) return { stop: say("OpenClaw did not answer: start it, then try again.", "OpenClaw n'a pas répondu : le démarrer, puis réessayer.") };
  const g = found.group, conf = g ? cfg[g.chat] : undefined;
  return { agents, group: g, cfg: conf, topics: g ? topicsOf(conf, g.chat) : {}, todo: groupTodo(g, me.result, { topics: true }) };
}

async function withToken(fn) {
  const token = await botTokenKept();
  try { return await fn(token); } finally { token?.fill(0); }
}

export default {
  id: "channel.topics",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["channel", "topics", "names", "owner", "kept"].includes(k)).map(k => `unknown argument ${k}`);
    if (a?.channel !== "telegram") p.push("channel: telegram (the only one with topics here)");
    if (a?.names !== undefined && (!isObj(a.names) || Object.values(a.names).some(n => typeof n !== "string" || !NAME.test(n)))) p.push("names: the name of each agent, by its runtime name");
    if (a?.owner !== undefined && (typeof a.owner !== "string" || !USER.test(a.owner))) p.push("owner: a Telegram user's id");
    return p;
  },
  async probe(a) {
    return withToken(async token => {
      const s = await look(a, token);
      if (s.stop) return { stop: s.stop };
      return { chat: s.group?.chat ?? null, title: s.group?.title ?? "", todo: s.todo, agents: s.agents, topics: s.topics, done: !!s.group && routed(s.cfg, s.topics, a.owner, s.agents) };
    });
  },
  plan(a, probe) {
    const left = probe?.todo ? missing(probe.todo) : null;
    const agents = probe?.agents ?? [];
    const made = agents.filter(x => !probe?.topics?.[x.agent]);
    const chat = probe?.chat ?? "<chat>";
    const all = !left && !made.length && !!probe?.done;
    return {
      summary: `One Telegram topic per agent (${agents.length})`,
      title: say("One topic per agent", "Un sujet par agent"),
      lead: say("A message in an agent's topic goes to that agent; General goes to the main agent.", "Un message dans le sujet d'un agent va à cet agent ; General va à l'agent principal."),
      body: say("The bot makes a topic in the group for each agent that has none, and each topic goes to its agent. General goes to the main agent. No @mention is needed. An agent added later gets its topic by itself.",
        "Le bot crée un sujet dans le groupe pour chaque agent qui n'en a pas, et chaque sujet va à son agent. General va à l'agent principal. Aucune @mention n'est nécessaire. Un agent ajouté plus tard reçoit son sujet tout seul."),
      items: [{ name: "General", what: say("the main agent", "l'agent principal"), ...(all ? { done: true } : {}) },
        ...agents.map(x => ({ name: x.name, what: say("its own topic", "son propre sujet"), ...(probe?.topics?.[x.agent] ? { done: true } : {}) }))],
      ...(probe?.todo ? { todo: probe.todo } : {}),
      command: [...(made.length ? [`(Telegram Bot API) createForumTopic × ${made.length}`] : []), shown(["config", "set", "--batch-json", `<${key(chat)}: the topics and their agents>`])].join("\n"),
      writes: [`OpenClaw's config: ${key(chat)}`, ...(made.length ? [`Telegram: ${made.length} topics in the group`] : []), `${runtimeHome(manifest).shown}/${GROUPS}`],
      reversible: true,
      undo: { how: "auto", text: say("The group leaves OpenClaw's list, as before. The topics stay in Telegram.", "Le groupe quitte la liste d'OpenClaw, comme avant. Les sujets restent dans Telegram.") },
      ...(all ? { already: true } : {}),
      ...(probe?.stop || left ? { blocked: probe.stop ?? left } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    if (a.kept && !mine()) return { ok: true, none: true };
    return withToken(async token => {
      const s = await look(a, token, signal);
      const stop = s.stop ?? missing(s.todo);
      if (stop) return { ok: false, error: stop.en, fix: stop };
      const { chat, title } = s.group;
      const topics = { ...s.topics };
      const entry = () => ({ chat, ...(title ? { title } : {}), senders: [a.owner], topics });
      keep(entry());
      let made = 0;
      for (const x of s.agents) {
        if (topics[x.agent]) continue;
        const t = await tgWaiting(token, "createForumTopic", { chat_id: chat, name: x.name }, { signal });
        const id = String(t.result?.message_thread_id ?? "");
        if (!t.ok || !TOPIC.test(id)) return { ok: false, error: `Telegram did not make the topic “${x.name}” (${t.error ?? "no topic id"})`, fix: say(`Telegram did not make the topic “${x.name}”: ${t.error ?? "no topic id"}.`, `Telegram n'a pas créé le sujet « ${x.name} » : ${t.error ?? "aucun numéro de sujet"}.`) };
        topics[x.agent] = id;
        keep(entry()); // kept at once: never made twice
        made++;
        log?.("topic made", { agent: x.agent });
      }
      const allow = [...new Set([...(Array.isArray(s.cfg?.allowFrom) ? s.cfg.allowFrom.map(String) : []), a.owner])];
      const ops = [{ path: `${key(chat)}.requireMention`, value: false }, { path: `${key(chat)}.allowFrom`, value: allow }, { path: `${key(chat)}.topics.${GENERAL}.agentId`, value: MAIN },
        ...s.agents.map(x => ({ path: `${key(chat)}.topics.${topics[x.agent]}.agentId`, value: x.agent }))];
      if (!routed(s.cfg, topics, a.owner, s.agents)) {
        const r = await oc(["config", "set", "--batch-json", JSON.stringify(ops)], { signal, timeout: 60000 });
        // A Gateway that reloads may answer late: what counts is what its config now says.
        if (!r.ok && !routed((await groupsIn(signal))?.[chat], topics, a.owner, s.agents)) return { ok: false, error: why(r, "the topics were not routed") };
      }
      log?.("topics routed", { topics: s.agents.length });
      return { ok: true, chat, made, topics: s.agents.length, before: s.cfg ?? null };
    });
  },
  async verify(a) {
    const chat = mine()?.chat, [cfg, agents] = chat ? await Promise.all([groupsIn(), agentsOf(a)]) : [];
    return { ok: !!cfg?.[chat] && !!agents && routed(cfg[chat], topicsOf(cfg[chat], chat), a.owner, agents) };
  },
  /**
   * @param {any} _a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(_a, { result, signal } = {}) {
    if (!result?.ok || !/^-[1-9][0-9]{4,20}$/.test(String(result.chat))) return { ok: false, error: "nothing to undo" };
    const r = await oc(result.before ? ["config", "set", key(result.chat), JSON.stringify(result.before), "--strict-json"] : ["config", "unset", key(result.chat)], { signal, timeout: 30000 });
    return r.ok ? { ok: true } : { ok: false, error: why(r, "the group before was not put back") };
  },
};
