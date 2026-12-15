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
//   GET  /api/spaces/<space>/projects                     200 { projects }  [{ id, title, path, createdAt, instances }]
//   POST /api/spaces/<space>/projects     { id, title, path }
//                                                         201 { project }   capability install; 409 ProjectExists,
//                                                                           ProjectsFull, ProjectPathTaken; 400
//                                                                           ProjectPathRefused
//   POST /api/spaces/<space>/projects/<project>/title  { title }  200 { project }  capability install
//   POST /api/spaces/<space>/projects/<project>/remove/plan  {}  200 { plan }  read only: its instances to remove first
//   POST /api/spaces/<space>/projects/<project>/remove  { digest }  200 { removed }  capability install; 409 Stale,
//                                                                           409 InstancesLeft; the folder is kept

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { addProject, addSpace, addTalk, setChannel, listProjects, projectRemovePlan, removePlan, removeProject, removeSpace, renameProject, renameSpace } from "../spaces/store.mjs";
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
/** After the spaces file changed: the machine's document again (its `spaces`). */
const changed = () => { refreshSystem(undefined, { cached: true }); refreshSoon(); };

export default [
  { method: "POST", path: "/api/spaces", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = addSpace({ id: b?.id, title: b?.title }); changed(); return r; }, 201) },
  { method: "POST", path: "/api/spaces/:space/title", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = renameSpace(p.space, b?.title); changed(); return r; }) },
  { method: "POST", path: "/api/spaces/:space/talk", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = addTalk(p.space, { id: b?.id, title: b?.title, provider: b?.provider, for: b?.for }, { several: keepsSeveral }); changed(); return r; }, 201) },
  { method: "POST", path: "/api/spaces/:space/channels/:provider", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = setChannel(p.space, p.provider, { uses: b?.uses, ...(b?.layout !== undefined ? { layout: b.layout } : {}) }); changed(); return r; }) },
  { method: "POST", path: "/api/spaces/:space/remove/plan", handler: (req, res, url, p) => reply(res, async () => { await readBody(req); return removePlan(p.space); }) },
  { method: "POST", path: "/api/spaces/:space/remove", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = await remove(p.space, b?.digest); changed(); return r; }) },
  { method: "GET", path: "/api/spaces/:space/projects", handler: (req, res, url, p) => reply(res, async () => listProjects(p.space)) },
  { method: "POST", path: "/api/spaces/:space/projects", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = addProject(p.space, { id: b?.id, title: b?.title, path: b?.path }); changed(); return r; }, 201) },
  { method: "POST", path: "/api/spaces/:space/projects/:project/title", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = renameProject(p.space, p.project, b?.title); changed(); return r; }) },
  { method: "POST", path: "/api/spaces/:space/projects/:project/remove/plan", handler: (req, res, url, p) => reply(res, async () => { await readBody(req); return projectRemovePlan(p.space, p.project); }) },
  { method: "POST", path: "/api/spaces/:space/projects/:project/remove", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = removeProject(p.space, p.project, b?.digest); changed(); return r; }) },
];
