// The spaces of this machine (RFC 0020 §3, alta-spaces-0.1): the owner makes, renames and removes them. The spaces
// file is written only by server/spaces/store.mjs; a page reads a space's state from the machine's document
// (GET /api/system, `spaces`), never from the file. Behind the token and the exact Host and Origin checks, like every
// route; a demo server refuses them (403).
//
//   POST /api/spaces                      { id, title }   201 { space }     capability install; 409 SpaceExists
//   POST /api/spaces/<space>/title        { title }       200 { space }     capability install
//   POST /api/spaces/<space>/talk         { id, title, provider, for }
//                                                         201 { space }     capability install: a channel group (RFC
//                                                                           0020 §8); 409 TalkExists, TalkFull,
//                                                                           TalkUnsupported
//   POST /api/spaces/<space>/channels/<provider>  { uses, layout? }
//                                                         200 { space }     capability install: how the space uses a
//                                                                           channel provider (RFC 0031 §3): talk, read
//                                                                           or both, and its layout (per-person,
//                                                                           per-agent) when the provider offers
//                                                                           several; `uses: []` takes it out; 400 with
//                                                                           the file's problems (spaces.channels)
//   POST /api/spaces/<space>/remove/plan  {}              200 { plan }      read only: the instances to remove first
//                                                                           (members, then the lead), the space's own
//                                                                           steps, the plan's digest
//   POST /api/spaces/<space>/remove       { digest }      200 { removed }   capability install; 409 Stale,
//                                                                           409 InstancesLeft; `default` never (409);
//                                                                           its threads stop before its folders go;
//                                                                           then its agreements end and its open
//                                                                           decisions close as `gone`
//
// Its projects (RFC 0029 §2, §7): the folders of the owner's the space works on. The path is shown on the owner's page
// only, never in the machine's document.
//   GET  /api/spaces/<space>/projects                     200 { projects }  [{ id, title, path, createdAt, context?,
//                                                                           instances }]; a demo server answers the
//                                                                           example space's (projects.demo.json)
//   POST /api/spaces/<space>/projects     { id, title, path }
//                                                         201 { project }   capability install; 409 ProjectExists,
//                                                                           ProjectsFull, ProjectPathTaken; 400
//                                                                           ProjectPathRefused
//   POST /api/spaces/<space>/projects/<project>/title  { title }  200 { project }  capability install
//   POST /api/spaces/<space>/projects/<project>/remove/plan  {}  200 { plan }  read only: its instances to remove first
//   POST /api/spaces/<space>/projects/<project>/remove  { digest }  200 { removed }  capability install; 409 Stale,
//                                                                           409 InstancesLeft; the folder is kept
//
// The context of a project (RFC 0042): what its sessions share. A demo server answers the two reads from
// content/demo/projects.demo.json and refuses the write.
//   GET  /api/spaces/<space>/projects/<project>/context   200 { context: { instructions, files: [{ path, size? |
//                                                                           missing? }], agents } }
//   POST /api/spaces/<space>/projects/<project>/context  { instructions?, files?, agents? }
//                                                         200 { context }   capability install; what is left out stays;
//                                                                           400 ContextRefused, ContextFileRefused,
//                                                                           NoAgent. The instructions are never logged.
//   GET  /api/spaces/<space>/projects/<project>/files[?dir=<path>]
//                                                         200 { dir, entries: [{ name, kind, size? }], more? }  one
//                                                                           folder of the project, read only: hidden
//                                                                           entries, links and secret-looking names
//                                                                           are left out

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../lib/paths.mjs";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { projectContext, projectFolder, setProjectContext, addProject, addSpace, addTalk, setChannel, listProjects, projectRemovePlan, removePlan, removeProject, removeSpace, renameProject, renameSpace } from "../spaces/store.mjs";
import { answers, call, machineRuntime } from "../runtimes/index.mjs";
import { refreshSoon, refreshSystem } from "../system/refresh.mjs";
import { threads } from "../threads/index.mjs";
import { endSpace } from "../decisions/agreements.mjs";
import { queueSoon } from "../decisions/build.mjs";

/**
 * The removal of a space, once the owner agreed to its plan: a thread still open in it is stopped (its folder then goes
 * to the archive with the others: knowledge/, threads/, the state of its knowledge and threads, its instances' records
 * and tokens). Nothing stops when the removal is refused (a stale plan, an instance left).
 */
export async function remove(space, digest) {
  const { plan } = removePlan(space);
  if (digest === plan.digest && !plan.instances.length) await threads.stopSpace(space);
  const r = removeSpace(space, digest);
  // Once it left the spaces file: its standing agreements end, and its open decisions close as `gone` at the build
  // that follows (its sources are no longer on the machine), whatever its instances' removals left (RFC 0020 §10).
  const ended = endSpace(space);
  queueSoon();
  return { removed: { ...r.removed, agreementsEnded: ended } };
}

/**
 * Whether the machine's runtime keeps several groups of a channel provider (RFC 0020 §8): its adapter takes the step
 * `channel.group` for that provider (a validate: nothing runs). No runtime, or an adapter that refuses it: one group.
 */
export function keepsSeveral(provider) {
  try {
    const rt = machineRuntime();
    if (!rt || !answers(rt, "bind", "validate")) return false;
    const p = call(rt, "bind", { step: { do: "channel.group", args: { channel: provider, group: "space--group", agent: "space--agent" } } }, "validate");
    return Array.isArray(p) && p.length === 0;
  } catch { return false; }
}

