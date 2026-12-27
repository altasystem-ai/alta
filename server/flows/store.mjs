// Where flows and runs are kept on the machine (docs/standards/alta-flow-0.1.md §7). One folder per run, which its
// agents may write in, and one beside it that they are never given, for what the engine goes by:
//   <state>/ledger/<run id>/run.json    the Run (alta.run/0.1), written whole, atomically
//   <state>/ledger/<run id>/flow.json   the flow of the run, as the run took it
//   <state>/ledger/<run id>/flow.sha256.json  the sha256 of every file of the run's copy of the flow: checked before each step
//   <state>/ledger/<run id>/answers/, outcomes/, engine.json  what an engine that runs elsewhere takes, gave and said
//   <state>/ledger/<run id>/holder.json  the process that moves the run on the local engine, while it does
//   <state>/runs/<run id>/run.json      a copy of the Run, for the scripts that read the runs before theirs: no engine reads it
//   <state>/runs/<run id>/flow/         a copy of the flow's folder as it was at start (a run never changes flow midway)
//   <state>/runs/<run id>/flow/.chart/  its chart's chart.json and agents/, when the flow sits in its chart (§7)
//   <state>/runs/<run id>/inputs/<name>/ the files given at start, copied
//   <state>/runs/<run id>/work/<name>[@item]/ what the steps write
//   <state>/flows/<flow id>/            the flows the owner added (alta-flow add): a copy of each flow's folder
//   <state>/spaces/<space>/<flow id>/   a flow an instance of a space other than default added (RFC 0020 §7); its key
//                                       is `<space>--<flow id>`, the runtime name of RFC 0020 §5
//   <state>/uploads/<random>/<name>     files a page sent to the server, given then as inputs or answers
//   <state>/approvals.json              the scripts the owner agreed to run, by flow and sha256
// <state> is ALTA_FLOWS_HOME, else ~/.local/state/alta/flows (ALTA_USER_HOME replaces the home folder in tests).

import { createHash, randomBytes } from "node:crypto";
import { constants, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, parse, relative, resolve, sep } from "node:path";
import { tellRun } from "../events/runs.mjs";
import { readChart } from "../lib/chart-file.mjs";
import { core } from "../lib/core.mjs";

const R = await core("flows/run.ts");

export const flowsHome = () => process.env.ALTA_FLOWS_HOME ?? join(process.env.ALTA_USER_HOME ?? homedir(), ".local/state/alta/flows");
export const runDir = id => join(flowsHome(), "runs", id);
/** What the engine goes by for a run (its state, the answers, the digests): never under `runDir`, where agents write. */
export const ledgerDir = id => join(flowsHome(), "ledger", id);
export const libraryHome = () => join(flowsHome(), "flows");
export const uploadsHome = () => join(flowsHome(), "uploads");
const FLOW_ID = /^[a-z][a-z0-9-]{1,40}$/;
/** Ids a flow of the library cannot take: they are words of the API's paths (/api/flows/runs, /api/flows/uploads). */
export const RESERVED_FLOW_IDS = ["runs", "uploads", "spaces"];
// The flows of the spaces (RFC 0020 §7): one folder per space other than default, beside the machine's library.
export const spacesFlowsHome = () => join(flowsHome(), "spaces");
const SPACE_ID = /^[a-z][a-z0-9-]{1,31}$/;
export const isSpace = s => typeof s === "string" && SPACE_ID.test(s) && !s.includes("--") && !s.endsWith("-");
/** The key of a flow in the library: its id in the machine scope and in `default`, `<space>--<id>` in another space. */
export const flowKey = (id, space) => (isSpace(space) && space !== "default" ? `${space}--${id}` : id);
/** The space and id a key names: `{ space, id }` for a flow of a space other than default, else `{ id }`. */
export function keyOf(key) {
  const k = String(key ?? "");
  const i = k.indexOf("--");
  if (i > 0 && isSpace(k.slice(0, i)) && FLOW_ID.test(k.slice(i + 2))) return { space: k.slice(0, i), id: k.slice(i + 2) };
  return { id: k };
}
/** The folder a key names, existing or not, or null. */
function keyDir(key) {
  const { space, id } = keyOf(key);
  if (space) return join(spacesFlowsHome(), space, id);
  return FLOW_ID.test(id) ? join(libraryHome(), id) : null;
}
/** The space of a folder of the library (`<state>/spaces/<space>/<id>`), else undefined. */
export function folderSpace(dir) {
  const rel = relative(resolve(spacesFlowsHome()), resolve(String(dir ?? "")));
  const [space, id, ...rest] = rel.split(sep);
  return !rel.startsWith("..") && !rest.length && isSpace(space) && FLOW_ID.test(id ?? "") ? space : undefined;
}

