// The files the engine runs a module from. The engine installs a module from the modules/ folder next to it (in the Mac
// app, the copy in ~/alta_system/alta-os), and the module's commands are links into that folder. When the version
// installed is not the one the app carries (a folder of the owner's, a newer version of the registry, a rollback), its
// files are laid there before the engine installs it. An app update writes the copy again with the versions it carries:
// the files of the versions installed are put back at once (`layInstalled`), so that a chart whose update waits never runs
// the files of a version nobody agreed to.
//
//   <Alta OS>/.alta-copy.json  `laid`: { <id>: { digest, files } }   the modules laid over the carried ones
//   ~/.local/state/alta/modules/<id>.json   { pending: digest }      a revision whose install step has not run yet:
//                                                                    the module's check fails until it has
//
// Only the app's own copy is written, never a checkout (alta-os.mjs `layable`). A file the new version no longer has
// goes to the archive.

import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROOT } from "./paths.mjs";
import { engineRoot, layable, MARKER } from "./alta-os.mjs";
import { archiveSlot, CHART_ID, instances, MACHINE, release, STATE } from "./charts.mjs";
import { catalogFolders } from "./catalog.mjs";
import { digest, tree } from "./chart-tree.mjs";
import { releaseChart, releaseFolder } from "./release-folder.mjs";

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
function write(file, data, mode) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, data, { mode });
  chmodSync(tmp, mode);
  renameSync(tmp, file);
}

/** The folder of a module's chart: the version installed, else the one the catalog reads; null when there is none. */
export function moduleFolder(id) {
  return releaseFolder(release(id)) ?? catalogFolders().get(id) ?? null;
}
/** That folder's chart.json, or null. */
export function moduleChart(id) {
  const f = moduleFolder(id);
  return f ? readJson(join(f, "chart.json")) : null;
}

/** These modules and everything the engine installs with them: the modules and packages they require. */
function withRequired(ids) {
  const out = new Map(), folders = catalogFolders(), wait = [...ids];
  while (wait.length) {
    const id = wait.shift();
    if (out.has(id) || !CHART_ID.test(id)) continue;
    const folder = releaseFolder(release(id)) ?? folders.get(id);
    const c = folder ? readJson(join(folder, "chart.json")) : null;
    if (!c || !["module", "package"].includes(c.kind)) continue;
    out.set(id, folder);
    wait.push(...(c.requires?.charts ?? []).map(r => r.id), ...Object.keys(c.package?.module?.packages ?? {}));
  }
  return out;
}

const marker = () => join(engineRoot(), MARKER);
const carried = id => join(ROOT, "modules", id);
const carriedDigest = id => (existsSync(join(carried(id), "chart.json")) ? digest(carried(id)) : null);
/** The digest of the version of a module the engine's folder holds. */
const heldDigest = id => { const l = readJson(marker())?.laid?.[id]; return l ? l.digest : carriedDigest(id); };

/** Moves these files of a module, those that are there, from the engine's folder to the archive. */
function archiveFiles(id, paths) {
  const from = join(engineRoot(), "modules", id), gone = paths.filter(p => existsSync(join(from, p)));
  if (!gone.length) return;
  const slot = archiveSlot(`alta-charts/${id}/files`);
  for (const p of gone) {
    const at = join(slot.dir, slot.stamp, p);
    mkdirSync(dirname(at), { recursive: true, mode: 0o700 });
    renameSync(join(from, p), at);
  }
}

/** Puts the files of `folder` where the engine runs the module `id` from; nothing when they are there. */
function lay(id, folder) {
  const want = digest(folder);
  if (heldDigest(id) === want) return false;
  const m = readJson(marker()), laid = { ...m.laid };
  const files = tree(folder).filter(f => f.bytes), names = new Set(files.map(f => f.path));
  const before = laid[id]?.files ?? (existsSync(carried(id)) ? tree(carried(id)).map(f => f.path) : []);
  const save = () => write(marker(), JSON.stringify({ ...m, laid }, null, 2) + "\n", 0o644);
  // Said first with no digest: a laying cut short is done again, and an app update leaves the folder alone.
  laid[id] = { digest: null, files: [...new Set([...before, ...names])] };
  save();
  const to = join(engineRoot(), "modules", id);
  archiveFiles(id, before.filter(p => !names.has(p)));
  for (const f of files) write(join(to, f.path), f.bytes, f.mode || 0o644);
  // Back to the version the app carries: the app's updates write the folder again.
  if (want === carriedDigest(id)) delete laid[id]; else laid[id] = { digest: want, files: [...names] };
  save();
  return true;
}

/** Before the engine installs these modules: the files of their versions are where it runs them. Returns those laid. */
export function layModules(ids) {
  if (!layable()) return [];
  return [...withRequired(ids)].filter(([id, folder]) => lay(id, folder)).map(([id]) => id);
}

/** Is this module one an installed chart requires, directly or through another module? */
function requiredByInstalled(id) {
  const asked = instances().filter(x => x.id !== id).flatMap(x => (releaseChart(release(x.id, x.scope))?.requires?.charts ?? []).map(r => r.id));
  return withRequired(asked).has(id);
}

/**
 * After a module's removal: the engine's folder no longer holds the files of the version removed. The version the app
 * carries is put back, so that the app's updates write it again; when the app carries none, the files go to the archive.
 * A module an installed chart still requires keeps its files. Returns whether files changed.
 */
export function unlayRemoved(id) {
  if (!layable() || release(id) || requiredByInstalled(id)) return false;
  const m = readJson(marker()), held = m?.laid?.[id];
  if (!held) return false;
  if (carriedDigest(id)) return lay(id, carried(id));
  archiveFiles(id, held.files);
  const { [id]: _gone, ...laid } = m.laid;
  write(marker(), JSON.stringify({ ...m, laid }, null, 2) + "\n", 0o644);
  return true;
}

/**
 * When the app starts: the engine's folder holds the files of each module at the version installed. Another version the
 * app carries comes with the chart's own update. A release whose files are not kept as recorded is left as it is, and so
 * is one whose install step has not run yet (that step lays its files). Returns the modules laid.
 */
export function layInstalled() {
  if (!layable()) return [];
  return instances().filter(x => x.scope === MACHINE).map(x => x.id).filter(id => {
    const r = release(id), ships = readJson(join(carried(id), "chart.json"));
    if (!r || !ships || r.version === ships.version || r.removing || installPending(id) || heldDigest(id) === r.digest) return false;
    const folder = releaseFolder(r);
    return !!folder && digest(folder) === r.digest && lay(id, folder);
  });
}

const pendingFile = id => join(STATE(), "modules", `${id}.json`);
/** The engine installed these modules, and what they require: their install step is done. */
export function modulesInstalled(ids) {
  for (const id of withRequired(ids).keys()) if (existsSync(pendingFile(id))) write(pendingFile(id), "{}\n", 0o600);
}
/** After a release is recorded: a module whose files change has its install step to run, whatever the map says. */
export function noteRevision(rec, before) {
  const c = releaseChart(rec);
  if (!(c?.parts ?? []).some(p => p?.do === "workflow.install" && p.args?.id === rec.chart)) return;
  if (before ? before.digest !== rec.digest : layable() && heldDigest(rec.chart) !== rec.digest) write(pendingFile(rec.chart), JSON.stringify({ pending: rec.digest }) + "\n", 0o600);
}
/** Is the installed revision of this module waiting for its install step? */
export function installPending(id) {
  if (!CHART_ID.test(String(id))) return false;
  const p = readJson(pendingFile(id))?.pending;
  return !!p && release(id)?.digest === p;
}
