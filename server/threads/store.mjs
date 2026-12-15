// Where the threads of a space are kept (alta-thread-0.1 §5, RFC 0023 §7), written only by the engine:
//
//   <space home>/threads/<thread id>/       mode 700; every file mode 600
//     thread.json                           the header and the state, checked with checkThread before each write
//     turns/<n>.md                          the words of turn n (the JSON line kept apart)
//     turns/close.md                        the opener's answer to the closing message, outside the count
//     files/<n>/                            the files given with turn n
//     result/                               what a `files` task delivers
//   <space state>/threads.json              { paused, at }: the owner paused the threads of the space
//
// A closed thread is kept 90 days, then moved to ~/.local/share/archive/<date>/spaces/<space>/threads/: nothing is
// deleted. Turns are never logged. Every function takes the home folder, so a test runs on a temporary one.

import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { core } from "../lib/core.mjs";
import { spaceHome, spaceState } from "../spaces/paths.mjs";

const T = await core("threads/thread.ts");
export { T };

/** How long a closed thread stays in its space's folder before it goes to the archive. */
export const KEEP_DAYS = 90;
const DAY = 24 * 3600 * 1000;
const ID_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";
const SPACE = /^[a-z][a-z0-9-]{1,31}$/;

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const mkdir700 = d => mkdirSync(d, { recursive: true, mode: 0o700 });
/** Writes a file of the app atomically, mode 600, in a folder of mode 700. */
export function writePrivate(file, text) {
  mkdir700(dirname(file));
  const tmp = `${file}.${randomBytes(4).toString("hex")}.tmp`;
  writeFileSync(tmp, text, { mode: 0o600 });
  renameSync(tmp, file);
}

export const threadsDir = (space, home) => join(spaceHome(space, home), "threads");
export const threadDir = (space, id, home) => join(threadsDir(space, home), id);
export const pauseFile = (space, home) => join(spaceState(space, home), "threads.json");

/** A new thread id: `th-` and 12 lower-case letters or digits. */
export function newThreadId() {
  const b = randomBytes(12);
  return `th-${[...b].map(x => ID_CHARS[x % ID_CHARS.length]).join("")}`;
}

/** A thread of a space, or null (no such thread, or not a thread file). */
export function readThread(space, id, home) {
  if (!SPACE.test(String(space ?? "")) || !T.THREAD_ID.test(String(id ?? ""))) return null;
  const t = readJson(join(threadDir(space, id, home), "thread.json"));
  return t && t.id === id && t.space === space ? t : null;
}

/** Writes a thread's header; refuses one checkThread refuses (a bug of the engine, never written). */
export function writeThread(t, home) {
  const problems = T.checkThread(t);
  if (problems.length) throw Object.assign(new Error(`not a thread: ${problems.join("; ")}`), { code: "ThreadInvalid" });
  writePrivate(join(threadDir(t.space, t.id, home), "thread.json"), JSON.stringify(t, null, 2) + "\n");
  return t;
}

/** Keeps the words of a turn (`n`, or "close" for the opener's answer to the closing message). */
export function writeTurn(space, id, n, text, home) {
  writePrivate(join(threadDir(space, id, home), "turns", `${n}.md`), String(text ?? ""));
}

/** The words of each turn of a thread: [{ n, by, at, text }], and `close` when the opener answered the closing message. */
export function readTurns(t, home) {
  const dir = join(threadDir(t.space, t.id, home), "turns");
  const read = n => { try { return readFileSync(join(dir, `${n}.md`), "utf8"); } catch { return ""; } };
  const turns = t.turns.map(x => ({ n: x.n, by: x.by, at: x.at, text: read(x.n), ...(x.files?.length ? { files: x.files } : {}) }));
  const close = existsSync(join(dir, "close.md")) ? read("close") : undefined;
  return { turns, ...(close !== undefined ? { close } : {}) };
}

/** Every thread kept in a space's folder (not the archive), newest first. */
export function listThreads(space, home) {
  const dir = threadsDir(space, home);
  let ids;
  try { ids = readdirSync(dir).filter(x => T.THREAD_ID.test(x)); } catch { return []; }
  return ids.map(id => readThread(space, id, home)).filter(Boolean).sort((a, b) => (a.opened < b.opened ? 1 : a.opened > b.opened ? -1 : 0));
}

/** The spaces that have a threads folder on this machine. */
export function spacesWithThreads(home) {
  const dir = join(home, ".local/share/alta/spaces");
  try { return readdirSync(dir).filter(s => SPACE.test(s) && existsSync(threadsDir(s, home))); } catch { return []; }
}

/** A thread by its id alone, in whichever space holds it, or null. */
export function findThread(id, home) {
  if (!T.THREAD_ID.test(String(id ?? ""))) return null;
  for (const s of spacesWithThreads(home)) { const t = readThread(s, id, home); if (t) return t; }
  return null;
}

/** Did the owner pause the threads of this space? */
export const isPaused = (space, home) => readJson(pauseFile(space, home))?.paused === true;
export function setPaused(space, paused, home, at = new Date().toISOString()) {
  writePrivate(pauseFile(space, home), JSON.stringify({ paused: !!paused, at }) + "\n");
  return !!paused;
}

/**
 * Moves the closed threads of a space older than KEEP_DAYS to the archive (RFC 0020 §2):
 * ~/.local/share/archive/<date>/spaces/<space>/threads/<id>. Returns the ids moved.
 */
export function archiveOld(space, home, now = new Date()) {
  const moved = [];
  for (const t of listThreads(space, home)) {
    if (t.state !== "closed" || !t.closed || now.getTime() - Date.parse(t.closed) < KEEP_DAYS * DAY) continue;
    const to = join(home, ".local/share/archive", now.toISOString().slice(0, 10), "spaces", space, "threads", t.id);
    if (existsSync(to)) continue;
    mkdir700(dirname(to));
    try { renameSync(threadDir(space, t.id, home), to); moved.push(t.id); } catch { /* not moved: tried again at the next archive */ }
  }
  return moved;
}
