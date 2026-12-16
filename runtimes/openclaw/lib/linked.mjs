// Whether a channel really answers, read only. `channels list` counts an account as soon as the config holds one: a
// WhatsApp account left without a session (a login started then left), or a bot whose token is well formed and
// false, is listed and nothing talks there. `openclaw channels status --channel <id> --probe --json` (OpenClaw
// 2026.12.10, read on the owner's Mac) says it per account, `channelAccounts.<id>[]`:
//   WhatsApp   `linked` (true once the phone scanned the QR code)
//   a bot      `probe.ok` (--probe asks the service with the token: Telegram's getMe; false with its `error`)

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
