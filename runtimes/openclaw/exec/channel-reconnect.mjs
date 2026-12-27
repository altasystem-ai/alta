// Repair channel.reconnect of OpenClaw (docs/standards/alta-chart-extensions-0.2.md §13, alta-runtime-0.1 §3.9): a channel that gave
// up after an outage of the network is started again, with the account it holds. Nothing is signed in or out.
//
//   openclaw channels status --channel <id> --probe --json                        which accounts stopped, and why
//   openclaw gateway call channels.start --params {"channel","accountId"} --json  each one that gave up
//
// Done once they run (and WhatsApp says it is connected). An account somebody stopped, one signed out and one another
// session replaced are left as they are (../lib/running.mjs).

import { oc, ocJson, say, why } from "../lib/oc.mjs";
import { STATUS } from "../lib/linked.mjs";
import { reachable, stopsOf } from "../lib/running.mjs";

const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];
const NAMES = { telegram: "Telegram", whatsapp: "WhatsApp", slack: "Slack", discord: "Discord" };
const ACCOUNT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
/** How long a channel may take to come back once started, and between two looks (the tests shorten them). */
export const WAIT = { startMs: 90_000, everyMs: 3000 };

const status = async channel => (await ocJson(STATUS(channel), { timeout: 30_000 })).json;
const WHY = {
  paused: ["it was stopped by hand, or OpenClaw is about to start it itself", "elle a été arrêtée à la main, ou OpenClaw va la relancer"],
  conflict: ["another session took its place", "une autre session a pris sa place"],
  "signed-out": ["it is signed out", "elle est déconnectée"],
};

async function look(channel) {
  const json = await status(channel);
  if (!Array.isArray(json?.channelAccounts?.[channel])) return { why: ["OpenClaw does not say whether it runs", "OpenClaw ne dit pas si elle tourne"] };
  const stops = stopsOf(json, channel), gave = stops.filter(s => s.why === "stopped" && ACCOUNT.test(s.accountId)).map(s => s.accountId);
  if (!gave.length) return { why: WHY[stops[0]?.why] ?? ["it runs", "elle tourne"] };
  return (await reachable(channel)) ? { accounts: gave } : { why: ["its service cannot be reached from here", "son service n'est pas joignable d'ici"] };
}

export default {
  id: "channel.reconnect",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "channel").map(k => `unknown argument ${k}`);
    if (!CHANNELS.includes(a?.channel)) p.push(`channel: ${CHANNELS.join(", ")}`);
    return p;
  },
  probe: a => look(a.channel),
  plan(a, probe) {
    const name = NAMES[a.channel];
    return {
      summary: `Start ${name} again`,
      title: say(`Start ${name} again`, `Relancer ${name}`),
      body: say(
        `The ${name} connection stopped and does not come back by itself. It is started again with the same account: no code to scan, no key to type.`,
        `La connexion ${name} s'est arrêtée et ne revient pas seule. Elle est relancée avec le même compte : aucun code à scanner, aucune clé à saisir.`),
      command: "openclaw gateway call channels.start",
      writes: [say(`the ${name} connection`, `la connexion ${name}`)],
      ...(probe?.accounts ? {} : { blocked: say(`Nothing to start again: ${probe?.why?.[0] ?? "nothing is known"}.`, `Rien à relancer : ${probe?.why?.[1] ?? "rien n'est connu"}.`) }),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const l = await look(a.channel);
    if (!l.accounts) return { ok: false, error: l.why[0] };
    for (const accountId of l.accounts) {
      const r = await oc(["gateway", "call", "channels.start", "--params", JSON.stringify({ channel: a.channel, accountId }), "--json"], { signal, timeout: 60_000 });
      if (!r.ok) return { ok: false, error: why(r, "OpenClaw did not start it") };
    }
    for (const end = Date.now() + WAIT.startMs; ;) {
      const back = (await status(a.channel))?.channelAccounts?.[a.channel]?.filter(x => l.accounts.includes(String(x?.accountId ?? "default"))) ?? [];
      if (back.length && back.every(x => x.running === true && x.connected !== false)) break;
      if (Date.now() >= end || signal?.aborted) return { ok: false, error: `${NAMES[a.channel]} was started, but it is not connected yet` };
      await new Promise(r => setTimeout(r, WAIT.everyMs));
    }
    log?.(`${NAMES[a.channel]} runs again`);
    return { ok: true, changed: true };
  },
  verify: async a => ({ ok: !stopsOf(await status(a.channel), a.channel).length }),
};