function writeJson(path, value) {
  const tmp = `${path}.${process.pid}.${randomBytes(3).toString("hex")}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, path);
}
const readJson = (path, fallback) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; } };

/** A new run id: the date and six random letters (`20261209-k3x9qa`). */
export function newRunId(now = new Date()) {
  const d = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `${d}-${randomBytes(4).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").padEnd(6, "x").slice(0, 6)}`;
}

/** Every file of a folder, relative, with `/` (no symlink followed; dot files and folders left out unless `dot`). */
export function listFiles(dir, { dot = false } = {}) {
  const out = [];
  const walk = d => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith(".") && !dot) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p); else if (e.isFile()) out.push(relative(dir, p).split(sep).join("/"));
    }
  };
  walk(dir);
  return out.sort();
}

/** Reads a flow's folder: its `flow.json` and the list of its files. */
export function readFlowFolder(dir) {
  const path = join(dir, "flow.json");
  if (!existsSync(path)) throw new Error(`${dir}: no flow.json`);
  return { dir: resolve(dir), flow: JSON.parse(readFileSync(path, "utf8")), files: listFiles(dir) };
}

const sha256 = path => createHash("sha256").update(readFileSync(path)).digest("hex");
/**
 * What the owner approves before a flow's scripts run: the sha256 of every file of its folder (a script may import a
 * file next to it, so the whole folder is what runs). A flow that starts by itself on an event (`on`) is approved the
 * same way, scripts or not: nothing starts work on the machine without the owner's yes. A flow with no script step
 * and no `on` needs no approval: nothing.
 */
export function scriptDigests(dir, flow) {
  if (!(flow.steps ?? []).some(s => s.by === "script") && !flow.on?.length) return {};
  return Object.fromEntries(listFiles(dir).map(f => [f, sha256(join(dir, f))]));
}

export const approvalsPath = () => join(flowsHome(), "approvals.json");
const approvalKey = flow => `${flow.id}@${flow.version}`;
// approvals.json: { "<id>@<version>": { "<folder, absolute>": { scripts: { <file>: <sha256> }, at } } }. An approval
// is of a folder as it is: approving a corrected copy elsewhere (the developer's folder) never takes it from the copy
// the machine serves (`alta-flow add`), and the other way round.
const approvalOf = (flow, dir) => readJson(approvalsPath(), {})[approvalKey(flow)]?.[resolve(dir)];
/** The owner agrees to run the scripts of this flow's folder, as they are now. */
export function approve(dir) {
  const { flow } = readFlowFolder(dir);
  return keepApproval(flow, dir, scriptDigests(dir, flow));
}
function keepApproval(flow, dir, scripts) {
  mkdirSync(flowsHome(), { recursive: true, mode: 0o700 });
  const all = readJson(approvalsPath(), {});
  const key = approvalKey(flow);
  all[key] = { ...(all[key] ?? {}), [resolve(dir)]: { scripts, at: new Date().toISOString() } };
  writeJson(approvalsPath(), all);
  return all[key][resolve(dir)];
}
/**
 * The owner's last approval of this flow in this folder, whatever its version: { version, scripts, at } or null. What
 * changed since is what a new version asks the owner to look at.
 */
