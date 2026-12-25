// Executor channel.rooms { channel: slack } (OpenClaw), the verb `bind { kind: "channel", provider: "slack", args:
// { rooms: true, who?, kept? } }`: a private channel for each agent in the owner's Slack workspace, made by the app
// already connected (channel.connect). Discord's are exec/channel-rooms.mjs. Read in OpenClaw's docs (2026.12.19;
// docs/channels/slack/access-control.md "Channel policy", docs/channels/channel-routing.md) and Slack's (docs.slack.dev:
// conversations.create, conversations.invite), with the app's right `groups:write`.
//
// - Private: the person chosen at the connection and the app are in it, nobody else. A colleague added there later is
//   not heard either (`users`). Each agent answers everything written in its own channel, no @mention needed.
// - Names are the whole workspace's in Slack: each one starts with "alta-", and a name taken gets a number.
// - The adapter's map <home>/alta-slack.json (0600): { team, rooms: { <agent>: <channel id> } }. A second run makes only
//   what is missing: an agent added since, a channel archived. `kept`: only when there is a map already (an agent just
//   added), else nothing to do.
//
//   probe   auth.test, conversations.list (private, the app's own); openclaw agents list --json
//   run     conversations.create then conversations.invite, per agent without a channel
//           openclaw config set --batch-json: channels.slack.channels and bindings, whole, ours in place
//   undo    both as they were. The channels made stay in Slack, with their messages.

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { oc, say, setting, shown, why } from "../lib/oc.mjs";
import { roomName } from "../lib/discord.mjs";
import { SLACK_KEYCHAIN, USER, slack } from "../lib/slack.mjs";
import { botTokenKept } from "../lib/telegram.mjs";
import { agents } from "./channel-rooms.mjs";

export const ROOMS = "alta-slack.json";
const CHANNELS = "channels.slack.channels", ROOM = /^[CG][A-Z0-9]{5,20}$/;
const home = () => runtimeHome(manifest);
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
/** Slack takes about 20 new channels a minute: a run that makes one per agent waits as often as it is asked. */
const WAITS = 12;
const list = v => (Array.isArray(v) ? v : []);

export function roomMap() {
  try { const x = JSON.parse(readFileSync(join(home().home, ROOMS), "utf8")); return isObj(x) && isObj(x.rooms) ? x : null; } catch { return null; }
}
function keep(map) {
  const h = home().home, p = join(h, ROOMS);
  mkdirSync(h, { recursive: true });
  writeFileSync(`${p}.alta-tmp`, JSON.stringify(map, null, 2) + "\n", { mode: 0o600 });
  renameSync(`${p}.alta-tmp`, p);
}
/** An agent's channel: Slack's rules (lower case, 80 characters), with what tells it from the workspace's others. */
export const slackRoom = name => { const n = roomName(name).slice(0, 70); return n === "alta" || n.startsWith("alta-") ? n : `alta-${n}`; };
const entryOf = who => ({ enabled: true, requireMention: false, users: [who] });
const route = (agent, room) => ({ agentId: agent, match: { channel: "slack", accountId: "default", peer: { kind: "channel", id: room } } });
const roomOf = b => (b?.match?.channel === "slack" && b.match.peer?.kind === "channel" ? String(b.match.peer.id) : null);

/** Where things are: { team, agents, rooms (those Slack still has), missing }, or null when one did not answer. */
async function look(token, signal) {
  const [me, all] = await Promise.all([slack(token, "auth.test", {}, { signal }), agents(signal)]);
  if (!me.ok || !all) return null;
  const there = new Set();
  let cursor = "";
  do {
    const r = await slack(token, "conversations.list", { types: "private_channel", exclude_archived: true, limit: 200, ...(cursor ? { cursor } : {}) }, { signal });
    if (!r.ok || !Array.isArray(r.channels)) return null;
    for (const c of r.channels) there.add(String(c.id));
    cursor = r.response_metadata?.next_cursor || "";
  } while (cursor);
  const map = roomMap(), team = String(me.team_id);
  const rooms = map?.team === team ? Object.fromEntries(Object.entries(map.rooms).filter(([a, c]) => there.has(c) && all.some(x => x.id === a))) : {};
  return { team, agents: all, rooms, missing: all.filter(a => !rooms[a.id]) };
}

