// What the owner wants from an installed chart (`personalize`, docs/standards/alta-chart-0.1.md §9a, RFC 0056): once the
// chart is Ready, a conversation opens with the agent the chart names (the machine's main agent when it names none).
// The agent asks, and keeps the answers in one text file of the owner's, the chart's preferences, which the chart's
// automations read each time they run. Without an answer the chart works with its defaults.
//
//   personalized(id, space)         { chart, space, text, path, agent } of an installed chart that declares it, or null
//   writePreferences(id, space, t)  the owner's own edit of the file ("" : the defaults again)
//   conversation(id, space)         { session } the chart's conversation, opened when there is none
//   openWaiting()                   opens the conversation of each chart that became Ready and never had one
//   forgetPersonalized(id, scope)   a chart that is forgotten: installed again, it asks again
//
// A conversation opens by itself once in the life of an install (~/.local/state/alta/personalize.json). When its first
// turn fails (the runtime restarts, the model does not answer) it is asked again in the same conversation, a few times.

import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { agentRuntimeName, inside, installedChart, instances, releaseScope } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";
import { renderValues } from "../lib/render-values.mjs";
import { preferencesPathOf } from "../runtimes/render-input.mjs";
import { isProjectScope } from "../spaces/paths.mjs";

const PZ = await core("charts/personalize.ts");
const SP = await core("spaces/spaces.ts");

const STATE = join(HOME, ".local/state/alta/personalize.json");
/** How many times the first turn is tried, and how long after a failure (times the tries so far). */
const TRIES = 5, WAIT_MS = 60_000;

const refuse = (status, error, reason) => Object.assign(new Error(error), { status, body: { error, ...(reason ? { reason } : {}) } });

function writeText(file, text) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, text, { mode: 0o600 });
  renameSync(tmp, file);
}
function readMarks() {
  try { const d = JSON.parse(readFileSync(STATE, "utf8")); return d && typeof d === "object" && !Array.isArray(d) ? d : {}; } catch { return {}; }
}
function mark(key, entry) {
  const all = readMarks();
  if (entry) all[key] = { ...all[key], ...entry }; else delete all[key];
  writeText(STATE, JSON.stringify(all, null, 1) + "\n");
}
const keyOf = (id, scope) => `${scope}/${id}`;

/** An installed chart that is personalised, or null. */
function find(id, space) {
  const scope = releaseScope(id, space);
  if (!scope || isProjectScope(scope)) return null;
  const c = installedChart(id, scope), p = PZ.personalizeOf(c?.raw);
  if (!p || c.release.removing) return null;
  const name = p.agent ? agentRuntimeName(id, scope, p.agent) : SP.MAIN_AGENT;
  return { id, scope, c, p, name, path: join(HOME, preferencesPathOf(c.release)) };
}
const readPreferences = path => { try { return readFileSync(path, "utf8").slice(0, PZ.MAX_PREFERENCES); } catch { return ""; } };

export function personalized(id, space) {
  const f = find(id, space);
  return f && { chart: id, space: f.scope, text: readPreferences(f.path), path: f.path.replace(HOME, "~") };
}

export function writePreferences(id, space, text) {
  const f = find(id, space);
  if (!f) throw refuse(404, `${id} is not installed here, or is not personalised`, "NotInstalled");
  if (typeof text !== "string" || text.length > PZ.MAX_PREFERENCES) throw refuse(400, `text: at most ${PZ.MAX_PREFERENCES} characters`);
  if (text.trim()) writeText(f.path, `${text.trim()}\n`);
  else try { unlinkSync(f.path); } catch { /* none: the defaults already apply */ }
  return personalized(id, space);
}

const store = async () => (await import("../sessions/index.mjs")).sessions;
const titleOf = (c, language) => { const t = c.raw.title; return typeof t === "string" ? t : (language === "French" ? t?.fr : t?.en) ?? c.raw.id; };

/** One opening at a time per chart: a page that asks while it opens by itself gets the same conversation. */
const opening = new Map(), running = new Set();
function open(f) {
  const key = keyOf(f.id, f.scope);
  if (!opening.has(key)) opening.set(key, start(f, key).finally(() => opening.delete(key)));
  return opening.get(key);
}
async function start(f, key) {
  const had = readMarks()[key];
  const s = await store();
  const file = inside(f.c.folder, f.p.about);
  const language = renderValues(f.scope).language;
  const context = PZ.openingContext({ title: titleOf(f.c, language), about: file ? readFileSync(file, "utf8") : "", path: f.path, language, preferences: readPreferences(f.path) });
  let ended = false;
  const done = ok => {
    running.delete(key);
    ended = ok;
    if (find(f.id, f.scope)) mark(key, { ok, at: new Date().toISOString() });
    if (!ok) console.error(`chart ${f.id}: the agent did not answer in the conversation that personalises it`);
  };
  running.add(key);
  try {
    const { session } = await s.begin({ name: f.name, chart: f.id, scope: f.scope, title: titleOf(f.c, language), context, again: had?.ok === false ? had.session : undefined, done });
    mark(key, { session: session.id, ok: ended, tries: (had?.ok === false ? had.tries ?? 0 : 0) + 1, at: new Date().toISOString() });
    return { session: { id: session.id, space: session.space } };
  } catch (e) { running.delete(key); throw e; }
}

export async function conversation(id, space) {
  const f = find(id, space);
  if (!f) throw refuse(404, `${id} is not installed here, or is not personalised`, "NotInstalled");
  const key = keyOf(f.id, f.scope), had = readMarks()[key];
  if (had?.session && (had.ok || running.has(key))) {
    // The one it had, unless the owner closed it or the runtime no longer has it.
    const row = await (await store()).held(had.session);
    if (row) return { session: { id: row.id, space: row.space } };
  }
  return open(f);
}

let round = null;
export function openWaiting() {
  round ??= look().finally(() => { round = null; });
  return round;
}
async function look() {
  const marks = readMarks();
  for (const { id, scope } of instances()) {
    const f = isProjectScope(scope) ? null : find(id, scope), key = keyOf(id, scope), m = marks[key];
    if (!f || running.has(key) || opening.has(key) || m?.ok) continue;
    if (m && (m.tries >= TRIES || Date.now() - Date.parse(m.at) < WAIT_MS * m.tries)) continue;
    if (Object.values(f.c.release.conditions ?? {}).some(x => x?.state === "Running")) continue;
    try {
      if ((await store()).support() !== "full") return;   // a runtime with no conversation of its own: the defaults apply
      const { isReady } = await import("../lib/releases.mjs");
      if (m || await isReady(id, scope)) await open(f);
    } catch (e) { console.error(`chart ${id}: its conversation did not open (${e.message})`); }
  }
}

/** At the server's start, then every minute: a chart that became Ready with no step run here (`openWaiting`). */
export function startPersonalize({ every = 60_000 } = {}) {
  void openWaiting();
  setInterval(() => void openWaiting(), every).unref();
}

export function forgetPersonalized(id, scope) { if (readMarks()[keyOf(id, scope)]) mark(keyOf(id, scope), null); }