export function lastApproval(flow, dir) {
  let last = null;
  for (const [key, byDir] of Object.entries(readJson(approvalsPath(), {}))) {
    const at = key.lastIndexOf("@");
    const a = byDir?.[resolve(dir)];
    if (key.slice(0, at) === flow.id && a && (!last || String(a.at) > String(last.at))) last = { version: key.slice(at + 1), ...a };
  }
  return last;
}
/** Files of the folder that differ from the owner's last approval of this flow, whatever its version. */
export function changedSince(dir, flow, last = lastApproval(flow, dir)) {
  const ok = last?.scripts ?? {};
  const now = scriptDigests(dir, flow);
  return [...Object.entries(now).filter(([p, h]) => ok[p] !== h).map(([p]) => p), ...Object.keys(ok).filter(p => !(p in now)).map(p => `${p} (removed)`)];
}
/** Whether the owner ever approved this version of the flow, in this folder (or, without a folder, anywhere). */
export const everApproved = (flow, dir) => dir ? !!approvalOf(flow, dir) : !!readJson(approvalsPath(), {})[approvalKey(flow)];
/** Files of the flow's folder that the owner has not approved as they are now (empty: approved, or no script to run). */
export function unapproved(dir, flow) {
  const ok = approvalOf(flow, dir)?.scripts ?? {};
  const now = scriptDigests(dir, flow);
  return [...Object.entries(now).filter(([p, h]) => ok[p] !== h).map(([p]) => p), ...Object.keys(now).length ? Object.keys(ok).filter(p => !(p in now)).map(p => `${p} (removed)`) : []];
}

// The agents of the flow's chart go with each copy of the flow (alta-flow §7): an engine that reaches the agents itself
// (the `claude` doer) reads who each agent is and its model there. They come from the chart the flow sits in
// (<chart>/flows/<id>/, its chart.json naming the flow's `chart`), or from the copy a flow of the machine already holds.
export const CHART_COPY = ".chart";
export function chartFolder(flowFolder, flow) {
  const kept = join(flowFolder, CHART_COPY);
  if (existsSync(join(kept, "chart.json"))) return kept;
  const up = resolve(flowFolder, "..", "..");
  const c = readChart(up);
  return flow.chart && c?.id === flow.chart ? up : null;
}
function copyChart(flowFolder, flow, to) {
  const from = chartFolder(flowFolder, flow);
  if (!from || resolve(from) === resolve(to, CHART_COPY)) return;
  mkdirSync(join(to, CHART_COPY), { recursive: true });
  // The files the chart names, and its plugins' own words: enough to read who its agents are.
  const c = readChart(from), texts = [...(c.agents ?? []).flatMap(a => (a.files ?? []).flatMap(f => f.from ?? [])), ...(c.automations ?? []).map(a => a.message).filter(m => typeof m === "string"), ...Object.keys(c.plugins ?? {}).map(p => `plugins/${p}/plugin.json`)];
  for (const p of ["chart.json", ...new Set(texts)]) {
    const src = join(from, p), dst = join(to, CHART_COPY, p);
    if (!existsSync(src) || lstatSync(src).isSymbolicLink()) continue;
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(src, dst);
  }
}
/** The ids of the agents of the flow's chart, when the chart is next to the flow or in its copy (null: not known). */
export function chartAgentIds(flowFolder, flow) {
  const from = chartFolder(resolve(flowFolder), flow);
  const c = from && readChart(from);
  return Array.isArray(c?.agents) ? c.agents.map(a => a?.id).filter(Boolean) : null;
}
/** The chart a copy of a flow carries (`.chart/chart.json`), or null. */
export const chartCopy = flowDir => readChart(join(flowDir, CHART_COPY));

/**
 * Creates a run's folder: the flow copied, the given files copied under inputs/; returns the inputs with their new paths.
 * Every file is checked before anything is written, and a copy that fails leaves no folder behind. A file is cloned where
 * the disk can (APFS, Btrfs, XFS: a video of several GB takes no time and no space until one side changes), else copied.
 */
