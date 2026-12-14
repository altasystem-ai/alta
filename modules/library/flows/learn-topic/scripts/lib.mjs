// What the scripts of this flow share: the step's input, the library's folder, the names of things.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** The step's input (alta.flow-step/0.1), read from standard input. */
export const step = () => JSON.parse(readFileSync(0, "utf8"));

/** The command `alta-library`: on the PATH, else where the package library-tools links it. */
export function libraryCommand() {
  const linked = join(homedir(), ".local/bin/alta-library");
  return existsSync(linked) ? linked : "alta-library";
}

/** Runs `alta-library` with a constant argv; returns { code, out }. Never a shell. */
export function library(...args) {
  const r = spawnSync(libraryCommand(), args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (r.error) return { code: 127, out: `alta-library did not start (${r.error.code ?? r.error.message}): the package library-tools installs it` };
  return { code: r.status ?? 1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

/** The library's folder on this machine. */
export function libraryRoot() {
  const r = library("root");
  if (r.code !== 0) fail(r.out.trim());
  return r.out.trim().split("\n").pop();
}

/** A name made of a few words: lower case, a-z 0-9 and dashes, a letter first, 32 characters at most. */
export function slugOf(words) {
  const s = String(words ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+/, "").slice(0, 32).replace(/-+$/, "");
  return s || "topic";
}

/**
 * A skill of the machine's store of skills (alta.skill/0.1), where the engine keeps what this flow delivers: its
 * current revision and that revision's folder; null when the machine has none of that name.
 */
export function learnedSkill(name) {
  const at = join(homedir(), ".local/share/alta/skills", name);
  try {
    const doc = JSON.parse(readFileSync(join(at, "skill.json"), "utf8"));
    const dir = join(at, "revisions", String(doc.current));
    return Number.isInteger(doc.current) && existsSync(join(dir, "SKILL.md")) ? { revision: doc.current, dir } : null;
  } catch { return null; }
}

export const readJson = file => JSON.parse(readFileSync(file, "utf8"));
export function writeJson(file, value) { writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); }
export function folder(path) { mkdirSync(path, { recursive: true }); return path; }

/** The last line a step prints is its outcome: a short note shown to people. */
export const done = note => { console.log(JSON.stringify({ note: String(note).slice(0, 300) })); };
/** The step failed: one line that says why, and a non-zero exit. */
export function fail(why) { console.error(why); process.exit(1); }
