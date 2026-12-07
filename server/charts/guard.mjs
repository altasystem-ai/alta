// The guard loop (docs/standards/alta-chart-0.1.md §13, "Who does what"; RFC 0004 §5): reads the `alive` proofs of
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
// Each part whose install is done is read by its `check` (its `proof` list, read only, on the alive proofs' default
// period): every check passes, `ok`; one fails, `drift` (the document's `PartDrift`); else `unknown`. Never repaired
// here: what a drift needs is a todo of the document.
// A proof read `unverifiable` at every reading for 24 h is shown `unknown` with `Unreadable` and since when; it is
// not a failure: no incident, no repair, no journal line, nothing sent.
// A stop (the attempts used up, flapping, the circuit breaker or the pause) sets the proof's object to `degraded` with
// `RepairGaveUp`, `RepairFlapping` or `RepairsPaused` (RFC 0004 §5e) until the incident closes or repair resumes.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { randomBytes } from "node:crypto";
import { HOME, MAP } from "../lib/paths.mjs";
import { installedChart, release } from "../lib/charts.mjs";
import { installed } from "../lib/releases.mjs";
import { core } from "../lib/core.mjs";
import { runCheck } from "../checks/index.mjs";
import { executorInfo } from "../runs/registry.mjs";
import { readGrants, readPolicy, repairDigest, setPaused } from "./grants.mjs";
import { installedReleases, objectStates, writeSystem } from "../system/document.mjs";
import { readTarget } from "../lib/target.mjs";

const R = await core("charts/repairs.ts");
const C = await core("charts/chart.ts");
const S = await core("system/document.ts");
const V = await core("charts/values.ts");
const B = await core("charts/bindings.ts");

const EXEC = join(dirname(new URL(import.meta.url).pathname), "..", "exec");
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

/** The ledger's repair lines, newest last (the last `max`). */
export function ledgerLines(max = 200) {
  let text = "";
  try { text = readFileSync(ledgerPath(), "utf8"); } catch { return []; }
  return text.split("\n").filter(Boolean).slice(-2000).map(l => { try { return JSON.parse(l); } catch { return null; } })
    .filter(l => l && l.verb === "repair").slice(-max);
}

/** Why the machine is busy, or null: an apply holds the engine's lock, or a job (a download, an install) runs. */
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
      if (j?.state === "running" && now - Date.parse(j.startedAt) < 2 * 3600 * 1000) return "job";
    }
  } catch {}
  return null;
}

/** Runs one repair through its executor (constant argv inside it); { ok, error? }. Tests pass their own. */
async function runRepair(repair) {
  const kind = R.repairKind(repair.kind);
  const info = executorInfo(kind?.executor);
  if (!info || !existsSync(join(EXEC, info.file))) return { ok: false, error: `${repair.kind} is not in this version` };
  const ex = (await import(pathToFileURL(join(EXEC, info.file)).href)).default;
  const args = repair.args ?? {};
  const problems = ex.validate?.(args) ?? ["no validate"];
  if (problems.length) return { ok: false, error: problems[0] };
  const ac = new AbortController();
  try {
    const r = await ex.run(args, { signal: ac.signal, log() {}, progress() {}, keep() {}, state: undefined, env: { actor: "guard" } });
    return r?.ok ? { ok: true } : { ok: false, error: String(r?.error ?? "failed").slice(0, 200) };
  } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 200) }; }
}

/** A part's install is under way (its step's condition is not Ready, alta-chart §14): its check is not read yet. */
const UNDER_WAY = ["Planned", "Running", "Repairing", "NeedsInput", "Blocked", "Failed", "Unknown", "Unsupported"];

/**
 * Reads the parts' `check` of every installed chart (RFC 0004 §2, "proof"): each part that holds, has a `proof` list
 * and whose install is done, on the default period. Writes `st.parts`; a part no longer there is forgotten.
 */
