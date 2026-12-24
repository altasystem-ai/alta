// Telegram's Bot API, for the steps of a group that OpenClaw has no command for: find the owner's group, read whether the
// bot may make topics there, make a topic per agent. Read in Telegram's Bot API (core.telegram.org/bots/api: getMe,
// getChat, getChatMember, createForumTopic; core.telegram.org/api/links: startgroup) and OpenClaw's docs (2026.12.11, docs/channels/telegram/setup.md "Privacy mode and
// group visibility", access-control.md "Group policy and allowlists").
//
// The token: Alta's own copy in the login keychain (channel.connect keeps it there, exec/channel-connect.mjs KEYCHAIN),
// read through `security find-generic-password -w` into a Buffer that is zeroed after use. It is only in the request's
// URL path to api.telegram.org (the Bot API has no other place for it), over HTTPS, and never in a log, a result or an
// error: every error is scrubbed of it. ALTA_TELEGRAM_API (a fake Bot API) is read only under ALTA_SANDBOX=1.
//
// One reader of a bot's updates at a time: OpenClaw's Gateway polls them (getUpdates), and a second reader gets 409
// Conflict. So nothing here reads the updates: the group is found in what OpenClaw itself writes in its log, and the bot
// goes on answering meanwhile (seen on a real OpenClaw 2026.12.19).

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { KEYCHAIN } from "../exec/channel-connect.mjs";
import { oc, say } from "./oc.mjs";

const API = "https://api.telegram.org";
const base = () => (process.env.ALTA_SANDBOX === "1" && process.env.ALTA_TELEGRAM_API ? process.env.ALTA_TELEGRAM_API : API).replace(/\/+$/, "");
const clean = s => String(s ?? "").replace(/[\x00-\x1f\x7f]/g, "").slice(0, 80);

