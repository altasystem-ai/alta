// The spaces file on disk (alta-spaces-0.1, RFC 0020 §2, §3, §10): `~/.config/alta/spaces.json`, written only here,
// atomically, mode 600, after the owner's request (the routes `/api/spaces*`, capability install, or `alta space`).
// Its format, its checks and the refusals are the core's (core/spaces/spaces.ts); this module reads and writes it.
//
//   readSpaces(home)                the file when it passes `checkSpaces`, else null (a broken file is never written over)
//   spacesOfDocument(home)          [{ id, title, talk?, channels?, bindings?, sites?, projects? }] for the
//                                   machine's document: the file's, else `default` with its title
//   ensureSpaces(home, now)         writes the file with `default` when there is none (the first start)
//   addSpace({ id, title })         a new space (409 SpaceExists, 409 SpacesFull, 400 a bad id or title)
//   renameSpace(id, title)          the owner's new title (an id never changes)
//   spaceBindings(id)               the space's default provider per need kind (rule 4 of `bind`), {} when none
//   setSpaceBinding(id, kind, p)    the need step of the lead's instance answered p: the space's default of that kind
//   addTalk(id, group, { several }) a channel group at the end of the space's talk (404, 400, 409 TalkExists, TalkFull,
//                                   TalkUnsupported: a second group of a provider the runtime cannot keep several of)
//   setChannel(id, provider, { uses, layout? })  how the space uses a channel provider (RFC 0031 §3): what for (talk,
//                                   read) and its layout; `uses` empty takes the entry out (404, 400 a provider that is
//                                   not a channel, a use or a layout it does not have)
//   setSite(id, host, { at, expires? })  a site signed in to in the agent's browser (RFC 0038 §2): its record
//   removePlan(id)                  read only: what removing a space does, and its digest
//   removeSpace(id, digest)         the space's own steps, once its instances are removed: its folders to the archive,
//                                   then it leaves the file (409 Stale, 409 InstancesLeft; `default` is never removed)
//
// Its projects (RFC 0029 §2, §7): the folders of the owner's a space works on. The folder is read (a real directory
// inside the home, holding .git) and never written, moved or deleted.
//   projectOf(space, id)            the project { id, title, path, createdAt }, or undefined
//   listProjects(space)             { projects } with their paths (the owner's page only; 404 no such space)
//   addProject(space, { id, title, path })  409 ProjectExists, ProjectsFull, ProjectPathTaken; 400 ProjectPathRefused
//   renameProject(space, id, title) its title only
//   projectRemovePlan(space, id)    read only: its instances, then it leaves the file; and its digest
//   removeProject(space, id, digest) once its instances are removed (409 Stale, 409 InstancesLeft)
// The context of a project (RFC 0042): what its sessions share.
//   projectContext(space, id)       { context: { instructions, files: [{ path, size? | missing? }], agents } }
//   setProjectContext(space, id, patch, { known })  400 ContextRefused, ContextFileRefused, NoAgent
//   projectFolder(space, id, dir)   one folder of the project, read only, for marking context files

import { createHash, randomBytes } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { DEFAULT_SPACE, projectState, spaceHome, spacesFile, spaceState } from "./paths.mjs";

const SP = await core("spaces/spaces.ts");
const PJ = await core("projects/project.ts");

const err = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/** The spaces file when it passes its check, else null. `broken`: there is a file and it fails. */
export function readSpaces(home = HOME) {
  const doc = readJson(spacesFile(home));
  return doc && !SP.checkSpaces(doc).length ? doc : null;
}
const broken = home => existsSync(spacesFile(home)) && !readSpaces(home);

/** The spaces the machine's document lists: the file's ids and titles, else `default` and its first title. */
export function spacesOfDocument(home = HOME) {
  const doc = readSpaces(home);
  return doc ? doc.spaces.map(s => ({ id: s.id, title: s.title, ...(s.talk?.length ? { talk: s.talk } : {}),
    // How it uses each channel, its default providers and the sites its browser keeps (RFC 0031 §3, §4; RFC 0038 §3):
    // the connections of the document and their sign-ins.
    ...(s.channels?.length ? { channels: s.channels } : {}), ...(s.bindings && Object.keys(s.bindings).length ? { bindings: s.bindings } : {}), ...(s.sites?.length ? { sites: s.sites } : {}),
    // Its projects: id and title only, never the path (RFC 0029 §8).
    ...(s.projects?.length ? { projects: s.projects.map(p => ({ id: p.id, title: p.title })) } : {}) })) : [{ id: DEFAULT_SPACE, title: SP.DEFAULT_SPACE_TITLE.en }];
}

