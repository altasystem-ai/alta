// Telegram's Bot API, for the steps of a group that OpenClaw has no command for (the engine's alta-bootstrap does the
// same, O7 and O8): find the group the owner sends /start in, read whether the bot may read it and make topics there,
// make a topic per agent. Read in Telegram's Bot API (core.telegram.org/bots/api: getMe, getUpdates, getChat,
// getChatMember, createForumTopic) and OpenClaw's docs (2026.12.11, docs/channels/telegram/setup.md "Privacy mode and
// group visibility", access-control.md "Group policy and allowlists").
//
// The token: Alta's own copy in the login keychain (channel.connect keeps it there, exec/channel-connect.mjs KEYCHAIN),
// read through `security find-generic-password -w` into a Buffer that is zeroed after use. It is only in the request's
// URL path to api.telegram.org (the Bot API has no other place for it), over HTTPS, and never in a log, a result or an
// error: every error is scrubbed of it. ALTA_TELEGRAM_API (a fake Bot API) is read only under ALTA_SANDBOX=1.
//
// One reader of a bot's updates at a time: OpenClaw's Gateway polls them (getUpdates) while its Telegram channel is on,
// and a second reader gets 409 Conflict. So finding a group pauses OpenClaw's Telegram channel
// (`config set channels.telegram.enabled false`, its hot reload stops the poller), reads the updates, then turns it
// back on. The updates read meanwhile are the /start of the group; any other message sent to the bot in that window is
// confirmed by Alta's read and OpenClaw never sees it (the card says so).

import { spawn } from "node:child_process";
import { KEYCHAIN } from "../exec/channel-connect.mjs";
import { oc, ocJson } from "./oc.mjs";

const API = "https://api.telegram.org";
const base = () => (process.env.ALTA_SANDBOX === "1" && process.env.ALTA_TELEGRAM_API ? process.env.ALTA_TELEGRAM_API : API).replace(/\/+$/, "");
const clean = s => String(s ?? "").replace(/[\x00-\x1f\x7f]/g, "").slice(0, 80);

/** The bot token Alta keeps (a Buffer, the caller zeroes it), or null: the keychain has none, or this is not a Mac. */
export function botTokenKept() {
  const bin = process.env.ALTA_PLATFORM_SECURITY ?? (process.platform === "darwin" && process.env.ALTA_SANDBOX !== "1" ? "/usr/bin/security" : null);
  if (!bin) return Promise.resolve(null);
  return new Promise(res => {
    const parts = [];
    const p = spawn(bin, ["find-generic-password", "-s", KEYCHAIN.service, "-a", KEYCHAIN.account, "-w"], { stdio: ["ignore", "pipe", "ignore"] });
    p.stdout.on("data", d => parts.push(d));
    p.on("error", () => res(null));
    p.on("close", code => {
      const all = Buffer.concat(parts);
      for (const x of parts) x.fill(0);
      let e = all.length;
      while (e > 0 && (all[e - 1] === 0x0a || all[e - 1] === 0x0d || all[e - 1] === 0x20)) e--;
      if (code !== 0 || e === 0) { all.fill(0); res(null); return; }
      const t = Buffer.from(all.subarray(0, e));
      all.fill(0);
      res(t);
    });
  });
}

/**
 * One Bot API call: { ok: true, result } or { ok: false, error, code }. The token never appears in what comes back.
 * @param {Buffer} token
 * @param {string} method
 * @param {Record<string, any>} [params]
 * @param {{ signal?: AbortSignal, timeout?: number }} [opts]
 * @returns {Promise<{ ok: boolean, result?: any, code?: number, error?: string, migrate?: any }>}
 */
