// OpenClaw's restore points (docs/standards/alta-runtime-0.1.md §3.9): a copy of its data taken while a version works, so
// that a version that does not can be left for the one before, with data that one can read (an older OpenClaw refuses
// databases a newer one has migrated). Written by the verb `runtime.keep`, read by the repair `runtime.rollback`.
//
//   ~/.local/state/alta/runtime/openclaw[-<profile>]/       0700: the copies hold what OpenClaw's databases hold
//     points.json       { points: [{ version, firstGoodAt, at, dir, home, prefix? }], triedAt? }, times in ms
//     points/<at>/      the copy, as `openclaw backup restore` unpacks it (OpenClaw's own backup, verified, no workspace)
//     aside/<at>/       what a rollback took out of OpenClaw's home, in the same places: never deleted from here
//     moving.json       a swap under way { home, aside, files, phase }: undone first if a run died in it
//
// Kept: the last copy of the version that works, and the last one of the version before it. A copy is made at most once
// a day, and when the version changes. Only OpenClaw's config and databases are ever swapped: they are one set, from one
// moment. Everything else in its home (workspaces, media, plugins, releases) stays as it is.

import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { HOME } from "../../../server/lib/paths.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "./manifest.mjs";
import { oc, ocJson, program, why } from "./oc.mjs";

const DAY = 24 * 3600 * 1000;
/** After a copy that failed, the next try waits this long. */
const RETRY = 3600 * 1000;
/** A version that has worked this long is not one an update broke: it is never left by itself. */
export const SETTLED = DAY;
const VERSION = /(\d{4}\.\d{1,2}\.\d{1,3}(?:-[0-9A-Za-z.-]+)?)/;
/** What goes with a database file: it belongs to that file's own moment. */
const COMPANIONS = ["-wal", "-shm", ".seal"];

const folder = profile => join(HOME, ".local/state/alta/runtime", `${manifest.id}${profile ? `-${profile}` : ""}`);
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
function writePrivate(file, data) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  writeFileSync(`${file}.tmp`, JSON.stringify(data) + "\n", { mode: 0o600 });
  renameSync(`${file}.tmp`, file);
}
const readIndex = profile => {
  const j = readJson(join(folder(profile), "points.json"));
  return { ...(j && typeof j === "object" ? j : {}), points: Array.isArray(j?.points) ? j.points.filter(p => typeof p?.version === "string" && existsSync(join(String(p.dir), "openclaw.json"))) : [] };
};

/** The version the `openclaw` command says, or null when it does not run. */
export async function version() {
  const r = await oc(["--version"], { timeout: 30000 });
  return r.ok ? VERSION.exec(r.out)?.[1] ?? null : null;
}
/** Does its Gateway answer (its RPC probe on the loopback)? */
export const answers = async () => (await oc(["gateway", "status", "--require-rpc"], { timeout: 60000 })).ok;

/** The npm prefix the `openclaw` command was installed in, or null when it is not an npm global install. */
function npmPrefix() {
  try {
    const m = /^(.*)\/lib\/node_modules\/openclaw\//.exec(realpathSync(program()));
    return m ? m[1] : null;
  } catch { return null; }
}

/**
 * The verb `runtime.keep`: copies OpenClaw's data when it works and a copy is due. Nothing is written in OpenClaw's
 * home and the Gateway keeps running. Resolves { ok, kept, version? } or { ok: false, error }.
 * @param {any} _i @param {any} [ctx] @param {number} [now]
 */
export async function keep(_i, { profile, log } = {}, now = Date.now()) {
  const st = readIndex(profile);
  const v = await version();
  if (!v) return { ok: true, kept: false };
  const had = st.points.find(p => p.version === v);
  if (had && now - had.at < DAY) return { ok: true, kept: false, version: v };
  if (Number.isFinite(st.triedAt) && now - st.triedAt < RETRY) return { ok: true, kept: false, version: v };
  if (!(await answers())) return { ok: true, kept: false, version: v };

  const root = folder(profile), dir = join(root, "points", String(now));
  writePrivate(join(root, "points.json"), { ...st, triedAt: now });
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const fail = error => { rmSync(dir, { recursive: true, force: true }); return { ok: false, error }; };
  const made = await ocJson(["backup", "create", "--no-include-workspace", "--verify", "--json", "--output", join(dir, "openclaw.tar.gz")], { timeout: 20 * 60 * 1000 });
  const state = made.json?.assets?.find(a => a?.kind === "state");
  if (!made.ok || typeof made.json?.archivePath !== "string" || typeof state?.archivePath !== "string") return fail(why(made, "OpenClaw did not make its backup"));
  const out = await oc(["backup", "restore", made.json.archivePath, "--target", join(dir, "data"), "--json"], { timeout: 20 * 60 * 1000 });
  const data = join(dir, "data", state.archivePath);
  if (!out.ok || relative(dir, data).startsWith("..") || !existsSync(join(data, "openclaw.json"))) return fail(why(out, "OpenClaw's backup could not be unpacked"));
  rmSync(made.json.archivePath, { force: true });

  const prefix = npmPrefix();
  const point = { version: v, firstGoodAt: had?.firstGoodAt ?? now, at: now, dir: data, home: runtimeHome(manifest, profile).home, ...(prefix ? { prefix } : {}) };
  const before = st.points.filter(p => p.version !== v).sort((a, b) => b.at - a.at)[0];
  const points = [point, ...(before ? [before] : [])];
  writePrivate(join(root, "points.json"), { points });
  // The copies no longer named: ours, made here.
  for (const d of readdirSync(join(root, "points"))) if (!points.some(p => p.dir.startsWith(join(root, "points", d) + sep))) rmSync(join(root, "points", d), { recursive: true, force: true });
  log?.(`OpenClaw ${v}: its data is copied`);
  return { ok: true, kept: true, version: v };
}

