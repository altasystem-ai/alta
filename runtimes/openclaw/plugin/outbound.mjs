// Where a WhatsApp message may leave to. The number is the owner's own: whatever leaves reads as written by them. OpenClaw
// refuses a message an agent starts to a contact out of `allowFrom`, but not one to a group (its outbound target check lets
// any group id through), so the plugin holds the whole of it: a message goes only where OpenClaw is set to answer, that is
// the numbers of `allowFrom` (the owner's own, once linked) and the groups named in `groups`. Everything else is held:
// an unknown group, a channel, a status, an address not understood. Pure: OpenClaw's config and an address in, yes or no out.

const digits = v => /^\+?(\d{6,15})$/.exec(String(v).trim().replace(/^whatsapp:/i, "").replace(/(:\d+)?@(s\.whatsapp\.net|c\.us)$/i, ""))?.[1] ?? null;
const GROUP = /^(?:whatsapp:)?(\d+(?:-\d+)?@g\.us)$/i;

/** @param {any} config OpenClaw's config now  @param {unknown} to  @param {string} [account] */
export function mayLeave(config, to, account) {
  const root = config?.channels?.whatsapp;
  if (!root || typeof to !== "string") return false;
  // An account's own settings win over the channel's.
  const c = { ...root, ...(root.accounts?.[account ?? root.defaultAccount ?? "default"] ?? {}) };
  const group = GROUP.exec(to.trim())?.[1];
  if (group) return c.groupPolicy === "allowlist" && !!c.groups && Object.hasOwn(c.groups, group) && c.groups[group]?.enabled !== false;
  const n = digits(to);
  return !!n && Array.isArray(c.allowFrom) && c.allowFrom.some(x => digits(x) === n);
}

const TARGETS = ["target", "to", "targets", "chatJid", "chatId", "channelId", "groupId", "recipient"];

/**
 * Why a call of OpenClaw's tool `message` is held: "target" (WhatsApp, to someone else), "channel" (no channel said, and it
 * could be WhatsApp), or null. OpenClaw finds a group by its name, or a part of it: a name is never an address here.
 * @param {any} config  @param {any} params  @param {string} [from] the channel the owner wrote on, when OpenClaw says it
 */
export function toolHeld(config, params, from) {
  if (!config?.channels?.whatsapp) return null;
  const to = TARGETS.flatMap(k => params?.[k] ?? []).filter(v => v !== "");
  const said = typeof params?.channel === "string" && params.channel.trim() ? params.channel.trim().toLowerCase() : null;
  const channel = said ?? (to.some(t => /^whatsapp:|@(g\.us|s\.whatsapp\.net|lid|newsletter|broadcast)$/i.test(String(t).trim())) ? "whatsapp" : from ?? null);
  if (!channel) return to.length ? "channel" : null;
  if (channel !== "whatsapp") return null;
  // Nobody named: the conversation it answers, which OpenClaw let in.
  if (!to.length) return from === "whatsapp" ? null : "target";
  return to.every(t => mayLeave(config, t, params.accountId)) ? null : "target";
}

/**
 * OpenClaw's own commands that send without passing by `message_sending` (a poll, a reaction, a file as a document), run by an
 * agent in a shell. It stops the plain command, not a program written to go around it.
 */
export function commandHeld(params) {
  const c = String(params?.command ?? "");
  return /\bopenclaw\b[\s\S]*\b(message\s+(?!send\b|read\b)[a-z-]+|gateway\s+call\s+(poll|message\.action))\b/i.test(c) && /whatsapp|@g\.us|@newsletter/i.test(c);
}
