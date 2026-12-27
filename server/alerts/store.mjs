// Where the owner's alert modes and what they did are kept (docs/standards/alta-alerts-0.1.md §1, §7): every file mode 600 in
// a folder 700. The home is a parameter (default: the server's).
//
//   ~/.config/alta/alerts.json                 the modes (alta.alerts/0.1), the owner's file
//   ~/.local/state/alta/alerts/plan.json       the days ahead (alta.alert-plan/0.1), for the engine's own sender (pulse.py)
//   ~/.local/state/alta/alerts/log.jsonl       the messages that left without a sound, and what became of them. A line is a
//                                              message ({ id, at, source, … }) or what changed of one ({ id, set })
//   ~/.local/state/alta/alerts/heard.json      the last message read of each runtime

import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { appendLine, readJson, readLines, writePrivate } from "../decisions/store.mjs";

export const M = await core("alerts/modes.ts");

export const alertsPath = (home = HOME) => join(home, ".config/alta/alerts.json");
export const alertsHome = (home = HOME) => join(home, ".local/state/alta/alerts");
export const planPath = (home = HOME) => join(alertsHome(home), "plan.json");
export const logPath = (home = HOME) => join(alertsHome(home), "log.jsonl");
export const heardPath = (home = HOME) => join(alertsHome(home), "heard.json");

/** How many messages the log keeps, and how long. */
const KEEP = 500, KEEP_MS = 30 * 86_400_000, MAX_LOG_LINES = 5000;

/** The owner's modes: `{ file, own, problems }`. No file, or one that is wrong: the default, where everything alerts. */
export function readAlerts(home = HOME, lang = "en") {
  if (!existsSync(alertsPath(home))) return { file: M.alertsDefault(lang), own: false, problems: [] };
  const file = readJson(alertsPath(home));
  const problems = M.alertsProblems(file);
  return problems.length ? { file: M.alertsDefault(lang), own: true, problems } : { file, own: true, problems: [] };
}
/** Writes the modes; the problems when they cannot be (nothing is written). */
export function writeAlerts(file, home = HOME) {
  const problems = M.alertsProblems(file);
  if (!problems.length) writePrivate(alertsPath(home), file);
  return problems;
}

/** Adds a message to the log; returns it with its id. */
export function note(message, home = HOME) {
  const m = { id: randomBytes(8).toString("hex"), ...message };
  appendLine(logPath(home), m);
  return m;
}
/** What became of a message. */
export const change = (id, set, home = HOME) => appendLine(logPath(home), { id, set });

/** The messages of the log, oldest first, each as it stands. */
export function messages(home = HOME) {
  const by = new Map();
  for (const l of readLines(logPath(home), MAX_LOG_LINES)) {
    if (typeof l?.id !== "string") continue;
    if (l.set && typeof l.set === "object") { const m = by.get(l.id); if (m) Object.assign(m, l.set); }
    else if (Number.isFinite(Date.parse(l.at)) && M.SOURCES.includes(l.source)) by.set(l.id, { ...l, text: String(l.text ?? "") });
  }
  return [...by.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
/** Writes the log again without what is old, once it has grown. */
export function trim(now, home = HOME) {
  if (readLines(logPath(home), MAX_LOG_LINES).length < 4 * KEEP) return;
  const kept = messages(home).filter(m => now - Date.parse(m.at) < KEEP_MS).slice(-KEEP);
  const tmp = `${logPath(home)}.${randomBytes(4).toString("hex")}.tmp`;
  mkdirSync(alertsHome(home), { recursive: true, mode: 0o700 });
  writeFileSync(tmp, kept.map(m => JSON.stringify(m) + "\n").join(""), { mode: 0o600 });
  renameSync(tmp, logPath(home));
}
