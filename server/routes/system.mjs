// This machine's state document, alta.system/1 (docs/standards/alta-system-1.md; RFC 0004 §4): read only, with no
// capability and no parameter, behind the server's token and exact Host and Origin checks like every route.
//
//   GET /api/system     200 the document, as the last guard round (or the last install, upgrade, rollback or
//                           uninstall) wrote it to ~/.local/state/alta/system.json; its `at` says when it was
//                           computed, so a reader never shows it as fresh: the route never recomputes it
//                       404 { error, reason: "NoTarget", problem }   the machine has no name yet (system.toml)
//                       404 { error, reason: "NoDocument" }          not written yet, unreadable, or written for
//                                                                    another machine name: the next round writes it
//                       500 { error, reason: "Invalid" }             the file fails `checkSystem`: never served. An
//                                                                    older Alta's is first written again (cached),
//                                                                    then served; 500 only if that fails too
//
// In demo (`--demo`), nothing of this machine is read: 200 the demo document (content/demo/system.demo.json, the
// demo machine's charts on Maya's invented machine), its `at` set to the moment it is served so that it reads as fresh,
// still checked by `checkSystem`; 404 NoDocument when this copy of Alta does not carry it.
//
// The machine's default provider of a kind of account (RFC 0031 §6, docs/standards/alta-system-1.md §3d), changed by the
// owner, behind the same token and Host and Origin checks (server/system/binding.mjs):
//
//   POST /api/system/binding/plan { kind, provider }   read only, no capability: 200 { kind, provider, from?, same?,
//                                                      choices, follow, kept, services, was?, signins, refused? }
//                                                      400 Kind | Provider; on a demo server, the demo machine's plan
//   POST /api/system/binding { kind, provider, revisions }   capability install: 200 { kind, provider, written,
//                                                      changed, failed, signins }; 409 Stale (the plan moved), Refused
//                                                      (this host cannot take it); 403 on a demo server
//
// The sign-ins of the machine's connections (RFC 0038 §3), read again on the owner's request:
//
//   POST /api/system/signins/check   read only, no capability: every sign-in's proof is read now (each one read only,
//                                    never a secret), then the document is written again; 200 { read, written }.
//                                    On a demo server nothing is read: 200 { read: 0, written: false }
//   POST /api/system/accounts/check  read only, no capability: the runtime's logins of each account read now, then the
//                                    document written again; 200 { written }. On a demo server: 200 { written: false }
//   POST /api/system/signins/try { proof }   read only, no capability: the account already signed in to on this machine
//                                    (server/system/signin-try.mjs): 200 { signedIn, account?, answers?, why? };
//                                    400 a proof that names no account. On a demo server: 200 { signedIn: true }
//
// GET /api/system writes nothing; the document is built and written by server/system/document.mjs.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { describeHost } from "../lib/mode.mjs";
import { bind, bindingPlan } from "../system/binding.mjs";
import { refreshSoon, refreshSystem } from "../system/refresh.mjs";
import { driveAgreed } from "../charts/auto-drive.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { DEMO } from "../lib/args.mjs";
import { core } from "../lib/core.mjs";
import { readTarget } from "../lib/target.mjs";
import { connectionInputs, installedReleases, observeAccounts, systemPath } from "../system/document.mjs";
import { readSignins } from "../system/signins.mjs";
import { askAccounts } from "../system/signin-refused.mjs";
import { trySignin } from "../system/signin-try.mjs";

const S = await core("system/document.ts");

/** The document the demo serves: the demo machine's charts (docs/standards/alta-system-1.md). */
export const DEMO_SYSTEM = join(ROOT, "content/demo/system.demo.json");