export function prepareRun(id, flowFolder, flow, inputs) {
  const dir = runDir(id);
  if (existsSync(dir)) throw new Error(`run ${id} exists`);
  for (const [name, v] of Object.entries(inputs)) {
    const kind = flow.inputs?.[name]?.kind;
    if (kind !== "file" && kind !== "files") continue;
    for (const p of Array.isArray(v) ? v : [v]) { const src = resolve(p); if (!existsSync(src) || !statSync(src).isFile()) throw new Error(`${name}: no file ${p}`); }
  }
  try { return fillRun(id, dir, flowFolder, flow, inputs); } catch (e) { for (const d of [dir, ledgerDir(id)]) rmSync(d, { recursive: true, force: true }); throw e; }
}
/** Removes what was prepared for a run that never started: its folder with no run in it. A run that started is kept. */
export function dropUnstarted(id) {
  if (existsSync(join(ledgerDir(id), "run.json"))) return;
  for (const d of [runDir(id), ledgerDir(id)]) rmSync(d, { recursive: true, force: true });
}
/**
 * Copies files into a folder, each under its own name; two files given together with one name (photos of two phones)
 * are both kept, the second as `name-2.ext`. A disk may not tell upper case from lower case, so neither does this.
 * Returns where each one went.
 */
export function copyAll(files, into) {
  const taken = new Set(files.map(f => basename(f).toLowerCase())), used = new Set();
  return files.map(p => {
    const src = resolve(p);
    let name = basename(src);
    if (used.has(name.toLowerCase())) {
      const { name: stem, ext } = parse(name);
      let n = 2;
      do name = `${stem}-${n++}${ext}`; while (taken.has(name.toLowerCase()) || used.has(name.toLowerCase()));
    }
    used.add(name.toLowerCase());
    const to = join(into, name);
    copyFileSync(src, to, constants.COPYFILE_FICLONE);
    return to;
  });
}
function fillRun(id, dir, flowFolder, flow, inputs) {
  mkdirSync(join(dir, "work"), { recursive: true, mode: 0o700 });
  copyFlow(id, flowFolder, flow);
  const out = {};
  for (const [name, v] of Object.entries(inputs)) {
    const kind = flow.inputs?.[name]?.kind;
    if (kind !== "file" && kind !== "files") { out[name] = v; continue; }
    const into = join(dir, "inputs", name);
    mkdirSync(into, { recursive: true });
    const copied = copyAll(Array.isArray(v) ? v : [v], into);
    out[name] = Array.isArray(v) ? copied : copied[0];
  }
  return out;
}

/** The flow's folder copied into the run's, its chart with it (no symbolic link: the approval never lists one, so it never runs); the flow and the sha256 of each file of the copy kept in the ledger. */
function copyFlow(id, flowFolder, flow) {
  const dir = runDir(id);
  cpSync(flowFolder, join(dir, "flow"), { recursive: true, filter: src => src === flowFolder || (!basename(src).startsWith(".") && !lstatSync(src).isSymbolicLink()) });
  copyChart(flowFolder, flow, join(dir, "flow"));
  mkdirSync(ledgerDir(id), { recursive: true, mode: 0o700 });
  writeJson(join(ledgerDir(id), "flow.json"), flow);
  writeJson(join(ledgerDir(id), "flow.sha256.json"), copyDigests(dir));
}
const copyDigests = dir => Object.fromEntries(listFiles(join(dir, "flow"), { dot: true }).map(f => [f, sha256(join(dir, "flow", f))]));

/**
 * The files of a run's copy of its flow that changed since the run took it (empty: none). The copy is what runs: a
 * script, a brief or an agent's file changed there (by hand, or by an agent that writes in the run's folder) would run
 * what the owner never approved, so a step of such a run fails before it starts (alta-flow §7).
 */
export function changedInRun(id) {
  const kept = readJson(join(ledgerDir(id), "flow.sha256.json"), null);
  if (!kept) return ["flow.sha256.json"];
  const now = copyDigests(runDir(id));
  return [...new Set([...Object.keys(kept), ...Object.keys(now)])].filter(f => kept[f] !== now[f]).sort();
}

/**
 * A run with a failed step (core/flows/run.ts `retryProblem`) takes the flow of `flowFolder` in place of its copy (`alta-flow retry <run> --flow <folder>`): a script
 * corrected and approved again runs on the next try. The same flow (same id) with the same steps (same ids, same
 * `each`), approved as it is now; what was done stays done.
 */
