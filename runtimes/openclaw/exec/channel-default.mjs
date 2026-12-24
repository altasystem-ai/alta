// Step runtime.bind { kind: "channel", provider, primary: true } (verb `bind { kind: "channel", provider, primary: true,
// args: { to } }`, RFC 0041; the server adds `to` to the step's arguments): OpenClaw sends the messages no conversation
// asked for (automations, alerts) to the person paired on that channel. Alta kept that person's address at the pairing
// (`who`) and gives it as `to`; OpenClaw itself never sends to a pairing approval on its own ("DM pairing-store
// approvals are not fallback recipients", docs/automation/cron-jobs/delivery.md of OpenClaw 2026.12). Commands
// (`openclaw config get|set|unset --help`):
//
//   probe   openclaw config get cron.delivery --json                         the destination before (unset exits 1)
//   run     openclaw config set cron.delivery <json> --strict-json            { channel, to } (the route fields only:
//                                                                            OpenClaw 2026.12.16 refuses any other key)
//   undo    openclaw config set cron.delivery <before> --strict-json, or openclaw config unset cron.delivery
//
// WhatsApp has no pairing: its owner is the number linked, which OpenClaw says itself (`openclaw channels status
// --channel whatsapp --json`, `self.e164`). The messages go to that number's chat with itself, and `to` is never given.
//
// `to` as OpenClaw writes a recipient of each channel: Telegram the user id, Slack and Discord `user:<id>`, WhatsApp the
// number. A job that
// names its own route keeps it. The address never reaches the page: the card shows "the person paired on Telegram" in
// its place, and the probe answers only whether the destination is already that one. Proof: the
// `channel { id, state: "default" }` check (checks/channel.mjs).

import { selfOf } from "../lib/linked.mjs";
import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

export const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];
const LABEL = { telegram: "Telegram", whatsapp: "WhatsApp", slack: "Slack", discord: "Discord" };
const WHO = /^[A-Za-z0-9+:@._-]{1,128}$/;
const PATH = "cron.delivery";
/** What a card shows in place of the address. */
const PAIRED = "<the person paired>", OWN = "<the number linked>";
const hidden = a => (a.provider === "whatsapp" ? OWN : PAIRED);

/** The recipient OpenClaw takes for the person paired on a channel. */
export function target(channel, who) {
  const id = String(who).replace(/^(user|channel):/, "");
  return channel === "slack" || channel === "discord" ? `user:${id}` : id;
}
/** WhatsApp's own number, as OpenClaw says it now; null when no phone is linked. */
export async function ownNumber(signal) {
  const r = await ocJson(["channels", "status", "--channel", "whatsapp", "--json"], { signal, timeout: 30000 });
  return r.ok ? selfOf(r.json) : null;
}
/** The destination written: the route fields only; null when WhatsApp is not linked. */
export async function valueOf(a, signal) {
  const to = a.provider === "whatsapp" ? await ownNumber(signal) : target(a.provider, a.to);
  return to ? { channel: a.provider, to } : null;
}
const setArgs = v => ["config", "set", PATH, JSON.stringify(v), "--strict-json"];

/** OpenClaw's default destination now: { set: true, value } or { set: false }; null when OpenClaw did not answer. */
export async function destination(signal) {
  const r = await ocJson(["config", "get", PATH, "--json"], { signal, timeout: 20000 });
  if (r.ok && r.json && typeof r.json === "object" && r.json.ok !== false) return { set: true, value: r.json };
  if ((r.json && typeof r.json === "object" && r.json.ok === false) || (r.code === 1 && !r.out.trim())) return { set: false };
  return null;
}

export default {
  id: "runtime.bind",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["kind", "provider", "primary", "to"].includes(k)).map(k => `unknown argument ${k}`);
    if (!CHANNELS.includes(a?.provider)) p.push(`provider: one of ${CHANNELS.join(", ")} (a channel whose person is paired)`);
    if (a?.primary !== true) p.push("primary: a channel is bound into OpenClaw only as its default destination (primary: true)");
    if (a?.provider !== "whatsapp" && (typeof a?.to !== "string" || !WHO.test(a.to))) p.push(`nobody is paired on ${LABEL[a?.provider] ?? "this channel"} yet: pair first, then this step can run`);
    return p;
  },
  /** Whether a destination is set, its channel, and whether it is already this one: never the address itself. */
  async probe(a) {
    const d = await destination();
    if (!d) return { before: null };
    if (!d.set) return { before: { set: false } };
    const v = await valueOf(a);
    return { before: { set: true, channel: typeof d.value?.channel === "string" ? d.value.channel : null, same: !!v && d.value?.channel === v.channel && d.value?.to === v.to } };
  },
  plan(a, probe) {
    const name = LABEL[a.provider], before = probe?.before;
    const same = before?.set && before.same === true;
    const where = a.provider === "whatsapp"
      ? say("to the linked number's chat with itself on WhatsApp", "dans la discussion du numéro relié avec lui-même, sur WhatsApp")
      : say(`to the person paired on ${name}`, `à la personne appairée sur ${name}`);
    return {
      summary: `Send OpenClaw's automatic messages on ${name}`,
      title: say(`Send automatic messages on ${name}`, `Envoyer les messages automatiques sur ${name}`),
      body: say(
        `Reminders, automations and alerts that no conversation asked for go ${where.en}. A reply still goes back where the message came from.${same ? " It is already the case." : ""}`,
        `Les rappels, automatisations et alertes qu'aucune conversation n'a demandés arrivent ${where.fr}. Une réponse repart toujours là d'où vient le message.${same ? " C'est déjà le cas." : ""}`),
      command: shown(setArgs({ channel: a.provider, to: hidden(a) })),
      writes: ["OpenClaw's default destination (cron.delivery)"],
      reversible: true,
      undo: { how: "command", command: before?.set ? shown(setArgs({ channel: before.channel ?? "…", to: "<the destination before>" })) : shown(["config", "unset", PATH]) },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const v = await valueOf(a, signal);
    if (!v) return { ok: false, error: "WhatsApp is not linked: scan the QR code first, then this step can run" };
    const r = await oc(setArgs(v), { signal, timeout: 30000 });
    log?.(r.ok ? "default destination set" : "default destination not set", { channel: a.provider });
    return r.ok ? { ok: true } : { ok: false, error: why(r, "openclaw config set cron.delivery failed") };
  },
  async verify(a) {
    const [d, v] = [await destination(), await valueOf({ to: "", ...a })];
    return { ok: !!d?.set && !!v && d.value?.channel === v.channel && d.value?.to === v.to };
  },
};
