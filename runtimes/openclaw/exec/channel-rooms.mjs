// Executor channel.rooms (OpenClaw), the verb `bind { kind: "channel", provider: "discord", args: { rooms: true, who?,
// server?, lang? } }`: a channel of its own for each agent, on the owner's Discord server, by the bot already connected
// (channel.connect). Read in OpenClaw's docs (2026.12.19; docs/channels/discord/access-control.md "Guild channel maps
// are allowlists", docs/channels/channel-routing.md) and Discord's (lib/discord.mjs):
//
// - Only a person may add a bot to a server. Until it is on one, the plan is `blocked` and carries the page of Discord
//   where that is done (`waits`): the caller plans again to see it done. No run waits for a person.
// - The channels go in a category, "Alta" (Discord puts 50 channels at most in one: then "Alta 2"), which only the person
//   paired and the bot see. A channel this bot does not see (made by a bot connected before it) is made again. Each agent answers every
//   message written in its own channel, no @mention needed. Elsewhere on the server the main agent answers that person
//   when it is mentioned.
// - The adapter's map <home>/alta-discord.json (0600): { server, name, category, rooms: { <agent>: <channel id> } }. A
//   second run makes only what is missing: an agent added since, a channel deleted in Discord. With `kept`, it acts only
//   where such a map is (an agent just created: the server calls it after agent.create).
//
//   probe   GET /applications/@me, /users/@me/guilds, /guilds/<id>/channels; openclaw agents list --json
//   run     POST /guilds/<id>/channels (the category, then one per agent without a channel)
//           openclaw config set --batch-json: channels.discord.guilds and bindings, whole, this server's entries in place
//           a first direct message to the person paired, once: `dm: false` in the result, and a `notice` on the card, when Discord refuses it
//   undo    channels.discord.guilds and bindings as they were. The channels made stay in Discord, with their messages.

import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";
import { DISCORD_KEYCHAIN, SNOWFLAKE, dc, inviteUrl, only, roomName, servers } from "../lib/discord.mjs";
import { botTokenKept } from "../lib/telegram.mjs";

export const ROOMS = "alta-discord.json";
const GUILDS = "channels.discord.guilds";
const home = () => runtimeHome(manifest);
/** How many channels Discord puts in one category. */
const FULL = 50;
const VIEW = 1n << 10n;
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

/** The adapter's map, or {}. */
export function roomMap() {
  try { const x = JSON.parse(readFileSync(join(home().home, ROOMS), "utf8")); return isObj(x) ? x : {}; } catch { return {}; }
}
function keep(map) {
  const h = home().home, p = join(h, ROOMS);
  mkdirSync(h, { recursive: true });
  writeFileSync(`${p}.alta-tmp`, JSON.stringify(map, null, 2) + "\n", { mode: 0o600 });
  renameSync(`${p}.alta-tmp`, p);
}

/** A config value: { set, value }, or null when OpenClaw did not answer. */
export async function get(path, signal) {
  const r = await ocJson(["config", "get", path, "--json"], { signal, timeout: 20000 });
  if (r.ok && r.json !== null && r.json?.ok !== false) return { set: true, value: r.json };
  return r.json?.ok === false || (r.code === 1 && !r.out.trim()) ? { set: false, value: undefined } : null;
}
/** Every agent of OpenClaw, the default one first: [{ id, name }], or null. */
export async function agents(signal) {
  const r = await ocJson(["agents", "list", "--json"], { signal, timeout: 30000 });
  if (!r.ok || !Array.isArray(r.json)) return null;
  return r.json.filter(a => typeof a?.id === "string").sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault))
    .map(a => ({ id: a.id, name: String(a.identityName || a.name || a.id).replace(/[\x00-\x1f\x7f]/g, "").slice(0, 80) }));
}

/** This server's entry in OpenClaw: the person paired only; each agent's channel answers all, the others a mention. */
export function guildEntry(before, who, rooms) {
  const b = isObj(before) ? before : {};
  return { ...b, requireMention: true, users: [...new Set([...(Array.isArray(b.users) ? b.users.map(String) : []), who])],
    channels: { "*": { enabled: true, requireMention: true }, ...(isObj(b.channels) ? b.channels : {}),
      ...Object.fromEntries(Object.values(rooms).map(id => [id, { enabled: true, requireMention: false }])) } };
}
/** The route of a channel to its agent. */
export const route = (agent, room) => ({ agentId: agent, match: { channel: "discord", accountId: "default", peer: { kind: "channel", id: room } } });
const roomOf = b => (b?.match?.channel === "discord" && b.match.peer?.kind === "channel" ? String(b.match.peer.id) : null);