/** Writes the file, checked, atomically, mode 600. */
function writeSpaces(doc, home = HOME) {
  const problems = SP.checkSpaces(doc);
  if (problems.length) throw err(400, "the spaces file would not pass its check", { problems });
  const file = spacesFile(home);
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(doc, null, 1) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
  return doc;
}

/** The file with `default` alone, written when there is none; a file that is there is left as it is. */
export function ensureSpaces(home = HOME, now = new Date()) {
  if (existsSync(spacesFile(home))) return { wrote: false, ...(broken(home) ? { problem: `${spacesFile(home)} does not pass its check: left as is` } : {}) };
  writeSpaces(SP.defaultSpaces(now.toISOString()), home);
  return { wrote: true };
}

/** The file to change: the one there, or the first one; a broken file is never written over (409). */
function current(home) {
  if (broken(home)) throw err(409, "the spaces file does not pass its check: it is left as is", { problems: SP.checkSpaces(readJson(spacesFile(home))) });
  return readSpaces(home) ?? SP.defaultSpaces(new Date().toISOString());
}
const titleOf = title => {
  if (!SP.isOneLine(title)) throw err(400, `title: one line, 1 to ${SP.SPACE_TITLE_MAX} characters`);
  return title.trim();
};

/**
 * A new space: `{ id, title }` → the space written.
 * @param {{ id?: string, title?: string }} [space]
 * @param {string} [home]
 * @param {Date} [now]
 */
export function addSpace({ id, title } = {}, home = HOME, now = new Date()) {
  const bad = SP.spaceIdProblem(id);
  if (bad) throw err(400, `id: ${bad}`);
  const t = titleOf(title);
  const doc = current(home);
  if (doc.spaces.some(s => s.id === id)) throw err(409, `the space ${id} exists`, { reason: "SpaceExists" });
  if (doc.spaces.length >= SP.MAX_SPACES) throw err(409, `a machine has ${SP.MAX_SPACES} spaces at most`, { reason: "SpacesFull" });
  const space = { id, title: t, createdAt: now.toISOString() };
  writeSpaces({ ...doc, spaces: [...doc.spaces, space] }, home);
  return { space };
}

/**
 * The owner adds a channel group to a space (RFC 0020 §8, alta-spaces-0.1 §3): `{ id, title, provider, for }` at the
 * end of its `talk`. `several(provider)`: whether the machine's runtime keeps several groups of that provider (the
 * caller asks the adapter); a second group of one provider it cannot keep is refused, `TalkUnsupported`. The file's
 * own check refuses a malformed group (400). No release changes: an instance installed before keeps its group.
 * @param {string} id
 * @param {{ id?: string, title?: string, provider?: string, for?: any }} [group]
 * @param {{ several?: (provider: string) => boolean }} [opts]
 * @param {string} [home]
 */
export function addTalk(id, group = {}, { several = () => true } = {}, home = HOME) {
  const doc = current(home);
  const s = doc.spaces.find(x => x.id === id);
  if (!s) throw err(404, `no space ${String(id)} on this machine`);
  const g = { id: group.id, title: typeof group.title === "string" ? group.title.trim() : group.title, provider: group.provider, for: group.for };
  const talk = s.talk ?? [];
  if (talk.some(t => t.id === g.id)) throw err(409, `the space ${id} has a group ${g.id}`, { reason: "TalkExists" });
  if (talk.length >= SP.MAX_TALK) throw err(409, `a space has ${SP.MAX_TALK} channel groups at most`, { reason: "TalkFull" });
  const problems = SP.checkSpaces({ ...doc, spaces: doc.spaces.map(x => (x.id === id ? { ...x, talk: [...talk, g] } : x)) });
  if (problems.length) throw err(400, "the group is not valid", { problems });
  if (g.provider !== "inbox" && talk.some(t => t.provider === g.provider) && !several(g.provider))
    throw err(409, `the runtime of this machine keeps one group of ${g.provider} only: ${talk.find(t => t.provider === g.provider).id} is that group`, { reason: "TalkUnsupported" });
  const space = { ...s, talk: [...talk, g] };
  writeSpaces({ ...doc, spaces: doc.spaces.map(x => (x.id === id ? space : x)) }, home);
  return { space: { id, talk: space.talk } };
}