async function readParts(st, now, read) {
  const kept = {};
  for (const { record, chart, chosen } of installedReleases()) {
    if (!chart) continue;
    for (const p of B.withMainPart(chart)) {
      if (!V.holds(p.when, chosen) || !Array.isArray(p.proof) || !p.proof.length) continue;
      if (UNDER_WAY.includes(record.conditions?.[`part-${p.id}`]?.state)) continue;
      const key = `${record.chart}/${p.id}`;
      const old = st.parts?.[key];
      if (old?.lastAt && now - old.lastAt < DEFAULT_EVERY_S * 1000 - 30_000) { kept[key] = old; continue; }
      const checks = [];
      for (const c of p.proof) {
        let r;
        try { r = await read(c, record.chart); } catch { r = { status: "unverifiable" }; }
        checks.push(r?.status === "pass" ? "pass" : r?.status === "fail" ? "fail" : "unverifiable");
      }
      kept[key] = { status: checks.includes("fail") ? "drift" : checks.every(x => x === "pass") ? "ok" : "unknown", lastAt: now, checks };
    }
  }
  st.parts = kept;
}

/**
 * One round. `opts`: { caps, now?, run?(repair) → {ok}, check?(check) → {status}, send?(text) → {ok, where?} (tell.mjs),
 * observe?(runtime) }. Returns what it did, per proof: [{ chart, proof, status, decision? , result? }].
 */
