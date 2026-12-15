// Server data for the quests generated in the client (lot Q2), sent in GET /api/game as `sources`, with the results
// of the checks those quests use (the server does not see generated branches, so it answers their checks here):
//   probes  [{ id, ok }]           read-only measures of the system; a failing one opens a system quest (check `probe`)
//   tasks   { source, tasks[] }    the owner's task file, read only (checks/task.mjs); a task opens a personal quest
// The demo reads content/demo/probes.demo.json and content/demo/tasks.demo.md: it never measures this machine.
// Probes run nothing that writes: `openclaw` is looked for (not run), the Gateway is asked on 127.0.0.1 only, the
// system map's date is read. They are cached 30 s. Under the test sandbox nothing live is measured.

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { DEMO } from "./lib/args.mjs";
import { bin } from "./lib/bins.mjs";
import { MAP, ROOT } from "./lib/paths.mjs";
import { SANDBOX } from "./lib/sandbox.mjs";
import { readTasks } from "./checks/task.mjs";

export const DEMO_PROBES = join(ROOT, "content/demo/probes.demo.json");
/** A system map older than this is "old" (the map is refreshed by Alta every night). */
export const MAP_MAX_AGE_MS = 3 * 86400 * 1000;
const key = c => JSON.stringify(Object.keys(c).sort().reduce((o, k) => ({ ...o, [k]: c[k] }), {}));

/** Live probes of this machine: `[{ id, ok: true | false | null }]` (null: not measurable here). */
export async function liveProbes({ controlUi = null, world = null, now = Date.now() } = {}) {
  const out = [];
  // The openclaw program is found (it is not run).
  const p = bin("openclaw");
  out.push({ id: "openclaw", ok: p.includes("/") });
  // The Gateway answers on the loopback.
  if (SANDBOX || !/^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(String(controlUi))) out.push({ id: "gateway", ok: null });
  else {
    let ok = false;
    try { ok = (await fetch(controlUi, { signal: AbortSignal.timeout(2500), redirect: "manual" })).status < 500; } catch { /* not reachable: not ok */ }
    out.push({ id: "gateway", ok });
  }
  // The system map is there and recent.
  if (!existsSync(MAP)) out.push({ id: "map", ok: false });
  else {
    const at = Date.parse(String(world?.map?.generated_at ?? world?.mtime ?? ""));
    out.push({ id: "map", ok: Number.isFinite(at) ? now - at <= MAP_MAX_AGE_MS : null });
  }
  return out;
}

async function demoProbes() {
  try {
    const j = JSON.parse(await readFile(DEMO_PROBES, "utf8"));
    return (Array.isArray(j?.probes) ? j.probes : []).filter(p => typeof p?.id === "string" && /^[a-z0-9-]{1,40}$/.test(p.id))
      .map(p => ({ id: p.id, ok: p.ok === true ? true : p.ok === false ? false : null }));
  } catch { return []; }
}

let cache = { at: 0, value: [] };
/** `{ data: { probes, tasks }, checks: { [check key]: result } }` for /api/game. Never throws. */
export async function sources({ controlUi = null, world = null, demo = DEMO } = {}) {
  if (!cache.at || Date.now() - cache.at > 30_000) {
    let value = [];
    try { value = demo ? await demoProbes() : await liveProbes({ controlUi, world }); } catch { /* a probe that fails shows nothing */ }
    cache = { at: Date.now(), value };
  }
  const probes = cache.value;
  const tasks = await readTasks({ demo });
  const checks = {};
  for (const p of probes) {
    checks[key({ type: "probe", id: p.id })] = p.ok === true ? { status: "pass", detail: `probe ${p.id} passes` }
      : p.ok === false ? { status: "fail", detail: `probe ${p.id} fails` } : { status: "unverifiable", detail: `probe ${p.id} is not measured here` };
  }
  for (const t of tasks.tasks) checks[key({ type: "task", id: t.id })] = t.done ? { status: "pass", detail: `task ${t.id} is ticked` } : { status: "fail", detail: `task ${t.id} is not ticked yet` };
  return { data: { probes, tasks }, checks };
}

/** Tests: forget the cached probes. */
export const resetSources = () => { cache = { at: 0, value: [] }; };
