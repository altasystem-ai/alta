// WhatsApp's link, read only. Its account can be in OpenClaw's config without a WhatsApp Web session (a login
// started then left): `channels list` counts it, but nothing talks there. `openclaw channels status --channel
// whatsapp --json` (OpenClaw 2026.12.10, read on the owner's Mac) says it per account: `channelAccounts.whatsapp[]`,
// each with `linked` (true once the phone scanned the QR code), `running`, `configured`, `stateReason`.

/** The status command of a channel. */
export const STATUS = channel => ["channels", "status", "--channel", channel, "--json"];

/** How many accounts of the channel are linked, from that command's JSON; null when it does not say. */
export function linkedOf(json, channel) {
  const list = json?.channelAccounts?.[channel];
  if (!Array.isArray(list)) return null;
  if (!list.length) return 0;
  if (!list.some(a => typeof a?.linked === "boolean")) return null;
  return list.filter(a => a?.linked === true).length;
}