export async function guardOnce({ caps = {}, now = Date.now(), run = runRepair, check, send, observe } = {}) {
  const st = readJson(statePath()) ?? { proofs: {}, incidents: [], objects: {} };
  st.proofs ??= {}; st.incidents ??= []; st.objects ??= {};
  const day = now - R.REPAIR_RULES.dayMs;
  st.incidents = st.incidents.filter(i => i.at > day);
  const grants = readGrants();
  const { policy: machinePolicy, problem: policyProblem } = readPolicy();
  const { target } = readTarget(HOME);
  // A policy that cannot be read is `ask`; the owner is told once in the journal, again only when the problem changes.
  if (policyProblem && policyProblem !== st.policyProblem)
    ledger({ marker: "WARN", result: "asked", reason: "policy", problem: policyProblem, policy: machinePolicy, ...(target ? { target } : {}) }, now);
  if (policyProblem) st.policyProblem = policyProblem; else delete st.policyProblem;
  // The fields every journal line of a proof carries (RFC 0004 §5g): its object, the policy that applied, the machine.
  const about = (chart, proof, policy) => ({
    ...(target ? { object: S.objectId(target, chart.id, "proof", S.proofLocalId("alive", proof.id)), target } : {}), policy,
  });
  const runs = ledgerLines(500).filter(l => l.result === "ran" || l.result === "failed").map(l => ({ at: Date.parse(l.at), chart: l.chart, repair: l.repair, kind: l.kind }));
  const env = { home: HOME, map: readJson(MAP), bridges: null, skills: async () => null };
  const out = [];
  let pausedNow = !!grants.paused;
  for (const id of Object.keys(installed())) {
    const ic = installedChart(id);
    if (!ic || release(id)?.removing) continue;
    const digests = Object.fromEntries((ic.chart.repairs ?? []).map(r => [r.id, repairDigest(ic.chart, r.id)]));
    for (const proof of ic.chart.proofs?.alive ?? []) {
      const key = `${id}/${proof.id}`;
      const ps = st.proofs[key] ?? { failures: 0, incident: null, lastAt: 0 };
      const every = (C.durationS(proof.every) ?? DEFAULT_EVERY_S) * 1000;
      if (ps.lastAt && now - ps.lastAt < every - 30_000 && !ps.incident) { out.push({ chart: id, proof: proof.id, status: "not-due" }); continue; }
      const res = check ? await check(proof.check) : await runCheck(proof.check, { ...env, chart: id });
      ps.lastAt = now;
      // A reading that is neither pass nor fail is not a failure (alta-chart §13, "A proof that cannot be read"): it
      // neither opens nor counts in an incident and decides no repair. The series' first such reading is kept
      // (`unreadableSince`); the document shows `Unreadable` after 24 h of it. Nothing is journaled or sent.
      if (res?.status !== "pass" && res?.status !== "fail") {
        st.proofs[key] = { ...ps, unreadableSince: Number.isFinite(ps.unreadableSince) ? ps.unreadableSince : now };
        out.push({ chart: id, proof: proof.id, status: "unverifiable" });
        continue;
      }
      const passed = res.status === "pass";
      const before = ps.incident;
      const inc = R.nextIncident(before, id, proof.id, passed, now);
      const policy = R.proofPolicy(ic.chart, proof.id, machinePolicy);
      const tags = about(ic.chart, proof, policy);
      if (!inc) {
        if (before?.lastRun) ledger({ marker: "OK", chart: id, proof: proof.id, repair: before.lastRun.repair, kind: before.lastRun.kind, result: "fixed", ms: now - before.openedAt, class: R.repairClass(before.lastRun.kind), ...tags }, now);
        st.proofs[key] = { failures: 0, incident: null, lastAt: now };
        out.push({ chart: id, proof: proof.id, status: res.status });
        continue;
      }
      if (inc.failures === (proof.grace ?? R.REPAIR_RULES.grace) && !inc.counted) { st.incidents.push({ at: now, chart: id, proof: proof.id }); inc.counted = true; }
      const decision = R.decideRepair(inc, ic.chart, grants, { runs, incidents: st.incidents }, { capOn: !!caps.repair, paused: pausedNow, busy: busy(now), digests, policy: machinePolicy }, now);
      const row = { chart: id, proof: proof.id, status: res.status, decision: decision.do };
      // A stop sets the object's reason until the incident closes; a run or another request clears it, a wait keeps it.
      const stop = R.stopReason(decision);
      if (stop) inc.stop = stop;
      else if (decision.do !== "wait") delete inc.stop;
      if (decision.do === "run") {
        // A repair runs: the guard no longer asks (the todo of a request closes; a later request is journaled again).
        delete inc.asked;
        const t0 = Date.now();
        const r = await run(decision.repair);
        const a = inc.attempts[decision.repair.id] ?? { count: 0, last: 0 };
        inc.attempts[decision.repair.id] = { count: a.count + 1, last: now };
        inc.lastRun = { repair: decision.repair.id, kind: decision.repair.kind, at: now };
        runs.push({ at: now, chart: id, repair: decision.repair.id, kind: decision.repair.kind });
        ledger({ marker: r.ok ? "DONE" : "FAIL", chart: id, repair: decision.repair.id, kind: decision.repair.kind, proof: proof.id, attempt: decision.attempt, result: r.ok ? "ran" : "failed", ms: Date.now() - t0, ...(decision.grant ? { grant: decision.grant.id } : {}), class: decision.class, ...tags }, now);
        row.result = r.ok ? "ran" : "failed";
      } else if (decision.do === "ask" && inc.asked !== decision.reason) {
        inc.asked = decision.reason;
        ledger({ marker: "ASK", chart: id, proof: proof.id, repairs: decision.repairs, result: "asked", reason: decision.reason, ...(decision.needs ? { class: decision.needs } : {}), ...tags }, now);
        if (decision.pause && !pausedNow) { setPaused(true); pausedNow = true; ledger({ marker: "WARN", chart: id, proof: proof.id, result: "paused", reason: "circuit-breaker", ...tags }, now); }
      } else if (decision.do === "give-up" && !inc.gaveUp) {
        inc.gaveUp = true;
        ledger({ marker: "FAIL", chart: id, proof: proof.id, result: "gave-up", reason: decision.reason, ...tags }, now);
      }
      st.proofs[key] = { failures: inc.failures, incident: inc, lastAt: now };
      out.push(row);
    }
  }
  // The parts' `check`, read only (RFC 0004 §2): a drift is a difference, shown by the document.
  try { await readParts(st, now, (c, chart) => (check ? check(c) : runCheck(c, { ...env, chart }))); } catch {}
  // The document is what the round saw; a document that cannot be built or checked is not written, the round stands.
  // Its objects' states become the guard's `objects`: the next round keeps `since` while nothing changed.
  try {
    const w = await writeSystem({ guard: st, round: out, now, repair: machinePolicy, journal: ledgerLines(2000), ...(observe ? { observe } : {}) });
    if (w.written) st.objects = objectStates(w.doc);
  } catch {}
  writePrivate(statePath(), st);
  // Telling (RFC 0004 §5h, server/charts/tell.mjs): the round's lines to the owner; a failure never stops the round.
  try { await (await import("./tell.mjs")).tellRound({ now, guard: st, ...(send !== undefined ? { send } : {}) }); } catch {}
  return out;
}
