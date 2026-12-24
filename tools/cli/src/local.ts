// `alta install <folder>` (and upgrade, uninstall, status): a chart folder of the author's own, installed through the
// machine's server like any other chart. The server's catalog reads chart folders only from its known places
// (docs/standards/alta-chart-0.1.md §16): so the folder is linted with the rules of `alta lint`, then its files (the
// ones `alta package` takes) are copied to ~/.local/share/alta/charts/local/<id>/, atomically, the way `alta pull`
// keeps a pulled chart. `local` is a reserved repository name: no repository added can take it.
//
// The catalog keeps the first chart found for an id: this repository's folders, ALTA_CHARTS, then `local`, then the
// repositories pulled from. When the server would read that id from another folder, the copy would never be the one
// installed: the command stops before copying, and says which folder holds the id.

import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve } from "node:path";
import { checkPackFiles, treeDigest } from "../../../packages/sdk/src/index";
import { readTree } from "../../../packages/sdk/src/node";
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
  try { c = JSON.parse(readFileSync(f, "utf8")); } catch { return `${arg}: chart.json is not JSON (alta lint ${arg})`; }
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
  if ((LOCAL_REPO_FOLDERS as readonly string[]).includes(from)) return `a chart of Alta OS itself (its ${from}/ folder)`;
  if (from === "ALTA_CHARTS") return "a chart of a folder of ALTA_CHARTS";
  return `a chart pulled from the repository ${from}`;
}

const shadowed = (id: string, from: string) =>
  `the id ${id} is taken by ${fromWords(from)}: the server would install that chart, not this folder. Change "id" in chart.json, then run the command again. Nothing was copied.`;

let seq = 0;

/**
 * `alta install <folder>` and `alta upgrade <folder>`, before the plan: lints the folder, asks the server whether the
 * id is free or already read from `local`, then copies the chart's files to ~/.local/share/alta/charts/local/<id>/
 * (a staging folder, then one rename; an earlier copy goes to the archive). Returns the chart id, or an exit code.
 */
export async function copyLocal(arg: string, s: Server, io: LocalIO): Promise<{ id: string; digest: string } | number> {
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
  const from = t.status === 200 && typeof t.body.from === "string" ? t.body.from : undefined;
  if (from && from !== LOCAL_REPO) { io.err(shadowed(f.id, from)); return 1; }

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
    return { id: f.id, digest };
  }
  mkdirSync(paths.pulled, { recursive: true, mode: 0o700 });
  const staging = join(paths.pulled, `.local-${process.pid}-${Date.now()}-${seq++}`);
  const folder = join(staging, f.id);
  try {
    for (const x of files) {
      const to = join(folder, x.path);
      mkdirSync(join(to, ".."), { recursive: true });
      writeFileSync(to, x.bytes);
      chmodSync(to, statSync(join(f.dir, x.path)).mode & 0o755);
    }
    const before = archive(dest, `local-${f.id}`);
    mkdirSync(join(paths.pulled, LOCAL_REPO), { recursive: true, mode: 0o700 });
    renameSync(folder, dest);
    io.out(`copied ${f.id} ${f.version} from ${shown(f.dir, io.cwd)} to ${shown(dest, io.cwd)}${before ? ` (the copy before went to ${shown(before, io.cwd)})` : ""}${note}`);
  } catch (e) {
    io.err(`${arg}: could not copy the chart (${(e as Error).message}). Nothing was kept.`);
    return 1;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  return { id: f.id, digest };
}

/** After the copy: the server must now read the id from `local`, with the files just copied. */
export function copyProblem(id: string, digest: string, body: Json): string | undefined {
  if (typeof body.from === "string" && body.from !== LOCAL_REPO) return shadowed(id, body.from).replace(" Nothing was copied.", "");
  if (typeof body.digest === "string" && body.digest !== digest) return `the server reads another chart ${id} than the copy just made (its digest differs): another folder of its catalog holds this id. Change "id" in chart.json, then run the command again.`;
  return undefined;
}

/** The hint when no chart of that id is known and a folder of that name with a chart.json is here. */
export function folderHint(id: string, cwd: string, verb: string): string {
  return CHART_ID.test(id) && existsSync(join(cwd, id, "chart.json")) ? `\n  a folder ${id}/ with a chart.json is here: alta ${verb} ./${id} installs it from that folder` : "";
}