/** The answer of GET /api/system: `{ status, body }`. `demo`: the demo document, `at` set to `now`. */
export function systemView({ demo = DEMO, now = Date.now() } = {}) {
  if (demo) {
    let doc;
    try { doc = { ...JSON.parse(readFileSync(DEMO_SYSTEM, "utf8")), at: new Date(now).toISOString() }; } catch { doc = null; }
    if (!doc) return { status: 404, body: { error: "the demo document is not in this copy of Alta", reason: "NoDocument" } };
    if (S.checkSystem(doc).length) return { status: 500, body: { error: "the document fails its check: not served", reason: "Invalid" } };
    return { status: 200, body: doc };
  }
  const { target, problem } = readTarget(HOME);
  if (!target) return { status: 404, body: { error: "this machine has no name yet", reason: "NoTarget", problem } };
  let doc;
  try { doc = JSON.parse(readFileSync(systemPath(), "utf8")); } catch { doc = null; }
  if (!doc || typeof doc !== "object" || doc.target !== target)
    return { status: 404, body: { error: "no document for this machine yet: the next guard round writes it", reason: "NoDocument" } };
  // A document that fails its check (an older Alta wrote it, before an update) is never served: it is written again
  // now, and a page waits for it as for a machine not read yet.
  if (S.checkSystem(doc).length) {
    refreshSoon();
    return { status: 500, body: { error: "the document fails its check: not served, written again", reason: "Invalid" } };
  }
  return { status: 200, body: doc };
}

const reply = async (res, fn) => {
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};
/** After the default changed: the document again at once, then fresh; each instance changed goes on with the steps that ask nothing. */
function afterBind(r) {
  refreshSystem(undefined, { cached: true });
  refreshSoon();
  for (const c of r.changed) {
    const [space, rest = ""] = c.instance.split("/");
    const [chart, project] = rest.split("@");
    driveAgreed(chart, { space: project ? `${space}@${project}` : space }).then(d => {
      if (!d.busy) { refreshSystem(undefined, { cached: true }); refreshSoon(); }
    }, e => console.error(`chart ${chart}: its new revision did not go on (${e.message})`));
  }
}

export default [
  { method: "GET", path: "/api/system", handler: async (req, res) => {
    let v = systemView();
    // A document an older Alta wrote: written again at once from what the server holds (no call to a runtime), then
    // served; a fresh observation follows in the background.
    if (v.body?.reason === "Invalid" && !DEMO) { await refreshSystem(undefined, { cached: true }); v = systemView(); }
    return send(res, v.status, v.body);
  } },
  { method: "POST", path: "/api/system/binding/plan", handler: (req, res) => reply(res, async () => bindingPlan(await readBody(req), describeHost())) },
  { method: "POST", path: "/api/system/signins/check", handler: (req, res) => reply(res, async () => {
    const { ask } = (await readBody(req)) ?? {};
    if (DEMO) return { read: 0, written: false };
    // The owner wants to know whether they still work: the providers are asked first.
    if (ask === true) await askAccounts({ carries: connectionInputs().carries });
    // The proofs of Alta, then the runtime's own logins of each account (RFC 0039 §4), read now one after the other.
    const readings = await readSignins(installedReleases(), { force: true, carries: connectionInputs().carries });
    await observeAccounts();
    const w = await refreshSystem(undefined, { cached: true });
    return { read: Object.keys(readings).length, written: !!w?.written };
  }) },
  { method: "POST", path: "/api/system/accounts/check", handler: (req, res) => reply(res, async () => {
    if (DEMO) return { written: false };
    await observeAccounts();
    const w = await refreshSystem(undefined, { cached: true });
    return { written: !!w?.written };
  }) },
  { method: "POST", path: "/api/system/signins/try", handler: (req, res) => reply(res, async () => {
    const { proof } = (await readBody(req)) ?? {};
    return DEMO ? { signedIn: true } : trySignin(proof);
  }) },
  { method: "POST", path: "/api/system/binding", cap: "install", handler: (req, res) => reply(res, async () => {
    const r = await bind(await readBody(req), describeHost());
    if (r.written || r.changed.length) afterBind(r);
    return r;
  }) },
];
