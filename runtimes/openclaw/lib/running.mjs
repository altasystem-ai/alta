// Does a channel of OpenClaw run, or did it stop? `channels list` and a bot's token say that it is set up, WhatsApp's
// `linked` that a phone scanned the code: none of them says that messages come in. After an outage of the network
// OpenClaw's WhatsApp gives up (12 tries in about 15 minutes, then "auto-restart skipped, terminal disconnect") and
// stays stopped, still linked. `openclaw channels status --channel <id> --probe --json` (OpenClaw 2026.12.20) says it
// per account: `running`, `restartPending` (it tries again by itself), `terminalDisconnect` (it does not any more),
// `healthState` ("stopped", "conflict", "logged-out"), `lastDisconnect.loggedOut`, `reconnectAttempts`, `lastError`.

import { connect } from "node:net";
import { SANDBOX } from "../../../server/lib/sandbox.mjs";

/** A channel the Gateway starts again (its settings changed) is stopped for a moment. */
const STARTING_MS = 60_000;

/**
 * Why an account does not run, or null when it runs, comes back by itself, or does not say:
 *   "stopped"     it gave up for good (`terminalDisconnect`); starting it again is enough, nothing to sign in to
 *   "paused"      any other stop: somebody stopped it, or OpenClaw's own health monitor is about to start it again. The
 *                 last error and the tries stay in the status after a stop by hand: they do not tell the two apart
 *   "conflict"    another session took its place: starting it again would fight with it
 *   "signed-out"  its session was ended, from the phone or by the service: a person signs in again
 */
export function stopOf(a, now = Date.now()) {
  if (a?.running !== false || a.enabled === false || a.configured === false || a.restartPending === true) return null;
  if (a.linked === false || a.healthState === "logged-out" || a.lastDisconnect?.loggedOut === true) return "signed-out";
  if (a.healthState === "conflict") return "conflict";
  if (a.terminalDisconnect === true) return "stopped";
  // Never started yet, or stopped a moment ago: the Gateway is starting it, there is nothing to say.
  if (!Number.isFinite(a.lastStopAt) || now - a.lastStopAt < STARTING_MS) return null;
  return "paused";
}

/** The accounts of a channel that do not run: [{ accountId, why }]. */
export const stopsOf = (json, channel) => (json?.channelAccounts?.[channel] ?? []).map?.(a => ({ accountId: String(a?.accountId ?? "default"), why: stopOf(a) })).filter(x => x.why) ?? [];

/** WhatsApp lost its connection and tries again by itself: it runs, and no message comes in. */
export const comingBack = (json, channel) => {
  const on = (json?.channelAccounts?.[channel] ?? []).filter?.(a => a?.running === true) ?? [];
  return on.length > 0 && on.every(a => a.connected === false && a.reconnectAttempts > 0);
};

/** The service of a channel whose status has no probe of the network. A bot's probe asks its service itself (whyNot). */
const HOSTS = { whatsapp: "web.whatsapp.com" };

/**
 * Can this machine reach the channel's service now? One connection opened, nothing sent. Behind a proxy a direct
 * connection says nothing: the service is taken as reachable.
 */
export function reachable(channel) {
  const host = HOSTS[channel];
  if (!host || (!SANDBOX && (process.env.HTTPS_PROXY || process.env.https_proxy))) return Promise.resolve(true);
  if (SANDBOX) return Promise.resolve(process.env.FAKE_OFFLINE !== "1");
  return new Promise(res => {
    const s = connect({ host, port: 443, timeout: 5000 });
    const end = ok => { s.destroy(); res(ok); };
    s.once("connect", () => end(true)).once("timeout", () => end(false)).once("error", () => end(false));
  });
}
