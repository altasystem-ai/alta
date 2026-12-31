// The guard loop (docs/standards/alta-chart-extensions-0.2.md §13, "Who does what"; RFC 0004 §5): reads the `alive` proofs of
// every installed chart, decides with decideRepair (core/charts/repairs.ts) under the machine's repair policy
// (`repair = "auto" | "ask"` in ~/.config/alta/system.toml, `auto` when absent: readPolicy, grants.mjs) and runs only
// an allowed repair, through the repair's own executor, with the actor "guard": under `auto` a repair of the class
// `safe`, under `ask` (or for a proof whose part says `repair: "ask"`) a repair the owner granted. A script: no model,
// no Gateway needed, nothing typed.
//
//   node server/server.mjs --guard-once [--allow-repair]     one round, then exit (the job ai.altasystem.guard runs
//                                                             it every 5 minutes; the `map` part installs that job)
//
// Without the machine switch (`--allow-repair`, the capability `repair`) the loop only reads: every repair is asked.
// State on disk:
//   ~/.local/state/alta/guard/state.json          `proofs`: per proof, failures in a row, last reading, the open
//                                                  incident (`stop`: why automatic repair stopped for it), and
//                                                  `unreadableSince`: the first `unverifiable` reading of the current
//                                                  series (a pass or a fail removes it);
//                                                  `incidents`: those of the last 24 h (flapping); `objects`: per
//                                                  object id of the document, { sync?, health, reason?, since }, so
//                                                  that `since` is when a status changed, not the last round;
//                                                  `parts`: per part, its `check` last read (RFC 0004 §2), { status:
//                                                  "ok" | "drift" | "unknown", lastAt, checks: [pass|fail|unverifiable] };
//                                                  `policyProblem`: the last problem of the policy, written once
//   ~/.local/share/lifecycle/guardian/actions.jsonl   one line per run, refusal, give-up or pause (the Guardian's ledger,
//                                                  read by the Reviewer every day): { ts, ts_s, verb: "repair", marker,
//                                                  at, chart, repair, kind, proof, attempt, result, ms, grant?, object,
//                                                  class, policy, target }. `grant` only for a run a grant allowed;
//                                                  `object` and `target` once the machine has a name. No value, no
//                                                  argument beyond the declared ones, no program output. A policy
//                                                  that cannot be read (read as `ask`) is one line { marker: "WARN",
//                                                  result: "asked", reason: "policy", problem, policy, target }, once
//                                                  per problem.
//   ~/.local/state/alta/system.json               the machine's document alta.system/1, written at the end of each round
//                                                  (server/system/document.mjs)
// Success is only the proof passing again: the run's own exit code proves nothing.
// Each part whose install was tried is read by its `check` (its `proof` list, read only): a part done on the alive
// proofs' default period, a part whose last run left it `Failed` or `Unknown` at every round, its condition then set by
// the reading (`Ready` when it passes, whatever applied it since). Every check passes, `ok`; one fails, `drift` (the
// document's `PartDrift`); else `unknown`. Never repaired here: what a drift needs is a todo of the document.
// A proof read `unverifiable` at every reading for 24 h is shown `unknown` with `Unreadable` and since when; it is
// not a failure: no incident, no repair, no journal line, nothing sent.
// A stop (the attempts used up, flapping, the circuit breaker or the pause) sets the proof's object to `degraded` with
// `RepairGaveUp`, `RepairFlapping` or `RepairsPaused` (RFC 0004 §5e) until the incident closes or repair resumes.
// The sync repair (RFC 0004 lot 4e): an object the last document showed missing (`ObjectMissing`) is put back by
// applying again the part that creates it (`part.reapply`, through the part's own executor, actor "guard"), only when
// `decideReapply` allows it: class `safe` (`reapplyClass`: the executor is marked `repair: "auto"`, nothing spent),
// policy `auto` for that part, switch on, not paused, under the circuit breaker, and once per object in 24 h
// (`sync.tried`). Still missing after that one run, it is asked: a todo of the document, one `asked` journal line. A
// changed object (`ObjectModified`) or a drifted part is never put back here. `sync.state` keeps what the round decided
// by, so that the document's todo leaves out what the guard puts back by itself.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomBytes } from "node:crypto";
import { HOME, MAP } from "../lib/paths.mjs";
import { jobAlive } from "../lib/jobs.mjs";
import { installedChart, instances, MACHINE, releaseBindings } from "../lib/charts.mjs";
import { setPartCondition } from "../lib/releases.mjs";
import { core } from "../lib/core.mjs";
import { runCheck } from "../checks/index.mjs";
import { forgetReads, outsideRound, sharingRound } from "../checks/run.mjs";
import { executorInfo } from "../runs/registry.mjs";
import { instanceCheck, instanceScope, scopeWhere } from "../projects/scope.mjs";
import { isProjectScope, scopeFields, scopeOfRecord, spaceOfScope } from "../spaces/paths.mjs";
import { readGrants, readPolicy, repairDigest, setPaused } from "./grants.mjs";
import { installedReleases, objectStates, UNREADABLE_AFTER_MS, writeSystem } from "../system/document.mjs";
import { ensureTarget } from "../lib/target.mjs";
import { describeHost } from "../lib/mode.mjs";
import { answers, boundRuntime, call } from "../runtimes/index.mjs";
import { cleanLine } from "../exec/proc.mjs";
import { noteSignedIn, refusedOf } from "../system/signins.mjs";