export async function tg(token, method, params = {}, { signal, timeout = 20000 } = {}) {
  const t = token.toString("utf8");
  const scrub = s => String(s ?? "").split(t).join("<token>").slice(0, 200);
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  const timer = setTimeout(stop, timeout);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    const body = new URLSearchParams(Object.entries(params).map(([k, v]) => /** @type {[string, string]} */ ([k, typeof v === "string" ? v : JSON.stringify(v)])));
    const r = await fetch(`${base()}/bot${t}/${method}`, { method: "POST", body, signal: ctl.signal });
    const j = /** @type {any} */ (await r.json().catch(() => ({})));
    if (j?.ok) return { ok: true, result: j.result };
    return { ok: false, code: j?.error_code ?? r.status, error: scrub(j?.description ?? `HTTP ${r.status}`), migrate: j?.parameters?.migrate_to_chat_id };
  } catch (e) {
    return { ok: false, code: 0, error: signal?.aborted ? "cancelled" : scrub(`${e?.name ?? "Error"}: ${e?.cause?.code ?? e?.message ?? e}`) };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

/**
 * Pauses OpenClaw's Telegram channel when it is on; resolves whether it was (so the caller turns it back on).
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function pausePolling({ signal } = {}) {
  const cur = await ocJson(["config", "get", "channels.telegram.enabled", "--json"], { signal, timeout: 20000 });
  if (cur.json !== true) return false;
  await oc(["config", "set", "channels.telegram.enabled", "false", "--strict-json"], { signal, timeout: 30000 });
  await new Promise(r => setTimeout(r, Number(process.env.ALTA_TG_RELOAD_MS ?? 3000)));
  return true;
}
export const resumePolling = () => oc(["config", "set", "channels.telegram.enabled", "true", "--strict-json"], { timeout: 30000 });

/** The fix for a group the bot cannot use yet, in both languages, or null when it can. `topics`: the bot makes topics there. */
export function groupFix(chat, member, me, { topics }) {
  const where = chat?.title ? { en: `“${clean(chat.title)}”`, fr: `« ${clean(chat.title)} »` } : { en: "the group", fr: "le groupe" };
  const bot = `@${clean(me?.username) || "bot"}`;
  const st = member?.status;
  if (!chat || !st || st === "left" || st === "kicked") return { en: `${bot} is not in ${where.en}: add it to the group again.`, fr: `${bot} n'est pas dans ${where.fr} : l'ajouter de nouveau au groupe.` };
  if (topics && !chat.is_forum) return { en: `Topics are off in ${where.en}: in the group's settings, turn Topics on.`, fr: `Les sujets sont désactivés dans ${where.fr} : dans les réglages du groupe, activer les sujets.` };
  const admin = st === "creator" || st === "administrator";
  if (topics && !(st === "creator" || (admin && member.can_manage_topics))) {
    return admin
      ? { en: `${bot} is an admin of ${where.en} without “Manage topics”: in the group's settings, Administrators, ${bot}, turn “Manage topics” on.`, fr: `${bot} est admin de ${where.fr} sans « Gérer les sujets » : dans les réglages du groupe, Administrateurs, ${bot}, activer « Gérer les sujets ».` }
      : { en: `${bot} is in ${where.en} but not an admin: in the group's settings, Administrators, add ${bot} with “Manage topics”.`, fr: `${bot} est dans ${where.fr} sans être admin : dans les réglages du groupe, Administrateurs, ajouter ${bot} avec « Gérer les sujets ».` };
  }
  // A bot that is not an admin, with Telegram's privacy mode on, receives only the commands of a group.
  if (!admin && !me?.can_read_all_group_messages) return { en: `${bot} does not read ${where.en}: make it an admin of the group.`, fr: `${bot} ne lit pas ${where.fr} : le rendre admin du groupe.` };
  return null;
}

/**
 * Waits up to `wait` ms for a /start (or /start@bot) sent in a group by a person, in a group that `skip` does not hold.
 * Resolves { ok: true, chat: "<id>", sender: "<user id>", title } or { ok: false, error }. Follows a group that became
 * a supergroup (its id changes when Topics are turned on). The caller pauses OpenClaw's poller first.
 * @param {Buffer} token
 * @param {any} me
 * @param {{ wait?: number, skip?: Set<string>, signal?: AbortSignal }} [opts]
 */
export async function findGroup(token, me, { wait = 180000, skip = new Set(), signal } = {}) {
  const deadline = Date.now() + wait;
  const user = String(me?.username ?? "").toLowerCase();
  const moved = new Map();
  let offset, conflicts = 0;
  while (Date.now() < deadline) {
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    const secs = Math.max(0, Math.min(10, Math.floor((deadline - Date.now()) / 1000)));
    const r = await tg(token, "getUpdates", { timeout: String(secs), allowed_updates: ["message"], ...(offset !== undefined ? { offset: String(offset) } : {}) }, { signal, timeout: (secs + 10) * 1000 });
    if (!r.ok) {
      if (r.code === 409 && ++conflicts < 30) { await new Promise(x => setTimeout(x, 1000)); continue; }
      return { ok: false, error: r.code === 409 ? "another program reads the bot's messages: stop it, then try again" : `Telegram did not answer (${r.error})` };
    }
    for (const u of r.result ?? []) {
      offset = Math.max(offset ?? 0, Number(u.update_id ?? 0) + 1);
      const m = u.message ?? {};
      const c = m.chat ?? {};
      if (m.migrate_to_chat_id) { moved.set(String(c.id), String(m.migrate_to_chat_id)); continue; }
      if (c.type !== "group" && c.type !== "supergroup") continue;
      const word = String(m.text ?? "").trim().split(/\s+/)[0].toLowerCase();
      if (word !== "/start" && word !== `/start@${user}`) continue;
      if (m.from?.is_bot || !Number.isInteger(m.from?.id)) continue;
      let chat = String(c.id);
      for (let i = 0; i < 3 && moved.has(chat); i++) chat = moved.get(chat);
      if (skip.has(chat)) continue;
      // Confirms the updates read up to this /start, so OpenClaw, once back, does not answer it a second time.
      await tg(token, "getUpdates", { offset: String(Number(u.update_id) + 1), limit: "1", timeout: "0" }, { signal });
      return { ok: true, chat, sender: String(m.from.id), title: clean(c.title) };
    }
  }
  return { ok: false, error: "no /start came from a new group in time" };
}
