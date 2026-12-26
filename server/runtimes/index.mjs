// The dispatcher (docs/standards/alta-runtime-0.1.md §3, §4): the abstract executors and checks of a chart go to the
// adapter of the runtime the chart is bound to. Adapters are the folders runtimes/<id>/ of this repository, each with
// its manifest (runtime.json) and its code (adapter.mjs): a closed list, never downloaded.
//
//   adapters()                  id → { manifest, verbs, helpers? }, loaded once (runtimes/*/adapter.mjs)
//   adapter(id)                 one of them, or null
//   call(id, verb, input, mode, ctx?)
//                               one verb of one adapter. `input` and the answer must survive JSON.parse(JSON.stringify(x))
//                               (the contract of an adapter in another process, over JSON-RPC): a function, a Buffer, a
//                               date, a number that is not finite, a symbol or a class instance is refused. A key whose
//                               value is undefined counts as absent (JSON drops it). `ctx` is what the run lends the
//                               verb and never crosses as data: { target, profile, signal, log, progress, keep, secrets?,
//                               env, host, … } (over JSON-RPC: notifications and the program's standard input). `secrets`:
//                               { <name>: value }, the run's secrets (a token typed in the page), never in the input.
//                               `host`: what the server lends every adapter (HOST below: jobs). `profile`: the owner's
//                               runtime profile (--runtime-profile, alta-runtime §2.3), null for the default install.
//   machineRuntime()              the runtime of a step outside a chart (alta-runtime §4): the machine's recorded runtime
//                               (an installed runtime chart, `runtime-<id>`, else the one the installed system chart
//                               requires for the values chosen), else the first of the registry that is installed (its adapter's `installed()` helper, cached per process), else the first of
//                               the registry. No runtime id is written here.
//   boundRuntime(chartId?, space?) the runtime a chart's release is bound to (`release.runtime.id`), else the machine's.
//   helpers(id?)                in-process helpers an adapter offers the server beside its verbs (paths it reads, pure
//                               parsers its tests use); empty for an adapter that offers none.
//   locate(id, agent)           where the runtime keeps an agent's folders and files (the verb `locate`), or null when
//                               it does not answer at once.
//   runtimePaths(id?)           where the runtime keeps its state: { home, profile? } (the verb `locate` with no agent).
//   observe(id?, ctx?)          what the runtime holds on the target (the verb `observe`, alta-runtime §3.2): the closed
//                               answer { agents, automations, skills }, each a list or "unknown". An adapter without the
//                               verb, one that fails, or a list that is not of the closed shape: "unknown", never a list
//                               made up. Every object, from a chart or not: never filtered by chart.
//   runtimeEnv(id?)             what a program of Alta that works on the runtime's files (the engine) is started with:
//                               ALTA_RUNTIME, ALTA_RUNTIME_HOME, ALTA_RUNTIME_PROFILE (alta-runtime §2.3).
//
// Modes of a writing verb: `plan` (reads the live state, returns the plan card), `apply` (after the owner's yes), `check`
// (reads, returns proofs). The run engine also asks `validate` (the step's arguments, before anything runs), `probe`
// (what the card needs to know, read only) and `undo` (an executor whose table row says `undo: "auto"` or "archive": the run's `result` and what it `kept`).
// Every verb input of an executor names the step it comes from: `step: { do, args }`, the executor id and arguments of
// the closed list (runs-routes-checks), so the adapter words its card from what the step asked.

import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { release, runtimeReadBy, systemRelease } from "../lib/charts.mjs";
import { releaseChart } from "../lib/release-folder.mjs";
import { inRound } from "../checks/run.mjs";
import { jobState, startJob } from "../lib/jobs.mjs";
import { registryOrder } from "./manifests.mjs";
import { RUNTIME_PROFILE } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";

const RQ = await core("charts/requires.ts");

export { registryOrder };

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIR = join(ROOT, "runtimes");
/** The machine a verb acts on (alta-runtime §3, "Targets"): today always this machine. */
export const LOCAL_TARGET = "local";

const loaded = new Map();
for (const id of existsSync(DIR) ? readdirSync(DIR).sort() : []) {
  const file = join(DIR, id, "adapter.mjs");
  if (!/^[a-z][a-z0-9-]{1,31}$/.test(id) || !existsSync(file)) continue;
  const a = (await import(pathToFileURL(file).href)).default;
  if (a && typeof a === "object" && a.verbs && typeof a.verbs === "object") loaded.set(id, a);
}

export const adapters = () => loaded;
export const adapter = id => loaded.get(String(id ?? "")) ?? null;
export const helpers = (id = machineRuntime()) => adapter(id)?.helpers ?? {};