const R = await core("charts/repairs.ts");
const C = await core("charts/chart.ts");
const S = await core("system/document.ts");
const V = await core("charts/values.ts");
const B = await core("charts/bindings.ts");
const T = await core("system/todo.ts");
const SP = await core("spaces/spaces.ts");

const EXEC = join(dirname(fileURLToPath(import.meta.url)), "..", "exec");
export const statePath = () => join(HOME, ".local/state/alta/guard/state.json");
export const ledgerPath = () => join(HOME, ".local/share/lifecycle/guardian/actions.jsonl");
const LOCK = () => join(HOME, ".local/state/alta/bootstrap/lock");
const DEFAULT_EVERY_S = 15 * 60;

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
function writePrivate(file, data) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(data) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
}

/** One ledger line (the Guardian's ledger format: ts, ts_s, verb, marker, then the repair's fields). */
export function ledger(entry, now = Date.now()) {
  const d = new Date(now);
  const line = { ts: d.toISOString(), ts_s: Math.floor(now / 1000), verb: "repair", at: d.toISOString(), ...entry };
  mkdirSync(dirname(ledgerPath()), { recursive: true, mode: 0o700 });
  appendFileSync(ledgerPath(), JSON.stringify(line) + "\n", { mode: 0o600 });
  return line;
}

/**
 * Why a repair failed, said in the guard's own log on this machine (one line, nothing that looks like a secret). Never in
 * the ledger, which holds no output of a program: it is read by pages and told to the owner.
 */
function sayWhy(chart, repair, r) {
  if (!r?.ok) console.error(`guard: the repair ${chart}/${repair} failed: ${cleanLine(r?.error ?? "") ?? "no reason that can be shown"}`);
}

/** The ledger's repair lines, newest last (the last `max`). */
export function ledgerLines(max = 200) {
  let text;
  try { text = readFileSync(ledgerPath(), "utf8"); } catch { return []; }
  return text.split("\n").filter(Boolean).slice(-2000).map(l => { try { return JSON.parse(l); } catch { return null; } })
    .filter(l => l && l.verb === "repair").slice(-max);
}

/**
 * Why the machine is busy, or null: an apply holds the engine's lock, or a job (a download, an install) runs. A job
 * whose server is gone (the machine stopped in the middle) runs no more, whatever its file says.
 */
function busy(now) {
  if (existsSync(LOCK())) {
    // The engine holds its lock with flock while an apply runs: a free lock can be taken, a held one cannot.
    const r = spawnSync("/usr/bin/python3", ["-I", "-c", "import fcntl,sys\nf=open(sys.argv[1])\ntry:\n fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)\nexcept OSError:\n sys.exit(3)", LOCK()], { timeout: 5000 });
    if (r.status === 3) return "apply";
  }
  const dir = join(HOME, ".local/state/alta/jobs");
  try {
    for (const f of readdirSync(dir)) {
      const j = readJson(join(dir, f));
      if (j?.state === "running" && jobAlive(j) && now - Date.parse(j.startedAt) < 2 * 3600 * 1000) return "job";
    }
  } catch { /* no jobs folder: nothing runs */ }
  return null;
}

/**
 * Runs one repair through its executor (constant argv inside it); { ok, error? }. A sync repair (`part.reapply`) names
 * its part's executor in `executor`. Tests pass their own.
 */
async function runRepair(repair) {
  const kind = R.repairKind(repair.kind);
  const info = executorInfo(repair.kind === "part.reapply" ? repair.executor : kind?.executor);
  if (!info || !existsSync(join(EXEC, info.file))) return { ok: false, error: `${repair.kind} is not in this version` };
  const mod = (await import(pathToFileURL(join(EXEC, info.file)).href)).default;
  const ex = mod?.ids?.includes(info.id) ? (mod.byId?.[info.id] ?? mod) : mod;
  const args = repair.args ?? {};
  const problems = ex.validate?.(args) ?? ["no validate"];
  if (problems.length) return { ok: false, error: problems[0] };
  const ac = new AbortController();
  try {
    const r = await ex.run(args, { signal: ac.signal, log() {}, progress() {}, keep() {}, state: undefined, env: { actor: "guard" } });
    // What was read before it says nothing any more: the connections are read again with this round's document.
    if (r?.ok) noteSignedIn(info.id, args);
    return r?.ok ? { ok: true } : { ok: false, error: String(r?.error ?? "failed").slice(0, 200) };
  } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 200) }; }
}

