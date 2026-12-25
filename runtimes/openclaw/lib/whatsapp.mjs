// WhatsApp in OpenClaw: who may write to the agents, then the phone linked by a QR code (exec/channel-connect.mjs runs it,
// checks/channel.mjs reads it).
//
// The number is the owner's own, so whoever writes to it is one of their contacts. OpenClaw's default (`dmPolicy:
// "pairing"`) answers each of them with a pairing code. The settings written here, before any QR code is asked
// (docs/channels/whatsapp.md "Personal-number and self-chat behavior"), leave the owner's chat with themselves alone: no
// code, no answer, no group. OpenClaw adds the owner's number to `allowFrom` once linked; until then the list is empty
// and nobody is let in. Settings that cannot be written and read back stop the run: a phone is never linked to an open
// account.
//
// The QR login is the Gateway's own, the one OpenClaw's Control UI uses (`openclaw gateway call web.login.start` then
// `web.login.wait`, scope operator.admin): the QR code comes back as a PNG data URL, shown in the page through the run's
// `live` state (never a terminal text), and replaced as WhatsApp renews it (`wait` returns the new one; an expired login
// starts again). A Gateway busy applying a config change is waited for, and restarted once when it stays so
// (`openclaw gateway restart`). The QR is the pairing code the phone scans, shown on screen: not a secret.

import { setTimeout as sleep } from "node:timers/promises";
import lock from "../exec/link.mjs";
import { errorLine, oc, say, setting } from "./oc.mjs";
import { apart, choice, together } from "./whatsapp-reading.mjs";

// What an agent starts by itself is the other half: OpenClaw lets a message to any group id leave. Alta's plugin in
// OpenClaw (../plugin/outbound.mjs) holds every message to anyone but the owner's own chat and the agents' groups; it is
// put in before the QR code (exec/link.mjs).

/** Who may write to the agents on WhatsApp once linked: the number itself, in its own chat. Nobody else, no group. */
export const WA_CLOSED = { dmPolicy: "allowlist", allowFrom: [], groupPolicy: "disabled", selfChatMode: true };
/**
 * Who a config already closed lets in: its own list, which is a choice made there (the owner's number, that OpenClaw
 * adds once the phone is linked, and whoever was added since). A config that was open has made no such choice: nobody.
 */
const letIn = c => (c?.dmPolicy === "allowlist" && Array.isArray(c.allowFrom) && !c.allowFrom.includes("*") ? c.allowFrom : []);
/** The agents' groups stay (exec/whatsapp-groups.mjs): a list of groups, where only who is let in may write. */
const ownGroups = c => c?.groupPolicy === "allowlist" && Array.isArray(c.groupAllowFrom) && c.groupAllowFrom.length > 0 && c.groupAllowFrom.every(n => letIn(c).includes(n));
const closedWith = c => ({ ...WA_CLOSED, allowFrom: letIn(c), ...(ownGroups(c) ? { groupPolicy: "allowlist" } : {}) });
/** The writes that close WhatsApp: at the channel's root, and in each named account, whose own settings win over it. */
export const closedWrites = (config = null) => [["channels.whatsapp", config], ...Object.entries(config?.accounts ?? {}).map(([id, c]) => [`channels.whatsapp.accounts.${id}`, c])]
  .flatMap(([where, c]) => Object.entries(closedWith(c)).map(([k, value]) => ({ path: `${where}.${k}`, value })));
const ACCOUNT_ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Who else than its owner a WhatsApp config lets write to the agents, or answers with a pairing code: "contacts",
 * "groups", or null (closed). Absent settings are OpenClaw's defaults, which are open. Groups on a list are a choice.
 */
export function openTo(config) {
  const own = c => (["allowlist", "disabled"].includes(c.dmPolicy) && !(c.allowFrom ?? []).includes("*") ? (["allowlist", "disabled"].includes(c.groupPolicy) && !(c.groupAllowFrom ?? []).includes("*") ? null : "groups") : "contacts");
  const root = config && typeof config === "object" ? config : {};
  // An account's own settings win over the channel's.
  const named = Object.values(root.accounts ?? {}).map(a => own({ ...root, ...a }));
  return [own(root), ...named].find(Boolean) ?? null;
}

/** The same of OpenClaw's config now; undefined when it did not answer. */
export async function openNow(signal) {
  const r = await setting("channels.whatsapp", signal);
  return r ? openTo(r.value) : undefined;
}