/** Does OpenClaw hold these channels: each open to this person, and routed to its agent. */
async function held(rooms, who, signal) {
  const [c, b] = [await setting(CHANNELS, signal), await setting("bindings", signal)];
  return !!c && !!b && Object.entries(rooms).every(([agent, room]) => c.value?.[room]?.enabled === true && list(c.value[room].users).includes(who)
    && list(b.value).some(x => x.agentId === agent && roomOf(x) === room));
}

/** Why Slack did not make a channel, in words. */
const refusal = error => (error === "missing_scope" ? "the Slack app lacks the right to make private channels (groups:write): create it again from the page of Slack"
  : error === "restricted_action" ? "this workspace lets only some people make private channels: an administrator allows the app in the workspace's settings"
    : error === "unreachable" ? "Slack could not be reached" : `Slack did not make the channel (${String(error).replace(/[^a-z_]/g, "").slice(0, 60)})`);

/** A private channel with this person in it: { id } or { error }. The name, then the name with a number. */
async function make(token, name, who, onMade, signal) {
  for (let n = 1; n <= 9; n++) {
    const r = await slack(token, "conversations.create", { name: n === 1 ? name : `${name}-${n}`, is_private: true }, { signal, waits: WAITS });
    if (r.ok && ROOM.test(String(r.channel?.id))) { onMade(String(r.channel.id)); return invite(token, String(r.channel.id), who, signal); }
    if (r.error !== "name_taken") return { error: refusal(r.error) };
  }
  return { error: refusal("name_taken") };
}
async function invite(token, id, who, signal) {
  const r = await slack(token, "conversations.invite", { channel: id, users: who }, { signal, waits: WAITS });
  return r.ok || r.error === "already_in_channel" ? { id } : { error: `the channel is made, but Slack did not add the person chosen (${String(r.error).replace(/[^a-z_]/g, "").slice(0, 60)})` };
}

