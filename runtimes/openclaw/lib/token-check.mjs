// A channel's token asked to its own service before OpenClaw stores it (exec/channel-connect.mjs): a token the service
// refuses never replaces one that works ("Connect again" on a channel already connected keeps the old tokens then).
//
//   Slack bot token (xoxb-…)        POST slack.com/api/auth.test              Authorization: Bearer
//   Slack app-level token (xapp-…)  POST slack.com/api/apps.connections.open  Authorization: Bearer (needs the scope
//                                   connections:write; it only hands out a Socket Mode address, opens nothing)
//   Discord bot token               GET  discord.com/api/v10/users/@me        Authorization: Bot
//   Telegram bot token              getMe of the Bot API (lib/telegram.mjs: the token in its URL path, the API's only place)
//
// Read in Slack's API docs (api.slack.com/methods/auth.test, apps.connections.open), Discord's (discord.com/developers
// /docs/resources/user#get-current-user) and Telegram's (core.telegram.org/bots/api#getme). The token goes in a header
// over HTTPS (Telegram: its URL path), never in a log, a result or an error.
//
// Answers "accepted", "refused" (the service said so; `why`: "scope" when Slack's app-level token lacks
// connections:write), or "unreachable" (no answer, or not one that says). An accepted Slack token says where it
// belongs, none of it secret: `app` (the app's id, in the app-level token itself, or asked with bots.info for the bot
// token, which needs users:read), and for the bot token `team` { id, name } and `bot` (its name): the page links to the
// app's own settings and to its conversation, and two tokens of two different apps are told apart. Under ALTA_SANDBOX=1 the services are
// ALTA_SLACK_API, ALTA_DISCORD_API and ALTA_TELEGRAM_API (fakes); a sandbox without one does not ask ("unchecked"), so
// a test never reaches a real service.

import { tg } from "./telegram.mjs";

const SANDBOX = () => process.env.ALTA_SANDBOX === "1";
/** The service's base address, or null in a sandbox that has no fake of it. */
const baseOf = (env, real) => (SANDBOX() ? process.env[env] ?? null : real)?.replace(/\/+$/, "") ?? null;

/** Slack's answers that say the token itself is refused. */
const SLACK_REFUSED = new Set(["invalid_auth", "not_authed", "account_inactive", "token_revoked", "token_expired", "not_allowed_token_type", "missing_scope", "invalid_token"]);

/**
 * One request: { status, json } or null when nothing answered.
 * @param {string} url
 * @param {RequestInit} init
 * @param {{ signal?: AbortSignal, timeout?: number }} [opts]
 */
async function call(url, init, { signal, timeout = 20000 } = {}) {
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  const timer = setTimeout(stop, timeout);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    const r = await fetch(url, { ...init, signal: ctl.signal });
    return { status: r.status, json: /** @type {any} */ (await r.json().catch(() => null)) };
  } catch { return null; } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

const word = (v, re) => (typeof v === "string" && re.test(v) ? v : undefined);
const APP_ID = /^A[A-Z0-9]{5,20}$/;
/** The app an app-level token belongs to: Slack writes its id in the token (xapp-1-<app id>-…). */
function appOf(value) {
  const app = word(value.split("-")[2], APP_ID);
  return app ? { app } : {};
}
/** The workspace, the bot's name and the app of a bot token, from auth.test's answer and bots.info. */
async function botOf(base, said, value, signal) {
  const bot = word(said.bot_id, /^B[A-Z0-9]{5,20}$/), id = word(said.team_id, /^T[A-Z0-9]{5,20}$/);
  const info = bot ? await call(`${base}/api/bots.info`, { method: "POST", headers: { authorization: `Bearer ${value}`, "content-type": "application/x-www-form-urlencoded" }, body: `bot=${bot}` }, { signal, timeout: 8000 }) : null;
  const app = word(info?.json?.ok === true ? info.json.bot?.app_id : undefined, APP_ID);
  const short = v => (typeof v === "string" && v ? v.slice(0, 80) : undefined);
  return { ...(app ? { app } : {}), ...(id ? { team: { id, name: short(said.team) ?? id } } : {}), ...(short(said.user) ? { bot: short(said.user) } : {}) };
}

/**
 * Whether the channel's service accepts this token: { answer: "accepted" | "refused" | "unreachable" | "unchecked", why?, app?, team?, bot? }.
 * @param {"slack" | "discord" | "telegram"} channel
 * @param {"token" | "app_token"} kind
 * @param {string} value the token, already checked for its shape
 * @param {{ signal?: AbortSignal }} [opts]
 * @returns {Promise<{ answer: string, why?: string, app?: string, team?: { id: string, name: string }, bot?: string }>}
 */
export async function tokenAccepted(channel, kind, value, { signal } = {}) {
  if (channel === "slack") {
    const base = baseOf("ALTA_SLACK_API", "https://slack.com");
    if (!base) return { answer: "unchecked" };
    const method = kind === "app_token" ? "apps.connections.open" : "auth.test";
    const r = await call(`${base}/api/${method}`, { method: "POST", headers: { authorization: `Bearer ${value}`, "content-type": "application/x-www-form-urlencoded" } }, { signal });
    if (!r?.json || typeof r.json.ok !== "boolean") return { answer: "unreachable" };
    if (r.json.ok) return { answer: "accepted", ...(kind === "app_token" ? appOf(value) : await botOf(base, r.json, value, signal)) };
    return SLACK_REFUSED.has(r.json.error) ? { answer: "refused", ...(r.json.error === "missing_scope" ? { why: "scope" } : {}) } : { answer: "unreachable" };
  }
  if (channel === "discord") {
    const base = baseOf("ALTA_DISCORD_API", "https://discord.com");
    if (!base) return { answer: "unchecked" };
    const r = await call(`${base}/api/v10/users/@me`, { headers: { authorization: `Bot ${value}` } }, { signal });
    if (!r) return { answer: "unreachable" };
    return r.status === 200 ? { answer: "accepted" } : r.status === 401 || r.status === 403 ? { answer: "refused" } : { answer: "unreachable" };
  }
  if (channel === "telegram") {
    if (SANDBOX() && !process.env.ALTA_TELEGRAM_API) return { answer: "unchecked" };
    const buf = Buffer.from(value);
    try {
      const r = await tg(buf, "getMe", {}, { signal });
      return r.ok ? { answer: "accepted" } : r.code === 401 || r.code === 404 ? { answer: "refused" } : { answer: "unreachable" };
    } finally { buf.fill(0); }
  }
  return { answer: "unchecked" };
}