/** What the server lends every adapter in `ctx.host`: a job for long work (alta-runtime §3, "Long work is a job"). */
export const HOST = Object.freeze({ jobs: Object.freeze({ start: startJob, state: jobState }) });

/** The adapters loaded here, in the registry's order (an adapter put in by a test comes last). */
const ordered = () => [...new Set([...registryOrder(), ...[...loaded.keys()].sort()])].filter(id => loaded.has(id));

let installedFirst;
/** The first adapter of the registry that says its runtime is installed (a cheap, read-only `installed()`), cached. */
function firstInstalled() {
  if (installedFirst !== undefined && loaded.has(installedFirst)) return installedFirst;
  installedFirst = null;
  for (const id of ordered()) {
    let yes = false;
    try { yes = adapter(id)?.helpers?.installed?.() === true; } catch { /* an adapter that fails says not installed */ }
    if (yes) { installedFirst = id; break; }
  }
  return installedFirst;
}
/** Forgets what was found installed (after a runtime.install or runtime.update ran). */
export const forgetInstalled = () => { installedFirst = undefined; };

/** The runtime chart the installed system chart requires with the values chosen (`requires.charts`, `when`), or null. */
function chosenRuntime(all) {
  const r = systemRelease();
  const wants = r ? RQ.requiredCharts(releaseChart(r), r.values ?? {}).map(x => x.id) : [];
  return all.find(id => wants.includes(`runtime-${id}`)) ?? null;
}
/** The runtime recorded on this machine: an installed runtime chart, else the choice of its system chart. */
const recordedRuntime = all => all.find(id => release(`runtime-${id}`)) ?? chosenRuntime(all);

/** The runtime this machine has (recorded or installed), or null: nothing could do an agent step through `send`. */
export function runtimeOnMachine() {
  return recordedRuntime(ordered()) ?? firstInstalled() ?? null;
}

/** The machine's runtime: the one recorded, else the first installed, else the registry's first. */
export function machineRuntime() {
  const all = ordered();
  return recordedRuntime(all) ?? firstInstalled() ?? all[0] ?? null;
}

runtimeReadBy(() => adapter(recordedRuntime(ordered()))?.manifest);

const err = (what, path) => Object.assign(new Error(`not JSON: ${what} at ${path || "(top)"}`), { code: "RuntimeNotJson" });

/** Throws unless `x` survives a JSON round trip unchanged (undefined object values aside). */
export function assertJson(x, what = "value", path = "") {
  if (x === null || typeof x === "string" || typeof x === "boolean") return;
  if (typeof x === "number") { if (!Number.isFinite(x)) throw err(what, path); return; }
  if (Array.isArray(x)) { x.forEach((v, i) => { if (v === undefined) throw err(what, `${path}[${i}]`); assertJson(v, what, `${path}[${i}]`); }); return; }
  if (typeof x === "object") {
    const proto = Object.getPrototypeOf(x);
    if (proto !== Object.prototype && proto !== null) throw err(what, path);
    for (const [k, v] of Object.entries(x)) if (v !== undefined) assertJson(v, what, path ? `${path}.${k}` : k);
    return;
  }
  throw err(what, path);
}

/**
 * `ctx.secrets` (alta-runtime §3): the run's secrets by name, { <name>: Buffer }, each given once (the run's
 * `ctx.secret(name)` underneath: a second read is null, the Buffer is the adapter's to zero after use).
 */
function secretsOf(ctx) {
  if (ctx?.secrets || typeof ctx?.secret !== "function") return {};
  const read = ctx.secret;
  return { secrets: new Proxy(Object.create(null), { get: (_, k) => (typeof k === "string" ? read(k) : undefined), ownKeys: () => [], has: () => false }) };
}

/** The copy that crossed: what a process boundary would give back. */
const crossed = (x, what) => { assertJson(x, what); return x === undefined ? x : JSON.parse(JSON.stringify(x)); };

/**
 * One verb of one adapter. Synchronous when the verb answers at once (`validate`), a promise otherwise. A verb or a mode
 * the adapter does not answer: an error (`RuntimeLacksVerb`), never a silent pass.
 */
export function call(id, verb, input = {}, mode = "apply", ctx = {}) {
  const a = adapter(id);
  if (!a) throw Object.assign(new Error(`no runtime ${id} here`), { code: "RuntimeMissing" });
  const v = a.verbs[verb];
  const fn = typeof v === "function" ? (mode === "apply" || mode === "check" || mode === "plan" ? v : null) : v?.[mode];
  if (typeof fn !== "function") throw Object.assign(new Error(`the runtime ${id} does not answer ${verb} (${mode})`), { code: "RuntimeLacksVerb" });
  const target = ctx?.target ?? LOCAL_TARGET;
  if (target !== LOCAL_TARGET) throw Object.assign(new Error(`the runtime ${id} acts on this machine only (target ${target})`), { code: "RuntimeTarget" });
  // An answer may name its target (`target`); absent, it is this machine's.
  const out = fn(crossed(input, `${verb} input`), { ...ctx, target, profile: RUNTIME_PROFILE, host: HOST, ...secretsOf(ctx) });
  return out && typeof out.then === "function" ? out.then(o => crossed(o, `${verb} answer`)) : crossed(out, `${verb} answer`);
}