const reply = async (res, fn, status = 200) => {
  if (DEMO) return send(res, 403, { error: "the demo machine has no spaces or projects to change" });
  try { return send(res, status, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};
/** One text of the demo's file, in English (a server's demo speaks one language). */
const en = t => (t && typeof t === "object" ? String(t.en ?? "") : String(t ?? ""));
let demoFile;
/** The example space's projects' contexts and folders (content/demo/projects.demo.json), read once. */
function demoProjects() {
  try { return (demoFile ??= JSON.parse(readFileSync(join(ROOT, "content/demo/projects.demo.json"), "utf8"))); } catch { return { space: "", projects: [] }; }
}
/** A read of a project's context on a demo server: `fn(file, project id)` over the demo's file, 404 for any other project. */
const demoRead = (res, p, fn) => {
  const d = demoProjects();
  if (p.space !== d.space || !d.projects.some(x => x.id === p.project)) return send(res, 404, { error: `no project ${p.project} in ${p.space}` });
  return send(res, 200, fn(d, p.project));
};
/** The agents of a space as a context names them (`<chart>/<agent>`); undefined when the runtime cannot be asked. */
async function agentsOf(space) {
  try { return (await import("../sessions/index.mjs")).sessions.agents(space).map(a => `${a.chart}/${a.agent}`); } catch { return undefined; }
}

/** The automations of a project carry its title and its context in their text: they are given the new ones. Not waited
 *  for, and one that fails keeps the old text until it is changed. */
const refreshAutomations = p => { void import("../automations/index.mjs").then(m => m.automations.refreshProject(p.space, p.project)).catch(() => {}); };

/** After the spaces file changed: the machine's document again (its `spaces`). */
const changed = () => { refreshSystem(undefined, { cached: true }); refreshSoon(); };

export default [
  { method: "POST", path: "/api/spaces", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = addSpace({ id: b?.id, title: b?.title }); changed(); return r; }, 201) },
  { method: "POST", path: "/api/spaces/:space/title", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = renameSpace(p.space, b?.title); changed(); return r; }) },
  { method: "POST", path: "/api/spaces/:space/talk", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = addTalk(p.space, { id: b?.id, title: b?.title, provider: b?.provider, for: b?.for }, { several: keepsSeveral }); changed(); return r; }, 201) },
  { method: "POST", path: "/api/spaces/:space/channels/:provider", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = setChannel(p.space, p.provider, { uses: b?.uses, ...(b?.layout !== undefined ? { layout: b.layout } : {}) }); changed(); return r; }) },
  { method: "POST", path: "/api/spaces/:space/remove/plan", handler: (req, res, url, p) => reply(res, async () => { await readBody(req); return removePlan(p.space); }) },
  { method: "POST", path: "/api/spaces/:space/remove", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = await remove(p.space, b?.digest); changed(); return r; }) },
  { method: "GET", path: "/api/spaces/:space/projects", handler: (req, res, url, p) => (DEMO
    ? (p.space === demoProjects().space ? send(res, 200, { projects: demoProjects().projects.map(x => ({ ...x, instances: [] })) }) : send(res, 404, { error: `no space ${p.space} on this machine` }))
    : reply(res, async () => listProjects(p.space))) },
  { method: "POST", path: "/api/spaces/:space/projects", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = addProject(p.space, { id: b?.id, title: b?.title, path: b?.path }); changed(); return r; }, 201) },
  { method: "GET", path: "/api/spaces/:space/projects/:project/context", handler: (req, res, url, p) => (DEMO
    ? demoRead(res, p, (d, id) => { const c = d.contexts?.[id] ?? {}; return { context: { instructions: en(c.instructions), files: c.files ?? [], agents: c.agents ?? [] } }; })
    : reply(res, async () => projectContext(p.space, p.project))) },
  { method: "POST", path: "/api/spaces/:space/projects/:project/context", cap: "install", handler: (req, res, url, p) => reply(res, async () => {
    const b = await readBody(req, 64 * 1024);
    const r = setProjectContext(p.space, p.project, { instructions: b?.instructions, files: b?.files, agents: b?.agents }, { known: b?.agents !== undefined ? await agentsOf(p.space) : undefined });
    refreshAutomations(p);
    return r;
  }) },
  { method: "GET", path: "/api/spaces/:space/projects/:project/files", handler: (req, res, url, p) => {
    const dir = url.searchParams.get("dir") ?? "";
    return DEMO
      ? demoRead(res, p, (d, id) => ({ dir, entries: d.folders?.[id]?.[dir] ?? [] }))
      : reply(res, async () => projectFolder(p.space, p.project, dir));
  } },
  { method: "POST", path: "/api/spaces/:space/projects/:project/title", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = renameProject(p.space, p.project, b?.title); refreshAutomations(p); changed(); return r; }) },
  { method: "POST", path: "/api/spaces/:space/projects/:project/remove/plan", handler: (req, res, url, p) => reply(res, async () => { await readBody(req); return projectRemovePlan(p.space, p.project); }) },
  { method: "POST", path: "/api/spaces/:space/projects/:project/remove", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = removeProject(p.space, p.project, b?.digest); changed(); return r; }) },
];
