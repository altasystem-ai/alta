// Executor channel.pair-approve: approves the pairing code the player's bot sent them, so their own messages reach the
// Daemon. Commands seen in `openclaw pairing --help` of OpenClaw 2026.12.2 (docs/cli/pairing.md):
//
//   probe   openclaw pairing list <channel> --json        how many requests wait (never their codes or senders)
//   run     openclaw pairing list <channel> --json        the sender of the request with that code (its `id`, the
//                                                         address OpenClaw adds to the channel's allowFrom)
//           openclaw pairing approve <channel> <code>
//
// The run answers that sender as `who` (RFC 0041): Alta keeps it, and tells OpenClaw where to send its automatic
// messages (runtime.bind of a channel, exec/channel-default.mjs); OpenClaw never sends to an approval on its own.
//
// The code is 8 characters in OpenClaw (uppercase, no 0 O 1 I); the game takes 1 to 16 of A-Z a-z 0-9 - (never a leading -, which argv would read as an option). It opens
// nothing by itself: it only matches a request that already waits. OpenClaw 2026.12.2 has no command to take an
// approval back (only approve and list): the sender is removed in OpenClaw's own settings. Proof: the
// `channel { id, state: "paired" }` check (an account, and no request waiting).

import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

export const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];
export const CODE = /^[A-Za-z0-9][A-Za-z0-9-]{0,15}$/;
const LABEL = { telegram: "Telegram", whatsapp: "WhatsApp", slack: "Slack", discord: "Discord" };

/** The sender of the request waiting with this code, or undefined (none, or OpenClaw did not answer). */
export async function senderOf(channel, code, signal) {
  const r = await ocJson(["pairing", "list", channel, "--json"], { signal, timeout: 20000 });
  const want = String(code).trim().toUpperCase();
  const req = r.ok && Array.isArray(r.json?.requests) ? r.json.requests.find(q => String(q?.code ?? "").toUpperCase() === want) : undefined;
  return typeof req?.id === "string" && /^[A-Za-z0-9+:@._-]{1,128}$/.test(req.id) ? req.id : undefined;
}

export async function waiting(channel, signal) {
  const r = await ocJson(["pairing", "list", channel, "--json"], { signal, timeout: 20000 });
  return r.ok && Array.isArray(r.json?.requests) ? r.json.requests.length : null;
}

export default {
  id: "channel.pair-approve",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "channel" && k !== "code").map(k => `unknown argument ${k}`);
    if (!CHANNELS.includes(a?.channel)) p.push(`channel must be one of ${CHANNELS.join(", ")}`);
    if (typeof a?.code !== "string" || !CODE.test(a.code.trim())) p.push("code: 1 to 16 letters, digits or -, starting with a letter or a digit");
    return p;
  },
  async probe(a) { return { waiting: await waiting(a.channel) }; },
  plan(a, probe) {
    const n = probe?.waiting;
    return {
      summary: `Approve the ${LABEL[a.channel]} pairing code`,
      title: say(`Let the ${LABEL[a.channel]} messages in`, `Laisser entrer les messages ${LABEL[a.channel]}`),
      body: say(
        `OpenClaw approves the code the bot sent, and lets that sender talk to the main agent.${n === 0 ? " No request waits right now: the bot has to receive a message first." : ""}`,
        `OpenClaw approuve le code envoyé par le bot, et laisse cet expéditeur parler à l'agent principal.${n === 0 ? " Aucune demande n'attend pour l'instant : le bot doit d'abord recevoir un message." : ""}`),
      command: shown(["pairing", "approve", a.channel, a.code.trim()]),
      writes: [`OpenClaw's ${LABEL[a.channel]} allowed senders`],
      reversible: false,
      undo: { how: "none", text: say("OpenClaw has no command to take an approval back: the sender is removed in OpenClaw's settings.", "OpenClaw n'a pas de commande pour reprendre un accord : l'expéditeur se retire dans les réglages d'OpenClaw.") },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const who = await senderOf(a.channel, a.code, signal);
    const r = await oc(["pairing", "approve", a.channel, a.code.trim()], { signal, timeout: 30000 });
    log?.(r.ok ? "pairing approved" : "pairing not approved", { channel: a.channel });
    return r.ok ? { ok: true, ...(who ? { who } : {}) } : { ok: false, error: why(r, "openclaw pairing approve failed") };
  },
  async verify(a) { return { ok: (await waiting(a.channel)) === 0 }; },
};