/** Closes WhatsApp, trusted by what the config then says. { ok } or { ok: false, aborted }. */
async function close(signal) {
  const got = await setting("channels.whatsapp", signal);
  // Not read: closing it now would drop who was let in, and the agents' groups.
  if (!got) return { ok: false, aborted: !!signal?.aborted, unread: true };
  const before = got.value && typeof got.value === "object" ? got.value : null;
  const ids = Object.keys(before?.accounts ?? {});
  if (!ids.every(id => ACCOUNT_ID.test(id))) return { ok: false, aborted: false };
  const w = await oc(["config", "set", "--batch-json", JSON.stringify(closedWrites(before))], { signal, timeout: 90000, quiet: true });
  if (w.aborted) return { ok: false, aborted: true };
  const now = (await setting("channels.whatsapp", signal))?.value;
  const held = (c, was) => !!c && Object.entries(closedWith(was)).every(([k, v]) => JSON.stringify(c[k]) === JSON.stringify(v));
  return { ok: held(now, before) && Object.keys(now.accounts ?? {}).every(id => held(now.accounts[id], before?.accounts?.[id])), aborted: !!signal?.aborted };
}

/** The Gateway's QR login (WhatsApp): `--params` is JSON built here from constants and the QR shown. */
const gatewayCall = (method, timeout) => ["gateway", "call", method, "--admin", "--json", "--timeout", String(timeout), "--params"];
export const QR = {
  start: gatewayCall("web.login.start", 45000),
  wait: gatewayCall("web.login.wait", 35000),
  /** How long `wait` waits for a scan or a new QR, how long the whole link may take, how many failed calls in a row. */
  waitMs: 20000, totalMs: 6 * 60 * 1000, tries: 6,
  /** How long a busy Gateway is waited for before it is restarted (once). */
  busyMs: Number(process.env.ALTA_QR_BUSY_MS) || 20000,
};
/** A QR code as the Gateway gives it: a PNG data URL of a sane size, or null. */
export function qrImage(v) {
  return typeof v === "string" && v.length < 200000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(v) ? v : null;
}
/** The words of a login that never reached WhatsApp's servers. */
const NO_NETWORK = /WebSocket Error|ENOTFOUND|ECONN|ETIMEDOUT|EAI_AGAIN|timed out waiting|network|Opening handshake/i;
/** The JSON object a command printed (the last line that starts one onwards, when something printed before it). */
export function jsonOut(out) {
  const text = String(out ?? "").trim();
  try { return JSON.parse(text); } catch { /* something printed before it */ }
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].startsWith("{")) continue;
    try { return JSON.parse(lines.slice(i).join("\n")); } catch { /* not this one */ }
  }
  return null;
}
/**
 * One call of the Gateway's QR login. A refusal comes as JSON too ({ ok: false, error: { message, details } }):
 * `said` is its message, `busy` that the Gateway is still applying a config change (it refuses setup calls until
 * then).
 */
async function qrCall(base, params, signal) {
  const r = await oc([...base, JSON.stringify(params)], { signal, timeout: 60000 });
  const j = jsonOut(r.out);
  const refused = j && j.ok === false && j.error ? j.error : null;
  return { ...r, json: r.ok && !refused ? j : null, said: refused?.message ?? (r.ok ? undefined : errorLine(r.err)), busy: refused?.details?.code === "SETUP_ADMISSION_BUSY" };
}

/**
 * WhatsApp: the plugin when missing, then the Gateway's QR login until the phone scanned it. Each QR goes to the page
 * (`ctx.live`, phase `qr`); a renewed one replaces it; an expired login starts a new one, until `QR.totalMs`.
 */
