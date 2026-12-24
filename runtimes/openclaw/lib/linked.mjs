// Whether a channel really answers, read only. `channels list` counts an account as soon as the config holds one: a
// WhatsApp account left without a session (a login started then left), or a bot whose token is well formed and
// false, is listed and nothing talks there. `openclaw channels status --channel <id> --probe --json` (OpenClaw
// 2026.12.10, read on the owner's Mac) says it per account, `channelAccounts.<id>[]`:
//   WhatsApp   `linked` (true once the phone scanned the QR code)
//   a bot      `probe.ok` (--probe asks the service with the token: Telegram's getMe; false with its `error`)
// A probe that fails says why: `probe.status` is the service's HTTP answer (401 or 404: Telegram refuses the token),
// null when the service was never reached (no network, a timeout: `error` holds "fetch failed" or the like). A machine
// that cannot reach the service has not been told its token is false.

/** The status command of a channel, its token checked with the service. */
export const STATUS = channel => ["channels", "status", "--channel", channel, "--probe", "--json"];

/** How many accounts of the channel answer (linked, or a token the service accepts); null when it does not say. */
export function linkedOf(json, channel) {
  const list = json?.channelAccounts?.[channel];
  if (!Array.isArray(list)) return null;
  if (!list.length) return 0;
  const said = list.map(a => (typeof a?.linked === "boolean" ? a.linked : typeof a?.probe?.ok === "boolean" ? a.probe.ok : null)).filter(x => x !== null);
  return said.length ? said.filter(Boolean).length : null;
}

/**
 * How many accounts of the channel answer right now: a bot's token accepted by its service, a WhatsApp session that is
 * connected (`connected`, which `linked` does not say); null when the status does not say.
 */
export function liveOf(json, channel) {
  const list = json?.channelAccounts?.[channel];
  if (!Array.isArray(list)) return null;
  const said = list.map(a => (typeof a?.probe?.ok === "boolean" ? a.probe.ok : channel === "whatsapp" && typeof a?.connected === "boolean" ? a.connected : null)).filter(x => x !== null);
  return said.length ? said.filter(Boolean).length : null;
}

/** The number a WhatsApp account is linked to, its owner's own ("+" and digits); null when the status does not say. */
export function selfOf(json) {
  const e164 = json?.channelAccounts?.whatsapp?.find?.(a => a?.linked === true && a.self)?.self.e164;
  return typeof e164 === "string" && /^\+\d{6,15}$/.test(e164) ? e164 : null;
}

const REFUSED = /invalid_auth|not_authed|token_revoked|account_inactive|unauthori[sz]ed|invalid token/i;

/**
 * Why no account of the channel answers: "refused" (the service answered and does not accept the token),
 * "unreachable" (the service was not reached from this machine), null when the status does not say.
 */
export function whyNot(json, channel) {
  const list = json?.channelAccounts?.[channel];
  if (!Array.isArray(list)) return null;
  const failed = list.map(a => a?.probe).filter(p => p && p.ok === false);
  if (!failed.length) return null;
  const refused = p => [401, 403, 404].includes(p.status) || (typeof p.status !== "number" && REFUSED.test(String(p.error ?? "")));
  return failed.some(refused) ? "refused" : "unreachable";
}