/** An incident whose repair the owner asked to try again: its attempts and the guard's stop are forgotten. */
const afresh = ({ stop: _s, asked: _a, gaveUp: _g, ...inc }, again) => ({ ...inc, attempts: {}, again });

/** The repairs of a chart that put its runtime back to a version that worked (alta-runtime §3.9). */
const rollbacks = chart => (chart.repairs ?? []).filter(r => r.kind === "runtime.rollback").map(r => r.id);
/** A copy of the runtime's data while it works, when one is due (the adapter's verb `runtime.keep`). */
async function keepRuntime(chart) {
  const rt = boundRuntime(chart);
  if (rt && answers(rt, "runtime.keep")) return call(rt, "runtime.keep", {}, "apply");
}
/** The repairs that often have nothing to do: a version or settings to go back to, a cleanup that is installed, a channel that gave up. */
const MAY_BE_IDLE = ["runtime.rollback", "runtime.settings", "disk.clean", "channel.reconnect"];
/** Has this repair something to do? (Its plan, read only: `blocked`, or `already` done, is nothing.) */
async function hasWork(repair) {
  try {
    const info = executorInfo(R.repairKind(repair.kind)?.executor);
    const ex = (await import(pathToFileURL(join(EXEC, info.file)).href)).default;
    const a = repair.args ?? {}, plan = await ex.plan(a, await ex.probe?.(a));
    return !plan.blocked && !plan.already;
  } catch { return false; }
}

/** A part's install is under way (its step's condition): its check is not read yet. */
const UNDER_WAY = ["Planned", "Running", "Repairing", "NeedsInput", "Blocked", "Unsupported"];
/**
 * A part whose last run did not end `Ready` (`Failed`: the apply, its job or its proof failed; `Unknown`: its proof could
 * not be read, its job was lost): its proof is read at every round, whatever applied it since (the Setup, a quest, a
 * repair, the engine's own command), so that its condition is what its proof says now, never what an old run left.
 */
const SETTLING = ["Failed", "Unknown"];

/** How long a part's last reading stands while its proof cannot be read (a program too slow, a runtime restarting). */
const KEEP_READING_MS = 3600 * 1000;

/**
 * Each check of a part's `proof`, read: `pass`, `fail` or `unverifiable`. One that fails as `outdated` counts as passed:
 * what is there works and is no drift; the alive proof that reads the same asks for the update.
 */
async function readProofs(p, record, scope, read) {
  const checks = [];
  let detail;
  for (const c of p.proof) {
    let r;
    try { r = await read(instanceCheck(scope, SP.onMainCheck(record.main, c, record.values)), record.chart, scope); } catch { r = { status: "unverifiable" }; }
    const st = r?.status === "pass" || (r?.status === "fail" && r.reason === "outdated") ? "pass" : r?.status === "fail" ? "fail" : "unverifiable";
    checks.push(st);
    // What the first failing check said (a check never returns a secret): kept, so a drift says why.
    if (st === "fail" && detail === undefined && typeof r.detail === "string" && r.detail) detail = r.detail.slice(0, 300);
  }
  return { checks, detail };
}
/** A part's check, run as the guard's round runs it. */
const partCheck = env => (c, chart, scope) => runCheck(c, { ...env, chart, ...(scope !== MACHINE && scope !== SP.DEFAULT_SPACE ? { space: scope } : {}) });

/**
 * The parts of one instance read now, after a request wrote a new revision of it (a value or a provider changed): the
 * revision starts with no condition, and the document would say `unknown` until the next round. A part whose every check
 * passes is `Ready`; anything else is left to the run engine and to the round. The guard's state is not written: a round
 * may run in its own process. Returns whether a condition was written.
 * @param {string} id @param {string} scope @param {{ check?: (check: any) => any }} [opts]
 */
