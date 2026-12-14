// The spaces of this machine (RFC 0020 §3, alta-spaces-0.1): the owner makes, renames and removes them. The spaces
// file is written only by server/spaces/store.mjs; a page reads a space's state from the machine's document
// (GET /api/system, `spaces`), never from the file. Behind the token and the exact Host and Origin checks, like every
// route; a demo server refuses them (403).
//
//   POST /api/spaces                      { id, title }   201 { space }     capability install; 409 SpaceExists
//   POST /api/spaces/<space>/title        { title }       200 { space }     capability install
//   POST /api/spaces/<space>/remove/plan  {}              200 { plan }      read only: the instances to remove first
//                                                                           (members, then the lead), the space's own
//                                                                           steps, the plan's digest
//   POST /api/spaces/<space>/remove       { digest }      200 { removed }   capability install; 409 Stale,
//                                                                           409 InstancesLeft; `default` never (409)

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { addSpace, removePlan, removeSpace, renameSpace } from "../spaces/store.mjs";
import { refreshSoon, refreshSystem } from "../system/refresh.mjs";

const reply = async (res, fn, status = 200) => {
  if (DEMO) return send(res, 403, { error: "the demo machine has no spaces to change" });
  try { return send(res, status, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};
/** After the spaces file changed: the machine's document again (its `spaces`). */
const changed = () => { refreshSystem(undefined, { cached: true }); refreshSoon(); };

export default [
  { method: "POST", path: "/api/spaces", cap: "install", handler: (req, res) => reply(res, async () => { const b = await readBody(req); const r = addSpace({ id: b?.id, title: b?.title }); changed(); return r; }, 201) },
  { method: "POST", path: "/api/spaces/:space/title", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = renameSpace(p.space, b?.title); changed(); return r; }) },
  { method: "POST", path: "/api/spaces/:space/remove/plan", handler: (req, res, url, p) => reply(res, async () => { await readBody(req); return removePlan(p.space); }) },
  { method: "POST", path: "/api/spaces/:space/remove", cap: "install", handler: (req, res, url, p) => reply(res, async () => { const b = await readBody(req); const r = removeSpace(p.space, b?.digest); changed(); return r; }) },
];
