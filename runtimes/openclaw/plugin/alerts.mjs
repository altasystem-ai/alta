// What alerts the owner, as the plugin holds it inside OpenClaw (alta-alerts-0.1, alta-runtime-0.1 §3.11). The engine
// gives the owner's modes for the days ahead in alerts.json (alta.alert-plan/0.1, written by the adapter's verb
// `alerts.set`); a message that does not alert leaves all the same, without a sound, and is written down for the engine,
// which judges it and gives it to the brief. After the last day of the plan, and without a plan, everything alerts.
// Pure: a plan, a message and a time in, yes or no out.
//
//   Plan { schema, segments: [{ from, to, mode, interrupt }], owner: { <channel>: <address> } }
//
// The rules are core's (core/alerts/modes.ts `matches`), written again here because the plugin is read by OpenClaw
// alone; tests/alerts-link.test.ts holds the two together.

export const PLAN = "alta.alert-plan/0.1";
/** The channels where OpenClaw can send without a sound. */
export const SILENT_CHANNELS = ["telegram", "discord"];

const plain = s => String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function matches(r, m) {
  if (r.source !== undefined && r.source !== m.source) return false;
  if (r.from !== undefined && !(m.from ?? []).some(f => plain(f) === plain(r.from))) return false;
  if (r.contains !== undefined && !plain(m.text ?? "").includes(plain(r.contains))) return false;
  return true;
}

/** Does this message leave without a sound now? */
export function quiet(plan, m, now) {
  if (plan?.schema !== PLAN || !Array.isArray(plan.segments)) return false;
  const s = plan.segments.find(x => now >= Date.parse(x.from) && now < Date.parse(x.to));
  if (!s || s.interrupt === "all") return false;
  if (s.interrupt === "none") return true;
  return !(s.interrupt?.always ?? []).some(r => matches(r, m));
}

const bare = (channel, to) => String(to ?? "").trim().replace(new RegExp(`^${channel}:`, "i"), "").replace(/^(user|group|channel):/i, "");
/** Is it said to the owner: their own chat, or a group (they are in it)? A message to another person is not their alert. */
export function toOwner(plan, channel, to) {
  if (!SILENT_CHANNELS.includes(channel)) return false;
  const who = bare(channel, to), mine = plan?.owner?.[channel];
  if (mine && who.split(":")[0] === String(mine)) return true;
  // Telegram: a group's id is negative. Discord: a person is always written user:<id>.
  return channel === "telegram" ? /^-\d+/.test(who) : /^(discord:)?channel:\d+/i.test(String(to ?? "").trim());
}

const SENDS = ["send", "sendMessage", "upload-file", "sendAttachment", "poll"];
/** What a call of the tool `message` sends: { channel, to, text }, or null when it sends nothing or says no place. */
export function toolSend(params, requester) {
  if (!SENDS.includes(params?.action ?? "send")) return null;
  const to = params?.target ?? params?.to ?? params?.chatId ?? params?.channelId;
  if (Array.isArray(params?.targets) || typeof to !== "string" && typeof to !== "number") return null;
  const channel = String(params?.channel ?? /^(telegram|discord):/i.exec(String(to))?.[1] ?? requester ?? "").trim().toLowerCase();
  return channel ? { channel, to: String(to), text: String(params?.message ?? params?.caption ?? params?.content ?? params?.pollQuestion ?? "") } : null;
}
