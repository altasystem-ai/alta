// Updating the catalog of this machine from the repositories added (docs/standards/alta-index-0.1.md §10): what
// `alta repo update` then `alta pull` do, on the owner's press in the page, so that an owner without the `alta` command
// sees the charts and the packs of the registry. The server never runs it by itself.
//
// It runs the `alta` command the server carries (tools/cli/bin/alta.mjs, which runs tools/cli/dist/alta.js in the Mac
// app) with a constant argv, never a shell string:
//   alta repo update                        each repository's index, its signature checked
//   alta pull <id>@<version> --repo <name>  each chart whose newest installable version is not pulled here; the
//                                           archive's sha256, its tree digest and alta lint are checked by the command
// Each id, version and repository name is checked against its pattern before it goes in an argv. What it writes:
// ~/.cache/alta/repos/<name>/ and ~/.local/share/alta/charts/<name>/<id>/; nothing is installed (adding a chart stays
// the drawer's, with its own agreement). One update at a time; the page reads its progress.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProgram } from "../exec/proc.mjs";
import { core } from "./core.mjs";
import { altaIds } from "./catalog.mjs";
import { pulledRoot, repositories, takesAltaId } from "./market.mjs";

const IX = await core("charts/index-format.ts");
const RP = await core("charts/repos.ts");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
/** The `alta` command carried with the server: its entry, which runs the built command when no sources are next to it. */
export const ALTA_CLI = join(ROOT, "tools", "cli", "bin", "alta.mjs");

const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const VERSION = /^\d{1,5}\.\d{1,5}\.\d{1,5}(-[0-9A-Za-z.-]{1,40})?$/;
const base = () => process.env.ALTA_HOME ?? process.env.ALTA_USER_HOME ?? process.env.HOME;
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const pulledVersion = (repo, id) => readJson(join(pulledRoot(), repo, id, "chart.json"))?.version ?? null;

/** What a repository's cached index offers that this machine has not pulled yet: `{ repo, id, version }` each. */
export function toPull() {
  const out = [], ids = altaIds();
  for (const r of repositories()) {
    if (!r.index || RP.repoNameProblem(r.name) !== undefined) continue;
    for (const [id, c] of Object.entries(r.index.charts ?? {})) {
      const v = IX.newestInstallable(c);
      if (!v?.archive || !CHART_ID.test(id) || !VERSION.test(v.version) || takesAltaId(r, id, ids)) continue;
      if (pulledVersion(r.name, id) !== v.version) out.push({ repo: r.name, id, version: v.version });
    }
  }
  return out;
}

let state = { state: "idle" };

/** The plan the page shows before the press, and the update's progress: GET /api/market/update. */
export function catalogUpdate() {
  const repos = repositories().map(r => ({
    name: r.name, url: r.url, ...(r.updated ? { updated: r.updated } : {}),
    charts: r.index ? Object.keys(r.index.charts ?? {}).length : 0,
  }));
  return {
    ...state,
    repos,
    missing: toPull().length,
    writes: [".cache/alta/repos", ".local/share/alta/charts"],
    command: "alta repo update && alta pull <each chart not here>",
  };
}

const node = () => process.execPath;
const envFor = () => ({ ALTA_HOME: base(), ...(process.versions.electron ? { ELECTRON_RUN_AS_NODE: "1" } : {}) });
const say = r => r.stderrTail.filter(Boolean).at(-1) ?? `alta ended with ${r.code}`;

/** Starts the update (POST /api/market/update): 409 while one runs, else answers at once; GET follows it. */
export function startCatalogUpdate({ run = runProgram, cli = ALTA_CLI } = {}) {
  if (state.state === "running") throw Object.assign(new Error("an update of the catalog is running"), { status: 409, body: { error: "an update of the catalog is running" } });
  if (!existsSync(cli)) throw Object.assign(new Error("the alta command is not here"), { status: 500, body: { error: "the alta command is not carried by this server" } });
  state = { state: "running", phase: "index", done: 0, total: 0, startedAt: new Date().toISOString() };
  void (async () => {
    const up = await run(node(), [cli, "repo", "update"], { env: envFor(), timeoutMs: 5 * 60 * 1000, noStdin: true });
    if (up.code !== 0) { state = { state: "failed", error: say(up), endedAt: new Date().toISOString() }; return; }
    const list = toPull();
    const failed = [];
    state = { ...state, phase: "charts", total: list.length };
    for (const x of list) {
      const r = await run(node(), [cli, "pull", `${x.id}@${x.version}`, "--repo", x.repo], { env: envFor(), timeoutMs: 5 * 60 * 1000, noStdin: true });
      if (r.code !== 0) failed.push({ id: x.id, error: say(r) });
      state = { ...state, done: state.done + 1 };
    }
    state = { state: "done", pulled: list.length - failed.length, failed, endedAt: new Date().toISOString() };
  })().catch(e => { state = { state: "failed", error: String(e?.message ?? e), endedAt: new Date().toISOString() }; });
  return catalogUpdate();
}
