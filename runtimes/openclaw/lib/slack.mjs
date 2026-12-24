// Slack's Web API, for the owner's own app (exec/channel-connect.mjs): who is in the workspace, its private channels.
// One method per call, POST slack.com/api/<method> with the bot token in the header, over HTTPS (docs.slack.dev/apis/web-api);
// the token is never in a log, a result or an error. Under ALTA_SANDBOX=1 the service is ALTA_SLACK_API (a fake), else
// nothing is asked.
//
//   people(token)      users.list: the persons of the workspace, never a bot, a guest of one channel or somebody gone.
//                      Slack has no way to say who made an app from its tokens, so the owner is one of these.
//   person(token, id)  users.info: the same, for one

import { setTimeout as sleep } from "node:timers/promises";

const SANDBOX = () => process.env.ALTA_SANDBOX === "1";
const base = () => (SANDBOX() ? process.env.ALTA_SLACK_API ?? null : "https://slack.com")?.replace(/\/+$/, "") ?? null;

/** Alta's own copy of the bot token, for the app's channels (exec/slack-rooms.mjs): OpenClaw's store is write-only. */
export const SLACK_KEYCHAIN = { service: "ai.altasystem.slack-bot", account: "default" };
export const USER = /^[UW][A-Z0-9]{5,20}$/;
/** Pages of 200 (Slack's advice): a workspace larger than this is cut, and said so (`more`). */
const PAGES = 25;

/**
 * One call: Slack's own answer ({ ok, error?, … }), or { ok: false, error: "unreachable" }. A limit reached is waited
 * for as Slack asks (Retry-After): once, or `waits` times for a run that makes many channels (about 20 a minute).
 * @param {string} token @param {string} method @param {Record<string, string | number | boolean>} [args]
 * @param {{ signal?: AbortSignal, timeout?: number, waits?: number }} [opts]
 * @returns {Promise<any>}
 */
export async function slack(token, method, args = {}, { signal, timeout = 20000, waits = 1 } = {}) {
  const at = base();
  if (!at) return { ok: false, error: "unreachable" };
  const body = new URLSearchParams(Object.fromEntries(Object.entries(args).map(([k, v]) => [k, String(v)]))).toString();
  for (let left = waits; ; left--) {
    const cut = AbortSignal.timeout(timeout);
    let r;
    try {
      r = await fetch(`${at}/api/${method}`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/x-www-form-urlencoded" }, body, signal: signal ? AbortSignal.any([signal, cut]) : cut });
    } catch { return { ok: false, error: "unreachable" }; }
    if (r.status === 429 && left > 0) {
      await sleep(Math.min(waits > 1 ? 120 : 30, Number(r.headers.get("retry-after")) || 1) * 1000, undefined, { signal }).catch(() => {});
      continue;
    }
    const json = /** @type {any} */ (await r.json().catch(() => null));
    return typeof json?.ok === "boolean" ? json : { ok: false, error: "unreachable" };
  }
}

const isPerson = u => !!u && USER.test(String(u.id)) && u.id !== "USLACKBOT" && !u.is_bot && !u.deleted && !u.is_restricted && !u.is_ultra_restricted;
const nameOf = u => [u.profile?.real_name, u.real_name, u.profile?.display_name, u.name].find(n => typeof n === "string" && n.trim())?.trim().slice(0, 80) ?? u.id;

/**
 * The persons of the workspace, by name: { people: [{ id, name }], more? }; null when Slack did not say.
 * @param {string} token @param {{ signal?: AbortSignal }} [opts]
 */
export async function people(token, { signal } = {}) {
  const found = [];
  let cursor = "";
  for (let n = 0; n < PAGES; n++) {
    const r = await slack(token, "users.list", { limit: 200, ...(cursor ? { cursor } : {}) }, { signal });
    if (!r.ok || !Array.isArray(r.members)) return null;
    found.push(...r.members.filter(isPerson).map(u => ({ id: String(u.id), name: nameOf(u) })));
    cursor = typeof r.response_metadata?.next_cursor === "string" ? r.response_metadata.next_cursor : "";
    if (!cursor) break;
  }
  return { people: found.sort((a, b) => a.name.localeCompare(b.name)), ...(cursor ? { more: true } : {}) };
}

/**
 * Whether this id is a person of the workspace: true, false, or null when Slack did not say.
 * @param {string} token @param {string} id @param {{ signal?: AbortSignal }} [opts]
 */
export async function person(token, id, { signal } = {}) {
  const r = await slack(token, "users.info", { user: id }, { signal });
  return r.ok ? isPerson(r.user) : r.error === "user_not_found" || r.error === "user_not_visible" ? false : null;
}
