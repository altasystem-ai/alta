// What the owner wants from an installed chart (`personalize`, docs/standards/alta-chart-extensions-0.2.md §9a, RFC 0056): once the
// chart is Ready, a conversation opens with the agent the chart names (the machine's main agent when it names none).
// The agent asks and writes a draft; after each of its answers the draft is checked here (`alta-output save`) before it is
// kept in one file of the owner's, the chart's preferences, which the chart's automations follow. An hour it changes is an
// answer of the chart instead (hours.mjs). Without an answer the chart works with its defaults.
//
//   personalized(id, space)         { chart, space, text, path, saved, editions?, notes? } of an installed chart that
//                                   declares it, or null: the owner's words, and what each edition of its output (§9b)
//                                   holds now, as `alta-output show` says it
//   writePreferences(id, space, t)  the owner's own edit of the words; null: the defaults again, all of it
//   reminder(session)               what is kept now, given to the agent with each later text of its conversation
//   conversation(id, space)         { session } the chart's conversation, opened when there is none
//   checked(session)                the draft its agent just wrote, checked and kept or not: what the agent is told of it
//   openWaiting()                   opens the conversation of each chart that became Ready and never had one
//   forgetPersonalized(id, scope)   a chart that is forgotten: installed again, it asks again
//
// A conversation opens by itself once in the life of an install (~/.local/state/alta/personalize.json). When its first
// turn fails (the runtime restarts, the model does not answer) it is asked again in the same conversation, a few times;
// when the account is at its limit, once that ends.

import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { agentRuntimeName, inside, installedChart, instances, releaseScope } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";
import { renderValues } from "../lib/render-values.mjs";
import { engineEnv, engineRoot } from "../lib/alta-os.mjs";
import { runProgram } from "../exec/proc.mjs";
import { namedSpace, preferencesPathOf } from "../runtimes/render-input.mjs";
import { isProjectScope } from "../spaces/paths.mjs";

import { hoursOf, setHours } from "./hours.mjs";

const { sooner } = await core("flows/run.ts");

const PZ = await core("charts/personalize.ts");
const OUT = await core("charts/output.ts");
const G = await core("sessions/goal.ts");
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

/** The head of the file, with its two `---` lines, and the owner's words below it. */
function parts(raw) {
  const m = /^\s*---[ \t]*\r?\n[^]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw);
  return m ? { head: m[0].trim(), text: raw.slice(m[0].length).trim() } : { head: "", text: raw.trim() };
}

/** The engine's command, for an installed chart. */
async function altaOutput(f, verb, ...more) {
  const space = namedSpace(f.c.release);
  return runProgram(join(engineRoot(), "engine/scripts/run/alta-output"), [verb, f.id, ...(space ? ["--space", space] : []), ...more], { timeoutMs: 90_000, env: { ...await engineEnv(), HOME } });
}
const draftOf = f => join(HOME, PZ.draftPath(f.id, namedSpace(f.c.release)));

/** What each edition of the chart's output holds now, or {} when the chart has none or the engine does not say. */
async function editionsOf(f) {
  if (!OUT.outputOf(f.c.raw)) return {};
  const r = await altaOutput(f, "show", "--json");
  try { const d = JSON.parse(r.stdout); return { editions: d.editions, ...(d.notes.length ? { notes: d.notes } : {}) }; } catch { return {}; }
}

/** A file of preferences and the folder of its programs. */
const pieces = path => [path, path.replace(/\.md$/, ".blocks")];
/** What is kept now, set beside before it changes, as `alta-output save` does; `alta-output back` brings it back. */
function keepBefore(f, whole) {
  const now = readPreferences(f.path);
  if (now === whole) return;
  const [file, blocks] = pieces(PZ.beforePath(f.path)), programs = pieces(f.path)[1];
  rmSync(blocks, { recursive: true, force: true });
  writeText(file, now);
  if (existsSync(programs)) cpSync(programs, blocks, { recursive: true });
}

export async function personalized(id, space) {
  const f = find(id, space);
  return f && { chart: id, space: f.scope, text: parts(readPreferences(f.path)).text, path: f.path.replace(HOME, "~"), saved: existsSync(f.path), before: existsSync(PZ.beforePath(f.path)), ...await editionsOf(f) };
}

export async function writePreferences(id, space, text) {
  const f = find(id, space);
  if (!f) throw refuse(404, `${id} is not installed here, or is not personalised`, "NotInstalled");
  if (text === null) { keepBefore(f, ""); for (const x of pieces(f.path)) rmSync(x, { recursive: true, force: true }); }
  else {
    if (typeof text !== "string") throw refuse(400, "text: the words, or null for the defaults");
    const { head } = parts(readPreferences(f.path)), whole = [head, parts(text).text].filter(Boolean).join("\n");
    if (whole.length > PZ.MAX_PREFERENCES) throw refuse(400, `text: at most ${PZ.MAX_PREFERENCES} characters`);
    keepBefore(f, whole && `${whole}\n`);
    if (whole) writeText(f.path, `${whole}\n`); else rmSync(f.path, { force: true });
  }
  return personalized(id, space);
}

