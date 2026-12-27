// Executor channel.group (OpenClaw), the verb `bind { kind: "channel", provider: "telegram", args: { group, agent, chat?,
// topic?, name? } }`: a space's channel group (alta-spaces-0.1 §3 `talk`) on the Telegram bot already connected
// (channel.connect), with a forum topic of its own for an agent, or the whole group for one agent. Read in OpenClaw's
// docs (2026.12.11; docs/channels/telegram/*.md, docs/channels/channel-routing.md) and Telegram's Bot API:
//
// - One bot serves any number of groups: each allowed group is a key `channels.telegram.groups.<chat id>` (a negative
//   id). OpenClaw has no named group: the runtime name of the group (`<space>--<talk id>`, `group`) is the adapter's
//   own, kept in its map <home>/alta-groups.json (0600):
//     { <group>: { chat, title?, senders: [<user id>], agent?: <whole-group agent>, topics?: { <agent>: <topic id> } } }
// - A bot cannot create a group (the Bot API has no such method): the owner creates it and adds the bot. With no chat id
//   given or kept, the run finds the group in OpenClaw's own log (lib/telegram.mjs ownerGroup): the newest one with the
//   bot and its paired owner in it. It waits for it, at most `wait`, holding nothing. No number to copy, nothing to send.
// - The owner paired on the bot (`owner`, given by the server) may write in the group: the group's own `allowFrom` (a
//   group's sender auth never comes from DM pairing, docs/channels/telegram/access-control.md). Others are not answered.
// - A bot that is not an admin of a group, with Telegram's privacy mode on, receives only its commands; making topics
//   needs Topics on and the right "Manage topics". The run reads both (getChat, getChatMember) and says the fix.
// - `topic: "new"`: the bot makes a forum topic named `name` (createForumTopic), once: the map keeps its id, so a second
//   run reuses it. One topic goes to one agent by `channels.telegram.groups.<chat>.topics.<topic>.agentId` (topic only,
//   not inherited). Without `topic`, the whole group goes to one agent by a peer binding in `bindings`
//   (`{ agentId, match: { channel: "telegram", accountId: "default", peer: { kind: "group", id: <chat> } } }`), the whole
//   array read and written back with this entry in place (`openclaw agents bind` cannot say a peer).
//
//   probe   the map; whether Alta keeps the bot token; config get of the group, bindings, the topic's agent
//   run     (no chat yet) openclaw logs --json, until the group is there
//           getMe, getChat, getChatMember (what is left to do when the bot cannot use the group)
//           openclaw config set channels.telegram.groups.<chat> {"requireMention":false} --strict-json (only when absent)
//           openclaw config set channels.telegram.groups.<chat>.allowFrom [<senders>] --strict-json
//           createForumTopic (topic "new", once), then
//           openclaw config set channels.telegram.groups.<chat>.topics.<topic>.agentId "<agent>" --strict-json, or
//           openclaw config set bindings <the array, this route in place> --strict-json
//   undo    this run's route, the group's senders and its key as they were, unless another agent uses the group since. A topic made stays in
//           Telegram (the card says so).
//
// A group or topic already routed to another agent that the adapter did not route is never taken: the card says so.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { oc, say, setting, shown, why } from "../lib/oc.mjs";
import { tg } from "../../lib/telegram.mjs";
import { botTokenKept, groupTodo, missing, ownerGroup } from "../lib/telegram.mjs";
import { AGENT } from "./agent-chart.mjs";
import { setArgs } from "./config-set.mjs";

export const GROUPS = "alta-groups.json";
const CHAT = /^-[1-9][0-9]{4,20}$/;
const TOPIC = /^[1-9][0-9]{0,9}$/;
const NAME = /^[^\x00-\x1f\x7f]{1,64}$/;
const KEYS = ["channel", "group", "agent", "chat", "topic", "name", "owner"];
/** A Telegram user's id: the owner paired on the bot. */
export const USER = /^[1-9][0-9]{3,19}$/;
/** How long a run waits for the group, and how often it looks. */
export const FIND_WAIT_MS = () => Number(process.env.ALTA_TG_FIND_WAIT_MS ?? 180000);
const LOOK_MS = () => Number(process.env.ALTA_TG_LOOK_MS ?? 3000);
const home = () => runtimeHome(manifest);
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

