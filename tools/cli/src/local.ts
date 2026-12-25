// `alta install <folder>` (and upgrade, uninstall, status): a chart folder of the author's own, installed through the
// machine's server like any other chart. The server's catalog reads chart folders only from its known places
// (docs/standards/alta-chart-extensions-0.2.md §16): so the folder is linted with the rules of `alta lint`, then its files (the
// ones `alta package` takes) are copied to ~/.local/share/alta/charts/local/<id>/, atomically, the way `alta pull`
// keeps a pulled chart. `local` is a reserved repository name: no repository added can take it.
//
// The copy is read before any other chart of that id, Alta's included: that is how a chart is worked on without a new
// version of the app. `alta chart drop <id>` puts it away. An install or an upgrade that is refused takes back the copy it
// made (`undo`): the chart is read as before. Only what comes with Alta OS and nothing else (Alta OS
// itself, or a module where the server runs a checkout) is not replaced: the command says so before copying.

import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve } from "node:path";
import { checkPackFiles, treeDigest } from "../../../packages/sdk/src/index";
import { readChart, readTree } from "../../../packages/sdk/src/node";
import { CHART_ID, LOCAL_REPO_FOLDERS } from "../../../core/charts/catalog";
import { check, formatCheck } from "./check";
import { archive, machinePaths } from "./repos";
import type { Server } from "./net";

export interface LocalIO { out: (s: string) => void; err: (s: string) => void; cwd: string }
type Json = Record<string, any>;

/** The repository name of the copies `alta install <folder>` makes (one of RESERVED_REPO_NAMES). */
export const LOCAL_REPO = "local";

const expand = (p: string) => (p === "~" || p.startsWith("~/") ? join(process.env.HOME || homedir(), p.slice(1)) : p);

/**
 * Is this argument a chart folder rather than a chart id? A path (it holds a "/", or starts with "." or "~"), or a
 * word that is not a chart id and names a folder holding chart.json. A chart id stays an id.
 */
export function isFolderArg(arg: string, cwd: string): boolean {
  if (arg.includes("/") || arg.startsWith(".") || arg.startsWith("~")) return true;
  if (CHART_ID.test(arg)) return false;
  return existsSync(join(resolve(cwd, arg), "chart.json"));
}

/** The folder an argument names, and the id its chart.json says, or the sentence that says what is wrong. */
export function readFolderArg(arg: string, cwd: string): { dir: string; id: string; version: string } | string {
  const dir = resolve(cwd, expand(arg));
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return `${arg}: no such folder`;
  const f = join(dir, "chart.json");
  if (!existsSync(f)) return `${arg}: no chart.json in this folder`;
  let c: Json;
  const read = readChart(dir);
  if (read) c = read; else return `${arg}: chart.json is not JSON (alta lint ${arg})`;
  if (typeof c?.id !== "string" || !CHART_ID.test(c.id)) return `${arg}: chart.json has no valid "id" (alta lint ${arg})`;
  return { dir, id: c.id, version: String(c.version ?? "") };
}

/** How a path is shown: relative to the current folder when inside it, with ~ for the home folder. */
export function shown(p: string, cwd: string): string {
  const r = relative(cwd, p);
  if (r && !r.startsWith("..")) return r.startsWith(".") ? r : `./${r}`;
  const h = process.env.HOME || homedir();
  return p === h || p.startsWith(h + "/") ? `~${p.slice(h.length)}` : p;
}

/** Where the server reads a chart from, in words, from the template's `from`. */
export function fromWords(from: string): string {
  if ((LOCAL_REPO_FOLDERS as readonly string[]).includes(from)) return "the one Alta OS carries";
  if (from === "ALTA_CHARTS") return "the one of a folder of ALTA_CHARTS";
  return `the one pulled from ${from}`;
}

const kept = (id: string, from: string) => (from === "modules"
  ? `${id} is a module, and this server runs its modules from its own checkout of Alta OS: change modules/${id}/ there`
  : `${id} is Alta OS itself: it changes with Alta OS only, a folder does not replace it`);

/** What an install made here before the server took it; `undo` puts it as it was, when nothing was recorded. */
export interface Copied { id: string; digest: string; undo: () => void }

/** Takes back the copy of `id` just made (its files are `digest`), and puts the one before it (`before`) in its place. */
function takeBack(id: string, digest: string, before: string | undefined, io: LocalIO): void {
  const dest = join(machinePaths().pulled, LOCAL_REPO, id);
  if (!existsSync(join(dest, "chart.json")) || treeDigest(readTree(dest)) !== digest) return;   // another command's copy
  rmSync(dest, { recursive: true, force: true });
  if (before && existsSync(before)) renameSync(before, dest);
  io.err(`the copy of ${id} just made was taken back: ${before ? "the one before it is read again" : "nothing was kept"}`);
}

let seq = 0;

/**
 * `alta install <folder>` and `alta upgrade <folder>`, before the plan: lints the folder, asks the server whether a
 * folder may replace that chart, then copies the chart's files to ~/.local/share/alta/charts/local/<id>/
 * (a staging folder, then one rename; an earlier copy goes to the archive). Returns the chart id, or an exit code.
 */