export function replaceRunFlow(id, flowFolder) {
  const run = loadRun(id);
  if (!run) throw new Error(`no run ${id}`);
  // a run with a failed step, or one that waits for people: its next steps (a round sent back too) take the new copy
  const why = run.state === "asking" ? null : R.retryProblem(run);
  if (why) throw new Error(why);
  const { flow } = readFlowFolder(flowFolder);
  const { flow: was } = runFlow(id);
  if (flow.id !== was.id) throw new Error(`${flowFolder} holds the flow ${flow.id}, the run is of ${was.id}`);
  const shape = f => f.steps.map(s => `${s.id}/${s.each ?? ""}`).sort().join(",");
  if (shape(flow) !== shape(was)) throw new Error("the steps differ from the run's (ids or each): start a new run");
  const missing = unapproved(flowFolder, flow);
  if (missing.length) throw new Error(`${missing.join(", ")}: not approved as it is now (npx alta-flow approve ${flowFolder})`);
  rmSync(join(runDir(id), "flow"), { recursive: true, force: true });
  copyFlow(id, flowFolder, flow);
  return saveRun({ ...run, flow: { id: flow.id, version: flow.version } });
}

// A run on Inngest that waits for people is taken up again by its function, which holds the run: the command line
// leaves this mark, then tells the function (the event of an answer, key `_retry`: never a step's key).
const retryMark = id => join(ledgerDir(id), "answers", "_retry.json");
export function writeRetry(id) {
  mkdirSync(join(ledgerDir(id), "answers"), { recursive: true, mode: 0o700 });
  writeJson(retryMark(id), { at: new Date().toISOString() });
}
export function takeRetry(id) {
  const p = retryMark(id);
  if (!existsSync(p)) return false;
  renameSync(p, `${p}.${Date.now()}.taken`);
  return true;
}

/** Keeps the run as it is now, and says what moved since it was last kept (the run's events, server/events/runs.mjs). */
// What this process does when a run is saved, besides its events (the server's queue of decisions: onRunSaved).
const savedHooks = [];
/** Calls `f(run)` after each run this process saves; `f` never stops the save. */
export const onRunSaved = f => { savedHooks.push(f); };
export const saveRun = run => {
  const before = loadRun(run.id);
  for (const dir of [ledgerDir(run.id), runDir(run.id)]) mkdirSync(dir, { recursive: true, mode: 0o700 });
  writeJson(join(ledgerDir(run.id), "run.json"), run);
  try { writeJson(join(runDir(run.id), "run.json"), run); } catch { /* a copy for scripts to read: the run is kept */ }
  tellRun(before, run, () => runFlow(run.id).flow);
  for (const f of savedHooks) { try { f(run); } catch { /* a run never waits on what watches it */ } }
  return run;
};
export const loadRun = id => readJson(join(ledgerDir(id), "run.json"), null);
export const listRuns = () => (existsSync(join(flowsHome(), "runs")) ? readdirSync(join(flowsHome(), "runs")).map(loadRun).filter(Boolean) : []);
/** The flow a run goes by (its `flow.json`, kept in the ledger). */
export const runFlowJson = id => JSON.parse(readFileSync(join(ledgerDir(id), "flow.json"), "utf8"));
/** The same with the folder of the run's copy and its files. */
export const runFlow = id => { const dir = resolve(runDir(id), "flow"); return { dir, flow: runFlowJson(id), files: listFiles(dir) }; };

// A person's answer waiting to be taken by an engine that runs elsewhere (the Inngest runner): the command line writes
// it here, then tells the engine; the engine reads it before it waits, so an answer given early is never lost.
const answerPath = (id, key) => join(ledgerDir(id), "answers", `${key}.json`);
export function writeAnswer(id, key, answer) {
  // The attempt it answers: an answer given twice is never taken for the version that comes after the first one.
  const attempt = loadRun(id)?.steps[key]?.attempt;
  mkdirSync(join(ledgerDir(id), "answers"), { recursive: true, mode: 0o700 });
  writeJson(answerPath(id, key), { key, attempt, answer, at: new Date().toISOString() });
}
/** The answers (and the retry mark) left for a run that its engine has not taken yet: [{ key, at }], oldest first. */
export function waitingAnswers(id) {
  const dir = join(ledgerDir(id), "answers");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(n => n.endsWith(".json"))
    .map(n => ({ key: n.slice(0, -5), at: Date.parse(readJson(join(dir, n), {})?.at) || 0 }))
    .sort((a, b) => a.at - b.at);
}
/** The instances of a run a person answered and its engine has not taken yet (it is stopped, or busy): they wait for nobody. */
export function heldAnswers(run) {
  if ((run.engine ?? "local") === "local") return [];   // the local engine takes an answer as it is given
  return waitingAnswers(run.id).map(a => a.key).filter(key => run.steps?.[key]?.state === "asking" && readJson(answerPath(run.id, key), null)?.attempt === run.steps[key].attempt);
}
/** Takes the answers waiting for these instances (each is read once: its file is renamed `.taken`; one given to an earlier attempt is dropped). */
export function takeAnswers(id, keys) {
  const out = [], run = loadRun(id);
  for (const key of keys) {
    const p = answerPath(id, key);
    if (!existsSync(p)) continue;
    const a = readJson(p, null);
    renameSync(p, `${p}.${Date.now()}.taken`);
    if (a && a.attempt === run?.steps[key]?.attempt) out.push(a);
  }
  return out;
}