export default {
  id: "channel.rooms",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["channel", "lang", "who", "kept"].includes(k)).map(k => `unknown argument ${k}`);
    if (a?.lang !== undefined && !["en", "fr"].includes(a.lang)) p.push("lang: en or fr");
    return p;
  },
  async probe(a) {
    const token = await botTokenKept(SLACK_KEYCHAIN);
    if (!token) return { token: false };
    try {
      const at = await look(token.toString());
      return at ? { token: true, answered: true, ...at, held: !!a.who && !at.missing.length && await held(at.rooms, a.who) } : { token: true, answered: false };
    } finally { token.fill(0); }
  },
  plan(a, probe) {
    const base = { summary: "Make a private Slack channel for each agent", title: say("One channel per agent", "Un salon par agent"), writes: [], reversible: true };
    if (!probe?.token || !a.who) return { ...base, blocked: say("Slack is not connected yet: its tokens come first.", "Slack n'est pas encore connecté : ses jetons d'abord.") };
    if (!probe.answered) return { ...base, blocked: say("Slack or OpenClaw did not answer. Try again in a moment.", "Slack ou OpenClaw n'a pas répondu. Réessayer dans un instant.") };
    return {
      ...base,
      lead: say("Each agent gets its private channel, and answers everything written there.", "Chaque agent a son salon privé, et répond à tout ce qui y est écrit."),
      body: say("The app makes a private channel per agent, with the person chosen in it and nobody else of the workspace. No @mention is needed. An agent added later gets its channel by itself.",
        "L'app crée un salon privé par agent, avec la personne choisie et personne d'autre de l'espace. Aucune @mention n'est nécessaire. Un agent ajouté plus tard reçoit son salon tout seul."),
      items: probe.agents.map(x => ({ name: `#${slackRoom(x.name)}`, what: say(`for ${x.name}`, `pour ${x.name}`), ...(probe.rooms[x.id] ? { done: true } : {}) })),
      command: ["(Slack API) conversations.create, conversations.invite, for each agent", shown(["config", "set", "--batch-json", `'[${CHANNELS}, bindings]'`])].join("\n"),
      writes: ["Slack: one private channel per agent", `OpenClaw's config: ${CHANNELS}, bindings`, `${home().shown}/${ROOMS}`],
      ...(probe.held ? { already: true } : {}),
      undo: { how: "auto", text: say("OpenClaw no longer answers in these channels. The channels stay in Slack, with their messages.", "OpenClaw ne répond plus dans ces salons. Les salons restent dans Slack, avec leurs messages.") },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const was = roomMap();
    if (a.kept && !was) return { ok: true, none: true };
    if (!USER.test(String(a.who ?? ""))) return { ok: false, error: "nobody is chosen on Slack yet: connect Slack first" };
    const kept = await botTokenKept(SLACK_KEYCHAIN);
    if (!kept) return { ok: false, error: "Slack is not connected yet: connect it with its tokens first" };
    try {
      const token = kept.toString();
      const at = await look(token, signal);
      if (!at) return { ok: false, error: "Slack or OpenClaw did not answer: nothing was changed" };
      const [channels, bindings] = [await setting(CHANNELS, signal), await setting("bindings", signal)];
      if (!channels || !bindings) return { ok: false, error: "openclaw config get did not answer: nothing was changed" };
      const map = { team: at.team, rooms: { ...at.rooms } };
      // A channel already there: whoever is chosen now is in it. One OpenClaw already opens to them needs no invitation.
      for (const id of Object.values(at.rooms).filter(x => !list(channels.value?.[x]?.users).includes(a.who))) { const r = await invite(token, id, a.who, signal); if (r.error) return { ok: false, error: r.error }; }
      for (const x of at.missing) {
        // Kept as soon as it is made: a run cut short never makes it twice.
        const r = await make(token, slackRoom(x.name), a.who, id => { map.rooms[x.id] = id; keep(map); }, signal);
        if (r.error) return { ok: false, error: r.error };
        log?.("channel made", { agent: x.id });
      }
      keep(map);
      const ours = new Set(Object.values(map.rooms)), old = new Set([...ours, ...Object.values(was?.rooms ?? {})].map(String));
      const others = Object.fromEntries(Object.entries(isObj(channels.value) ? channels.value : {}).filter(([id]) => !old.has(id)));
      const w = await oc(["config", "set", "--batch-json", JSON.stringify([
        { path: CHANNELS, value: { ...others, ...Object.fromEntries([...ours].map(id => [id, entryOf(a.who)])) } },
        { path: "bindings", value: [...list(bindings.value).filter(b => !old.has(roomOf(b) ?? "")), ...Object.entries(map.rooms).map(([agent, room]) => route(agent, room))] },
      ])], { signal, timeout: 90000 });
      // OpenClaw may write, reload and answer late: what it then holds is what counts.
      if (!w.ok && !(await held(map.rooms, a.who, signal))) return { ok: false, error: why(w, "the channels are made, but OpenClaw did not take them") };
      log?.("channels routed", { n: ours.size });
      return { ok: true, count: ours.size, made: at.missing.length, before: {
        channels: Object.fromEntries(Object.entries(isObj(channels.value) ? channels.value : {}).filter(([id]) => old.has(id))),
        bindings: list(bindings.value).filter(b => old.has(roomOf(b) ?? "")), map: was } };
    } finally { kept.fill(0); }
  },
  async verify(a) { const p = /** @type {any} */ (await this.probe(a)); return { ok: p.held === true }; },
  /**
   * @param {any} _a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(_a, { result, signal } = {}) {
    if (!result?.ok || !result.before) return { ok: false, error: "nothing to undo" };
    const [channels, bindings] = [await setting(CHANNELS, signal), await setting("bindings", signal)];
    if (!channels || !bindings) return { ok: false, error: "openclaw config get did not answer" };
    // Only these channels go back: what changed elsewhere since stays.
    const mine = new Set(Object.values(roomMap()?.rooms ?? {}).map(String));
    const r = await oc(["config", "set", "--batch-json", JSON.stringify([
      { path: CHANNELS, value: { ...Object.fromEntries(Object.entries(isObj(channels.value) ? channels.value : {}).filter(([id]) => !mine.has(id))), ...result.before.channels } },
      { path: "bindings", value: [...list(bindings.value).filter(b => !mine.has(roomOf(b) ?? "")), ...list(result.before.bindings)] }])], { signal, timeout: 90000 });
    if (!r.ok) return { ok: false, error: why(r, "the channels were not taken back") };
    if (result.before.map) keep(result.before.map); else rmSync(join(home().home, ROOMS), { force: true });
    return { ok: true };
  },
};
