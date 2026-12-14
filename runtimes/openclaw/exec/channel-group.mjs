// Executor channel.group (OpenClaw), the verb `bind { kind: "channel", provider: "telegram", args: { group, agent, chat?,
// topic? } }`: a space's channel group (alta-spaces-0.1 §3 `talk`) on the Telegram bot already connected (channel.connect),
// routed to one agent. Read in OpenClaw's docs and source (2026.11.1 to 2026.12.10; docs/channels/telegram/*.md,
// docs/channels/channel-routing.md, extensions/telegram/src/conversation-route.ts):
//
// - One bot serves any number of groups: each allowed group is a key `channels.telegram.groups.<chat id>` (a negative
//   supergroup id). OpenClaw has no named group: the runtime name of the group (`<space>--<talk id>`, `group`) is the
//   adapter's own, kept in its map <home>/alta-groups.json (0600): { <group>: { chat, topic?, agent } }.
// - A bot cannot create a group (the Bot API has no such method), so the owner creates it and adds the bot; the step
//   then names its chat id (`chat`, shown by `/whoami@<bot>` once allowed, or `openclaw logs --follow`). Until it is
//   known (given now, or in the map from before), the card waits for the group and writes nothing.
// - The whole group goes to one agent by a peer binding in `bindings` (`{ agentId, match: { channel: "telegram",
//   accountId: "default", peer: { kind: "group", id: <chat> } } }`); `openclaw agents bind` cannot say a peer, so the
//   whole array is read (`config get bindings`) and written back with this one entry in place. One forum topic goes to
//   one agent by `channels.telegram.groups.<chat>.topics.<topic>.agentId` (topic only, not inherited). A topic is made
//   by the owner or by an agent's `message` tool: OpenClaw has no command for it.
//
//   probe   openclaw config get channels.telegram.groups.<chat> --json, config get bindings --json,
//           config get channels.telegram.groups.<chat>.topics.<topic>.agentId --json
//   run     openclaw config set channels.telegram.groups.<chat> {"requireMention":false} --strict-json (only when absent)
//           openclaw config set bindings <the array, this route in place> --strict-json, or
//           openclaw config set channels.telegram.groups.<chat>.topics.<topic>.agentId "<agent>" --strict-json
//   undo    the array, the topic's agent and the group's key as they were; the map as it was
//
// A group or topic already routed to another agent that the adapter did not route is never taken: the card says so.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";
import { AGENT } from "./agent-chart.mjs";

export const GROUPS = "alta-groups.json";
const CHAT = /^-[1-9][0-9]{4,20}$/;
const TOPIC = /^[1-9][0-9]{0,9}$/;
const KEYS = ["channel", "group", "agent", "chat", "topic"];
const home = () => runtimeHome(manifest);
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