export async function copyLocal(arg: string, s: Server, io: LocalIO): Promise<Copied | number> {
  const f = readFolderArg(arg, io.cwd);
  if (typeof f === "string") { io.err(f); return 2; }
  const r = await check([f.dir], { cwd: io.cwd });
  if (!r.ok || !r.files.length) {
    io.err(r.files.length ? formatCheck(r) : `no chart in ${arg}`);
    io.err("not installed: fix the problems first (alta lint shows them). Nothing was copied.");
    return 1;
  }
  const warnings = r.files.reduce((n, x) => n + x.warnings.length, 0);

  // Who holds this id now? Asked before anything is written.
  let t: { status: number; body: Json };
  try { t = await s.post("/api/charts/template", { id: f.id, partial: true }); } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
  const from = typeof t.body.from === "string" ? t.body.from : undefined;
  if (from && t.body.replaceable === false) { io.err(`${kept(f.id, from)}. Nothing was copied.`); return 1; }

  const files = readTree(f.dir);
  const bad = checkPackFiles(files);
  if (bad.length) { io.err(`${arg}: paths that are not plain and relative:\n  ${bad.slice(0, 10).join("\n  ")}\nNothing was copied.`); return 1; }
  const digest = treeDigest(files);
  const paths = machinePaths();
  const dest = join(paths.pulled, LOCAL_REPO, f.id);
  const note = warnings ? ` (alta lint: ${warnings} warning${warnings === 1 ? "" : "s"})` : "";
  const there = existsSync(join(dest, "chart.json")) ? treeDigest(readTree(dest)) : undefined;
  if (there === digest) {
    io.out(`${f.id} ${f.version}: the copy in ${shown(dest, io.cwd)} is already this folder${note}`);
    return { id: f.id, digest, undo: () => { /* it was there before */ } };
  }
  mkdirSync(paths.pulled, { recursive: true, mode: 0o700 });
  const staging = join(paths.pulled, `.local-${process.pid}-${Date.now()}-${seq++}`);
  const folder = join(staging, f.id);
  let before: string | undefined;
  try {
    for (const x of files) {
      const to = join(folder, x.path);
      mkdirSync(join(to, ".."), { recursive: true });
      writeFileSync(to, x.bytes);
      chmodSync(to, statSync(join(f.dir, x.path)).mode & 0o755);
    }
    before = archive(dest, `local-${f.id}`);
    mkdirSync(join(paths.pulled, LOCAL_REPO), { recursive: true, mode: 0o700 });
    renameSync(folder, dest);
    io.out(`copied ${f.id} ${f.version} from ${shown(f.dir, io.cwd)} to ${shown(dest, io.cwd)}${before ? ` (the copy before went to ${shown(before, io.cwd)})` : ""}${note}`);
    if (from && from !== LOCAL_REPO) io.out(`it is read in place of ${fromWords(from)}, until \`alta chart drop ${f.id}\``);
  } catch (e) {
    io.err(`${arg}: could not copy the chart (${(e as Error).message}). Nothing was kept.`);
    return 1;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  return { id: f.id, digest, undo: () => takeBack(f.id, digest, before, io) };
}

/** The plugin an argument names (alta-plugin-0.1 §8): an https address, or a folder that holds a plugin.json and no chart.json. */
export function pluginArg(arg: string, cwd: string): string | undefined {
  if (/^https:\/\//i.test(arg)) return arg;
  if (!isFolderArg(arg, cwd)) return undefined;
  const dir = resolve(cwd, expand(arg));
  return existsSync(join(dir, "plugin.json")) && !existsSync(join(dir, "chart.json")) ? dir : undefined;
}

/** A plugin, made by the server into the chart that installs it. Says what is left out and what it can do. */
export async function addPlugin(source: string, s: Server, io: LocalIO): Promise<Copied | number> {
  let r: { status: number; body: Json };
  try { r = await s.post("/api/charts/plugin", { source, write: true }); } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
  if (r.status !== 200) { io.err(`${r.body.said?.en ?? r.body.error ?? `the server answered ${r.status}`}\nNothing was installed.`); return 1; }
  const b = r.body;
  io.out(`plugin ${b.title.en} ${b.version}: made into the chart ${b.id} (risk: ${b.risk})`);
  for (const x of b.reasons as Json[]) io.out(`  ${x.en}`);
  for (const x of b.left as Json[]) io.out(`  left out: ${x.msg.en}`);
  return { id: b.id, digest: b.digest, undo: () => takeBack(b.id, b.digest, typeof b.replaced === "string" ? b.replaced : undefined, io) };
}

/** After the copy: the server must now read the id from `local`, with the files just copied. */
export function copyProblem(id: string, digest: string, body: Json): string | undefined {
  if (typeof body.from === "string" && body.from !== LOCAL_REPO) return `the server reads ${id} from another folder than the copy just made: ${kept(id, body.from)}`;
  if (typeof body.digest === "string" && body.digest !== digest) return `the server reads another chart ${id} than the copy just made (its digest differs): it runs with another home folder than this command.`;
  return undefined;
}

/** `alta chart drop <id>`: the copy goes to the archive; Alta's chart, or the repository's, is read again. */
export function dropLocal(id: string, io: LocalIO): number {
  if (!CHART_ID.test(id)) { io.err(`${id}: not a chart id`); return 2; }
  const to = archive(join(machinePaths().pulled, LOCAL_REPO, id), `local-${id}`);
  if (!to) { io.err(`no copy of ${id} made by alta install <folder> here`); return 1; }
  io.out(`${id}: the copy went to ${shown(to, io.cwd)}; the chart of Alta or of its repository is read again\nwhat is installed stays: \`alta upgrade ${id}\` takes that chart; when it is a lower version, \`alta uninstall ${id}\` then \`alta install ${id}\``);
  return 0;
}

/** The hint when no chart of that id is known and a folder of that name with a chart.json is here. */
export function folderHint(id: string, cwd: string, verb: string): string {
  return CHART_ID.test(id) && existsSync(join(cwd, id, "chart.json")) ? `\n  a folder ${id}/ with a chart.json is here: alta ${verb} ./${id} installs it from that folder` : "";
}
