// This machine's state document, alta.system/1 (docs/standards/alta-system-1.md; RFC 0004 §4): read only, with no
// capability and no parameter, behind the server's token and exact Host and Origin checks like every route.
//
//   GET /api/system     200 the document, as the last guard round (or the last install, upgrade, rollback or
//                           uninstall) wrote it to ~/.local/state/alta/system.json; its `at` says when it was
//                           computed, so a reader never shows it as fresh: the route never recomputes it
//                       404 { error, reason: "NoTarget", problem }   the machine has no name yet (system.toml)
//                       404 { error, reason: "NoDocument" }          not written yet, unreadable, or written for
//                                                                    another machine name: the next round writes it
//                       500 { error, reason: "Invalid" }             the file fails `checkSystem`: never served
//
// In demo (`--demo`), nothing of this machine is read: 200 the demo document (content/demo/system.demo.json, the
// demo machine's charts on Maya's invented machine), its `at` set to the moment it is served so that it reads as fresh,
// still checked by `checkSystem`; 404 NoDocument when this copy of the game does not carry it.
//
// Nothing here writes; the document is built and written by server/system/document.mjs.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { send } from "../http.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { DEMO } from "../lib/args.mjs";
import { core } from "../lib/core.mjs";
import { readTarget } from "../lib/target.mjs";
import { systemPath } from "../system/document.mjs";

const S = await core("system/document.ts");

/** The document the demo serves: the demo machine's charts (docs/standards/alta-system-1.md). */
export const DEMO_SYSTEM = join(ROOT, "content/demo/system.demo.json");

/** The answer of GET /api/system: `{ status, body }`. `demo`: the demo document, `at` set to `now`. */
export function systemView({ demo = DEMO, now = Date.now() } = {}) {
  if (demo) {
    let doc;
    try { doc = { ...JSON.parse(readFileSync(DEMO_SYSTEM, "utf8")), at: new Date(now).toISOString() }; } catch { doc = null; }
    if (!doc) return { status: 404, body: { error: "the demo document is not in this copy of the game", reason: "NoDocument" } };
    if (S.checkSystem(doc).length) return { status: 500, body: { error: "the document fails its check: not served", reason: "Invalid" } };
    return { status: 200, body: doc };
  }
  const { target, problem } = readTarget(HOME);
  if (!target) return { status: 404, body: { error: "this machine has no name yet", reason: "NoTarget", problem } };
  let doc;
  try { doc = JSON.parse(readFileSync(systemPath(), "utf8")); } catch { doc = null; }
  if (!doc || typeof doc !== "object" || doc.target !== target)
    return { status: 404, body: { error: "no document for this machine yet: the next guard round writes it", reason: "NoDocument" } };
  if (S.checkSystem(doc).length) return { status: 500, body: { error: "the document fails its check: not served", reason: "Invalid" } };
  return { status: 200, body: doc };
}

export default [
  { method: "GET", path: "/api/system", handler: (req, res) => { const v = systemView(); return send(res, v.status, v.body); } },
];