/** The adapter's map: { <group runtime name>: { chat, topic?, agent } }. */
export function groupMap() {
  try { const x = JSON.parse(readFileSync(join(home().home, GROUPS), "utf8")); return isObj(x) ? x : {}; } catch { return {}; }
}
function keepMap(all) {
  const h = home().home;
  mkdirSync(h, { recursive: true });
  const p = join(h, GROUPS), tmp = `${p}.alta-tmp`;
  writeFileSync(tmp, JSON.stringify(all, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, p);
}

const groupKey = chat => `channels.telegram.groups.${chat}`;
const topicKey = (chat, topic) => `channels.telegram.groups.${chat}.topics.${topic}.agentId`;
const setArgs = (path, v) => ["config", "set", path, JSON.stringify(v), "--strict-json"];
/** The peer binding of a group to an agent. */
export const binding = (agent, chat) => ({ agentId: agent, match: { channel: "telegram", accountId: "default", peer: { kind: "group", id: chat } } });
const isRoute = (b, chat) => b?.match?.channel === "telegram" && b?.match?.peer?.kind === "group" && String(b?.match?.peer?.id) === chat;

/** A config value: { set, value }, or null when OpenClaw did not answer. */
async function get(path, signal) {
  const r = await ocJson(["config", "get", path, "--json"], { signal, timeout: 20000 });
  if (r.ok && r.json !== null && !(isObj(r.json) && r.json.ok === false)) return { set: true, value: r.json };
  if ((isObj(r.json) && r.json.ok === false) || (r.code === 1 && !r.out.trim())) return { set: false };
  return null;
}

/** The chat id of the step: the one given, else the one in the map for this group. */
const chatOf = a => (typeof a.chat === "string" && CHAT.test(a.chat) ? a.chat : groupMap()[a.group]?.chat ?? null);

export default {
  id: "channel.group",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (!KEYS.includes(k)) p.push(`unknown argument ${k}`);
    if (a?.channel !== "telegram") p.push("channel: telegram (the only one with groups here)");
    if (typeof a?.group !== "string" || !AGENT.test(a.group)) p.push("group: the runtime name of a space's group");
    if (typeof a?.agent !== "string" || !AGENT.test(a.agent)) p.push("agent: an agent's runtime name");
    if (a?.chat !== undefined && (typeof a.chat !== "string" || !CHAT.test(a.chat))) p.push("chat: a group's chat id (a negative number, such as -1001234567890)");
    if (a?.topic !== undefined && (typeof a.topic !== "string" || !TOPIC.test(a.topic))) p.push("topic: a forum topic's id (a positive number)");
    return p;
  },
  async probe(a) {
    const chat = chatOf(a);
    if (!chat) return { chat: null };
    const mine = groupMap()[a.group];
    const group = await get(groupKey(chat));
    const bindings = await get("bindings");
    const topic = a.topic ? await get(topicKey(chat, a.topic)) : null;
    const list = Array.isArray(bindings?.value) ? bindings.value : [];
    const routed = a.topic ? (topic?.set ? String(topic.value) : null) : (list.find(b => isRoute(b, chat))?.agentId ?? null);
    const ours = !!mine && mine.chat === chat && (mine.topic ?? null) === (a.topic ?? null);
    return { chat, group: group?.set ?? null, routed, ours, answered: !!group && !!bindings };
  },
  plan(a, probe) {
    const title = say("Connect the space's group", "Brancher le groupe de l'espace");
    if (!probe?.chat) {
      const wait = say("The group is not there yet: create a group in Telegram, add the bot to it (a bot cannot create a group), then give the group's id here (a number that starts with -100, shown by /whoami@<the bot> in the group).",
        "Le groupe n'est pas encore là : créer un groupe dans Telegram, y ajouter le bot (un bot ne peut pas créer de groupe), puis donner ici l'id du groupe (un nombre qui commence par -100, affiché par /whoami@<le bot> dans le groupe).");
      return { summary: `Wait for the group ${a.group}`, title, body: wait, blocked: wait, writes: [], reversible: false, undo: { how: "none" } };
    }
    const where = a.topic ? say(`the topic ${a.topic} of the group ${probe.chat}`, `le sujet ${a.topic} du groupe ${probe.chat}`) : say(`the group ${probe.chat}`, `le groupe ${probe.chat}`);
    const taken = probe.routed && probe.routed !== a.agent && !probe.ours;
    const command = [...(probe.group ? [] : [shown(setArgs(groupKey(probe.chat), { requireMention: false }))]),
      a.topic ? shown(setArgs(topicKey(probe.chat, a.topic), a.agent)) : shown(["config", "set", "bindings", "<the routes, this one in place>", "--strict-json"])].join("\n");
    return {
      summary: `Route ${a.topic ? `topic ${a.topic} of ` : ""}the group ${probe.chat} to ${a.agent}`,
      title,
      body: say(`The messages of ${where.en} go to the agent ${a.agent}, through the bot already connected; no @mention is needed. The group keeps the name ${a.group} in the adapter's own list.`,
        `Les messages de ${where.fr} vont à l'agent ${a.agent}, par le bot déjà branché ; aucune @mention n'est nécessaire. Le groupe garde le nom ${a.group} dans la liste propre à l'adaptateur.`),
      command,
      writes: [...(probe.group ? [] : [`OpenClaw's config: ${groupKey(probe.chat)}`]), a.topic ? `OpenClaw's config: ${topicKey(probe.chat, a.topic)}` : "OpenClaw's config: bindings", `${home().shown}/${GROUPS}`],
      reversible: true,
      ...(probe.routed === a.agent && probe.group ? { already: true } : {}),
      undo: { how: "auto", text: say("The routes before come back, and the group leaves OpenClaw's list when this step added it.", "Les routes d'avant reviennent, et le groupe quitte la liste d'OpenClaw quand cette étape l'y a mis.") },
      ...(taken ? { blocked: say(`${where.en} already goes to the agent ${probe.routed}: it stays so.`, `${where.fr} va déjà à l'agent ${probe.routed} : cela reste ainsi.`) } : {}),
      ...(!probe.answered ? { blocked: say("OpenClaw did not answer: start it, then try again.", "OpenClaw n'a pas répondu : le démarrer, puis réessayer.") } : {}),
    };
  },
  async run(a, { signal, log } = {}) {
    const chat = chatOf(a);
    if (!chat) return { ok: false, error: "the group's chat id is not known yet: create the group, add the bot, then give its id" };
    const all = groupMap();
    const mine = all[a.group];
    const group = await get(groupKey(chat), signal);
    const bindings = await get("bindings", signal);
    if (!group || !bindings) return { ok: false, error: "openclaw config get did not answer" };
    const list = Array.isArray(bindings.value) ? bindings.value : [];
    const before = { group: group.set, bindings: bindings.set ? bindings.value : null, map: mine ?? null };
    if (a.topic) {
      const t = await get(topicKey(chat, a.topic), signal);
      if (!t) return { ok: false, error: "openclaw config get did not answer" };
      if (t.set && t.value !== a.agent && !(mine?.chat === chat && mine?.topic === a.topic)) return { ok: false, error: `the topic ${a.topic} already goes to ${t.value}` };
      before.topic = t.set ? t.value : null;
    } else {
      const there = list.find(b => isRoute(b, chat));
      if (there && there.agentId !== a.agent && !(mine?.chat === chat && !mine.topic)) return { ok: false, error: `the group already goes to ${there.agentId}` };
    }
    if (!group.set) {
      const r = await oc(setArgs(groupKey(chat), { requireMention: false }), { signal, timeout: 30000 });
      if (!r.ok) return { ok: false, error: why(r, "the group was not allowed in OpenClaw") };
    }
    const r = a.topic ? await oc(setArgs(topicKey(chat, a.topic), a.agent), { signal, timeout: 30000 })
      : await oc(setArgs("bindings", [...list.filter(b => !isRoute(b, chat)), binding(a.agent, chat)]), { signal, timeout: 30000 });
    if (!r.ok) return { ok: false, error: why(r, "the route was not written") };
    keepMap({ ...all, [a.group]: { chat, ...(a.topic ? { topic: a.topic } : {}), agent: a.agent } });
    log?.("group routed", { group: a.group, agent: a.agent });
    return { ok: true, group: a.group, chat, ...(a.topic ? { topic: a.topic } : {}), before };
  },
  async verify(a) {
    const chat = chatOf(a);
    if (!chat) return { ok: false };
    if (a.topic) return { ok: (await get(topicKey(chat, a.topic)))?.value === a.agent };
    const b = await get("bindings");
    return { ok: Array.isArray(b?.value) && b.value.some(x => isRoute(x, chat) && x.agentId === a.agent) };
  },
  async undo(a, { result, signal, log } = {}) {
    if (!result?.ok || !result.before || !CHAT.test(String(result.chat))) return { ok: false, error: "nothing to undo" };
    const { chat, before } = result;
    const r = result.topic
      ? await oc(before.topic ? setArgs(topicKey(chat, result.topic), before.topic) : ["config", "unset", topicKey(chat, result.topic)], { signal, timeout: 30000 })
      : await oc(before.bindings ? setArgs("bindings", before.bindings) : ["config", "unset", "bindings"], { signal, timeout: 30000 });
    if (!r.ok) return { ok: false, error: why(r, "the route before was not put back") };
    if (!before.group) await oc(["config", "unset", groupKey(chat)], { signal, timeout: 30000 });
    const all = groupMap();
    if (before.map) all[result.group] = before.map; else delete all[result.group];
    keepMap(all);
    log?.("group route put back", { group: result.group });
    return { ok: true };
  },
};