/** The adapter's map: { <group runtime name>: { chat, title?, senders, agent?, topics? } }. */
export function groupMap() {
  try { const x = JSON.parse(readFileSync(join(home().home, GROUPS), "utf8")); return isObj(x) ? x : {}; } catch { return {}; }
}
export function keepMap(all) {
  const h = home().home;
  mkdirSync(h, { recursive: true });
  const p = join(h, GROUPS), tmp = `${p}.alta-tmp`;
  writeFileSync(tmp, JSON.stringify(all, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
}
const keepGroup = (group, entry) => keepMap({ ...groupMap(), [group]: entry });
/** Is this agent's route of the group in the map: its topic, or the whole group? */
export const routedInMap = (entry, agent) => isObj(entry) && typeof entry.chat === "string" && (entry.agent === agent || (isObj(entry.topics) && TOPIC.test(String(entry.topics[agent] ?? ""))));

const groupKey = chat => `channels.telegram.groups.${chat}`;
const allowKey = chat => `channels.telegram.groups.${chat}.allowFrom`;
const topicKey = (chat, topic) => `channels.telegram.groups.${chat}.topics.${topic}.agentId`;
/** The peer binding of a group to an agent. */
export const binding = (agent, chat) => ({ agentId: agent, match: { channel: "telegram", accountId: "default", peer: { kind: "group", id: chat } } });
const isRoute = (b, chat) => b?.match?.channel === "telegram" && b?.match?.peer?.kind === "group" && String(b?.match?.peer?.id) === chat;

/** The chat id of the step: the one given, else the one in the map for this group. */
const chatOf = a => (typeof a.chat === "string" && CHAT.test(a.chat) ? a.chat : groupMap()[a.group]?.chat ?? null);
/** What the map keeps for this group, when it is the step's chat: the topics of another chat are not this one's. */
const keptHere = a => { const m = groupMap()[a.group]; return isObj(m) && String(m.chat) === chatOf(a) ? m : null; };
/** The topic of the step: a number given, the one the map keeps for this agent in this chat (topic "new"), or null. */
const topicOf = a => (TOPIC.test(String(a.topic ?? "")) ? a.topic : a.topic === "new" ? (keptHere(a)?.topics?.[a.agent] ?? null) : null);
/** Does the run need the bot token: to find the group, to read whether the bot may use it, to make a topic. */
async function tokenKept() { const t = await botTokenKept(); const has = !!t; t?.fill(0); return has; }

const STEPS = say(
  "In Telegram: create a group, add the bot to it, turn Topics on in the group's settings, and make the bot an admin with “Manage topics”. The group is found by itself: no number to copy.",
  "Dans Telegram : créer un groupe, y ajouter le bot, activer les sujets dans les réglages du groupe, et rendre le bot admin avec « Gérer les sujets ». Le groupe est trouvé tout seul : aucun numéro à recopier.");

export default {
  id: "channel.group",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (!KEYS.includes(k)) p.push(`unknown argument ${k}`);
    if (a?.channel !== "telegram") p.push("channel: telegram (the only one with groups here)");
    if (typeof a?.group !== "string" || !AGENT.test(a.group)) p.push("group: the runtime name of a space's group");
    if (typeof a?.agent !== "string" || !AGENT.test(a.agent)) p.push("agent: an agent's runtime name");
    if (a?.chat !== undefined && (typeof a.chat !== "string" || !CHAT.test(a.chat))) p.push("chat: a group's chat id (a negative number, such as -1001234567890)");
    if (a?.topic !== undefined && a.topic !== "new" && (typeof a.topic !== "string" || !TOPIC.test(a.topic))) p.push("topic: a forum topic's id (a positive number), or new");
    if (a?.name !== undefined && (typeof a.name !== "string" || !NAME.test(a.name))) p.push("name: the topic's name, 1 to 64 characters on one line");
    if (a?.owner !== undefined && (typeof a.owner !== "string" || !USER.test(a.owner))) p.push("owner: a Telegram user's id");
    if (a?.topic === "new" && a?.name === undefined) p.push("name: a new topic needs its name");
    return p;
  },
  async probe(a) {
    const chat = chatOf(a);
    const token = await tokenKept();
    if (!chat) return { chat: null, token };
    const mine = groupMap()[a.group];
    const topic = topicOf(a);
    const group = await setting(groupKey(chat));
    const bindings = await setting("bindings");
    const t = topic ? await setting(topicKey(chat, topic)) : null;
    const list = Array.isArray(bindings?.value) ? bindings.value : [];
    const routed = topic ? (t?.set ? String(t.value) : null) : a.topic === "new" ? null : (list.find(b => isRoute(b, chat))?.agentId ?? null);
    const ours = routedInMap(mine, a.agent) && mine.chat === chat;
    return { chat, token, topic, group: group?.set ?? null, routed, ours, answered: !!group && !!bindings };
  },
  plan(a, probe) {
    const title = say("Connect the group", "Brancher le groupe");
    const made = a.topic === "new" && !probe?.topic;
    const needsToken = !probe?.chat || made;
    const noOwner = !probe?.chat && !a.owner
      ? say("Nobody is paired on the bot yet: write to the bot in Telegram, then enter the code it answers.", "Personne n'est encore appairé sur le bot : lui écrire dans Telegram, puis saisir le code qu'il répond.")
      : null;
    const noToken = needsToken && !probe?.token
      ? say("Alta does not keep the bot's token: connect the bot with its token typed in the card first (not in a Terminal window).",
        "Alta ne garde pas le jeton du bot : brancher d'abord le bot avec son jeton saisi dans la carte (pas dans une fenêtre Terminal).")
      : null;
    const undo = { how: "auto", text: say("The route and the group's senders before come back, and the group leaves OpenClaw's list when this step added it and no other agent uses it. A topic made stays in Telegram.",
      "La route et les expéditeurs du groupe d'avant reviennent, et le groupe quitte la liste d'OpenClaw quand cette étape l'y a mis et qu'aucun autre agent ne s'en sert. Un sujet créé reste dans Telegram.") };
    const to = made ? say(`a new topic “${a.name}”, made by the bot`, `un nouveau sujet « ${a.name} », créé par le bot`) : null;
    if (!probe?.chat) {
      const min = Math.round(FIND_WAIT_MS() / 60000) || 1;
      return {
        summary: `Find the group ${a.group}, route it to ${a.agent}`, title,
        body: say(`${STEPS.en} Once this step runs, it waits up to ${min} min for the group; the bot goes on answering meanwhile. Then ${to ? to.en : "the group"} goes to the agent ${a.agent}, and the person paired on the bot may write there.`,
          `${STEPS.fr} Une fois lancée, cette étape attend le groupe jusqu'à ${min} min ; le bot continue de répondre pendant ce temps. Ensuite ${to ? to.fr : "le groupe"} va à l'agent ${a.agent}, et la personne appairée sur le bot peut y écrire.`),
        command: [shown(["logs", "--json"]), "(Telegram Bot API) getChat, getChatMember",
          shown(setArgs(groupKey("<chat>"), { requireMention: false })), shown(["config", "set", allowKey("<chat>"), "[<sender>]", "--strict-json"]),
          ...(made ? ["(Telegram Bot API) createForumTopic", shown(setArgs(topicKey("<chat>", "<topic>"), a.agent))] : [shown(["config", "set", "bindings", "<the routes, this one in place>", "--strict-json"])])].join("\n"),
        writes: ["OpenClaw's config: channels.telegram.groups.<the group>", made ? "OpenClaw's config: the topic's agent" : "OpenClaw's config: bindings", ...(made ? ["Telegram: a topic in the group"] : []), `${home().shown}/${GROUPS}`],
        reversible: true, undo, ...(noToken || noOwner ? { blocked: noToken ?? noOwner } : {}),
      };
    }
    const topic = probe.topic ?? (TOPIC.test(String(a.topic ?? "")) ? a.topic : null);
    const where = topic ? say(`the topic ${topic} of the group ${probe.chat}`, `le sujet ${topic} du groupe ${probe.chat}`)
      : made ? say(`${to.en} in the group ${probe.chat}`, `${to.fr} dans le groupe ${probe.chat}`) : say(`the group ${probe.chat}`, `le groupe ${probe.chat}`);
    const taken = probe.routed && probe.routed !== a.agent && !probe.ours;
    const command = [...(probe.group ? [] : [shown(setArgs(groupKey(probe.chat), { requireMention: false }))]),
      shown(["config", "set", allowKey(probe.chat), "[<the senders>]", "--strict-json"]),
      ...(made ? ["(Telegram Bot API) createForumTopic"] : []),
      topic || made ? shown(setArgs(topicKey(probe.chat, topic ?? "<topic>"), a.agent)) : shown(["config", "set", "bindings", "<the routes, this one in place>", "--strict-json"])].join("\n");
    return {
      summary: `Route ${topic ? `topic ${topic} of ` : made ? "a new topic of " : ""}the group ${probe.chat} to ${a.agent}`,
      title,
      body: say(`The messages of ${where.en} go to the agent ${a.agent}, through the bot already connected; no @mention is needed. The group keeps the name ${a.group} in the adapter's own list.`,
        `Les messages de ${where.fr} vont à l'agent ${a.agent}, par le bot déjà branché ; aucune @mention n'est nécessaire. Le groupe garde le nom ${a.group} dans la liste propre à l'adaptateur.`),
      command,
      writes: [...(probe.group ? [] : [`OpenClaw's config: ${groupKey(probe.chat)}`]), `OpenClaw's config: ${allowKey(probe.chat)}`,
        topic || made ? `OpenClaw's config: ${topicKey(probe.chat, topic ?? "<topic>")}` : "OpenClaw's config: bindings", ...(made ? ["Telegram: a topic in the group"] : []), `${home().shown}/${GROUPS}`],
      reversible: true,
      ...(probe.routed === a.agent && probe.group ? { already: true } : {}),
      undo,
      ...(taken ? { blocked: say(`${where.en} already goes to the agent ${probe.routed}: it stays so.`, `${where.fr} va déjà à l'agent ${probe.routed} : cela reste ainsi.`) } : {}),
      ...(noToken ? { blocked: noToken } : {}),
      ...(!probe.answered ? { blocked: say("OpenClaw did not answer: start it, then try again.", "OpenClaw n'a pas répondu : le démarrer, puis réessayer.") } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log, person } = {}) {
    let chat = chatOf(a);
    const before = { map: groupMap()[a.group] ?? null };
    const entry = { senders: [], ...(isObj(before.map) ? structuredClone(before.map) : {}) };
    if (!Array.isArray(entry.senders)) entry.senders = [];
    const made = a.topic === "new" && !topicOf(a);
    const token = await botTokenKept();
    try {
      if (!token && (!chat || made)) return { ok: false, error: "Alta does not keep the bot's token: connect the bot with its token typed in the card first" };
      const me = token ? await tg(token, "getMe", {}, { signal }) : null;
      if (token && !me.ok) return { ok: false, error: `Telegram refused the bot's token (${me.error}): connect the bot again with a new token from BotFather` };
      const topics = a.topic === "new" || TOPIC.test(String(a.topic ?? ""));
      if (a.owner && !entry.senders.includes(a.owner)) entry.senders.push(a.owner);
      if (!chat) {
        if (!a.owner) return { ok: false, error: "nobody is paired on the bot yet: write to it in Telegram, then enter the code it answers" };
        // Chats another group of the map holds are not this group's.
        const skip = new Set(Object.entries(groupMap()).filter(([g, e]) => g !== a.group && isObj(e)).map(([, e]) => String(e.chat)));
        log?.("waiting for the new group");
        const until = Date.now() + FIND_WAIT_MS();
        const look = async () => {
          for (;;) {
            const r = await ownerGroup({ token, me: me.result, owner: a.owner, skip, signal });
            const left = missing(groupTodo(r.group, me.result, { topics }));
            if (!left || signal?.aborted || Date.now() >= until) return { group: r.group, left };
            await new Promise(x => setTimeout(x, LOOK_MS()));
          }
        };
        const found = await (person ? person(look) : look());
        if (signal?.aborted) return { ok: false, error: "cancelled" };
        if (found.left) return { ok: false, error: found.left.en, fix: found.left };
        chat = found.group.chat;
        entry.chat = chat;
        if (found.group.title) entry.title = found.group.title;
        delete entry.topics; delete entry.agent;
        keepGroup(a.group, entry);
        log?.("group found", { group: a.group });
      } else {
        if (entry.chat !== chat) { delete entry.topics; delete entry.agent; delete entry.title; }
        entry.chat = chat;
        if (token && a.owner) {
          const r = await ownerGroup({ token, me: me.result, owner: a.owner, known: [chat], signal });
          if (r.silent) return { ok: false, error: "Telegram did not answer: try again in a moment" };
          const left = missing(groupTodo(r.group?.chat === chat ? r.group : null, me.result, { topics }));
          if (left) return { ok: false, error: left.en, fix: left };
        }
      }
      const all = groupMap();
      const mine = all[a.group];
      const group = await setting(groupKey(chat), signal);
      const allow = await setting(allowKey(chat), signal);
      const bindings = await setting("bindings", signal);
      if (!group || !allow || !bindings) return { ok: false, error: "openclaw config get did not answer" };
      const list = Array.isArray(bindings.value) ? bindings.value : [];
      Object.assign(before, { group: group.set, allow: allow.set ? allow.value : null, bindings: bindings.set ? bindings.value : null });
      let topic = topicOf(a);
      const topical = !!topic || a.topic === "new";
      if (topic) {
        const t = await setting(topicKey(chat, topic), signal);
        if (!t) return { ok: false, error: "openclaw config get did not answer" };
        if (t.set && t.value !== a.agent && !(mine?.chat === chat && mine?.topics?.[a.agent] === topic)) return { ok: false, error: `the topic ${topic} already goes to ${t.value}` };
        before.topic = t.set ? t.value : null;
      } else if (!topical) {
        const there = list.find(b => isRoute(b, chat));
        if (there && there.agentId !== a.agent && !(mine?.chat === chat && mine.agent)) return { ok: false, error: `the group already goes to ${there.agentId}` };
      }
      if (!group.set) {
        const r = await oc(setArgs(groupKey(chat), { requireMention: false }), { signal, timeout: 30000 });
        if (!r.ok) return { ok: false, error: why(r, "the group was not allowed in OpenClaw") };
      }
      const senders = [...new Set([...(Array.isArray(allow.value) ? allow.value.map(String) : []), ...entry.senders])];
      if (senders.length && senders.length !== (Array.isArray(allow.value) ? allow.value.length : -1)) {
        const r = await oc(setArgs(allowKey(chat), senders), { signal, timeout: 30000 });
        if (!r.ok) return { ok: false, error: why(r, "the group's senders were not written") };
      }
      if (!topic && a.topic === "new") {
        const t = await tg(token, "createForumTopic", { chat_id: chat, name: a.name }, { signal });
        if (!t.ok || !TOPIC.test(String(t.result?.message_thread_id ?? ""))) return { ok: false, error: `Telegram did not make the topic (${t.error ?? "no topic id"})` };
        topic = String(t.result.message_thread_id);
        before.topic = null;
        keepGroup(a.group, { ...entry, topics: { ...(entry.topics ?? {}), [a.agent]: topic } }); // kept at once: never made twice
        log?.("topic made", { group: a.group, agent: a.agent });
      }
      const r = topic ? await oc(setArgs(topicKey(chat, topic), a.agent), { signal, timeout: 30000 })
        : await oc(setArgs("bindings", [...list.filter(b => !isRoute(b, chat)), binding(a.agent, chat)]), { signal, timeout: 30000 });
      if (!r.ok) return { ok: false, error: why(r, "the route was not written") };
      keepGroup(a.group, topic ? { ...entry, topics: { ...(entry.topics ?? {}), [a.agent]: topic } } : { ...entry, agent: a.agent });
      log?.("group routed", { group: a.group, agent: a.agent });
      return { ok: true, group: a.group, chat, ...(topic ? { topic } : {}), before };
    } finally {
      token?.fill(0);
    }
  },
  async verify(a) {
    const chat = chatOf(a);
    if (!chat) return { ok: false };
    const topic = topicOf(a);
    if (topic) return { ok: (await setting(topicKey(chat, topic)))?.value === a.agent };
    if (a.topic === "new") return { ok: false };
    const b = await setting("bindings");
    return { ok: Array.isArray(b?.value) && b.value.some(x => isRoute(x, chat) && x.agentId === a.agent) };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(a, { result, signal, log } = {}) {
    if (!result?.ok || !result.before || !CHAT.test(String(result.chat))) return { ok: false, error: "nothing to undo" };
    const { chat, before } = result;
    // Only what this run changed goes back: a route another agent got since, in this group or another, stays.
    let r;
    if (result.topic) r = await oc(before.topic ? setArgs(topicKey(chat, result.topic), before.topic) : ["config", "unset", topicKey(chat, result.topic)], { signal, timeout: 30000 });
    else {
      const now = await setting("bindings", signal);
      if (!now) return { ok: false, error: "openclaw config get did not answer" };
      const old = Array.isArray(before.bindings) ? before.bindings.filter(b => isRoute(b, chat)) : [];
      const list = [...(Array.isArray(now.value) ? now.value : []).filter(b => !isRoute(b, chat)), ...old];
      r = await oc(list.length || before.bindings ? setArgs("bindings", list) : ["config", "unset", "bindings"], { signal, timeout: 30000 });
    }
    if (!r.ok) return { ok: false, error: why(r, "the route before was not put back") };
    const all = groupMap();
    const now = isObj(all[result.group]) ? all[result.group] : {};
    const topics = { ...(isObj(now.topics) ? now.topics : {}) };
    delete topics[a.agent];
    const others = Object.keys(topics).some(x => !before.map?.topics?.[x]) || (!!now.agent && now.agent !== a.agent && now.agent !== before.map?.agent);
    if (others) {
      const { topics: _t, agent, ...rest } = now;
      if (before.map?.topics?.[a.agent]) topics[a.agent] = before.map.topics[a.agent];
      const whole = result.topic ? agent : agent === a.agent ? before.map?.agent : agent;
      all[result.group] = { ...rest, ...(whole ? { agent: whole } : {}), ...(Object.keys(topics).length ? { topics } : {}) };
    } else {
      if (!before.group) await oc(["config", "unset", groupKey(chat)], { signal, timeout: 30000 });
      else await oc(before.allow ? setArgs(allowKey(chat), before.allow) : ["config", "unset", allowKey(chat)], { signal, timeout: 30000 });
      if (before.map) all[result.group] = before.map; else delete all[result.group];
    }
    keepMap(all);
    log?.("group route put back", { group: result.group });
    return { ok: true };
  },
};
