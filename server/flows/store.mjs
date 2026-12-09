// Where flows and runs are kept on the machine (docs/standards/alta-flow-0.1.md §7). One folder per run:
//   <state>/runs/<run id>/run.json      the Run (alta.run/0.1), written whole, atomically
//   <state>/runs/<run id>/flow/         a copy of the flow's folder as it was at start (a run never changes flow midway)
//   <state>/runs/<run id>/inputs/<name>/ the files given at start, copied
//   <state>/runs/<run id>/work/<name>[@item]/ what the steps write
//   <state>/approvals.json              the scripts the owner agreed to run, by flow and sha256
// <state> is ALTA_FLOWS_HOME, else ~/.local/state/alta/flows (ALTA_USER_HOME replaces the home folder in tests).

import { createHash, randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, relative, resolve, sep } from "node:path";

export const flowsHome = () => process.env.ALTA_FLOWS_HOME ?? join(process.env.ALTA_USER_HOME ?? homedir(), ".local/state/alta/flows");
export const runDir = id => join(flowsHome(), "runs", id);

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

/** Every file of a folder, relative, with `/` (no symlink followed, no dot folder but the folder itself). */
export function listFiles(dir) {
  const out = [];
  const walk = d => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue;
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
 * file next to it, so the whole folder is what runs). A flow with no script step needs no approval: nothing.
 */
export function scriptDigests(dir, flow) {
  if (!(flow.steps ?? []).some(s => s.by === "script")) return {};
  return Object.fromEntries(listFiles(dir).map(f => [f, sha256(join(dir, f))]));
}

export const approvalsPath = () => join(flowsHome(), "approvals.json");
const approvalKey = flow => `${flow.id}@${flow.version}`;
/** The owner agrees to run the scripts of this flow, as they are now. */
export function approve(dir) {
  const { flow } = readFlowFolder(dir);
  mkdirSync(flowsHome(), { recursive: true, mode: 0o700 });
  const all = readJson(approvalsPath(), {});
  all[approvalKey(flow)] = { scripts: scriptDigests(dir, flow), at: new Date().toISOString() };
  writeJson(approvalsPath(), all);
  return all[approvalKey(flow)];
}
/** Files of the flow that the owner has not approved as they are now (empty: approved, or no script to run). */
export function unapproved(dir, flow) {
  const ok = readJson(approvalsPath(), {})[approvalKey(flow)]?.scripts ?? {};
  const now = scriptDigests(dir, flow);
  return [...Object.entries(now).filter(([p, h]) => ok[p] !== h).map(([p]) => p), ...Object.keys(now).length ? Object.keys(ok).filter(p => !(p in now)).map(p => `${p} (removed)`) : []];
}

/** Creates a run's folder: the flow copied, the given files copied under inputs/; returns the inputs with their new paths. */
export function prepareRun(id, flowFolder, flow, inputs) {
  const dir = runDir(id);
  if (existsSync(dir)) throw new Error(`run ${id} exists`);
  mkdirSync(join(dir, "work"), { recursive: true, mode: 0o700 });
  cpSync(flowFolder, join(dir, "flow"), { recursive: true, filter: src => !basename(src).startsWith(".") });
  const out = {};
  for (const [name, v] of Object.entries(inputs)) {
    const kind = flow.inputs?.[name]?.kind;
    if (kind !== "file" && kind !== "files") { out[name] = v; continue; }
    const into = join(dir, "inputs", name);
    mkdirSync(into, { recursive: true });
    const copy = p => { const src = resolve(p); if (!existsSync(src) || !statSync(src).isFile()) throw new Error(`${name}: no file ${p}`); const to = join(into, basename(src)); cpSync(src, to); return to; };
    out[name] = Array.isArray(v) ? v.map(copy) : copy(v);
  }
  return out;
}

export const saveRun = run => { mkdirSync(runDir(run.id), { recursive: true, mode: 0o700 }); writeJson(join(runDir(run.id), "run.json"), run); return run; };
export const loadRun = id => readJson(join(runDir(id), "run.json"), null);
export const listRuns = () => (existsSync(join(flowsHome(), "runs")) ? readdirSync(join(flowsHome(), "runs")).map(loadRun).filter(Boolean) : []);
/** The flow a run started with (its copy). */
export const runFlow = id => readFlowFolder(join(runDir(id), "flow"));

// A person's answer waiting to be taken by an engine that runs elsewhere (the Inngest runner): the command line writes
// it here, then tells the engine; the engine reads it before it waits, so an answer given early is never lost.
const answerPath = (id, key) => join(runDir(id), "answers", `${key}.json`);
export function writeAnswer(id, key, answer) {
  mkdirSync(join(runDir(id), "answers"), { recursive: true, mode: 0o700 });
  writeJson(answerPath(id, key), { key, answer, at: new Date().toISOString() });
}
/** Takes the answers waiting for these instances (each is read once: its file is renamed `.taken`). */
export function takeAnswers(id, keys) {
  const out = [];
  for (const key of keys) {
    const p = answerPath(id, key);
    if (!existsSync(p)) continue;
    const a = readJson(p, null);
    renameSync(p, `${p}.${Date.now()}.taken`);
    if (a) out.push(a);
  }
  return out;
}