/**
 * How a space uses a channel provider (RFC 0031 §3): `uses` (`talk`, `read`, or both) and, for a provider that offers
 * several, its `layout` (`per-person` or `per-agent`). The entry is replaced as a whole; `uses` empty takes it out.
 * Checked with the whole file before it is written (rule `spaces.channels`).
 * @param {string} id
 * @param {string} provider
 * @param {{ uses?: string[], layout?: string }} [entry]
 * @param {string} [home]
 */
export function setChannel(id, provider, { uses, layout } = {}, home = HOME) {
  const doc = current(home);
  const s = doc.spaces.find(x => x.id === id);
  if (!s) throw err(404, `no space ${String(id)} on this machine`);
  if (!Array.isArray(uses)) throw err(400, "uses is a list: talk, read, or both (empty to take the channel out)");
  const others = (s.channels ?? []).filter(c => c.provider !== provider);
  const entry = uses.length ? { provider, uses, ...(layout !== undefined ? { layout } : {}) } : null;
  const at = (s.channels ?? []).findIndex(c => c.provider === provider);
  const channels = entry ? (at < 0 ? [...others, entry] : (s.channels ?? []).map(c => (c.provider === provider ? entry : c))) : others;
  const { channels: _old, ...rest } = s;
  const space = channels.length ? { ...rest, channels } : rest;
  const next = { ...doc, spaces: doc.spaces.map(x => (x.id === id ? space : x)) };
  const problems = SP.checkSpaces(next);
  if (problems.length) throw err(400, "the channel is not valid", { problems });
  writeSpaces(next, home);
  return { space: { id, channels: space.channels ?? [] } };
}

/**
 * A site signed in to in the agent's own browser (RFC 0038 §2): its record in the space, `at` when, `expires` until
 * when the browser keeps the session (what the run read). Replaces the site's record; the file holds no session.
 * @param {string} id
 * @param {string} host
 * @param {{ at: string, expires?: string }} rec
 * @param {string} [home]
 */
export function setSite(id, host, { at, expires }, home = HOME) {
  const doc = current(home);
  const s = doc.spaces.find(x => x.id === id);
  if (!s) throw err(404, `no space ${String(id)} on this machine`);
  const entry = { host, at, ...(expires ? { expires } : {}) };
  const others = (s.sites ?? []).filter(x => x.host !== host);
  const space = { ...s, sites: [...others, entry].slice(-SP.MAX_SPACE_SITES) };
  const next = { ...doc, spaces: doc.spaces.map(x => (x.id === id ? space : x)) };
  const problems = SP.checkSpaces(next);
  if (problems.length) throw err(400, "the site is not valid", { problems });
  writeSpaces(next, home);
  return { space: { id, sites: space.sites } };
}

/** The owner renames a space: its title only. */
export function renameSpace(id, title, home = HOME) {
  const t = titleOf(title);
  const doc = current(home);
  const s = doc.spaces.find(x => x.id === id);
  if (!s) throw err(404, `no space ${String(id)} on this machine`);
  const space = { ...s, title: t };
  writeSpaces({ ...doc, spaces: doc.spaces.map(x => (x.id === id ? space : x)) }, home);
  return { space };
}

/**
 * The space's default provider of a need kind (RFC 0020 §9, rule 4 of `bind`): what the need step of its lead's
 * instance answered. A provider of another kind, or a space not on this machine, is refused.
 */
export function setSpaceBinding(id, kind, provider, home = HOME) {
  const doc = current(home);
  const s = doc.spaces.find(x => x.id === id);
  if (!s) throw err(404, `no space ${String(id)} on this machine`);
  if (s.bindings?.[kind] === provider) return { space: s, written: false };
  const space = { ...s, bindings: { ...(s.bindings ?? {}), [kind]: provider } };
  writeSpaces({ ...doc, spaces: doc.spaces.map(x => (x.id === id ? space : x)) }, home);
  return { space, written: true };
}

