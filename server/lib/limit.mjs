// When the account an agent thinks with reached its limit, and until when: read in the words its program says.

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** When a limit ends (`until`), or when to try again when a program does not say it (`retryAt`); null when it says something else. */
export function limitEnd(said, now = Date.now()) {
  const l = accountLimit(said, now);
  return l && (l.until ?? l.retryAt);
}
/**
 * What an agent's program says of its account at a limit ("You've hit your 5-hour limit · resets 5:10pm (Asia/Bangkok)",
 * with a day for a weekly one; "try again in 3 days 4 hours"): `{ until }`, the time it ends (ISO, one minute later), or
 * `{ retryAt }`, in half an hour, when that cannot be read: a time to try again, never one to show. Null when it says
 * something else.
 */
export function accountLimit(said, now = Date.now()) {
  const text = String(said ?? "").slice(0, 2000);
  if (!/\b(hit|reached) your [^\n]{0,40}limit\b|\busage limit reached\b/i.test(text)) return null;
  const at = ms => new Date(ms).toISOString();
  const later = { retryAt: at(now + 30 * 60_000) };
  const left = /\btry again in ((?:\d+ (?:day|hour|minute)s?[ ,]*)+)/i.exec(text);
  if (left) {
    const ms = [...left[1].matchAll(/(\d+) (day|hour|minute)/gi)].reduce((n, [, k, u]) => n + Number(k) * { day: 86_400_000, hour: 3_600_000, minute: 60_000 }[u.toLowerCase()], 0);
    return ms > 31 * 86_400_000 ? later : { until: at(now + ms + 60_000) };
  }
  const m = /resets\s+(?:([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(?:at\s+)?)?(\d{1,2})(?::(\d\d))?\s*([ap]m)?\s*(?:\(([A-Za-z_+\-/0-9]+)\))?/i.exec(text);
  if (!m) return later;
  let here;
  try {
    here = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: m[6], hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(now).map(p => [p.type, Number(p.value)]));
  } catch { return later; }
  const hour = m[5] ? Number(m[3]) % 12 + (/pm/i.test(m[5]) ? 12 : 0) : Number(m[3]);
  const month = m[1] ? MONTHS.indexOf(m[1].toLowerCase()) : here.month - 1;
  if (month < 0 || hour > 23) return later;
  const clock = Date.UTC(here.year, here.month - 1, here.day, here.hour, here.minute);
  let end = Date.UTC(here.year, month, m[1] ? Number(m[2]) : here.day, hour, Number(m[4] ?? 0));
  if (end < clock) end = m[1] ? Date.UTC(here.year + 1, month, Number(m[2]), hour, Number(m[4] ?? 0)) : clock - end < 5 * 60_000 ? clock : end + 86_400_000;
  const wait = end - clock;
  return wait > 8 * 86_400_000 ? later : { until: at(now + wait + 60_000) };
}
