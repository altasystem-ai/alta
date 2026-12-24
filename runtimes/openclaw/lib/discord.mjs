// Discord's own API, for what OpenClaw has no command for: setting up the owner's application once its bot's token is
// given, telling whether the bot is on a server, making the bot's channels there. Read in Discord's docs
// (docs.discord.com/developers: resources/application "Edit Current Application", topics/oauth2 "Bot Authorization
// Flow", resources/guild "Create Guild Channel", resources/user "Get Current User Guilds").
//
// The token: Alta's own copy in the login keychain (channel.connect keeps it there), in the Authorization header only,
// over HTTPS to discord.com, never in an address, a log, a result or an error. Under ALTA_SANDBOX=1 the service is
// ALTA_DISCORD_API (a fake); a sandbox without one reaches nothing.

import { setTimeout as sleep } from "node:timers/promises";

/** Alta's copy of the bot's token (exec/channel-connect.mjs keepInKeychain, lib/telegram.mjs botTokenKept). */
export const DISCORD_KEYCHAIN = { service: "ai.altasystem.discord-bot", account: "default" };
const base = () => (process.env.ALTA_SANDBOX === "1" ? process.env.ALTA_DISCORD_API ?? null : "https://discord.com")?.replace(/\/+$/, "") ?? null;
export const SNOWFLAKE = /^[0-9]{15,22}$/;

/** The intents an application has, or may turn on by itself (application flags): the "limited" ones only. */
const LIMITED = { presence: 1 << 13, members: 1 << 15, content: 1 << 19 };
const CONTENT = (1 << 18) | LIMITED.content;

/**
 * What the bot may do on a server, no more: see and write in channels and threads, read their history, attach files
 * and links, react, take slash commands, and make its own channels.
 */
export const PERMISSIONS = [4, 6, 10, 11, 14, 15, 16, 31, 38].reduce((n, bit) => n | (1n << BigInt(bit)), 0n).toString();
/** What it needs in its own private channels, which @everyone does not see. */
const ROOM = [6, 10, 11, 14, 15, 16, 38].reduce((n, bit) => n | (1n << BigInt(bit)), 0n).toString();
const VIEW = (1n << 10n).toString();
const SCOPES = ["bot", "applications.commands"];

/** The page of Discord where the owner picks the server the bot joins (`server`: only that one). */
export function inviteUrl(id, server) {
  const q = new URLSearchParams({ client_id: id, scope: SCOPES.join(" "), permissions: PERMISSIONS, integration_type: "0" });
  if (server) { q.set("guild_id", server); q.set("disable_guild_select", "true"); }
  return `https://discord.com/oauth2/authorize?${q}`;
}

/**
 * One call: { ok, status, json, code }. `code`: Discord's own error code (50007: this person takes no direct message).
 * A 429 is waited for, as Discord asks. status 0: Discord was not reached.
 * @param {Buffer} token
 * @param {string} method
 * @param {string} path
 * @param {any} [body]
 * @param {{ signal?: AbortSignal, timeout?: number }} [opts]
 * @returns {Promise<{ ok: boolean, status: number, json: any, code?: number }>}
 */
export async function dc(token, method, path, body, { signal, timeout = 20000 } = {}) {
  const at = base();
  if (!at) return { ok: false, status: 0, json: null };
  for (let i = 0; ; i++) {
    const ctl = AbortSignal.any([AbortSignal.timeout(timeout), ...(signal ? [signal] : [])]);
    try {
      const r = await fetch(`${at}/api/v10${path}`, { method, signal: ctl,
        headers: { authorization: `Bot ${token.toString("utf8")}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
      const json = /** @type {any} */ (await r.json().catch(() => null));
      if (r.status === 429 && i < 5) { await sleep(Math.min(15000, Math.max(300, Number(json?.retry_after ?? 1) * 1000)), undefined, { signal }); continue; }
      return { ok: r.ok, status: r.status, json, ...(typeof json?.code === "number" ? { code: json.code } : {}) };
    } catch { return { ok: false, status: 0, json: null }; }
  }
}

const NOT_REACHED = "Discord could not be reached from this Mac: nothing was changed. Check the internet connection, then run this again";

/**
 * The application behind a token, made ready: its Message Content intent on (only the flags an application may change),
 * its invitation filled in. { ok, id, owner? }: `owner` is the person who owns it, absent when a team does. A sandbox
 * with no fake Discord changes nothing: { ok: true }.
 * @param {Buffer} token
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function prepareApp(token, { signal } = {}) {
  if (!base()) return { ok: true };
  const app = await dc(token, "GET", "/applications/@me", undefined, { signal });
  const id = String(app.json?.id ?? "");
  if (!app.ok || !SNOWFLAKE.test(id)) return { ok: false, error: app.status === 0 ? NOT_REACHED : `Discord did not describe the bot's application (HTTP ${app.status}): nothing was changed` };
  const had = Number(app.json.flags) || 0;
  const flags = (had & (LIMITED.presence | LIMITED.members)) | LIMITED.content;
  const set = await dc(token, "PATCH", "/applications/@me", {
    install_params: { scopes: SCOPES, permissions: PERMISSIONS },
    ...(had & CONTENT ? {} : { flags }),
  }, { signal });
  // Trusted by what the application then says, not by the answer alone.
  if (!((Number(set.json?.flags) || had) & CONTENT)) {
    return { ok: false, error: set.status === 0 ? NOT_REACHED : `Discord did not turn on Message Content Intent by itself: turn it on at https://discord.com/developers/applications/${id}/bot, then run this again` };
  }
  const team = app.json.team, owner = String(app.json.owner?.id ?? "");
  return { ok: true, id, ...(!team && SNOWFLAKE.test(owner) ? { owner } : {}) };
}

const clean = s => String(s ?? "").replace(/[\x00-\x1f\x7f]/g, "").slice(0, 100);

/**
 * The servers the bot is on: [{ id, name }], or null when Discord did not say.
 * @param {Buffer} token
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function servers(token, { signal } = {}) {
  const r = await dc(token, "GET", "/users/@me/guilds", undefined, { signal });
  return r.ok && Array.isArray(r.json) ? r.json.filter(g => SNOWFLAKE.test(String(g?.id))).map(g => ({ id: String(g.id), name: clean(g.name) })) : null;
}

/** An agent's name as Discord writes a text channel's: lower case, dashes, 100 characters at most. */
export function roomName(name) {
  return String(name).normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "agent";
}

/**
 * Who sees the bot's own channels: the person paired and the bot, nobody else of the server (an administrator of the
 * server always does).
 */
export const only = (server, who, bot) => [
  { id: server, type: 0, deny: VIEW, allow: "0" },
  { id: who, type: 1, allow: ROOM, deny: "0" },
  { id: bot, type: 1, allow: ROOM, deny: "0" },
];
