// What git says of a session's folder (runs-routes-checks, "Sessions"): its branch, and what changed in the working
// tree since the branch left the repository's default branch (their merge base). Read only: `git` with a constant
// argv, never a shell, no lock taken (GIT_OPTIONAL_LOCKS=0), no program of the repository's own configuration run (no
// file watcher, no signature program, no external diff, no text conversion, no filter). Nothing is asked of the runtime.
//
//   changes(dir)            { branch, files: [{ path, added, removed }] }, or { branch: null, files: [] } when the
//                           folder is not a git work tree
//   changes(dir, file)      the same, with `patch`: the unified diff of that file, 200 KB at most
//   readGit(dir, args)      one read, for the other readers of a project's folder (an agent's project tool, a team's run)
//   summary(dir)            { branch, added, removed } for a row of the list, kept a few seconds; null when not git

import { existsSync } from "node:fs";
import { isAbsolute, join, normalize } from "node:path";
import { bin } from "../lib/bins.mjs";
import { runProgram } from "../exec/proc.mjs";
import { core } from "../lib/core.mjs";

const { MAX_PATCH_BYTES } = await core("sessions/session.ts");

/** The options every call starts with: the repository's own configuration starts no program. */
const SAFE = Object.freeze(["-c", "core.fsmonitor=false", "-c", "log.showSignature=false"]);
const DIFF = Object.freeze(["--no-ext-diff", "--no-textconv", "--no-color", "--no-renames"]);
const MAX_FILES = 500;
const NONE = Object.freeze({ branch: null, files: [] });

/** The commands that read the files of the work tree: git gives each file to the filter its configuration names. */
const READS_FILES = new Set(["diff", "status"]);

/**
 * The options that turn off each filter the folder's own configuration names or changes, from `config --show-scope
 * --null --name-only` (pure): the owner's own filters (git-lfs, in their configuration) still run. Null when one has a
 * name an option cannot say: nothing is read then.
 * @param {string} listed
 */
export function filtersOff(listed) {
  const f = listed.split("\0"), names = new Set();
  for (let i = 0; i + 1 < f.length; i += 2) {
    const name = /^filter\.(.+)\.[^.]+$/s.exec(f[i + 1])?.[1];
    if (name !== undefined && !["system", "global", "command"].includes(f[i])) names.add(name);
  }
  if ([...names].some(n => n.includes("="))) return null;
  return [...names].flatMap(n => ["-c", `filter.${n}.clean=`, "-c", `filter.${n}.process=`, "-c", `filter.${n}.required=false`]);
}

/**
 * Runs a read of git in a folder (a constant argv), as every read of a project's folder is: { code, stdout, … }.
 * @param {string} dir
 * @param {string[]} args
 * @param {{ maxOut?: number, timeoutMs?: number, signal?: AbortSignal }} [opts]
 */
export async function readGit(dir, args, { maxOut = 2 * 1024 * 1024, timeoutMs = 15000, signal } = {}) {
  const run = a => runProgram(bin("git"), [...SAFE, "-C", dir, ...a], { timeoutMs, maxOut, signal, env: { GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0" } });
  if (!READS_FILES.has(args[0])) return run(args);
  const listed = await run(["config", "--show-scope", "--null", "--name-only", "--get-regexp", "^filter\\."]);
  const off = listed.code === 0 ? filtersOff(listed.stdout) : listed.code === 1 ? [] : null;   // 1: none is named
  if (!off) return { ...listed, code: listed.code || -1, stdout: "" };
  // A submodule has a configuration of its own: its files are not read, only the commit it is at.
  return run([...off, args[0], "--ignore-submodules=dirty", ...args.slice(1)]);
}

async function git(dir, args, opts) {
  const r = await readGit(dir, args, opts);
  return { ok: r.code === 0, out: String(r.stdout ?? "") };
}

/** Is `file` a path inside a work tree a route may name: relative, no `..`, no leading dash, one line. */
export function fileOk(file) {
  if (typeof file !== "string" || !file || file.length > 400 || /[\u0000-\u001f]/.test(file) || isAbsolute(file) || file.startsWith("-") || file.startsWith(":")) return false;
  const n = normalize(file).split("\\").join("/");
  return n === file && !n.split("/").includes("..") && n !== ".";
}

/** The lines of `diff --numstat -z` (pure): [{ path, added, removed }]; a binary file counts 0 and 0. */
export function numstat(out) {
  const files = [];
  for (const rec of String(out).split("\0")) {
    const m = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(rec.replace(/^\n+/, ""));
    if (!m) continue;
    files.push({ path: m[3], added: m[1] === "-" ? 0 : Number(m[1]), removed: m[2] === "-" ? 0 : Number(m[2]) });
    if (files.length >= MAX_FILES) break;
  }
  return files;
}

/** The commit the working tree is read against: the merge base with the default branch, else HEAD. */
async function base(dir) {
  const remote = await git(dir, ["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"]);
  const candidates = [remote.ok ? remote.out.trim() : "", "main", "master"].filter(r => /^[A-Za-z0-9][A-Za-z0-9._/-]{0,200}$/.test(r));
  for (const ref of candidates) {
    const known = await git(dir, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
    if (!known.ok) continue;
    const mb = await git(dir, ["merge-base", "HEAD", ref]);
    const sha = mb.out.trim();
    if (mb.ok && /^[0-9a-f]{40,64}$/.test(sha)) return sha;
  }
  return "HEAD";
}

/**
 * The changes of a folder. Tracked files only: a file git does not follow yet is not in a diff against a commit.
 * @param {string} dir an absolute folder
 * @param {string} [file] a path of the work tree: its patch is added
 */
export async function changes(dir, file) {
  if (typeof dir !== "string" || !isAbsolute(dir) || !existsSync(join(dir, ".git"))) return { ...NONE };
  const head = await git(dir, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const branch = head.out.trim().split("\n")[0] ?? "";
  if (!head.ok || !branch) return { ...NONE };
  const from = await base(dir);
  const stat = await git(dir, ["diff", "--numstat", "-z", ...DIFF, from]);
  const out = { branch: branch.slice(0, 200), files: stat.ok ? numstat(stat.out) : [] };
  if (file === undefined) return out;
  const d = await git(dir, ["diff", ...DIFF, from, "--", file], { maxOut: 2 * MAX_PATCH_BYTES });
  const patch = Buffer.from(d.ok ? d.out : "", "utf8").subarray(0, MAX_PATCH_BYTES).toString("utf8");
  return { ...out, patch };
}

const kept = new Map();
const KEEP_MS = 10000;
/** A row's git facts, read at most once every few seconds per folder. */
export async function summary(dir, now = Date.now()) {
  const k = kept.get(dir);
  if (k && now - k.at < KEEP_MS) return k.value;
  const c = await changes(dir);
  const value = c.branch === null ? null : { branch: c.branch, added: c.files.reduce((n, f) => n + f.added, 0), removed: c.files.reduce((n, f) => n + f.removed, 0) };
  kept.set(dir, { at: now, value });
  if (kept.size > 200) kept.delete(kept.keys().next().value);
  return value;
}
/** Forgets what was kept of a folder (a turn ended there). */
export const forget = dir => { kept.delete(dir); };