export async function readPartsNow(id, scope, { check } = {}) {
  const env = { home: HOME, map: readJson(MAP), bridges: null };
  const host = describeHost();
  const same = r => r.record.chart === id && instanceScope(r.raw ?? r.chart, r.record) === scope;
  const one = guardedReleases().find(r => r.chart && same(r));
  if (!one) return false;
  const { record, chart, chosen } = one;
  const revision = record.revision ?? 1;
  const wrote = await Promise.all(B.withMainPart(chart).map(async p => {
    const step = `part-${p.id}`;
    if (record.conditions?.[step] || !C.partHere(p, chosen, host) || !Array.isArray(p.proof) || !p.proof.length) return false;
    const { checks } = await readProofs(p, record, scope, check ? c => check(c) : partCheck(env));
    // The run engine may have started the part meanwhile: its condition stands.
    if (!checks.every(x => x === "pass") || installedChart(id, scope)?.release?.conditions?.[step]) return false;
    return !!setPartCondition(id, step, { state: "Ready" }, { revision, ...(record.space ? { space: scopeOfRecord(record) } : {}) });
  }));
  return wrote.includes(true);
}

/**
 * Reads the parts' `check` of every installed chart (RFC 0004 §2, "proof"): each part that holds and has a `proof`
 * list. A part with no condition (its step was never run by the run engine: the install found it "already there", an
 * installer applied it, or it is not applied yet) is read at every round: every check passes, it is there, `Ready`;
 * otherwise its reading is kept (a check that fails is a drift, with its todo, unless an install runs on the machine:
 * then it is read again at the next round) and no condition is written. A part `Ready` (or `Drifted`)
 * is read on the default period, and at every round while its last reading is a drift, so that its todo closes at the
 * first round that finds it right; a part `Failed` or `Unknown` at every round, and its condition follows the reading:
 * every check passes, `Ready`; one fails, `Failed` (its reason kept when it was already `Failed`, else `ProofFails`);
 * unverifiable, unchanged. A `Ready` part whose proof cannot be read keeps its last reading for an hour, read again at
 * every round, then is `unknown`, still read at every round. Writes `st.parts` (when each part was last read); a part no longer there is forgotten.
 */
async function readParts(st, now, read) {
  const kept = {};
  const at = new Date(now).toISOString();
  const host = describeHost();
  let installing;
  for (const { record, chart, raw, chosen } of guardedReleases()) {
    if (!chart) continue;
    const scope = instanceScope(raw ?? chart, record);
    for (const p of B.withMainPart(chart)) {
      if (!C.partHere(p, chosen, host) || !Array.isArray(p.proof) || !p.proof.length) continue;
      const step = `part-${p.id}`;
      const cond = record.conditions?.[step];
      const key = SP.guardKey(scope, record.chart, String(p.id));
      if (UNDER_WAY.includes(cond?.state)) continue;
      const settling = !cond?.state || SETTLING.includes(cond.state);
      const old = st.parts?.[key];
      if (!settling && old?.lastAt && old.status === "ok" && now - old.lastAt < DEFAULT_EVERY_S * 1000 - 30_000) { kept[key] = old; continue; }
      const { checks, detail: why } = await readProofs(p, record, scope, read);
      // A run may have written this part while its proofs were read: they say nothing of what it did.
      if (JSON.stringify(installedChart(record.chart, scope)?.release?.conditions?.[step]) !== JSON.stringify(cond)) { if (old) kept[key] = old; continue; }
      const status = checks.includes("fail") ? "drift" : checks.every(x => x === "pass") ? "ok" : "unknown";
      // While the machine installs something, a part with no condition whose check fails may be the one being put there (a
      // chart brought by another's install): it is judged once the install is over.
      if (!cond?.state && status === "drift" && (installing ??= !!busy(now))) { if (old) kept[key] = old; continue; }
      // No condition (the run engine never ran it: an installer applied it, or the install has not reached it): its
      // reading is kept whatever it says, so that the document shows a check that fails as a drift with its todo, never
      // as a part nothing could read. Its condition is written only when it passes.
      if (!settling && status === "unknown" && old && old.status !== "unknown" && now - old.lastAt < KEEP_READING_MS) { kept[key] = old; continue; }
      kept[key] = { status, lastAt: now, checks, ...(status === "drift" && why ? { detail: why } : {}) };
      if (!settling || (!cond?.state && status !== "ok")) continue;
      const revision = { revision: record.revision ?? 1, now: at };
      const where = { ...revision, ...(record.space ? { space: scopeOfRecord(record) } : {}) };
      if (status === "ok") setPartCondition(record.chart, step, { state: "Ready" }, where);
      else if (status === "drift" && cond.state !== "Failed") setPartCondition(record.chart, step, { state: "Failed", reason: "ProofFails" }, where);
    }
  }
  st.parts = kept;
}

const VALUE_REF = /^\$[a-z][a-z0-9_]*$/;

/**
 * The releases the guard reads and repairs: every instance of the machine's document (RFC 0020 §11). An instance of a
 * space other than `default` is read with the runtime names of its objects (`runtimeCheck`, §5) and kept under keys that
 * name its space (`guardKey`).
 */
