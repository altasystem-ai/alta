// The activity of a space and the cap of messages to its agents (docs/standards/alta-activity-0.1.md, RFC 0034).
// `[activity]` of ~/.config/alta/system.toml (read here, and written only with `writeCap`, nothing else of the file);
// the events of the machine's journal (server/events/emit.mjs), read once per change of the journal; the document a
// page reads (`activityOf`); the check the engine makes before it gives an agent a message (`holdBack`): a step of a
// flow (server/flows/doers.mjs), a mission (server/missions/missions.mjs), a turn of a thread (server/threads/).
// The rules are core's (core/activity/activity.ts): what a message is, the count, the document, its words.
// The cap counts what the journal holds: with events turned off (ALTA_EVENTS=0) nothing is counted and nothing is held.

import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { systemTomlPath, writeToml } from "../lib/target.mjs";
import { emit, eventsHome, journalPath } from "../events/emit.mjs";
import { ownerZone } from "../charts/tell.mjs";

const A = await core("activity/activity.ts");
export { A };

const KEYS = { per_agent: "perAgent", per_space: "perSpace" };
const TOML_KEY = Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [v, k]));

/** The lines of the `[activity]` table of a system.toml text: [start, end) (start -1: no table). */
function tableOf(lines) {
  const start = lines.findIndex(l => /^\s*\[activity\]\s*(#.*)?$/.test(l));
  if (start < 0) return [-1, -1];
  let end = start + 1;
  while (end < lines.length && !/^\s*\[/.test(lines[end])) end++;
  return [start, end];
}

/** `[activity]` of a system.toml text: `{ settings, problems }`; a wrong table is a problem, never used. */
export function parseCap(text) {
  const lines = String(text ?? "").split(/\r?\n/);
  const [start, end] = tableOf(lines);
  const settings = {};
  if (start < 0) return { settings, problems: [] };
  for (const line of lines.slice(start + 1, end)) {
    const m = /^\s*([a-z_]+)\s*=\s*(.*?)\s*(#.*)?$/.exec(line);
    if (!m || !(m[1] in KEYS)) continue;
    settings[KEYS[m[1]]] = /^\d+$/.test(m[2]) ? Number(m[2]) : m[2];
  }
  const problems = A.capProblems(settings);
  return problems.length ? { settings: {}, problems } : { settings, problems: [] };
}

/** The cap's settings of a home (with no table, or a wrong one: the defaults, and the problems said). */
export function readCap(home = HOME) {
  let text = "";
  try { text = readFileSync(systemTomlPath(home), "utf8"); } catch { /* no system.toml: the defaults */ }
  const { settings, problems } = parseCap(text);
  return { settings: A.capSettings(settings), problems };
}

/** A system.toml text with `[activity]` holding these settings (each key given replaced, the others kept), the rest as is. */
export function withCap(text, given) {
  const lines = String(text ?? "").split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  let [start, end] = tableOf(lines);
  if (start < 0) { if (lines.length) lines.push(""); lines.push("[activity]"); start = lines.length - 1; end = lines.length; }
  for (const [k, v] of Object.entries(given)) {
    if (v === undefined) continue;
    const key = TOML_KEY[k];
    const at = lines.slice(start + 1, end).findIndex(l => new RegExp(`^\\s*${key}\\s*=`).test(l));
    if (at >= 0) lines[start + 1 + at] = `${key} = ${v}`;
    else {
      let at2 = end;
      while (at2 > start + 1 && !lines[at2 - 1].trim()) at2--;
      lines.splice(at2, 0, `${key} = ${v}`);
      end++;
    }
  }
  return lines.join("\n") + "\n";
}

/** Writes `[activity]` (`POST /api/activity/cap`): `{ problems }` when the settings cannot be, else `{ settings }`. */
export function writeCap(given, home = HOME) {
  const problems = A.capProblems(given);
  if (problems.length) return { problems };
  const p = systemTomlPath(home);
  let text = "";
  if (existsSync(p)) { try { text = readFileSync(p, "utf8"); } catch { return { problems: ["system.toml cannot be read"] }; } }
  const problem = writeToml(p, withCap(text, given));
  if (problem) return { problems: [problem] };
  return { settings: readCap(home).settings };
}

// ---------------------------------------------------------------- the journal, read once per change

let cache = { key: "", events: [] };
/** Every event the journal keeps (the older file first), read again only when a file of it changed. */
export function journalEvents() {
  const files = [join(eventsHome(), "events.1.jsonl"), journalPath()];
  const stats = files.map(f => { try { const s = statSync(f); return `${f}:${s.size}:${s.mtimeMs}`; } catch { return `${f}:-`; } });
  const key = stats.join("|");
  if (key === cache.key) return cache.events;
  const events = [];
  for (const f of files) {
    let text;
    try { text = readFileSync(f, "utf8"); } catch { continue; }
    for (const line of text.split("\n")) {
      if (!line) continue;
      try { const e = JSON.parse(line); if (e && typeof e.name === "string" && typeof e.at === "string" && e.data && typeof e.data === "object") events.push(e); } catch { /* a line that is not JSON is skipped */ }
    }
  }
  cache = { key, events };
  return events;
}

/** The owner's time zone: the one the machine's alerts use, else this process's. */
export function ownerTz() {
  try { return ownerZone() ?? Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return "UTC"; }
}

/**
 * The activity of a scope on a day (alta.activity/0.1): `space` (absent: the machine scope), `day` (the owner's,
 * YYYY-MM-DD; absent: today), `team` (`<chart>/<agent>` of the space now), `flowCharts` (the chart of each flow).
 * @param {{ space?: string, day?: string, tz?: string, now?: Date, team?: string[], flowCharts?: Record<string, any>, home?: string, events?: any[] }} [opts]
 */
export function activityOf({ space, day, tz = "UTC", now = new Date(), team = [], flowCharts = {}, home = HOME, events = journalEvents() } = {}) {
  const at = now.toISOString();
  return A.buildActivity(events, { space, day: day ?? A.dayOf(at, tz), tz, at, settings: readCap(home).settings, team, flowCharts });
}

/**
 * Before the engine gives `agent` a message: null when it may, else the reason it is held back, and the event
 * `agent.capped` said (facts only). `who`: `{ space?, agent, via, counted?, ...facts }` (facts: run, flow, step,
 * item, attempt, mission, thread, chart). `until`: when the owner's next day begins; absent when the cap is 0, which
 * no day lifts. Never throws: a count that cannot be made holds nothing back.
 * @param {{ space?: string, agent: string, via: string, counted?: boolean, tz?: string, now?: Date, home?: string, [fact: string]: any }} who
 * @returns {{ error: { en: string, fr: string }, until?: string } | null}
 */
export function holdBack({ space, agent, via, counted = false, tz, now = new Date(), home = HOME, ...facts }) {
  try {
    const zone = tz ?? ownerTz();
    const c = A.capCheck(journalEvents(), { space, agent, now: now.toISOString(), tz: zone, settings: readCap(home).settings, counted });
    if (c.ok) return null;
    const bare = agent.includes("/") ? agent.slice(agent.indexOf("/") + 1) : agent;
    /** @type {Record<string, any>} */
    const data = { agent: bare, via, cap: c.cap, over: c.over, used: c.used, ...Object.fromEntries(Object.entries(facts).filter(([, v]) => v !== undefined && v !== null && v !== "")) };
    if (agent.includes("/") && data.chart === undefined) data.chart = agent.slice(0, agent.indexOf("/"));
    try { emit("agent.capped", data, { source: "activity", ...(space ? { space } : {}) }); } catch { /* the event is best effort: the hold stands */ }
    return { error: A.cappedText(agent, c, space), ...(c.cap > 0 ? { until: A.nextDay(now.toISOString(), zone) } : {}) };
  } catch { return null; }
}
