// What the plugin `alta-link` (../plugin) tells Alta, and what Alta tells it (docs/standards/alta-runtime-0.1.md §3.7):
//
//   events { after? }        the facts the plugin wrote down since `after`, oldest first: { events, last }, or
//                            "unknown" when the plugin never ran here
//   limits.set { limits }    the owner's caps and today's count, for the plugin to hold between agents
//   alerts.set { plan }       the owner's modes for the days ahead (alta-alerts-0.1 §4)
//   alerts { after? }         what the plugin sent without a sound, and the answers of the people asked, since `after`
//   alerts.ask { … }          a message for a person, with its answers as buttons (../plugin/ask.mjs): the message in a file, its
//                             id alone to the plugin (`openclaw gateway call alta-link.ask`), so that no word of it is in argv
//   alerts.places { owner }   the Telegram groups of OpenClaw's config where someone else than the owner may answer
//   linkState()              is the plugin loaded in the Gateway, in the version this adapter ships?
//   lockState()              does a running Gateway have the part of it that keeps the agents from writing to others?
//
// Files under <OpenClaw's home>/alta/. Only `alerts.ask` and `alerts.places` run a program.

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeHome } from "../../lib/home.mjs";
import { alive, dropAsk, factsSince, json, PLUGIN, quietSince, read, writeAsk, writeLimits, writePlan } from "../../lib/link.mjs";
import { manifest } from "./manifest.mjs";
import { oc, setting, why } from "./oc.mjs";
import { botTokenKept } from "./telegram.mjs";
import { tg } from "../../lib/telegram.mjs";

export { PLUGIN };
/** The plugin's folder, as this adapter ships it. */
export const pluginDir = join(dirname(fileURLToPath(import.meta.url)), "..", "plugin");
export const shipped = () => json(read(join(pluginDir, "package.json"))).version;

const folder = profile => join(runtimeHome(manifest, profile).home, "alta");
const file = (name, profile) => join(folder(profile), name);
const placed = profile => join(runtimeHome(manifest, profile).home, "extensions", PLUGIN);
const inPlace = profile => json(read(join(placed(profile), "package.json")));
/** Does a running Gateway have the plugin loaded, in the version that is in OpenClaw? */
function loaded(there, profile) {
  const l = json(read(file("link.json", profile)));
  return !!l && l.version === there.version && Number.isInteger(l.pid) && alive(l.pid);
}

export const events = (i, ctx = {}) => (existsSync(file("link.json", ctx.profile)) ? factsSince(folder(ctx.profile), i) : "unknown");
export const setLimits = (i, ctx = {}) => writeLimits(folder(ctx.profile), i);
export const quietSent = (i, ctx = {}) => (existsSync(file("link.json", ctx.profile)) ? quietSince(folder(ctx.profile), i) : "unknown");
export const setPlan = (i, ctx = {}) => writePlan(folder(ctx.profile), i);

/** @param {any} i @param {{ signal?: AbortSignal, profile?: any }} [ctx] */
export async function askPerson(i, { signal, profile } = {}) {
  if (linkState(profile) !== "linked") return { error: "the plugin alta-link is not in a running Gateway", code: "RuntimeRefused" };
  const dir = folder(profile), w = writeAsk(dir, i);
  if (w.error) return w;
  const r = await oc(["gateway", "call", "alta-link.ask", "--admin", "--json", "--timeout", "30000", "--params", JSON.stringify({ id: i.id })], { signal, timeout: 40000 });
  if (r.ok) return {};
  dropAsk(dir, i.id);
  return { error: why(r, "the message could not be sent"), code: "RuntimeRefused" };
}

const bare = s => String(s).trim().replace(/^(telegram|tg):/i, "");
/**
 * The groups where a tap is taken from someone else than the owner. OpenClaw takes one as it takes a message: from a sender of
 * the group's own list, or of `groupAllowFrom`, unless its policy is open (docs/channels/telegram/access-control.md).
 */
export function placesOf(telegram, owner, titles = {}) {
  const buttons = telegram?.capabilities?.inlineButtons;
  if (buttons === "off" || buttons === "dm") return [];
  return Object.entries(telegram?.groups ?? {}).flatMap(([to, g]) => {
    const policy = g?.groupPolicy ?? telegram.groupPolicy ?? "allowlist", senders = (g?.allowFrom ?? (policy === "open" ? ["*"] : telegram.groupAllowFrom ?? telegram.allowFrom ?? [])).map(bare);
    if (!/^-[1-9]\d{4,20}$/.test(to) || g?.enabled === false || policy === "disabled" || !senders.some(s => s === "*" || s !== bare(owner ?? ""))) return [];
    return [{ channel: "telegram", to, ...(titles[to] ? { title: titles[to] } : {}) }];
  });
}
/** @param {any} i @param {{ signal?: AbortSignal }} [ctx] */
export async function places(i, { signal } = {}) {
  const t = await setting("channels.telegram", signal);
  if (!t) return { error: "OpenClaw did not answer", code: "RuntimeRefused" };
  // The titles Alta kept of the groups it set up (exec/channel-group.mjs), else Telegram's own (getChat).
  const map = json(read(join(runtimeHome(manifest).home, "alta-groups.json"))) ?? {};
  const found = placesOf(t.value, i?.owner?.telegram, Object.fromEntries(Object.values(map).filter(g => g?.chat && g.title).map(g => [g.chat, g.title])));
  const token = found.some(p => !p.title) ? await botTokenKept() : null;
  if (token) try {
    for (const p of found.filter(x => !x.title).slice(0, 10)) { const c = await tg(token, "getChat", { chat_id: p.to }, { signal, timeout: 5000 }); if (c.ok && c.result?.title) p.title = String(c.result.title).slice(0, 80); }
  } finally { token.fill(0); }
  return { places: found };
}

/** When a Gateway last loaded the plugin, another one at each load; null when none ever did. */
export const loadedAt = profile => json(read(file("link.json", profile)))?.at ?? null;

/**
 * "linked"; "old" (another version than the one shipped); "absent" (not in OpenClaw); "stopped" (in OpenClaw, but no
 * running Gateway has it loaded: the Gateway is down, or its owner turned the plugin off); "none" (no OpenClaw here).
 */
export function linkState(profile) {
  if (!existsSync(join(runtimeHome(manifest, profile).home, "openclaw.json"))) return "none";
  const there = inPlace(profile);
  if (!there) return "absent";
  if (there.version !== shipped()) return "old";
  return loaded(there, profile) ? "linked" : "stopped";
}

/**
 * The lock on WhatsApp (../plugin/outbound.mjs), read in the plugin that is in OpenClaw whatever its version: "held";
 * "absent" (no plugin in OpenClaw); "unknown" (no running Gateway has it loaded, or it has no such part).
 */
export function lockState(profile) {
  const there = inPlace(profile);
  if (!there) return "absent";
  return existsSync(join(placed(profile), "outbound.mjs")) && loaded(there, profile) ? "held" : "unknown";
}