/** The defaults per need kind of a space (`bindings`), {} when it has none or the file is not there. */
export function spaceBindings(id, home = HOME) {
  const s = readSpaces(home)?.spaces.find(x => x.id === id);
  return s?.bindings && typeof s.bindings === "object" ? { ...s.bindings } : {};
}

/** The instances of one project of a space on disk: [{ chart, project, removing? }]. */
function projectInstances(space, project, home) {
  const dir = join(projectState(space, project, home), "charts");
  let ids;
  try { ids = readdirSync(dir).sort(); } catch { return []; }
  return ids.flatMap(chart => {
    const r = readJson(join(dir, chart, "release.json"));
    return r?.chart === chart ? [{ chart, project, ...(r.removing ? { removing: true } : {}) }] : [];
  });
}

/** The instances of one space on disk: [{ chart, removing }] (their release records). */
function spaceInstances(id, home) {
  const dir = join(spaceState(id, home), "charts");
  let ids;
  try { ids = readdirSync(dir).sort(); } catch { return []; }
  return ids.flatMap(chart => {
    const r = readJson(join(dir, chart, "release.json"));
    if (r?.chart !== chart) return [];
    const c = typeof r.folder === "string" ? readJson(join(r.folder, "chart.json")) : null;
    return [{ chart, roles: c?.id === chart ? Object.keys(SP.chartRoles(c)) : [], ...(r.removing ? { removing: true } : {}) }];
  });
}

const canonical = v => (Array.isArray(v) ? `[${v.map(canonical).join(",")}]` : v && typeof v === "object"
  ? `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}` : JSON.stringify(v ?? null));

/**
 * What removing a space does, read only (RFC 0020 §10): the removal of each instance, members first and the lead last
 * (each with its own plan card: `POST /api/charts/remove { id, space }`), then the space's own steps: its folders moved
 * to `~/.local/share/archive/<date>/spaces/<space>/` (nothing an agent or the owner wrote is deleted), then the space
 * leaves the spaces file. `digest`: what `removeSpace` checks (409 Stale when the plan changed).
 */
export function removePlan(id, home = HOME) {
  const doc = current(home);
  const s = doc.spaces.find(x => x.id === id);
  if (!s) throw err(404, `no space ${String(id)} on this machine`);
  if (id === DEFAULT_SPACE) throw err(409, `${DEFAULT_SPACE} is never removed (its instances may be)`, { reason: "DefaultSpace" });
  const inst = spaceInstances(id, home);
  const lead = c => c.roles.includes(SP.LEAD_ROLE);
  // The instances of its projects first (RFC 0029 §7): a project chart may require a role of the space.
  const ofProjects = (s.projects ?? []).flatMap(p => projectInstances(id, p.id, home));
  const instances = [...ofProjects, ...inst.filter(c => !lead(c)), ...inst.filter(lead)].map(c => ({ chart: c.chart, ...(c.project ? { project: c.project } : {}), ...(c.roles && lead(c) ? { lead: true } : {}), ...(c.removing ? { removing: true } : {}) }));
  const folders = [spaceHome(id, home), spaceState(id, home)].filter(existsSync).map(f => f.replace(home, "~"));
  const steps = [
    ...(folders.length ? [{ id: "archive", do: "space.archive", folders, to: `~/.local/share/archive/<date>/spaces/${id}/` }] : []),
    { id: "leave", do: "space.leave", file: spacesFile(home).replace(home, "~") },
  ];
  const plan = { space: { id, title: s.title }, instances, ...(s.projects?.length ? { projects: s.projects.map(p => ({ id: p.id, title: p.title })) } : {}), steps };
  return { plan: { ...plan, digest: createHash("sha256").update(canonical(plan)).digest("hex") } };
}

/** Moves a folder into the space's archive folder of today; nothing is deleted. */
function archiveFolder(from, id, part, home) {
  if (!existsSync(from)) return null;
  const now = new Date().toISOString();
  const dir = join(home, ".local/share/archive", now.slice(0, 10), "spaces", id);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  let to = join(dir, part);
  if (existsSync(to)) to = `${to}.${now.slice(11, 23).replace(/[:.]/g, "")}-${randomBytes(3).toString("hex")}`;
  renameSync(from, to);
  return to.replace(home, "~");
}

