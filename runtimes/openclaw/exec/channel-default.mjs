// Step runtime.bind { kind: "channel", provider, primary: true } (verb `bind { kind: "channel", provider, primary: true,
// args: { to } }`, RFC 0041; the server adds `to` to the step's arguments): OpenClaw sends the messages no conversation asked for (automations, alerts) to the person
// paired on that channel. Alta kept that person's address at the pairing (`who`) and gives it as `to`; OpenClaw
// itself never sends to a pairing approval on its own ("DM pairing-store approvals are not fallback recipients",
// docs/automation/cron-jobs/delivery.md of OpenClaw 2026.12). Commands (`openclaw config get|set|unset --help`):
//
//   probe   openclaw config get cron.delivery --json                         the destination before (unset exits 1)
//   run     openclaw config set cron.delivery <json> --strict-json            { mode: "announce", channel, to }
//   undo    openclaw config set cron.delivery <before> --strict-json, or openclaw config unset cron.delivery
//
// `to` as OpenClaw writes a recipient of each channel: Telegram the user id, Slack and Discord `user:<id>`. A job that
// names its own route keeps it. Proof: the `channel { id, state: "default" }` check (checks/channel.mjs).

import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

export const CHANNELS = ["telegram", "slack", "discord"];
const LABEL = { telegram: "Telegram", slack: "Slack", discord: "Discord" };
const WHO = /^[A-Za-z0-9+:@._-]{1,128}$/;
const PATH = "cron.delivery";

/** The recipient OpenClaw takes for the person paired on a channel. */
export function target(channel, who) {
  const id = String(who).replace(/^(user|channel):/, "");
  return channel === "slack" || channel === "discord" ? `user:${id}` : id;
}
const valueOf = a => ({ mode: "announce", channel: a.provider, to: target(a.provider, a.to) });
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
    if (typeof a?.to !== "string" || !WHO.test(a.to)) p.push(`nobody is paired on ${LABEL[a?.provider] ?? "this channel"} yet: pair first, then this step can run`);
    return p;
  },
  async probe() { return { before: await destination() }; },
  plan(a, probe) {
    const name = LABEL[a.provider], before = probe?.before;
    const v = valueOf(a);
    const same = before?.set && before.value?.channel === v.channel && before.value?.to === v.to && before.value?.mode === "announce";
    return {
      summary: `Send OpenClaw's automatic messages on ${name}`,
      title: say(`Send automatic messages on ${name}`, `Envoyer les messages automatiques sur ${name}`),
      body: say(
        `Reminders, automations and alerts that no conversation asked for go to the person paired on ${name}. A reply still goes back where the message came from.${same ? " It is already the case." : ""}`,
        `Les rappels, automatisations et alertes qu'aucune conversation n'a demandés vont à la personne appairée sur ${name}. Une réponse repart toujours là d'où vient le message.${same ? " C'est déjà le cas." : ""}`),
      command: shown(setArgs(v)),
      writes: ["OpenClaw's default destination (cron.delivery)"],
      reversible: true,
      undo: { how: "command", command: shown(before?.set ? setArgs(before.value) : ["config", "unset", PATH]) },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const r = await oc(setArgs(valueOf(a)), { signal, timeout: 30000 });
    log?.(r.ok ? "default destination set" : "default destination not set", { channel: a.provider });
    return r.ok ? { ok: true } : { ok: false, error: why(r, "openclaw config set cron.delivery failed") };
  },
  async verify(a) {
    const d = await destination();
    return { ok: !!d?.set && d.value?.channel === a.provider && d.value?.to === target(a.provider, a.to ?? "") };
  },
};