const guardedReleases = () => installedReleases();

/** What a step of an instance's part runs with, in its space: `space` for an executor that takes it (§5). */
const inSpace = (args, executor, scope) => (executorInfo(executor)?.args?.project && !isProjectScope(scope) ? args : scope !== MACHINE && scope !== SP.DEFAULT_SPACE && executorInfo(executor)?.args?.space && args.space === undefined ? { ...args, ...(isProjectScope(scope) && executorInfo(executor)?.args?.project ? scopeFields(scope) : { space: spaceOfScope(scope) }) } : args);
/** A repair of an instance of a space other than `default`: an automation it reruns is named by its runtime name. */
const repairInSpace = (repair, scope) => (repair?.kind === "automation.rerun" && typeof repair.args?.key === "string" ? { ...repair, args: { ...repair.args, key: SP.runtimeName(scope, repair.args.key) } } : repair);

/**
 * The sync repair of one round (RFC 0004 lot 4e). Reads `st.objects` (the last document's states), writes `st.sync`:
 * `tried` (object id → when its one run was, kept 24 h), `asked` (object id → the reason last journaled) and `state`
 * (what `decideReapply` went by, read by the document's todo).
 */
async function reapplyMissing(st, { caps, now, run, paused, policy, runs, about }) {
  const day = now - R.REPAIR_RULES.dayMs;
  const sync = st.sync && typeof st.sync === "object" ? st.sync : {};
  const tried = Object.fromEntries(Object.entries(sync.tried ?? {}).filter(([, at]) => Number.isFinite(at) && at > day));
  const asked = {};
  const state = { capOn: !!caps.repair, paused, policy, recentRuns: runs.filter(r => r.at > day).length, busy: busy(now) };
  for (const { record, chart, raw, chosen } of guardedReleases()) {
    if (!chart) continue;
    const scope = instanceScope(raw ?? chart, record);
    const partOf = new Map();
    for (const p of B.withMainPart(chart)) if (V.holds(p.when, chosen)) for (const k of T.createdBy(p, chart)) if (!partOf.has(k)) partOf.set(k, p);
    for (const [oid, o] of Object.entries(st.objects ?? {})) {
      const at = S.parseObjectId(oid);
      if (!at || at.chart !== record.chart || at.scope !== spaceOfScope(scope) || at.project !== record.project || at.kind === "connection" || o?.sync !== "out-of-sync" || o?.reason !== "ObjectMissing") continue;
      const p = partOf.get(`${at.kind}/${at.local}`);
      if (!p) continue;
      const auto = p.do === "automation.enable" ? (chart.automations ?? []).find(a => a.key === p.args?.key) : undefined;
      const spends = auto?.spends === "model";
      const cls = R.reapplyClass(o.reason, executorInfo(p.do), spends);
      const d = R.decideReapply({ reason: o.reason, class: cls, partAsks: p.repair === "ask", tried: oid in tried }, state);
      const repair = R.reapplyId(String(p.id));
      const tags = about({ object: oid, policy: p.repair === "ask" ? "ask" : policy });
      if (d.do === "run") {
        const args = { ...V.resolveRefs(p.args ?? {}, chosen) };
        if (Object.values(args).some(v => typeof v === "string" && (VALUE_REF.test(v) || v.startsWith("need:")))) continue;
        // An automation is named by its runtime name; `project` in the table: arguments of a project instance only.
        if (p.do === "automation.enable" && typeof args.key === "string") args.key = SP.runtimeName(scope, args.key);
        const info = executorInfo(p.do)?.args;
        if (info?.chart && args.chart === undefined && (!info.project || isProjectScope(scope))) args.chart = record.chart;
        // The main agent's: its step makes it, for the instance it names.
        if (auto?.agent === SP.MAIN_AGENT) Object.assign(args, { chart: record.chart, ...(scope !== MACHINE && scope !== SP.DEFAULT_SPACE ? { space: scope } : {}) });
        const t0 = Date.now();
        const r = await run({ id: repair, kind: "part.reapply", executor: p.do, args: inSpace(args, p.do, scope) });
        sayWhy(record.chart, repair, r);
        tried[oid] = now;
        runs.push({ at: now, chart: record.chart, repair, kind: "part.reapply", ...scopeWhere(scope) });
        state.recentRuns += 1;
        ledger({ marker: r?.ok ? "DONE" : "FAIL", chart: record.chart, repair, kind: "part.reapply", part: String(p.id), attempt: 1, result: r?.ok ? "ran" : "failed", ms: Date.now() - t0, class: d.class, ...tags }, now);
      } else if (d.do === "ask") {
        asked[oid] = d.reason;
        // Only what the guard could have put back is journaled; a changed object or a part that asks is a todo only.
        if (cls === "safe" && sync.asked?.[oid] !== d.reason)
          ledger({ marker: "ASK", chart: record.chart, repair, kind: "part.reapply", part: String(p.id), result: "asked", reason: d.reason, class: d.needs, ...tags }, now);
      }
    }
  }
  st.sync = { tried, asked, state };
}