/**
 * The owner agrees to the plan of a space's removal (`digest`): refused while one of its instances is installed (each
 * is removed with its own plan first, 409 InstancesLeft); its folders go to the archive, then it leaves the file.
 */
export function removeSpace(id, digest, home = HOME) {
  const { plan } = removePlan(id, home);
  if (typeof digest !== "string" || digest !== plan.digest) throw err(409, "the space changed since its plan was made: look at it again", { reason: "Stale" });
  if (plan.instances.length) throw err(409, `remove the charts of ${id} first: ${plan.instances.map(x => (x.project ? `${x.chart}@${x.project}` : x.chart)).join(", ")}`, { reason: "InstancesLeft", charts: plan.instances.map(x => x.chart) });
  const archived = [
    archiveFolder(spaceHome(id, home), id, "share", home),
    archiveFolder(spaceState(id, home), id, "state", home),
  ].filter(Boolean);
  const doc = current(home);
  writeSpaces({ ...doc, spaces: doc.spaces.filter(x => x.id !== id) }, home);
  return { removed: { id, archived } };
}

// ---------------------------------------------------------------- projects (RFC 0029 §2, §7)

const projectRefused = msg => err(400, msg, { reason: "ProjectPathRefused" });
const spaceIn = (doc, id) => {
  const s = doc.spaces.find(x => x.id === id);
  if (!s) throw err(404, `no space ${String(id)} on this machine`);
  return s;
};
const projectTitle = title => {
  if (!SP.isOneLine(title, PJ.PROJECT_TITLE_MAX)) throw err(400, `title: one line, 1 to ${PJ.PROJECT_TITLE_MAX} characters`);
  return title.trim();
};
const realHome = home => { try { return realpathSync(home); } catch { return home; } };

/** The project of a space, or undefined (the file as it is; never an error). */
export function projectOf(space, id, home = HOME) {
  return readSpaces(home)?.spaces.find(x => x.id === space)?.projects?.find(p => p.id === id);
}

/** The projects of a space, with their paths: for the owner's page and command line only. */
export function listProjects(space, home = HOME) {
  const s = spaceIn(current(home), space);
  return { projects: (s.projects ?? []).map(p => ({ ...p, instances: projectInstances(space, p.id, home).map(i => ({ chart: i.chart, ...(i.removing ? { removing: true } : {}) })) })) };
}

/**
 * The path a project may have, read on the disk (RFC 0029 §2): a real directory (no link anywhere in it), inside the
 * home, not the home, not in a hidden folder of the home, holding .git. Nothing is written in it.
 */
export function projectPath(path, home = HOME) {
  const bad = PJ.projectPathProblem(path);
  if (bad) throw projectRefused(bad);
  let st;
  try { st = lstatSync(path); } catch { throw projectRefused(`${path}: no such folder`); }
  if (st.isSymbolicLink()) throw projectRefused(`${path} is a link: give the folder itself`);
  if (!st.isDirectory()) throw projectRefused(`${path} is not a folder`);
  let real;
  try { real = realpathSync(path); } catch { throw projectRefused(`${path}: no such folder`); }
  if (real !== path) throw projectRefused(`${path} goes through a link: give the real path`);
  const inHome = PJ.projectPathProblem(real, realHome(home));
  if (inHome) throw projectRefused(inHome);
  if (!existsSync(join(real, ".git"))) throw projectRefused(`${path} is not a git work tree (no .git): run git init there first`);
  return real;
}

/**
 * A new project of a space: `{ id, title, path }` → the project written. The folder is read, never written.
 * @param {string} space
 * @param {{ id?: string, title?: string, path?: string }} [project]
 * @param {string} [home]
 * @param {Date} [now]
 */