/** What was kept before the last change again; done twice, nothing has changed. */
export async function preferencesBefore(id, space) {
  const f = find(id, space);
  if (!f) throw refuse(404, `${id} is not installed here, or is not personalised`, "NotInstalled");
  const r = await altaOutput(f, "back");
  if (r.code !== 0) throw refuse(409, "nothing was kept before", "NothingBefore");
  return personalized(id, space);
}

/** The chart a conversation settles, or undefined for any other session. */
function settledBy(session) {
  const key = Object.entries(readMarks()).find(([, m]) => m?.session === session)?.[0];
  if (!key) return undefined;
  const at = key.lastIndexOf("/");
  return find(key.slice(at + 1), key.slice(0, at)) ?? undefined;
}

export async function reminder(session) {
  const f = settledBy(session);
  if (!f) return undefined;
  given.delete(session);
  let when = null;
  try { when = statSync(f.path).mtime; } catch { /* nothing kept */ }
  return G.goalReminder({ draft: draftOf(f), now: (when ? `What is kept for ${titleOf(f.c)} was last saved at ${when.toISOString()}; it is now ${new Date().toISOString()}.` : `Nothing is kept yet for ${titleOf(f.c)}: its defaults apply.`) + PZ.hoursNow(hoursOf(f)) });
}

/** A draft kept or not, and what is said of it: the hours it changes (`answers`), and the rest through `alta-output save`. */
async function settle(f, draft) {
  const raw = readFileSync(draft, "utf8"), hours = hoursOf(f), t = PZ.takeHours(raw, hours);
  if (t.problems.length) return { ok: false, answer: t.problems.map(x => `- ${x}`).join("\n") };
  const asked = Object.keys(t.answers).length > 0;
  let said = "";
  if (!asked || t.rest) {
    if (asked) writeText(draft, t.rest);
    const r = await altaOutput(f, "save");
    said = (r.stdout || r.stderrTail.join("\n")).trim();
    if (r.code !== 0) { if (asked) writeText(draft, raw); return { ok: false, answer: said }; }
  }
  if (!asked) return { ok: true, answer: said };
  try {
    await setHours(f.id, f.scope, t.answers);
    for (const x of pieces(draft)) rmSync(x, { recursive: true, force: true });
    const lines = Object.entries(t.answers).map(([id, x]) => `  ${id}: ${x}, was ${hours.find(h => h.id === id)?.now}. Its automations run at that hour from now on.`);
    return { ok: true, answer: [said, "HOURS CHANGED:", ...lines].filter(Boolean).join("\n") };
  } catch (e) {
    const why = `the hour is NOT changed: ${e.message}`;
    console.error(`chart ${f.id}: ${why}`);
    return said ? { ok: true, answer: `${said}\nBut ${why}. Tell the owner so.` } : { ok: false, answer: why };
  }
}

/** How many drafts in a row are checked before the owner's next words: an agent that keeps writing ends there. */
const CHECKS_MAX = 4;
const given = new Map();
export async function checked(session) {
  const f = settledBy(session), draft = f && draftOf(f);
  if (!f || !existsSync(draft)) return undefined;
  const { ok, answer } = await settle(f, draft);
  const n = (given.get(session) ?? 0) + 1;
  given.set(session, n);
  if (!ok && n >= CHECKS_MAX) {
    for (const x of [draft, draft.replace(/\.md$/, ".blocks")]) rmSync(x, { recursive: true, force: true });
    console.error(`chart ${f.id}: its agent wrote ${n} drafts in a row and the last does not hold; what was kept stays`);
  }
  return n > CHECKS_MAX ? undefined : G.goalChecked({ ok, answer, draft, then: PZ.THEN, last: n === CHECKS_MAX });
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
  const form = await altaOutput(f, "show", "--draft");
  if (form.code !== 0) throw new Error(`alta-output: ${form.stderrTail.at(-1) ?? "no answer"}`);
  const context = PZ.openingContext({ title: titleOf(f.c, language), about: file ? readFileSync(file, "utf8") : "", draft: draftOf(f), form: [form.stdout.trim(), PZ.hoursForm(hoursOf(f, language))].filter(Boolean).join("\n\n"), language });
  let ended = false;
  const done = (ok, _why, until) => {
    running.delete(key);
    ended = ok;
    if (find(f.id, f.scope)) mark(key, { ok, at: new Date().toISOString(), until });
    if (!ok) console.error(`chart ${f.id}: the agent did not answer in the conversation that personalises it`);
  };
  running.add(key);
  try {
    const { session } = await s.begin({ name: f.name, chart: f.id, scope: f.scope, title: titleOf(f.c, language), context, again: had?.ok === false ? had.session : undefined, done });
    mark(key, { session: session.id, ok: ended, tries: (had?.ok === false ? had.tries ?? 0 : 0) + (had?.until ? 0 : 1), at: new Date().toISOString() });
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
    // The account was at its limit: asked again before the end it announced, and that try does not count.
    if (m?.until && Date.now() < Date.parse(m.at) + sooner(Date.parse(m.until) - Date.parse(m.at))) continue;
    if (m && !m.until && (m.tries >= TRIES || Date.now() - Date.parse(m.at) < WAIT_MS * m.tries)) continue;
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