/** Does the adapter answer this verb in this mode? */
export function answers(id, verb, mode = "apply") {
  const v = adapter(id)?.verbs?.[verb];
  return typeof v === "function" ? ["apply", "check", "plan"].includes(mode) : typeof v?.[mode] === "function";
}

/** The runtime a chart is bound to: its release's `runtime.id`, else the machine's runtime. */
export function boundRuntime(chartId, space) {
  const id = chartId ? release(chartId, space)?.runtime?.id : null;
  return typeof id === "string" && adapter(id) ? id : machineRuntime();
}

/** The verb `locate` answered at once, or null (not answered, a promise, an error). */
function locateNow(id, input) {
  if (!answers(id, "locate", "check")) return null;
  try {
    const out = call(id, "locate", input, "check");
    if (out && typeof out.then === "function") { out.catch(() => {}); return null; }
    return out && typeof out === "object" && typeof out.runtime?.home === "string" && out.runtime.home.startsWith("/") ? out : null;
  } catch { return null; }
}

/**
 * Where a runtime keeps an agent (the verb `locate`): { runtime, home, work, files: [{ path, at }] }, absolute paths;
 * null when the adapter does not answer it, or not at once (a caller that reads files does so synchronously).
 */
export function locate(id, agent) {
  const out = locateNow(id, { agent });
  return out && typeof out.home === "string" && typeof out.work === "string" && Array.isArray(out.files) ? out : null;
}

/**
 * What the runtime holds on the target (alta-runtime §3.2): the verb `observe {}` of the adapter, closed by the
 * dispatcher (core/runtimes/observe.ts `closeObserve`). An adapter without the verb answers "unknown" everywhere, so
 * its objects are `sync: unknown` and nothing else changes; an adapter that throws cannot tell either. A target other
 * than this machine is refused (`RuntimeTarget`), as for every verb.
 */
export async function observe(id = machineRuntime(), ctx = {}) {
  const { UNKNOWN_OBSERVE, closeObserve } = await core("runtimes/observe.ts");
  const target = ctx?.target ?? LOCAL_TARGET;
  if (target !== LOCAL_TARGET) throw Object.assign(new Error(`the runtime ${id} acts on this machine only (target ${target})`), { code: "RuntimeTarget" });
  if (!id || !answers(id, "observe", "check")) return { ...UNKNOWN_OBSERVE };
  try {
    // Several programs of the runtime: read once in a round of the guard, unless it could not tell something.
    return closeObserve(await inRound(`observe ${id}`, () => call(id, "observe", {}, "check", ctx), o => ["agents", "automations", "skills"].every(k => Array.isArray(o?.[k]))));
  } catch { return { ...UNKNOWN_OBSERVE }; }
}

/** Where a runtime keeps its state (alta-runtime §2.3): { home, profile? }, absolute; null when it does not say. */
export function runtimePaths(id = machineRuntime()) {
  const r = id ? locateNow(id, {})?.runtime : null;
  return r ? { home: r.home, ...(typeof r.profile === "string" ? { profile: r.profile } : {}) } : null;
}

/**
 * The environment a program of Alta that works on the runtime's own files (the engine: alta-step, install-alta-os.sh,
 * alta-fresh-start, alta-prefs) is started with (alta-runtime §2.3): ALTA_RUNTIME (the machine's runtime id),
 * ALTA_RUNTIME_HOME (its home, absolute) and ALTA_RUNTIME_PROFILE (only with a profile). Empty when no runtime says
 * where it lives.
 */
export function runtimeEnv(id = machineRuntime()) {
  const p = runtimePaths(id);
  return p ? { ALTA_RUNTIME: id, ALTA_RUNTIME_HOME: p.home, ...(p.profile ? { ALTA_RUNTIME_PROFILE: p.profile } : {}) } : {};
}

/** What the release record keeps of the runtime bound at install (alta-runtime §9): { id, version?, adapter, target }. */
export async function runtimeRecord(id) {
  const a = adapter(id);
  if (!a) return null;
  let d = null;
  try { d = await call(id, "detect", {}, "check"); } catch { /* a detect that fails says nothing */ }
  return { id, ...(typeof d?.version === "string" && d.version ? { version: d.version } : {}), adapter: String(a.manifest?.adapter ?? "0.0.0"), target: LOCAL_TARGET };
}