/** `a` newer than `b` (OpenClaw's versions: year.month.number, then a suffix)? */
function newer(a, b) {
  const n = v => v.split("-")[0].split(".").map(Number);
  const [x, y] = [n(a), n(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return a !== b;
}

/**
 * The point to go back to from `current` (null: the command does not run), or { why }: a version that worked for a day
 * is not left, and nothing newer is ever put.
 */
export function target(current, profile, now = Date.now()) {
  const { points } = readIndex(profile);
  if (!points.length) return { why: "no copy of a version that worked" };
  const here = points.find(p => p.version === current);
  if (here && now - here.firstGoodAt >= SETTLED) return { why: `OpenClaw ${current} worked for more than a day: its version is not the cause` };
  const point = points.filter(p => p.version !== current && (current === null || newer(current, p.version))).sort((a, b) => b.at - a.at)[0];
  return point ? { point } : { why: `no version before ${current} is known to have worked` };
}

/** The databases under `dir`, relative to it: the folders OpenClaw keeps them in, `only` the ones named. */
function databases(dir, only) {
  const out = [];
  const walk = d => {
    let list; try { list = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      if (e.isDirectory()) walk(join(d, e.name));
      else if (e.isFile() && e.name.endsWith(".sqlite")) out.push(relative(dir, join(d, e.name)));
    }
  };
  for (const d of only) walk(join(dir, d));
  return out;
}

/** Is there a swap that did not end? */
export const unfinished = profile => existsSync(join(folder(profile), "moving.json"));

/**
 * Undoes a swap that did not end, or that is given up: what was taken out goes back to its place (the Gateway must be
 * stopped). A file with nothing kept for it is removed only once everything was moved (`phase: "copy"`): before that it
 * is one the swap had not reached.
 */
export function putBack(profile) {
  const file = join(folder(profile), "moving.json"), m = readJson(file);
  if (!m) return;
  for (const f of m.files) {
    const live = join(m.home, f), kept = join(m.aside, f);
    if (existsSync(kept)) { rmSync(live, { force: true }); renameSync(kept, live); }
    else if (m.phase === "copy") rmSync(live, { force: true });
  }
  rmSync(file, { force: true });
}

/**
 * Puts the point's config and databases in OpenClaw's home, what was there moved aside (its Gateway must be stopped).
 * Undone by `putBack` until `settle` is called. Returns the folder of what was moved.
 */
export function swap(point, profile, now = Date.now()) {
  const home = point.home, root = folder(profile), aside = join(root, "aside", String(now));
  const DIRS = readdirSync(point.dir, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name);
  const mine = ["openclaw.json", ...databases(point.dir, DIRS)];
  const files = [...new Set([...mine, ...databases(home, DIRS)])].flatMap(f => (f.endsWith(".sqlite") ? ["", ...COMPANIONS] : [""]).map(x => f + x));
  const moving = join(root, "moving.json");
  writePrivate(moving, { home, aside, files, phase: "move" });
  for (const f of files) {
    if (!existsSync(join(home, f))) continue;
    mkdirSync(dirname(join(aside, f)), { recursive: true, mode: 0o700 });
    renameSync(join(home, f), join(aside, f));
  }
  writePrivate(moving, { home, aside, files, phase: "copy" });
  for (const f of mine) {
    mkdirSync(dirname(join(home, f)), { recursive: true, mode: 0o700 });
    copyFileSync(join(point.dir, f), join(home, f));
    chmodSync(join(home, f), 0o600);
  }
  return aside;
}
/** The swap stands: what was moved aside stays there. */
export const settle = profile => rmSync(join(folder(profile), "moving.json"), { force: true });

/** The settings files of the copies kept while OpenClaw worked, the newest first (the repair `runtime.settings`). */
export const copies = profile => readIndex(profile).points.sort((a, b) => b.at - a.at).map(p => join(p.dir, "openclaw.json"));
/** A new folder for what a repair takes out of OpenClaw's home: kept, never deleted from here. */
export const asideDir = (profile, now = Date.now()) => join(folder(profile), "aside", String(now));