// Which process moves a run on the local engine (alta-flow §8.1): `holder.json` in the run's ledger, its time renewed
// while the process lives. A holder whose process is gone, or that stopped renewing it (the number given to another
// program since), holds nothing.
const holderPath = id => join(ledgerDir(id), "holder.json");
const HOLD_MS = 10_000;
/** Is the run moved by another process that lives? */
export function heldElsewhere(id) {
  const pid = readJson(holderPath(id), null)?.pid;
  if (!Number.isInteger(pid) || pid === process.pid) return false;
  try { if (Date.now() - statSync(holderPath(id)).mtimeMs > 6 * HOLD_MS) return false; process.kill(pid, 0); return true; }
  catch (e) { return e?.code === "EPERM"; }
}
/** This process moves the run until it calls what this gives back; a run another process moves stays that one's. */
export function holdRun(id) {
  if (heldElsewhere(id)) return () => {};
  const mine = () => readJson(holderPath(id), null)?.pid === process.pid;
  writeJson(holderPath(id), { pid: process.pid });
  const timer = setInterval(() => { try { if (mine()) utimesSync(holderPath(id), new Date(), new Date()); } catch { /* the run's folder is gone */ } }, HOLD_MS);
  timer.unref();
  return () => { clearInterval(timer); try { if (mine()) rmSync(holderPath(id), { force: true }); } catch { /* the run's folder is gone */ } };
}

// The flows on the machine (alta-flow §7): `<state>/flows/<id>/`, a copy of each folder the owner added. A run still
// copies the flow it starts with; approval is still by sha256, so a changed copy asks again.

/**
 * Adds the flow of `folder` to the machine (replaces the one of the same key). Symbolic links and dot files are left
 * out. `space`: the space of the instance that adds it (RFC 0020 §7); a space other than default keeps it apart, under
 * the key `<space>--<id>`.
 * @param {string} folder
 * @param {{ space?: string }} [opts]
 */
export function addFlow(folder, { space } = {}) {
  const { flow, dir } = readFlowFolder(folder);
  if (typeof flow.id !== "string" || !FLOW_ID.test(flow.id)) throw new Error(`${folder}: the flow's id must match ${FLOW_ID.source}`);
  if (RESERVED_FLOW_IDS.includes(flow.id)) throw new Error(`${flow.id}: this id is kept for the API's paths; rename the flow`);
  if (space !== undefined && !isSpace(space)) throw new Error(`${space}: not a space id`);
  const key = flowKey(flow.id, space);
  const to = keyDir(key);
  mkdirSync(dirname(to), { recursive: true, mode: 0o700 });
  if (resolve(to) === dir) return { id: key, dir: to, replaced: false };
  const tmp = `${to}.${process.pid}.${randomBytes(3).toString("hex")}.tmp`;
  cpSync(dir, tmp, { recursive: true, filter: src => !basename(src).startsWith(".") || src === dir ? !lstatSync(src).isSymbolicLink() : false });
  copyChart(dir, flow, tmp);
  const replaced = existsSync(to);
  // A folder approved as it is now stays approved as the machine's copy: the same files, the same yes.
  const approved = !unapproved(dir, flow).length && everApproved(flow, dir);
  if (replaced) rmSync(to, { recursive: true, force: true });
  renameSync(tmp, to);
  if (approved) keepApproval(flow, to, scriptDigests(to, flow));
  return { id: key, dir: to, replaced, approved };
}