/** The bot token Alta keeps (`item`: its keychain item, Telegram's by default; a Buffer, the caller zeroes it), or null: the keychain has none, or this is not a Mac. */
export function botTokenKept(item = KEYCHAIN) {
  const bin = process.env.ALTA_PLATFORM_SECURITY ?? (process.platform === "darwin" && process.env.ALTA_SANDBOX !== "1" ? "/usr/bin/security" : null);
  if (!bin) return Promise.resolve(null);
  return new Promise(res => {
    const parts = [];
    const p = spawn(bin, ["find-generic-password", "-s", item.service, "-a", item.account, "-w"], { stdio: ["ignore", "pipe", "ignore"] });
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

/** How many times a call that makes something waits for Telegram's limit (about 20 a minute in one group), and how long at most. */
const WAITS = 12, WAIT_MAX_S = 120;

/**
 * The same call, for a run that makes many things: a limit reached is waited for as Telegram asks (`retry_after`).
 * @param {Buffer} token @param {string} method @param {Record<string, any>} params @param {{ signal?: AbortSignal }} [opts]
 */
export async function tgWaiting(token, method, params, { signal } = {}) {
  for (let i = 0; ; i++) {
    const r = await tg(token, method, params, { signal });
    if (r.ok || r.code !== 429 || !(r.wait <= WAIT_MAX_S) || i >= WAITS || signal?.aborted) return r;
    await sleep(r.wait * 1000, undefined, { signal }).catch(() => {});
  }
}

/**
 * One Bot API call: { ok: true, result } or { ok: false, error, code }. The token never appears in what comes back.
 * @param {Buffer} token
 * @param {string} method
 * @param {Record<string, any>} [params]
 * @param {{ signal?: AbortSignal, timeout?: number }} [opts]
 * @returns {Promise<{ ok: boolean, result?: any, code?: number, error?: string, migrate?: any, wait?: number }>}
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
    return { ok: false, code: j?.error_code ?? r.status, error: scrub(j?.description ?? `HTTP ${r.status}`), migrate: j?.parameters?.migrate_to_chat_id, wait: Number(j?.parameters?.retry_after) || 1 };
  } catch (e) {
    return { ok: false, code: 0, error: signal?.aborted ? "cancelled" : scrub(`${e?.name ?? "Error"}: ${e?.cause?.code ?? e?.message ?? e}`) };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}

const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const CHAT = /^-[1-9][0-9]{4,20}$/;

/**
 * The groups OpenClaw met and answers in no way yet, newest first, from its own log (`openclaw logs --json`): a group the
 * bot was added to and that is not in its config is written there the moment it happens, and with each message. Read
 * only: OpenClaw goes on reading the bot's updates, and no message has to be sent for a group to be found. A group that
 * became a supergroup (Topics turned on) is given with its new id. Null when OpenClaw did not answer.
 * @param {{ signal?: AbortSignal }} [opts]
 * @returns {Promise<string[] | null>}
 */
export async function seenGroups({ signal } = {}) {
  const r = await oc(["logs", "--json", "--limit", "5000", "--max-bytes", "1000000"], { signal, timeout: 30000 });
  if (!r.ok) return null;
  const moved = new Map(), seen = new Map();
  let n = 0;
  for (const line of r.out.split("\n")) {
    if (!/room-not-allowed|skipping group message|Group migrated/.test(line)) continue;
    let e, raw;
    try { e = JSON.parse(line); raw = JSON.parse(e.raw); } catch { continue; }
    const f = isObj(raw?.["1"]) ? raw["1"] : {};
    const to = /Group migrated: .* (-\d+) \S+ (-\d+)$/.exec(String(e.message ?? ""));
    if (to) { moved.set(to[1], to[2]); seen.set(to[2], ++n); continue; }
    const id = e.message === "skipping group message" && f.reason === "not-allowed" ? String(f.chatId)
      : f.channel === "telegram" && f.reason === "room-not-allowed" ? String(f.conversationId) : null;
    if (id && CHAT.test(id)) seen.set(id, ++n);
  }
  const now = [...seen].sort((a, b) => b[1] - a[1]).map(([id]) => { for (let i = 0; i < 3 && moved.has(id); i++) id = moved.get(id); return id; });
  return [...new Set(now)];
}

/** One group as Telegram says it: { chat, title, forum, status, admin, manages }, or null when the bot is not in it, or the owner is not. */
async function groupNow(token, me, owner, chat, signal) {
  const user = String(me.id);
  let m = await tg(token, "getChatMember", { chat_id: chat, user_id: user }, { signal });
  if (!m.ok && m.migrate) { chat = String(m.migrate); m = await tg(token, "getChatMember", { chat_id: chat, user_id: user }, { signal }); }
  const status = m.ok ? m.result?.status : null;
  if (!status || status === "left" || status === "kicked") return null;
  // A group anybody else added the bot to is not the owner's: it is never taken.
  const o = await tg(token, "getChatMember", { chat_id: chat, user_id: owner }, { signal });
  if (!o.ok || ["left", "kicked"].includes(o.result?.status)) return null;
  const c = await tg(token, "getChat", { chat_id: chat }, { signal });
  if (!c.ok) return null;
  const admin = status === "creator" || status === "administrator";
  return { chat, title: clean(c.result?.title), forum: !!c.result?.is_forum, admin, manages: status === "creator" || (admin && !!m.result?.can_manage_topics) };
}

/**
 * The owner's group with the bot in it: the first of `known` (chat ids kept or already in OpenClaw's config) that still
 * holds, else the newest one OpenClaw met. `skip`: chats that are another group's. `{ ok: false }` when nothing answered.
 * @param {{ token: Buffer, me: any, owner: string, known?: string[], skip?: Set<string>, signal?: AbortSignal }} o
 */
export async function ownerGroup({ token, me, owner, known = [], skip = new Set(), signal }) {
  for (const chat of known) {
    const g = await groupNow(token, me, owner, chat, signal);
    if (g) return { ok: true, group: g };
  }
  const seen = await seenGroups({ signal });
  if (!seen) return { ok: false, group: null };
  for (const chat of seen.filter(c => !skip.has(c) && !known.includes(c)).slice(0, 8)) {
    const g = await groupNow(token, me, owner, chat, signal);
    if (g && !skip.has(g.chat)) return { ok: true, group: g };
  }
  return { ok: true, group: null };
}

/**
 * What a person does in Telegram for the bot to work in a group (a bot cannot do it: the Bot API has no such method), in
 * order, each ticked from what Telegram says (core/runs/card.ts `todo`). `topics`: the bot makes topics there.
 */
export function groupTodo(group, me, { topics }) {
  const bot = clean(me?.username) || "bot";
  // The link opens Telegram on the choice of the group and asks for the right in the same screen.
  const add = `https://t.me/${bot}?startgroup=alta&admin=manage_topics`;
  const where = group?.title ? say(`“${group.title}”`, `« ${group.title} »`) : say("the group", "le groupe");
  return [
    { id: "group", unseen: true, done: !!group, title: say("Create a group in Telegram", "Créer un groupe dans Telegram"),
      text: say(`New group, then a name, such as “Alta”. If Telegram asks for a member: @${bot}.`, `Nouveau groupe, puis un nom, par exemple « Alta ». Si Telegram demande un membre : @${bot}.`),
      link: { url: "tg://new/group", label: say("Open Telegram", "Ouvrir Telegram") } },
    { id: "bot", done: !!group, title: say("Add the bot to the group", "Ajouter le bot au groupe"),
      text: say(`Pick the group in the list, then confirm. @${bot} only sees the groups it is added to.`, `Choisir le groupe dans la liste, puis confirmer. @${bot} ne voit que les groupes où il est ajouté.`),
      link: { url: add, label: say(`Add @${bot}`, `Ajouter @${bot}`) } },
    ...(topics ? [{ id: "topics", done: !!group?.forum, title: say(`Turn on Topics in ${where.en}`, `Activer les sujets dans ${where.fr}`),
      text: say("Open the group, tap its name at the top, then Edit, Topics.", "Ouvrir le groupe, toucher son nom en haut, puis Modifier, Sujets (Topics).") }] : []),
    { id: "admin", done: !!(topics ? group?.manages : group?.admin), title: say(topics ? "Let the bot manage the topics" : "Make the bot an admin", topics ? "Laisser le bot gérer les sujets" : "Rendre le bot administrateur"),
      text: group?.admin
        ? say(`@${bot} is an admin, without the right “Manage topics”: turn it on, then save.`, `@${bot} est administrateur, sans le droit « Gérer les sujets » : l'activer, puis enregistrer.`)
        : say(`Pick ${where.en}, keep “Manage topics” on, then confirm.`, `Choisir ${where.fr}, laisser « Gérer les sujets » activé, puis confirmer.`),
      link: { url: add, label: say(`Give the right to @${bot}`, `Donner le droit à @${bot}`) } },
  ];
}
/** The first thing left to do, as one line, or null. */
export const missing = todo => { const t = todo.find(x => !x.done); return t ? say(`${t.title.en}: ${t.text.en}`, `${t.title.fr} : ${t.text.fr}`) : null; };
