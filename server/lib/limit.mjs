// When the account an agent thinks with reached its limit, and until when: read in the words its program says.

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** When a limit ends (`until`), or when to try again when a program does not say it (`retryAt`); null when it says something else. */
export function limitEnd(said, now = Date.now()) {
  const l = accountLimit(said, now);
  return l && (l.until ?? l.retryAt);
}
// What says that an account is at its limit: Claude Code and Codex ("You've hit your … limit"), Antigravity ("Individual
// quota reached"), Gemini ("You have exhausted your capacity"), a runtime's own words for any of them ("is rate-limited").
const AT_LIMIT = /\b(?:hit|reached) your [^\n]{0,40}limit\b|\busage limit reached\b|\bquota reached\b|\bexhausted your capacity\b|(?<!authentication )is (?:temporarily )?rate-limited\b|\brate limit reached\b|\brate-limit recovery stopped\b/i;
// A length of time, in words ("3 days 4 hours") or short ("3h32m36s").
const PART = "(\\d+) ?(d(?:ays?)?|h(?:ours?)?|m(?:in(?:ute)?s?)?|s(?:ec(?:ond)?s?)?)(?![a-z])";
const LEFT = new RegExp(`\\b(?:try again|retry|resets?) (?:in|after) ((?:${PART}[ ,]*)+)`, "i");
const UNIT = { d: 86_400_000, h: 3_600_000, m: 60_000, s: 1000 };
/**
 * What an agent's program says of its account at a limit: `{ until }`, the time it ends (ISO, one minute later), or
 * `{ retryAt }`, in half an hour, when that cannot be read: a time to try again, never one to show. Null when it says
 * something else. The end is a time, with a day when it is not today ("resets 5:10pm (Asia/Bangkok)", "try again at
 * Dec 27th, 2026 3:05 PM", on this machine's clock when no zone is named), or the time left ("Resets in 3h32m36s").
 */
export function accountLimit(said, now = Date.now()) {
  const text = String(said ?? "").slice(0, 2000).replace(/[\u00a0\u202f]/g, " ").replace(/\u2019/g, "'");
  if (!AT_LIMIT.test(text)) return null;
  const at = ms => new Date(ms).toISOString();
  const later = { retryAt: at(now + 30 * 60_000) };
  const left = LEFT.exec(text);
  if (left) {
    // A runtime may round the time left up and give the exact end after it: "retry in 4 hours (Dec 26, 2026, 6:42 PM GMT+7)".
    const exact = Date.parse(/^\(([a-z]{3} \d{1,2}, \d{4}, \d{1,2}:\d\d [ap]m [a-z0-9+:-]+)\)/i.exec(text.slice(left.index + left[0].length))?.[1] ?? "");
    const ms = exact > now ? exact - now : [...left[1].matchAll(new RegExp(PART, "gi"))].reduce((n, [, k, u]) => n + Number(k) * UNIT[u[0].toLowerCase()], 0);
    return ms > 31 * 86_400_000 ? later : { until: at(now + ms + 60_000) };
  }
  const m = /(?:\bresets|\btry again at)\s+(?:([a-z]{3})[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(?:(\d{4}),?\s+)?(?:at\s+)?)?(\d{1,2})(?::(\d\d))?\s*([ap]m)?\s*(?:\(([A-Za-z_+\-/0-9]+)\))?/i.exec(text);
  if (!m) return later;
  const [, mon, day, year, h, min, half, timeZone] = m;
  let here;
  try {
    here = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(now).map(p => [p.type, Number(p.value)]));
  } catch { return later; }
  const hour = half ? Number(h) % 12 + (/pm/i.test(half) ? 12 : 0) : Number(h);
  const month = mon ? MONTHS.indexOf(mon.toLowerCase()) : here.month - 1;
  if (month < 0 || hour > 23) return later;
  const clock = Date.UTC(here.year, here.month - 1, here.day, here.hour, here.minute);
  const on = y => Date.UTC(y, month, mon ? Number(day) : here.day, hour, Number(min ?? 0));
  let end = on(year ? Number(year) : here.year);
  if (end < clock) end = year ? clock : mon ? on(here.year + 1) : clock - end < 5 * 60_000 ? clock : end + 86_400_000;
  const wait = end - clock;
  return wait > (year ? 31 : 8) * 86_400_000 ? later : { until: at(now + wait + 60_000) };
}
