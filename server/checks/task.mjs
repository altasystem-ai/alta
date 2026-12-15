// Check `task { id }` (lot Q2): a task of the owner is ticked at its source. The source is a Markdown file of
// checkboxes under ~/ that the owner chose (`--tasks ~/path.md` or ALTA_TASKS); the demo reads
// content/demo/tasks.demo.md. The game reads it, read only, and never writes it. The result never carries the
// task's text (a check says pass or fail, never what it read on the machine).
//
// Task ids are stable: "f-" and the first 10 hex of the sha-256 of the task's text (lower case, spaces folded), with
// "-2", "-3"… for the same text again. Ticking a box keeps its id; rewording it makes a new task.

import { createHash } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, normalize, sep } from "node:path";
import { DEMO, opt } from "../lib/args.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";

export const DEMO_TASKS = join(ROOT, "content/demo/tasks.demo.md");
export const MAX_BYTES = 256 * 1024;
export const MAX_TASKS = 200;

/** The file the owner chose, as given ("~/notes/todo.md"), or null. */
export const chosen = () => opt("--tasks", process.env.ALTA_TASKS ?? null);

/**
 * Where the tasks are read: the demo file in demo, else the owner's file if it is a .md under the home folder
 * (symbolic links followed, and refused if they lead out of it). `{ path, shown }` or `{ path: null, why }`.
 */
export function taskFile({ demo = DEMO, home = HOME, file = chosen() } = {}) {
  if (demo) return { path: DEMO_TASKS, shown: "content/demo/tasks.demo.md" };
  if (!file) return { path: null, why: "none chosen" };
  const raw = String(file);
  const full = normalize(raw.startsWith("~/") ? join(home, raw.slice(2)) : isAbsolute(raw) ? raw : join(home, raw));
  if (!/\.(md|markdown|txt)$/i.test(full)) return { path: null, why: "not a Markdown file" };
  const inHome = p => p === home || p.startsWith(home.endsWith(sep) ? home : home + sep);
  // The real path (links followed); a file not there yet is placed by its folder's real path.
  let real = full;
  try { real = realpathSync(full); } catch { try { real = join(realpathSync(dirname(full)), basename(full)); } catch { /* no folder: the path as given */ } }
  let realHome = home;
  try { realHome = realpathSync(home); } catch { /* no home: the path as given */ }
  if (!inHome(full) || !(real === realHome || real.startsWith(realHome + sep))) return { path: null, why: "outside the home folder" };
  return { path: full, shown: full.startsWith(home) ? "~" + full.slice(home.length) : full };
}

const BOX = /^\s{0,12}(?:[-*+]|\d{1,4}[.)])\s+\[( |x|X)\]\s+(.+?)\s*$/;

/** The checkboxes of a Markdown text: `[{ id, title, done }]`, in order, at most MAX_TASKS. Fenced code is skipped. */
export function parseTasks(text) {
  const out = [], count = new Map();
  let fenced = false;
  for (const line of String(text).split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) { fenced = !fenced; continue; }
    if (fenced) continue;
    const m = BOX.exec(line);
    if (!m) continue;
    const title = m[2].replace(/\s+/g, " ").trim().slice(0, 200);
    if (!title) continue;
    const norm = title.toLowerCase();
    const base = "f-" + createHash("sha256").update(norm).digest("hex").slice(0, 10);
    const n = (count.get(base) ?? 0) + 1;
    count.set(base, n);
    out.push({ id: n === 1 ? base : `${base}-${n}`, title, done: m[1] !== " " });
    if (out.length >= MAX_TASKS) break;
  }
  return out;
}

/** The owner's tasks: `{ source, tasks, problem? }`. Never throws; never writes. */
export async function readTasks(opts = {}) {
  const f = taskFile(opts);
  if (!f.path) return { source: null, tasks: [], ...(f.why !== "none chosen" ? { problem: f.why } : {}) };
  if (!existsSync(f.path)) return { source: f.shown, tasks: [], problem: "not found" };
  try {
    const s = await stat(f.path);
    if (!s.isFile()) return { source: f.shown, tasks: [], problem: "not a file" };
    if (s.size > MAX_BYTES) return { source: f.shown, tasks: [], problem: "too big" };
    return { source: f.shown, tasks: parseTasks(await readFile(f.path, "utf8")) };
  } catch { return { source: f.shown, tasks: [], problem: "unreadable" }; }
}

/** The check: pass when the task is ticked at its source, fail when it is open or gone. */
export default async function task(k, env = {}, via = "") {
  const id = String(k.id ?? "");
  const { source, tasks } = await readTasks(env.tasks ?? {});
  if (!source) return { status: "unverifiable", detail: `no task file chosen${via}` };
  const t = tasks.find(x => x.id === id);
  if (!t) return { status: "fail", detail: `task ${id} is not in the task file${via}` };
  return t.done ? { status: "pass", detail: `task ${id} is ticked${via}` } : { status: "fail", detail: `task ${id} is not ticked yet${via}` };
}
