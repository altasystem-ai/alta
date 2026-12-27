// The game's own save: a whitelisted body, written atomically, readable by the owner only (0600).
// v2 (alta.game/0.2): period keys ("uid@period/step"), history (log), repair incidents, tasks typed in the game,
// scenes already seen, choices taken back and the steps to run again for them, each with its shape and its bounds.
// Anything else is dropped.

import { randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { SAVE, SAVE_DIR } from "./lib/paths.mjs";

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const UID = /^[a-z0-9_][a-z0-9.\-_]{0,79}$/;
const PERIOD = "(@[a-z0-9-]{1,24})?";
const KEY = new RegExp(`^[a-z0-9_][a-z0-9.\\-_]{0,79}${PERIOD}\\/[a-z0-9\\-]{1,80}$|^answers\\.[a-z0-9.\\-_]{1,80}${PERIOD}$`);
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const ENTITY = /^[a-z][a-z-]{0,30}:[A-Za-z0-9._\-:/]{1,120}$/;
const int = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const obj = x => x && typeof x === "object" && !Array.isArray(x);

/** Keeps only the fields the game saves, with their types and sizes. Anything else is dropped. */
export function cleanSave(b) {
  const out = {};
  if (b?.v === 2) out.v = 2;
  if (typeof b?.universe === "string" && ID.test(b.universe)) out.universe = b.universe;
  if (b?.lang === "en" || b?.lang === "fr") out.lang = b.lang;
  if (typeof b?.introSeen === "boolean") out.introSeen = b.introSeen;
  if (obj(b?.ticked)) {
    out.ticked = {};
    for (const [k, v] of Object.entries(b.ticked).slice(0, 1000)) if (v === true && KEY.test(k)) out.ticked[k] = true;
  }
  if (obj(b?.answers)) {
    out.answers = {};
    for (const [k, v] of Object.entries(b.answers).slice(0, 500)) if (KEY.test(k) && typeof v === "string") out.answers[k] = v.slice(0, 200);
  }
  // A choice taken back (its answer before, until a new one is picked), and the steps to run again because of it.
  if (obj(b?.changed)) {
    out.changed = {};
    for (const [k, v] of Object.entries(b.changed).slice(0, 50)) if (k.startsWith("answers.") && KEY.test(k) && typeof v === "string") out.changed[k] = v.slice(0, 200);
  }
  if (Array.isArray(b?.redo)) out.redo = [...new Set(b.redo.filter(k => typeof k === "string" && !k.startsWith("answers.") && KEY.test(k)))].slice(0, 50);
  if (obj(b?.onb)) {
    out.onb = {};
    if (typeof b.onb.at === "string" && /^[a-z0-9-]{1,40}$/.test(b.onb.at)) out.onb.at = b.onb.at;
    if (typeof b.onb.done === "boolean") out.onb.done = b.onb.done;
  }
  if (Array.isArray(b?.tracked)) out.tracked = b.tracked.filter(x => typeof x === "string" && /^[a-z0-9_][a-z0-9.\-_]{0,79}$/.test(x)).slice(0, 8);
  if (obj(b?.log)) {
    out.log = {};
    for (const [k, e] of Object.entries(b.log).slice(0, 2000)) {
      if (!UID.test(k) || !obj(e) || !int(e.n, 1e6) || !int(e.xp, 1e7) || typeof e.last !== "string" || !ISO.test(e.last)) continue;
      out.log[k] = { n: e.n, xp: e.xp, last: e.last, ...(typeof e.period === "string" && /^[a-z0-9-]{1,24}$/.test(e.period) ? { period: e.period } : {}) };
    }
  }
  if (obj(b?.incidents)) {
    out.incidents = {};
    for (const [k, e] of Object.entries(b.incidents).slice(0, 500)) {
      if (!(ENTITY.test(k) || UID.test(k)) || !obj(e) || typeof e.since !== "string" || !ISO.test(e.since)) continue;
      out.incidents[k] = { since: e.since, ...(typeof e.doneAt === "string" && ISO.test(e.doneAt) ? { doneAt: e.doneAt } : {}) };
    }
  }
  if (Array.isArray(b?.tasks)) {
    out.tasks = b.tasks.filter(t => obj(t) && typeof t.id === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(t.id) && typeof t.title === "string" && t.title.trim()
      && typeof t.at === "string" && ISO.test(t.at)).slice(0, 200)
      .map(t => ({ id: t.id, title: t.title.slice(0, 200), at: t.at, ...(typeof t.done === "boolean" ? { done: t.done } : {}) }));
  }
  if (obj(b?.seen)) {
    out.seen = {};
    for (const [k, v] of Object.entries(b.seen).slice(0, 500)) if (v === true && /^[a-z]{1,16}:[a-z0-9.\-_]{1,80}$/.test(k)) out.seen[k] = true;
  }
  return out;
}

export async function readSave() {
  try { return cleanSave(JSON.parse(await readFile(SAVE, "utf8"))); } catch { return {}; }
}

/** A save with changes laid over it (JSON merge patch, RFC 7396): `null` takes a key away, a list replaces the list. */
export function withChanges(save, changes) {
  if (!obj(changes)) return changes;
  const out = obj(save) ? { ...save } : {};
  for (const [k, v] of Object.entries(changes)) if (v === null) delete out[k]; else if (k !== "__proto__") out[k] = withChanges(out[k], v);
  return out;
}

let turn = Promise.resolve();
/**
 * Writes what `next` makes of the save, one after the other: two pages that write at once never lose each other's.
 * @param {(save: Record<string, any>) => unknown} next
 * @returns {Promise<{ was: any, now: any }>}
 */
export function updateSave(next) {
  const mine = turn.then(async () => { const was = await readSave(), now = cleanSave(next(was)); await writeSave(now); return { was, now }; });
  turn = mine.then(() => {}, () => {});
  return mine;
}

async function writeSave(data) {
  await mkdir(SAVE_DIR, { recursive: true, mode: 0o700 });
  // A file of its own for each write: two saves at once (the page's and another request's) never rename the same one.
  const tmp = `${SAVE}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 1), { mode: 0o600 });
  await chmod(tmp, 0o600);
  await rename(tmp, SAVE);
}