export async function link(ctx, plugin) {
  const { signal, log } = ctx;
  const live = v => { try { ctx.live?.(v); } catch { /* the page only */ } };
  const label = say("WhatsApp", "WhatsApp");
  live({ flow: "whatsapp", phase: "starting", label });
  // The phases of the card (core/runs/phases.ts WHATSAPP_PHASES).
  ctx.progress?.("plugin");
  const here = await plugin.here(signal);
  if (here === false) {
    const r = await oc(plugin.install, { signal, timeout: 300000, quiet: true });
    if (!r.ok) { log?.("plugin not installed"); return { ok: false, error: r.aborted ? "cancelled" : "OpenClaw could not add its WhatsApp plugin: check the internet connection, then try again" }; }
    apart();
    log?.("plugin installed");
  }
  ctx.progress?.("close");
  const closed = await close(signal);
  if (!closed.ok) {
    log?.("WhatsApp not closed to other people: no QR code asked");
    return { ok: false, error: closed.aborted ? "cancelled" : closed.unread ? "OpenClaw did not say who may write on WhatsApp now, so nothing was changed: try again in a moment" : "OpenClaw did not keep the setting that leaves the contacts out, so the phone was not linked" };
  }
  // The plugin that holds what an agent starts by itself: without it, no phone is linked.
  const held = await lock.run({}, { signal, log });
  if (!held.ok) {
    log?.("WhatsApp messages to other people not held: no QR code asked");
    return { ok: false, error: signal?.aborted ? "cancelled" : "Alta could not put in OpenClaw what keeps the agents from writing to other people, so the phone was not linked" };
  }
  log?.("closed to everyone but the owner's own chat");
  // Access to the messages given: whoever reads them must be there when the phone sends its recent past.
  if (choice().on) {
    const read = await together({ signal, log });
    if (!read.ok) return read;
  }
  // Said at once: the first answer can take a while, and a run that prints nothing reads as one that does nothing.
  ctx.progress?.("code");
  log?.("asking OpenClaw for the QR code");
  const until = Date.now() + QR.totalMs;
  let qr = null, key, force = false, failed = 0, said = "";
  let busySince = 0, restarted = false;
  const fail = async (what) => {
    failed++; said = what || said;
    if (failed >= QR.tries) return true;
    await sleep(Math.min(3000, 300 * 2 ** failed), undefined, { signal }).catch(() => {});
    return false;
  };
  while (Date.now() < until) {
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (!qr) {
      const s = await qrCall(QR.start, { channel: "whatsapp", timeoutMs: 30000, ...(force ? { force: true } : {}) }, signal);
      if (s.aborted) return { ok: false, error: "cancelled" };
      force = false;
      if (s.json?.connected === true) { log?.("already linked"); live(null); return { ok: true, set: true, way: "page" }; }
      if (s.busy) {
        // The Gateway is applying a config change: wait for it; one that stays so is stuck (a reload it gave up), and
        // only its restart frees it. Once.
        if (!busySince) { busySince = Date.now(); log?.(`OpenClaw is busy: waiting for it, up to ${Math.round(QR.busyMs / 1000)} s, then restarting it`); }
        const waited = Date.now() - busySince;
        if (restarted && waited >= 3 * QR.busyMs) { said = s.said; failed = QR.tries; break; }
        if (!restarted && waited >= QR.busyMs) {
          restarted = true; busySince = Date.now();
          log?.("OpenClaw stayed busy: restarting it");
          const g = await oc(["gateway", "restart"], { signal, timeout: 120000, quiet: true });
          if (g.aborted) return { ok: false, error: "cancelled" };
          log?.("OpenClaw restarted: asking for the QR code again");
          continue;
        }
        await sleep(Math.min(3000, QR.busyMs / 4), undefined, { signal }).catch(() => {});
        continue;
      }
      qr = qrImage(s.json?.qrDataUrl);
      if (!qr) { if (await fail(s.json?.message ?? s.said)) break; continue; }
      key = typeof s.json?.sessionKey === "string" ? s.json.sessionKey : undefined;
      failed = 0;
      log?.("QR shown");
      ctx.progress?.("scan");
      live({ flow: "whatsapp", phase: "qr", label, qr });
    }
    const wait = () => qrCall(QR.wait, { channel: "whatsapp", timeoutMs: QR.waitMs, currentQrDataUrl: qr, ...(key ? { sessionKey: key } : {}) }, signal);
    // The scan is the person's: meanwhile every other action goes on.
    const w = await (ctx.person ? ctx.person(wait) : wait());
    if (w.aborted) return { ok: false, error: "cancelled" };
    if (!w.ok || !w.json) { qr = null; if (await fail(w.said)) break; continue; }
    if (w.json.connected === true) { log?.("linked"); live({ flow: "whatsapp", phase: "checking", label }); return { ok: true, set: true, way: "page" }; }
    if (w.json.code === "qr-expired" || w.json.code === "signed-out") { qr = null; force = w.json.code === "signed-out"; continue; }
    const next = qrImage(w.json.qrDataUrl);
    if (next) { qr = next; live({ flow: "whatsapp", phase: "qr", label, qr }); continue; }
    if (w.json.code !== "wait-timeout") { qr = null; if (await fail(w.json.message)) break; }
  }
  log?.("not linked");
  if (failed < QR.tries) return { ok: false, error: "the QR code was not scanned in time: try again when the phone is at hand" };
  // What OpenClaw said goes in the run's log (Details), not in the sentence.
  if (said) log?.(`OpenClaw said: ${String(said).slice(0, 200)}`);
  return { ok: false, error: NO_NETWORK.test(said) ? "WhatsApp could not be reached from this machine: check the internet connection, then try again" : "OpenClaw gave no WhatsApp QR code: try again in a moment" };
}