/**
 * One round. The programs its checks ask are asked once (checks/run.mjs `sharingRound`), again after a repair; what
 * repairs, and the document written at the end, read the machine as it is then. `opts`: { caps, now?, run?(repair) → {ok},
 * check?(check) → {status}, send?(text) → {ok, where?} (tell.mjs), observe?(runtime), keep?(chart), hasWork?(repair) → boolean, timed?(what, ms) (how long each reading took) }. Returns what it did, per proof: [{ chart, proof, status, decision? , result? }].
 * @param {{ caps?: Record<string, any>, now?: number, run?: (repair: any) => Promise<{ ok: boolean, error?: any }>, check?: (check: any) => any, send?: (text: string) => any, observe?: (runtime: string) => any, keep?: (chart: string) => any, timed?: (what: string, ms: number) => void, hasWork?: (repair: any) => Promise<boolean> }} [opts]
 */
export const guardOnce = (opts = {}) => { forgetReads(); return sharingRound(() => round(opts)); };
/** @param {Parameters<typeof guardOnce>[0]} opts */
async function round({ caps = {}, now = Date.now(), run: repairNow = runRepair, check, send, observe, keep: keepNow = keepRuntime, hasWork: worksNow = hasWork, timed = () => {} } = {}) {
  // What a repair changed is read again: nothing read before it is shared after it.
  const run = async r => { try { return await outsideRound(() => repairNow(r)); } finally { forgetReads(); } };
  const keep = id => outsideRound(() => keepNow(id)), works = r => outsideRound(() => worksNow(r));
  const st = readJson(statePath()) ?? { proofs: {}, incidents: [], objects: {} };
  st.proofs ??= {}; st.incidents ??= []; st.objects ??= {};
  const day = now - R.REPAIR_RULES.dayMs;
  st.incidents = st.incidents.filter(i => i.at > day);
  const grants = readGrants();
  const { policy: machinePolicy, problem: policyProblem } = readPolicy();
  const { target } = ensureTarget();
  // A policy that cannot be read is `ask`; the owner is told once in the journal, again only when the problem changes.
  if (policyProblem && policyProblem !== st.policyProblem)
    ledger({ marker: "WARN", result: "asked", reason: "policy", problem: policyProblem, policy: machinePolicy, ...(target ? { target } : {}) }, now);
  if (policyProblem) st.policyProblem = policyProblem; else delete st.policyProblem;
  // The fields every journal line of a proof carries (RFC 0004 §5g): its object, the policy that applied, the machine.
  const about = (chart, proof, policy, record) => ({
    ...(target ? { object: S.objectId(target, spaceOfScope(instanceScope(chart, record)), chart.id, "proof", S.proofLocalId("alive", proof.id), record?.project), target } : {}), policy,
  });
  const runs = ledgerLines(500).filter(l => l.result === "ran" || l.result === "failed").map(l => ({ at: Date.parse(l.at), chart: l.chart, repair: l.repair, kind: l.kind, ...(typeof l.space === "string" ? { space: l.space } : {}) }));
  // The repairs the owner asked to try again (`POST /api/repairs/again`): what came before counts no more.
  const agains = ledgerLines(500).filter(l => l.result === "again");
  const env = { home: HOME, map: readJson(MAP), bridges: null };
  const out = [];
  let pausedNow = !!grants.paused;
  for (const { id, scope } of instances()) {
    const ic = installedChart(id, scope);
    if (!ic || ic.release?.removing) continue;
    // The instance's space (RFC 0020): its keys, its proofs' runtime names, its rows (`space` outside default).
    const at = instanceScope(ic.raw ?? ic.chart, ic.release);
    const where = scopeWhere(at);
    const digests = Object.fromEntries((ic.chart.repairs ?? []).map(r => [r.id, repairDigest(ic.chart, r.id)]));
    // A proof whose `when` names a value is read only while the release holds one of its answers (alta-chart §12):
    // the service of one runtime is not restarted where another agent was chosen.
    const chosen = B.withBindings(V.withDefaults(ic.raw.values, ic.release.values ?? {}), releaseBindings(ic.raw, ic.release));
    for (const proof of ic.chart.proofs?.alive ?? []) {
      if (!V.holds(proof.when, chosen)) continue;
      const key = SP.guardKey(at, id, proof.id);
      const ps = st.proofs[key] ?? { failures: 0, incident: null, lastAt: 0 };
      const every = (C.durationS(proof.every) ?? DEFAULT_EVERY_S) * 1000;
      // A proof that could not be read (the network was down) is read again at the next round, not a period later: for a
      // day, then at its own period (what cannot be read for a day will not be at the next round either).
      const unread = Number.isFinite(ps.unreadableSince) && now - ps.unreadableSince < UNREADABLE_AFTER_MS;
      // An account its provider refused since the last reading is read now, not a period later.
      const no = proof.check?.type === "signin" ? refusedOf(proof.check.tool ?? proof.check.mind) : null;
      const said = !!no && Date.parse(no.at) > ps.lastAt;
      if (ps.lastAt && now - ps.lastAt < every - 30_000 && !ps.incident && !unread && !said) { out.push({ chart: id, ...where, proof: proof.id, status: "not-due" }); continue; }
      // An agent that is the machine's main agent (RFC 0032, the release's `main`) is read as `main`.
      const k = instanceCheck(at, SP.onMainCheck(ic.release.main, proof.check, ic.release.values));
      const asked = Date.now();
      const res = check ? await check(k) : await runCheck(k, { ...env, chart: id, ...where });
      timed(`${id} ${proof.id}`, Date.now() - asked);
      ps.lastAt = now;
      // Unverifiable (alta-chart §13): no failure counted, no incident opened or closed, no repair run. The series' first
      // unverifiable reading is kept (`unreadableSince`); the document shows `Unreadable` after 24 h of it.
      if (res.status === "unverifiable") { st.proofs[key] = { ...ps, unreadableSince: Number.isFinite(ps.unreadableSince) ? ps.unreadableSince : now }; out.push({ chart: id, ...where, proof: proof.id, status: res.status }); continue; }
      const passed = res.status === "pass";
      const mine = x => x.chart === id && (x.space ?? undefined) === (where.space ?? undefined);
      const again = Math.max(0, ...agains.filter(l => mine(l) && (proof.repair ?? []).includes(l.repair)).map(l => Date.parse(l.at)));
      if (again) st.incidents = st.incidents.filter(i => !(mine(i) && i.proof === proof.id && i.at <= again));
      const before = ps.incident && again > (ps.incident.again ?? ps.incident.openedAt) ? afresh(ps.incident, again) : ps.incident;
      // `outdated` (core/steps/checks.ts): what is there works and waits for the version Alta ships. The repair brings it;
      // no incident is counted, so new versions never stop the proof's automatic repair.
      const inc = R.nextIncident(before, id, proof.id, passed, now, res.reason === "outdated");
      const policy = R.proofPolicy(ic.chart, proof.id, machinePolicy);
      const tags = { ...about(ic.raw ?? ic.chart, proof, policy, ic.release), ...where };
      if (!inc) {
        if (before?.lastRun) ledger({ marker: "OK", chart: id, proof: proof.id, repair: before.lastRun.repair, kind: before.lastRun.kind, result: "fixed", ...(before.outdated ? { reason: "outdated" } : {}), ms: now - before.openedAt, class: R.repairClass(before.lastRun.kind), ...tags }, now);
        st.proofs[key] = { failures: 0, incident: null, lastAt: now };
        // The runtime works: a copy of its data, when one is due, is what a version that does not is left with.
        if (caps.repair && !pausedNow && (proof.repair ?? []).some(r => rollbacks(ic.chart).includes(r))) {
          try { const k = await keep(id); if (k?.ok === false) console.error(`guard: the runtime's data was not copied: ${k.error}`); } catch (e) { console.error(`guard: the runtime's data was not copied: ${e.message}`); }
        }
        out.push({ chart: id, ...where, proof: proof.id, status: res.status });
        continue;
      }
      if (!inc.outdated && inc.failures === (proof.grace ?? R.REPAIR_RULES.grace) && !inc.counted) { st.incidents.push({ at: now, chart: id, proof: proof.id, ...where }); inc.counted = true; }
      const idle = [];
      if (inc.failures > 1) for (const r of ic.chart.repairs ?? []) if (MAY_BE_IDLE.includes(r.kind) && (proof.repair ?? []).includes(r.id) && !(await works(r))) idle.push(r.id);
      const decision = R.decideRepair(inc, ic.chart, R.grantsOfScope(grants, spaceOfScope(at), ic.release.project), { runs: again ? runs.filter(r => !(mine(r) && (proof.repair ?? []).includes(r.repair) && r.at <= again)) : runs, incidents: st.incidents }, { capOn: !!caps.repair, paused: pausedNow, busy: busy(now), digests, policy: machinePolicy, idle, ...where }, now);
      /** @type {Record<string, any>} */
      const row = { chart: id, ...where, proof: proof.id, status: res.status, decision: decision.do };
      // A stop sets the object's reason until the incident closes; a run or another request clears it, a wait keeps it.
      const stop = R.stopReason(decision);
      if (stop) inc.stop = stop;
      else if (decision.do !== "wait") delete inc.stop;
      if (decision.do === "run") {
        // A repair runs: the guard no longer asks (the todo of a request closes; a later request is journaled again).
        delete inc.asked;
        const t0 = Date.now();
        const r = await run(where.space ? repairInSpace(decision.repair, where.space) : decision.repair);
        sayWhy(id, decision.repair.id, r);
        const a = inc.attempts[decision.repair.id] ?? { count: 0, last: 0 };
        inc.attempts[decision.repair.id] = { count: a.count + 1, last: now };
        inc.lastRun = { repair: decision.repair.id, kind: decision.repair.kind, at: now };
        runs.push({ at: now, chart: id, repair: decision.repair.id, kind: decision.repair.kind, ...where });
        ledger({ marker: r.ok ? "DONE" : "FAIL", chart: id, repair: decision.repair.id, kind: decision.repair.kind, proof: proof.id, attempt: decision.attempt, result: r.ok ? "ran" : "failed", ...(inc.outdated ? { reason: "outdated" } : {}), ms: Date.now() - t0, ...(decision.grant ? { grant: decision.grant.id } : {}), class: decision.class, ...tags }, now);
        row.result = r.ok ? "ran" : "failed";
      } else if (decision.do === "ask" && inc.asked !== decision.reason) {
        inc.asked = decision.reason;
        ledger({ marker: "ASK", chart: id, proof: proof.id, repairs: decision.repairs, result: "asked", reason: decision.reason, ...(inc.outdated ? { outdated: true } : {}), ...(decision.needs ? { class: decision.needs } : {}), ...tags }, now);
        if (decision.pause && !pausedNow) { setPaused(true); pausedNow = true; ledger({ marker: "WARN", chart: id, proof: proof.id, result: "paused", reason: "circuit-breaker", ...tags }, now); }
      } else if (decision.do === "give-up" && !inc.gaveUp) {
        inc.gaveUp = true;
        ledger({ marker: "FAIL", chart: id, proof: proof.id, result: "gave-up", reason: decision.reason, ...tags }, now);
      }
      st.proofs[key] = { failures: inc.failures, incident: inc, lastAt: now };
      out.push(row);
    }
  }
  // The sync repair (RFC 0004 lot 4e): what the last document showed missing, put back once when it is `safe`.
  try { await reapplyMissing(st, { caps, now, run, paused: pausedNow, policy: machinePolicy, runs, about: tags => ({ ...(target ? { target } : {}), ...tags }) }); } catch (e) { console.error(`guard: the sync repair failed: ${e.message}`); }
  // The parts' `check`, read only (RFC 0004 §2): a drift is a difference, shown by the document.
  const readPart = check ? c => check(c) : partCheck(env);
  try { await readParts(st, now, async (c, chart, scope) => { const asked = Date.now(); try { return await readPart(c, chart, scope); } finally { timed(`${chart} ${c.type} (part)`, Date.now() - asked); } }); } catch (e) { console.error(`guard: the parts were not read: ${e.message}`); }
  // The document is what the round saw; a document that cannot be built or checked is not written, the round stands.
  // Its objects' states become the guard's `objects`: the next round keeps `since` while nothing changed.
  try {
    const wrote = Date.now();
    const w = await outsideRound(() => writeSystem({ guard: st, round: out, now, repair: machinePolicy, journal: ledgerLines(2000), ...(observe ? { observe } : {}) }));
    timed("the machine's document", Date.now() - wrote);
    // A write overtaken by another one (the refresh after a step) still says what this round saw: without it, what is
    // missing would wait for one more round.
    if (w.written || (w.stale && !w.renamed)) st.objects = objectStates(w.doc);
    else if (!w.stale) console.error(`guard: the system document was not written: ${(w.problems ?? []).slice(0, 3).join("; ")}`);
  } catch (e) { console.error(`guard: the system document was not written: ${e.message}`); }
  writePrivate(statePath(), st);
  // Telling (RFC 0004 §5h, server/charts/tell.mjs): the round's lines to the owner; a failure never stops the round.
  try { await (await import("./tell.mjs")).tellRound({ now, guard: st, send: send !== undefined ? send : (await import("../alerts/alerts.mjs")).alertSender("guard") }); } catch (e) { console.error(`guard: the round was not told: ${e.message}`); }
  return out;
}