export function addProject(space, { id, title, path } = {}, home = HOME, now = new Date()) {
  const bad = PJ.projectIdProblem(id);
  if (bad) throw err(400, `id: ${bad}`);
  const t = projectTitle(title);
  const doc = current(home);
  const s = spaceIn(doc, space);
  const list = s.projects ?? [];
  if (list.some(p => p.id === id)) throw err(409, `the space ${space} has a project ${id}`, { reason: "ProjectExists" });
  if (list.length >= PJ.MAX_PROJECTS) throw err(409, `a space has ${PJ.MAX_PROJECTS} projects at most`, { reason: "ProjectsFull" });
  const real = projectPath(path, home);
  for (const o of doc.spaces) for (const p of o.projects ?? [])
    if (PJ.pathsOverlap(p.path, real)) throw err(409, p.path === real ? "this folder is already a project" : "this folder is inside or around a folder that is already a project", { reason: "ProjectPathTaken", ...(o.id === space ? { project: p.id } : {}) });
  const project = { id, title: t, path: real, createdAt: now.toISOString() };
  writeSpaces({ ...doc, spaces: doc.spaces.map(x => (x.id === space ? { ...x, projects: [...list, project] } : x)) }, home);
  return { project };
}

/** The owner renames a project: its title only (an id and a path never change). */
export function renameProject(space, id, title, home = HOME) {
  const t = projectTitle(title);
  const doc = current(home);
  const s = spaceIn(doc, space);
  const p = (s.projects ?? []).find(x => x.id === id);
  if (!p) throw err(404, `no project ${String(id)} in ${space}`);
  const project = { ...p, title: t };
  writeSpaces({ ...doc, spaces: doc.spaces.map(x => (x.id === space ? { ...x, projects: x.projects.map(y => (y.id === id ? project : y)) } : x)) }, home);
  return { project };
}

// ---------------------------------------------------------------- the context of a project (RFC 0042)

const { looksSecret } = await core("runs/inputs.ts");
/** The most entries one listing of a project's folder gives. */
export const FOLDER_ENTRIES_MAX = 500;
const contextRefused = (msg, reason = "ContextRefused") => err(400, msg, { reason });
const projectIn = (doc, space, id) => {
  const p = (spaceIn(doc, space).projects ?? []).find(x => x.id === id);
  if (!p) throw err(404, `no project ${String(id)} in ${space}`);
  return p;
};
/** A path of the project's folder as the disk has it: inside the folder with no link on the way, or null. */
function insideProject(project, rel) {
  if (rel !== "" && PJ.contextFileProblem(rel)) return null;
  const full = rel === "" ? project.path : join(project.path, rel);
  try {
    const st = lstatSync(full);
    if (st.isSymbolicLink() || realpathSync(full) !== full) return null;
    return { full, st };
  } catch { return null; }
}
/** A project's context as the owner's page reads it: each file with its size, or `missing` when the folder has none. */
function contextView(project) {
  const c = project.context ?? {};
  return {
    instructions: c.instructions ?? "",
    files: (c.files ?? []).map(path => { const at = insideProject(project, path); return at?.st.isFile() ? { path, size: at.st.size } : { path, missing: true }; }),
    agents: [...(c.agents ?? [])],
  };
}

/** `GET …/projects/<project>/context`: { context: { instructions, files: [{ path, size? | missing? }], agents } }. */
export function projectContext(space, id, home = HOME) {
  return { context: contextView(projectIn(current(home), space, id)) };
}

/**
 * The owner changes a project's context: any of `instructions` (a text; empty takes it out), `files` (paths of the
 * folder; each a regular file there, reached through no link, its name not looking like a secret) and `agents`
 * (`<chart>/<agent>`, each one of `known`, the agents of the space). What is left out stays as it is.
 * @param {string} space
 * @param {string} id
 * @param {{ instructions?: unknown, files?: unknown, agents?: unknown }} [patch]
 * @param {{ known?: readonly string[], home?: string }} [o]
 */
