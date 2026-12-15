// The kits of the projects on disk (RFC 0029 §4): a kit's pinned files, fetched once per commit into
// ~/.local/share/alta/kits/<kit>/<commit>/, and what reads a kit in a project's folder (its marker, its check). The
// list of kits and their argv are the core's (core/projects/kits.ts); every program runs with a constant argv.
//
// In the test sandbox only (ALTA_SANDBOX=1), ALTA_KIT_SOURCE_<KIT> (the kit id in capitals, - as _) names a local
// folder to fetch instead of the kit's address: tests never reach the network.

import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { randomBytes } from "node:crypto";
import { HOME } from "../lib/paths.mjs";
import { SANDBOX } from "../lib/sandbox.mjs";
import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { runProgram } from "../exec/proc.mjs";

export const K = await core("projects/kits.ts");

/** Where a kit's pinned files are kept: one folder per commit, shared by every project. */
export const kitDir = (kit, home = HOME) => join(home, ".local/share/alta/kits", kit.id ?? "", kit.source.commit);
const OK_FILE = ".alta-kit";

/** The kit of the table, with its id. */
export function kitOf(id) {
  const k = K.kitById(id);
  return k ? { ...k, id } : undefined;
}

/** Where a kit is fetched from: its pinned address, or, in the test sandbox, the local folder the tests name. */
export function kitSource(kit) {
  const v = SANDBOX ? process.env[`ALTA_KIT_SOURCE_${String(kit.id).toUpperCase().replace(/-/g, "_")}`] : undefined;
  return v && isAbsolute(v) ? v : kit.source.git;
}

/** Whether the kit's pinned files are here (fetched and checked out at its commit). */
export function kitFetched(kit, home = HOME) {
  try { return readFileSync(join(kitDir(kit, home), OK_FILE), "utf8").trim() === kit.source.commit; } catch { return false; }
}

/**
 * Fetches the kit's pinned commit once: `git clone --no-checkout <source> <tmp>`, `git -C <tmp> checkout --detach
 * <commit>`, `git -C <tmp> rev-parse HEAD` must say the commit; then the folder takes its place. Resolves { ok, dir } or
 * { ok: false, error }.
 * @param {any} kit
 * @param {{ home?: string, signal?: AbortSignal, log?: (msg: string, data?: any) => void }} [opts]
 */
export async function fetchKit(kit, { home = HOME, signal, log } = {}) {
  const dir = kitDir(kit, home);
  if (kitFetched(kit, home)) return { ok: true, dir, fetched: false };
  mkdirSync(dirname(dir), { recursive: true, mode: 0o700 });
  const tmp = `${dir}.${randomBytes(3).toString("hex")}`;
  const git = bin("git");
  const fail = (error) => { try { rmSync(tmp, { recursive: true, force: true }); } catch { /* best-effort cleanup */ } return { ok: false, error }; };
  log?.(`fetching the kit ${kit.id} at ${kit.source.commit.slice(0, 12)}`);
  let r = await runProgram(git, ["clone", "--quiet", "--no-checkout", kitSource(kit), tmp], { signal, timeoutMs: 10 * 60 * 1000 });
  if (r.code !== 0) return fail(r.stderrTail.at(-1) ?? "the kit could not be fetched");
  r = await runProgram(git, ["-C", tmp, "checkout", "--quiet", "--detach", kit.source.commit], { signal, timeoutMs: 120000 });
  if (r.code !== 0) return fail(r.stderrTail.at(-1) ?? `the commit ${kit.source.commit} is not in the kit's source`);
  r = await runProgram(git, ["-C", tmp, "rev-parse", "HEAD"], { signal, timeoutMs: 30000 });
  if (r.code !== 0 || r.stdout.trim() !== kit.source.commit) return fail("the kit's files are not at its pinned commit");
  writeFileSync(join(tmp, OK_FILE), kit.source.commit + "\n");
  try { rmSync(dir, { recursive: true, force: true }); renameSync(tmp, dir); } catch (e) { return fail(String(e?.message ?? e)); }
  return { ok: true, dir, fetched: true };
}

/** A file inside a project's folder that is no link (a kit's file read by Alta), or null. */
export function projectFile(path, rel) {
  const f = join(path, rel);
  try { return lstatSync(f).isFile() ? f : null; } catch { return null; }
}

/** The kit's marker in a project's folder: `{ version }` when it is a JSON file with a version, else null. */
export function kitMarker(path, kit) {
  const f = projectFile(path, kit.marker);
  if (!f) return null;
  try { const m = JSON.parse(readFileSync(f, "utf8")); return typeof m?.version === "string" && m.version ? { version: m.version } : null; } catch { return null; }
}

/** Whether what only the kit's `generate` writes is in the folder (true for a kit that names no such file). */
export const kitGenerated = (path, kit) => !kit.generated || !!projectFile(path, kit.generated);

/**
 * The kit's own check, in the project's folder: true when it exits 0, false when it does not, null when not run.
 * @param {string} path
 * @param {any} kit
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function kitCheck(path, kit, { signal } = {}) {
  if (!existsSync(path)) return null;
  const [prog, ...args] = kit.check;
  const r = await runProgram(bin(prog), args, { cwd: path, signal, timeoutMs: 120000 });
  return r.code === 0 ? true : r.code === -1 ? null : false;
}
