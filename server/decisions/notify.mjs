// The budget of messages to the owner about decisions (docs/standards/alta-decisions-0.1.md §4): `[notify]` of
// ~/.config/alta/system.toml (read here, and written only with `writeNotify`, nothing else of the file), when the last
// messages left (`notify.json`), and the sending of one digest through the owner's alert channel and the engine's
// sender (server/charts/tell.mjs `channelSender`: off under ALTA_SANDBOX=1 and without pulse.py; tests pass their own).
// The rules are core's (core/decisions/notify.ts): when a message may leave, what it holds, its words.

import { existsSync, readFileSync } from "node:fs";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { systemTomlPath, writeToml } from "../lib/target.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { readJson, sentPath, writePrivate } from "./store.mjs";

const N = await core("decisions/notify.ts");
export { N };

const KEYS = { per_day: "perDay", quiet: "quiet", gap: "gap" };
const TOML_KEY = Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [v, k]));

/** The lines of the `[notify]` table of a system.toml text: [start, end) (start -1: no table). */
function tableOf(lines) {
  const start = lines.findIndex(l => /^\s*\[notify\]\s*(#.*)?$/.test(l));
  if (start < 0) return [-1, -1];
  let end = start + 1;
  while (end < lines.length && !/^\s*\[/.test(lines[end])) end++;
  return [start, end];
}

/** `[notify]` of a system.toml text: `{ settings, problems }`; a key that is not one of the budget is a problem, never used. */
export function parseNotify(text) {
  const lines = String(text ?? "").split(/\r?\n/);
  const [start, end] = tableOf(lines);
  const settings = {};
  if (start < 0) return { settings, problems: [] };
  for (const line of lines.slice(start + 1, end)) {
    const m = /^\s*([a-z_]+)\s*=\s*(.*?)\s*(#.*)?$/.exec(line);
    if (!m || !(m[1] in KEYS)) continue;
    const raw = m[2];
    const str = /^"([^"\\]*)"$/.exec(raw);
    settings[KEYS[m[1]]] = m[1] === "per_day" ? (/^\d+$/.test(raw) ? Number(raw) : raw) : str ? str[1] : raw;
  }
  const problems = N.notifyProblems(settings);
  return problems.length ? { settings: {}, problems } : { settings, problems: [] };
}

/** The budget's settings of a home (with no table, or a wrong one: the defaults, and the problems said). */
export function readNotify(home = HOME) {
  let text = "";
  try { text = readFileSync(systemTomlPath(home), "utf8"); } catch { /* no system.toml: the defaults */ }
  const { settings, problems } = parseNotify(text);
  return { settings: N.notifySettings(settings), problems };
}

/** A system.toml text with `[notify]` holding these settings (each key given replaced, the others kept), the rest as is. */
export function withNotify(text, given) {
  const lines = String(text ?? "").split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  let [start, end] = tableOf(lines);
  if (start < 0) { if (lines.length) lines.push(""); lines.push("[notify]"); start = lines.length - 1; end = lines.length; }
  for (const [k, v] of Object.entries(given)) {
    if (v === undefined) continue;
    const key = TOML_KEY[k];
    const value = k === "perDay" ? String(v) : `"${v}"`;
    const at = lines.slice(start + 1, end).findIndex(l => new RegExp(`^\\s*${key}\\s*=`).test(l));
    if (at >= 0) lines[start + 1 + at] = `${key} = ${value}`;
    else {
      let at2 = end;
      while (at2 > start + 1 && !lines[at2 - 1].trim()) at2--;   // after the table's last line, before blank lines
      lines.splice(at2, 0, `${key} = ${value}`);
      end++;
    }
  }
  return lines.join("\n") + "\n";
}

/** Writes `[notify]` (`POST /api/decisions/notify`): `{ problems }` when the settings cannot be, else `{ settings }`. */
export function writeNotify(given, home = HOME) {
  const problems = N.notifyProblems(given);
  if (problems.length) return { problems };
  const p = systemTomlPath(home);
  let text = "";
  if (existsSync(p)) { try { text = readFileSync(p, "utf8"); } catch { return { problems: ["system.toml cannot be read"] }; } }
  const problem = writeToml(p, withNotify(text, given));
  if (problem) return { problems: [problem] };
  return { settings: readNotify(home).settings };
}

/** When the messages about decisions left, the last two days. */
export function sentTimes(now, home = HOME) {
  const sent = readJson(sentPath(home), {})?.sent;
  return (Array.isArray(sent) ? sent : []).filter(s => typeof s === "string" && Date.parse(now) - Date.parse(s) < 2 * 86_400_000);
}

/** The spaces' titles by id (RFC 0020), for the words of a digest. */
export function spaceTitles(home = HOME) {
  return Object.fromEntries(listSpaces(home).filter(s => typeof s?.id === "string" && typeof s.title === "string" && s.title.trim()).map(s => [s.id, s.title]));
}

/**
 * Sends the digest of the queue when one is due and the budget allows it (`nextMessage`), through `send(text)`
 * (`{ ok, none? }`; null: no channel, nothing leaves). Returns the queue with the reminders counted when a message left,
 * else the queue as it was; `notify` is the budget after it.
 */
export function maybeTell(queue, { now, send, tz, lang = "en", settings, home = HOME }) {
  let sent = sentTimes(now, home);
  let q = queue;
  const m = N.nextMessage(settings, q, { sent, now, tz });
  if (m.now && send) {
    const { digest, queue: counted } = N.digestOf(q, now, spaceTitles(home));
    let r;
    try { r = send(N.digestText(digest, lang === "fr" ? "fr" : "en")); } catch { r = null; }
    if (r?.ok) {
      sent = [...sent, now];
      writePrivate(sentPath(home), { sent });
      q = counted;
    }
  }
  return { ...q, notify: N.notifyState(settings, q, { sent, now, tz }) };
}