export function setProjectContext(space, id, patch = {}, { known, home = HOME } = {}) {
  const doc = current(home);
  const p = projectIn(doc, space, id);
  const next = { ...(p.context ?? {}) };
  if (patch.instructions !== undefined) {
    if (typeof patch.instructions !== "string") throw contextRefused("instructions: a text");
    if (patch.instructions.trim()) next.instructions = patch.instructions.trim(); else delete next.instructions;
  }
  for (const key of ["files", "agents"]) {
    if (patch[key] === undefined) continue;
    if (!Array.isArray(patch[key])) throw contextRefused(`${key}: a list`);
    if (patch[key].length) next[key] = [...patch[key]]; else delete next[key];
  }
  const bad = Object.keys(next).length ? PJ.contextProblems(next) : [];
  if (bad.length) throw err(400, bad[0].msg, { reason: "ContextRefused", problems: bad.map(b => `${b.field}: ${b.msg}`) });
  if (patch.files !== undefined) for (const f of next.files ?? []) {
    if (f.split("/").some(looksSecret)) throw contextRefused(`${f}: a file whose name looks like a secret is never a context file`, "ContextFileRefused");
    if (!insideProject(p, f)?.st.isFile()) throw contextRefused(`${f}: not a file of the project's folder`, "ContextFileRefused");
  }
  if (patch.agents !== undefined && known) for (const a of next.agents ?? []) if (!known.includes(a)) throw err(400, `${a}: not an agent of the space ${space}`, { reason: "NoAgent" });
  const { context: _was, ...rest } = p;
  const project = Object.keys(next).length ? { ...rest, context: next } : rest;
  writeSpaces({ ...doc, spaces: doc.spaces.map(x => (x.id === space ? { ...x, projects: x.projects.map(y => (y.id === id ? project : y)) } : x)) }, home);
  return { context: contextView(project) };
}

/**
 * `GET …/projects/<project>/files[?dir=<path>]`: what one folder of the project holds, read only, for the owner to
 * mark context files: [{ name, kind: "dir" | "file", size? }], folders first, by name. Hidden entries, links and names
 * that look like a secret are left out; 500 entries at most (`more: true` past them).
 */
export function projectFolder(space, id, dir = "", home = HOME) {
  const p = projectIn(current(home), space, id);
  if (typeof dir !== "string") throw contextRefused("dir: a folder of the project");
  const at = insideProject(p, dir);
  if (!at?.st.isDirectory()) throw err(404, "no such folder in the project", { reason: "NoFolder" });
  const entries = [];
  for (const e of readdirSync(at.full, { withFileTypes: true })) {
    if (e.name.startsWith(".") || looksSecret(e.name) || /[\u0000-\u001f\u007f\\]/.test(e.name)) continue;
    if (e.isDirectory()) entries.push({ name: e.name, kind: "dir" });
    else if (e.isFile()) { try { entries.push({ name: e.name, kind: "file", size: lstatSync(join(at.full, e.name)).size }); } catch { /* gone since: left out */ } }
  }
  entries.sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "dir" ? -1 : 1));
  return { dir, entries: entries.slice(0, FOLDER_ENTRIES_MAX), ...(entries.length > FOLDER_ENTRIES_MAX ? { more: true } : {}) };
}

/**
 * What removing a project does, read only (RFC 0029 §7): the removal of each of its instances (each with its own plan
 * card: `POST /api/charts/remove { id, space, project }`), then the project leaves the spaces file. Its folder is never
 * moved, archived or deleted. `digest`: what `removeProject` checks.
 */
export function projectRemovePlan(space, id, home = HOME) {
  const doc = current(home);
  const s = spaceIn(doc, space);
  const p = (s.projects ?? []).find(x => x.id === id);
  if (!p) throw err(404, `no project ${String(id)} in ${space}`);
  const instances = projectInstances(space, id, home).map(i => ({ chart: i.chart, ...(i.removing ? { removing: true } : {}) }));
  const plan = { space: { id: space, title: s.title }, project: { id, title: p.title }, instances, steps: [{ id: "leave", do: "project.leave", file: spacesFile(home).replace(home, "~"), folder: "kept" }] };
  return { plan: { ...plan, digest: createHash("sha256").update(canonical(plan)).digest("hex") } };
}

/** The owner agrees to a project's removal (`digest`): refused while one of its instances is installed. */
export function removeProject(space, id, digest, home = HOME) {
  const { plan } = projectRemovePlan(space, id, home);
  if (typeof digest !== "string" || digest !== plan.digest) throw err(409, "the project changed since its plan was made: look at it again", { reason: "Stale" });
  if (plan.instances.length) throw err(409, `remove the charts of ${id} first: ${plan.instances.map(x => x.chart).join(", ")}`, { reason: "InstancesLeft", charts: plan.instances.map(x => x.chart) });
  const doc = current(home);
  writeSpaces({ ...doc, spaces: doc.spaces.map(x => {
    if (x.id !== space) return x;
    const rest = (x.projects ?? []).filter(y => y.id !== id);
    const { projects, ...other } = x;
    return rest.length ? { ...other, projects: rest } : other;
  }) }, home);
  return { removed: { space, id } };
}