/** Does the bot see this channel: open to all, or opened to it or to a role of the server. */
export function sees(c, server, bot) {
  const o = Array.isArray(c?.permission_overwrites) ? c.permission_overwrites : [];
  const bit = v => { try { return (BigInt(v ?? 0) & VIEW) !== 0n; } catch { return false; } };
  return !o.some(x => String(x.id) === server && bit(x.deny)) || o.some(x => String(x.id) !== server && (x.type === 0 || String(x.id) === bot) && bit(x.allow));
}

/**
 * Where things are: { app, servers, server?, bot, rooms (those Discord still has and the bot sees), category?,
 * inside (how many channels that category holds), missing (agents without a
 * channel), agents }. null when Discord or OpenClaw did not answer.
 */
async function look(token, asked, signal) {
  const [app, me, on, all] = await Promise.all([dc(token, "GET", "/applications/@me", undefined, { signal }), dc(token, "GET", "/users/@me", undefined, { signal }), servers(token, { signal }), agents(signal)]);
  if (!app.ok || !me.ok || !on || !all) return null;
  const map = roomMap();
  const id = asked ?? (on.some(s => s.id === map.server) ? map.server : on.length === 1 ? on[0].id : undefined);
  const server = on.find(s => s.id === id);
  const bot = String(me.json.id);
  const out = { app: String(app.json.id), bot, inside: 0, servers: on, agents: all, server, category: undefined, rooms: {}, missing: all };
  if (!server) return out;
  const r = await dc(token, "GET", `/guilds/${server.id}/channels`, undefined, { signal });
  if (!r.ok || !Array.isArray(r.json)) return null;
  const there = new Set(r.json.filter(c => sees(c, server.id, bot)).map(c => String(c.id)));
  if (map.server === server.id) {
    if (there.has(map.category)) { out.category = map.category; out.inside = r.json.filter(c => String(c.parent_id) === map.category).length; }
    out.rooms = Object.fromEntries(Object.entries(map.rooms ?? {}).filter(([a, c]) => there.has(c) && all.some(x => x.id === a)));
    out.missing = all.filter(a => !out.rooms[a.id]);
  }
  return out;
}

/** Does OpenClaw hold the channels of the map: allowed on the server, each routed to its agent. */
async function held(server, rooms, who, signal) {
  const [g, b] = [await get(GUILDS, signal), await get("bindings", signal)];
  const entry = g?.value?.[server], list = Array.isArray(b?.value) ? b.value : [];
  return isObj(entry) && (entry.users ?? []).map(String).includes(who)
    && Object.entries(rooms).every(([agent, room]) => entry.channels?.[room]?.enabled === true && list.some(x => x.agentId === agent && roomOf(x) === room));
}

const HELLO = {
  en: s => `Alta is connected. Each agent has its own channel on ${s}, and the main agent also answers here.`,
  fr: s => `Alta est connecté. Chaque agent a son salon sur ${s}, et l'agent principal répond aussi ici.`,
};