/**
 * Keeps the flow of the machine as it is, before another takes its place: `{ dir, approved }` (one kept copy per key,
 * beside the flows, in a folder of its own: a later copy never passes for an earlier one), or null when there is none.
 * `putBack` gives it back.
 */
export function keepFlow(key) {
  const from = libraryDir(key);
  if (!from) return null;
  const { flow } = readFlowFolder(from);
  const all = join(flowsHome(), "replaced", key), dir = join(all, randomBytes(6).toString("hex"));
  rmSync(all, { recursive: true, force: true });
  mkdirSync(dirname(dir), { recursive: true, mode: 0o700 });
  cpSync(from, dir, { recursive: true, filter: src => !lstatSync(src).isSymbolicLink() });
  return { dir, approved: everApproved(flow, from) && !unapproved(from, flow).length };
}
/** The sha256 of each file of the machine's flow under this key, or null when there is none. */
export function flowDigests(key) {
  const dir = libraryDir(key);
  return dir && Object.fromEntries(listFiles(dir).map(f => [f, sha256(join(dir, f))]));
}
/** Puts a kept flow back under its key, approved only if it was. */
export function putBack(key, kept) {
  const to = keyDir(key);
  if (!to || !existsSync(join(kept.dir, "flow.json"))) throw new Error(`${key}: the copy of the flow before is gone`);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(dirname(to), { recursive: true, mode: 0o700 });
  renameSync(kept.dir, to);
  if (kept.approved) approve(to);
}

/** Removes a flow from the machine, by its key (its runs stay, with their own copy). */
export function removeFlow(key) {
  const dir = keyDir(key);
  if (!dir) throw new Error(`${key}: not a flow id`);
  if (!existsSync(dir)) return false;
  rmSync(dir, { recursive: true, force: true });
  return true;
}

/** The folder of a flow of the machine, by its key (`<id>`, or `<space>--<id>` for a flow of a space), or null. */
export function libraryDir(key) {
  const there = d => d && existsSync(join(d, "flow.json")) && !lstatSync(d).isSymbolicLink() ? d : null;
  // A flow the owner added by hand may hold `--` in its id: read as the machine's when no space holds it.
  return there(keyDir(key)) ?? (keyOf(key).space && FLOW_ID.test(String(key)) ? there(join(libraryHome(), String(key))) : null);
}

/**
 * The flows of the machine: `{ id, dir, flow?, files, space?, error? }` (a flow.json that cannot be read gives
 * `error`); `id` is the key, and a flow of a space other than default says its `space`.
 */
export function listLibrary() {
  const out = [];
  const read = (key, dir, space) => {
    try { const f = readFlowFolder(dir); out.push({ id: key, dir, flow: f.flow, files: f.files, ...(space ? { space } : {}) }); }
    catch (err) { out.push({ id: key, dir, files: [], ...(space ? { space } : {}), error: String(err?.message ?? err) }); }
  };
  const folders = d => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory() && FLOW_ID.test(e.name)).map(e => e.name) : []);
  for (const id of folders(libraryHome())) read(id, join(libraryHome(), id));
  for (const space of folders(spacesFlowsHome()).filter(isSpace)) for (const id of folders(join(spacesFlowsHome(), space))) read(flowKey(id, space), join(spacesFlowsHome(), space, id), space);
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** A folder given on the command line, or the id of a flow of the machine. */
export function resolveFlowFolder(arg) {
  if (existsSync(join(arg, "flow.json"))) return arg;
  const dir = libraryDir(arg);
  if (dir) return dir;
  throw new Error(`${arg}: neither a flow folder nor a flow of this machine (alta flow list)`);
}

// What an engine that runs elsewhere said about a run (Inngest: the id of the start event, to link to its own page).
export const engineRefPath = id => join(ledgerDir(id), "engine.json");
export const saveEngineRef = (id, ref) => writeJson(engineRefPath(id), ref);
export const loadEngineRef = id => readJson(engineRefPath(id), null);