export default {
  id: "channel.rooms",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["channel", "server", "lang", "who", "kept"].includes(k)).map(k => `unknown argument ${k}`);
    if (a?.channel !== "discord") p.push("channel: discord (the only one with channels of its own here)");
    if (a?.server !== undefined && !SNOWFLAKE.test(String(a.server))) p.push("server: a Discord server's id");
    if (a?.lang !== undefined && !["en", "fr"].includes(a.lang)) p.push("lang: en or fr");
    return p;
  },
  async probe(a) {
    const token = await botTokenKept(DISCORD_KEYCHAIN);
    if (!token) return { token: false };
    try {
      const at = await look(token, a.server);
      if (!at) return { token: true, answered: false };
      const { app, servers: on, server, missing, rooms } = at;
      return { token: true, answered: true, app, servers: on, server: server ?? null, missing, agents: at.agents.length, dm: roomMap().greeted,
        held: !!server && !!a.who && !missing.length && await held(server.id, rooms, a.who) };
    } finally { token.fill(0); }
  },
  plan(a, probe) {
    const title = say("One channel per agent", "Un salon par agent");
    const base = { summary: "Make a Discord channel for each agent", title, writes: [], reversible: true };
    if (!probe?.token) return { ...base, blocked: say("The bot is not connected yet: its token comes first.", "Le bot n'est pas encore connecté : son jeton d'abord.") };
    if (!probe.answered) return { ...base, blocked: say("Discord or OpenClaw did not answer. Try again in a moment.", "Discord ou OpenClaw n'a pas répondu. Réessayer dans un instant.") };
    if (!probe.server && probe.servers.length > 1) {
      return { ...base, blocked: say("The bot is on several servers: one has to be picked.", "Le bot est sur plusieurs serveurs : il faut en choisir un."),
        choices: { arg: "server", options: probe.servers.map(s => ({ value: s.id, label: s.name })) } };
    }
    if (!probe.server) {
      return { ...base, blocked: say("The bot is not on a server yet.", "Le bot n'est pas encore sur un serveur."),
        waits: { url: inviteUrl(probe.app, a.server), label: say("Add the bot to the server", "Ajouter le bot au serveur") } };
    }
    if (!a.who) return { ...base, pairs: true, blocked: say("Nobody is paired on Discord yet: the application belongs to a team, so a pairing code says who talks with the agents.", "Personne n'est encore appairé sur Discord : l'application appartient à une équipe, un code d'appairage dit donc qui parle aux agents.") };
    const n = probe.missing.length;
    return {
      ...base,
      on: { name: probe.server.name, url: `https://discord.com/channels/${probe.server.id}` },
      // Discord refused the bot's first message: only then is the person's setting worth a word.
      ...(probe.dm === false ? { notice: say("Discord refused the bot's first direct message. The channels work without it. To also write to the bot directly: the server's name, Privacy Settings, then Direct Messages on.", "Discord a refusé le premier message direct du bot. Les salons fonctionnent sans cela. Pour écrire aussi au bot directement : le nom du serveur, Paramètres de confidentialité, puis activer les messages directs.") } : {}),
      summary: `Make ${n} Discord channel(s) on the server ${probe.server.id}`,
      body: say(`On ${probe.server.name}, a private category “Alta” holds one channel per agent. Only the person paired sees it and talks there; each agent answers everything written in its channel.`,
        `Sur ${probe.server.name}, une catégorie privée « Alta » contient un salon par agent. Seule la personne appairée la voit et y parle ; chaque agent répond à tout ce qui est écrit dans son salon.`),
      items: probe.missing.slice(0, 12).map(x => ({ name: `#${roomName(x.name)}`, what: say(`for ${x.name}`, `pour ${x.name}`) })),
      command: ["(Discord API) POST /guilds/<server>/channels, for the category and each agent", shown(["config", "set", "--batch-json", `'[${GUILDS}, bindings]'`])].join("\n"),
      writes: ["Discord: a category and one channel per agent", `OpenClaw's config: ${GUILDS}, bindings`, `${home().shown}/${ROOMS}`],
      ...(probe.held ? { already: true } : {}),
      undo: { how: "auto", text: say("OpenClaw no longer answers in these channels. The channels stay in Discord, with their messages.", "OpenClaw ne répond plus dans ces salons. Les salons restent dans Discord, avec leurs messages.") },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    // An agent added later: only on a server where the channels were already made.
    if (a.kept === true && !roomMap().server) return { ok: true, count: 0 };
    const token = await botTokenKept(DISCORD_KEYCHAIN);
    if (!token) return { ok: false, error: "the bot is not connected yet: connect it with its token first" };
    try {
      const at = await look(token, a.server, signal);
      if (!at) return { ok: false, error: "Discord or OpenClaw did not answer: nothing was changed" };
      if (!at.server) return { ok: false, error: at.servers.length ? "the bot is on several servers: one has to be picked" : "the bot is not on a server yet" };
      if (!a.who || !SNOWFLAKE.test(a.who)) return { ok: false, error: "nobody is paired on Discord yet: pair first" };
      const sid = at.server.id, was = roomMap();
      const map = { ...(was.server === sid ? was : {}), server: sid, name: at.server.name, ...(at.category ? { category: at.category } : {}), rooms: { ...at.rooms } };
      if (!at.category) delete map.category;
      const [guilds, bindings] = [await get(GUILDS, signal), await get("bindings", signal)];
      if (!guilds || !bindings) return { ok: false, error: "openclaw config get did not answer: nothing was changed" };
      const overwrites = only(sid, a.who, at.bot);
      const make = async body => {
        const r = await dc(token, "POST", `/guilds/${sid}/channels`, { ...body, permission_overwrites: overwrites }, { signal });
        return r.ok && SNOWFLAKE.test(String(r.json?.id)) ? { id: String(r.json.id) } : { error: r.status === 403
          ? "the bot may not make channels on this server: add it again with the button of this page, and leave its permissions ticked"
          : r.status === 0 ? "Discord could not be reached" : `Discord did not make the channel (HTTP ${r.status})` };
      };
      // Each one is kept as soon as it is made: a run cut short never makes it twice.
      let { inside } = at;
      for (const x of at.missing) {
        if (!map.category || inside >= FULL) {
          const n = Math.floor(Object.keys(map.rooms).length / FULL) + 1;
          const c = await make({ name: n > 1 ? `Alta ${n}` : "Alta", type: 4 });
          if (c.error) return { ok: false, error: c.error };
          map.category = c.id; inside = 0; keep(map);
        }
        const c = await make({ name: roomName(x.name), type: 0, parent_id: map.category });
        if (c.error) return { ok: false, error: c.error };
        map.rooms[x.id] = c.id; inside++; keep(map);
        log?.("channel made", { agent: x.id });
      }
      // The channels of a run before that are gone from Discord leave the config with their routes.
      const list = Array.isArray(bindings.value) ? bindings.value : [], ours = new Set(Object.values(map.rooms));
      const old = was.server === sid ? Object.values(was.rooms ?? {}) : [], gone = new Set(old.filter(c => !ours.has(c)));
      const entry = guildEntry(guilds.value?.[sid], a.who, map.rooms);
      for (const c of gone) delete entry.channels[c];
      const ops = [
        { path: GUILDS, value: { ...(isObj(guilds.value) ? guilds.value : {}), [sid]: entry } },
        { path: "bindings", value: [...list.filter(b => !ours.has(roomOf(b)) && !gone.has(roomOf(b))), ...Object.entries(map.rooms).map(([agent, room]) => route(agent, room))] },
      ];
      const w = await oc(["config", "set", "--batch-json", JSON.stringify(ops)], { signal, timeout: 90000 });
      // OpenClaw may write, reload and answer late: what it then holds is what counts.
      if (!w.ok && !(await held(sid, map.rooms, a.who, signal))) return { ok: false, error: why(w, "the channels are made, but OpenClaw did not take them") };
      log?.("channels routed", { n: ours.size });
      let dm;
      if (map.greeted === undefined) {
        const text = (HELLO[a.lang] ?? HELLO.en)(at.server.name);
        const c = await dc(token, "POST", "/users/@me/channels", { recipient_id: a.who }, { signal });
        const m = c.ok ? await dc(token, "POST", `/channels/${c.json.id}/messages`, { content: text }, { signal }) : c;
        dm = m.ok ? true : m.code === 50007 ? false : undefined;
        if (dm !== undefined) keep({ ...map, greeted: dm });
        log?.(dm ? "first direct message sent" : "first direct message not sent");
      }
      return { ok: true, server: sid, name: at.server.name, count: ours.size, ...(dm === undefined ? {} : { dm }),
        before: { guild: guilds.value?.[sid] ?? null, bindings: list.filter(b => ours.has(roomOf(b)) || gone.has(roomOf(b))), map: was.server ? was : null } };
    } finally { token.fill(0); }
  },
  async verify(a) {
    const p = await this.probe(a);
    return { ok: p.held === true };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(a, { result, signal } = {}) {
    if (!result?.ok || !SNOWFLAKE.test(String(result.server))) return { ok: false, error: "nothing to undo" };
    const [guilds, bindings] = [await get(GUILDS, signal), await get("bindings", signal)];
    if (!guilds || !bindings) return { ok: false, error: "openclaw config get did not answer" };
    // Only this server and its channels go back: what changed elsewhere since stays.
    const { [result.server]: _gone, ...others } = isObj(guilds.value) ? guilds.value : {};
    const old = result.before?.guild, mine = new Set(Object.values(roomMap().rooms ?? {}));
    const kept = (Array.isArray(bindings.value) ? bindings.value : []).filter(b => !mine.has(roomOf(b)));
    const back = Array.isArray(result.before?.bindings) ? result.before.bindings : [];
    const r = await oc(["config", "set", "--batch-json", JSON.stringify([
      { path: GUILDS, value: { ...others, ...(old ? { [result.server]: old } : {}) } }, { path: "bindings", value: [...kept, ...back] }])], { signal, timeout: 90000 });
    if (!r.ok) return { ok: false, error: why(r, "the channels were not taken back") };
    if (result.before?.map) keep(result.before.map); else rmSync(join(home().home, ROOMS), { force: true });
    return { ok: true };
  },
};
