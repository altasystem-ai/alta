// The flows of this machine and their runs (docs/standards/alta-flow-0.1.md §12; RFC 0010): what a page shows of
// them, and the four things a person does there. Reading needs no capability; starting, answering, cancelling,
// approving and sending a file need `flows` (--allow-flows). Behind the server's token and exact Host and Origin
// checks like every route (http.mjs).
//
//   GET  /api/flows                          FlowsIndex: the flows added (alta-flow add), the engines, who is asked
//   GET  /api/flows/runs?flow=<key>          RunsIndex, newest first (a flow's key: `<space>--<id>` for a space's)
//   GET  /api/flows/runs/<run>               RunDetail (the run, its copy of the flow, its files, the engine's page)
//   GET  /api/flows/runs/<run>/file?path=    FileView of flow/…, work/… or inputs/… of the run's folder
//   GET  /api/flows/runs/<run>/pick?key=     PickView { key, folder, items, min, max, verdict }: what a pick instance
//                                            offers, as the engine reads it (its items.json) and the bounds it holds the answer to
//   POST /api/flows/runs/<run>/answer        { key, decision?, comment?, text?, files?, picked? } → { run: RunSummary };
//                                            `by` is the server's (a page: owner, another program: cli), refused in the body
//   POST /api/flows/runs/<run>/cancel        → { run: RunSummary }
//   POST /api/flows/runs/<run>/retry         → { run: RunSummary }: a failed run goes on from where it failed
//   PUT  /api/flows/uploads/<file name>      raw body, streamed to <state>/uploads/<random>/<name>, ≤ 8 GB → 201 { path }
//   GET  /api/flows/<id>                     FlowDetail
//   GET  /api/flows/<id>/file?path=          FileView of a file of the flow's folder
//   GET  /api/flows/<id>/digests             { files: { path: sha256 } }: what an approval covers
//   POST /api/flows/<id>/runs                { inputs, title?, engine? } → 201 { run: RunSummary }
//   POST /api/flows/<id>/approve             { files } as /digests gave them → { unapproved: [] }
//
// A file a page gives (a file input, a person's files) is a path this server gave out from /uploads: never another
// path of the machine. A file view never leaves its folder: no `..`, no absolute path, no symbolic link on the way.
// Runs started here move on the local engine, inside this process (several at once; `resumeFlows()` picks up, when
// the server starts, the runs a stopped server left), or on Inngest when asked and it answers (the same events as
// `alta-flow`). In demo (`--demo`), every read comes from content/demo/flows.demo.json and every action is turned off.

import { randomBytes } from "node:crypto";
import { closeSync, constants, createWriteStream, existsSync, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, realpathSync, rmSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, sep } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { turnedOff, CAPS } from "../lib/caps.mjs";
import { ROOT } from "../lib/paths.mjs";
import { FAKES, SANDBOX } from "../lib/sandbox.mjs";
import { answerProblem, F, keepAnswer, P, pickFolderOf, pickItemsOf, prepareAnswer, R } from "../flows/execute.mjs";
import { noteAnswer } from "../decisions/store.mjs";
import { queueSoon } from "../decisions/build.mjs";
import { createLocalEngine } from "../flows/local.mjs";
import { flowSecrets, secretProblems, secretsPlace } from "../flows/doers.mjs";
import { defaultEngine, inngestAvailable, inngestDashboard, inngestRunOf, inngestRunPage, notServed, sendEvent } from "../flows/inngest.mjs";
import { approve, flowKey, keyOf, libraryDir, listFiles, listLibrary, listRuns, loadEngineRef, loadRun, newRunId, prepareRun, readFlowFolder, runDir, saveEngineRef, saveRun, scriptDigests, unapproved, uploadsHome, writeAnswer, writeRetry } from "../flows/store.mjs";
import { askingRows, fileView, flowSummary, MAX_FILE_VIEW, newestFirst, runSummary } from "../flows/views.mjs";
import { flowWaitLines } from "../knowledge/requires.mjs";
import { flowSpace } from "../lib/charts.mjs";
import { onBlockChange } from "../knowledge/store.mjs";

export const DEMO_FLOWS = join(ROOT, "content/demo/flows.demo.json");
export const MAX_UPLOAD = 8 * 1024 ** 3;
// A flow's key: its id, or `<space>--<id>` for the flow of an instance of a space other than default (RFC 0020 §7).
const FLOW_ID = /^([a-z][a-z0-9-]{1,31}--)?[a-z][a-z0-9-]{1,40}$/;
const RUN_PARTS = ["flow", "work", "inputs"];
// The engines' manifests (alta.flow-engine/0.1). A copy of the server without runners/ (a staged or packaged one) still
// names Inngest.
const manifest = (f, id) => { try { return JSON.parse(readFileSync(join(ROOT, f), "utf8")); } catch { return { id, title: { en: id, fr: id } }; } };
const ENGINES = { local: manifest("server/flows/engine.json", "local"), inngest: manifest("runners/inngest/engine.json", "inngest") };

// ---- the engine of this process ---------------------------------------------------------------------------------

let engine = null;
/** How agents are reached (doers.mjs): ALTA_FLOW_AGENTS. In the sandbox, `claude` must be a fake program. */
function agentsVia() {
  const via = process.env.ALTA_FLOW_AGENTS;
  if (SANDBOX && via === "claude") {
    const prog = process.env.ALTA_FLOW_CLAUDE ?? "claude";
    let real = prog;
    try { real = realpathSync(prog); } catch { /* not on disk as a path: checked as written */ }
    if (!isAbsolute(prog) || !real.startsWith(realpathSync(FAKES) + sep)) return async () => ({ ok: false, error: `sandbox: ${prog} is not a fake program` });
  }
  return via;
}
const local = () => (engine ??= createLocalEngine({ agents: agentsVia() }));

// A block of a space changed (alta-knowledge-0.1 §7): the local runs with a step held for blocks look again.
if (!DEMO) onBlockChange(() => { try { local().wakeHeld(); } catch (e) { console.error(`flows: could not wake the runs that wait for blocks: ${e.message}`); } });

/** Picks up the local runs a stopped server left (called once the server listens; never in demo). */
export function resumeFlows() {
  if (DEMO) return;
  try { local().resume(); } catch (e) { console.error(`flows: could not resume the runs: ${e.message}`); }
}

// ---- reading -----------------------------------------------------------------------------------------------------

let demoData = null;
const EMPTY_DEMO = { index: { flows: [], engines: [], asking: [], can: { write: false }, demo: true }, flows: {}, files: {}, runs: {}, runFiles: {}, digests: {} };
/** The demo document; empty when this copy of the server does not carry it. */
const demo = () => (demoData ??= (() => { try { return JSON.parse(readFileSync(DEMO_FLOWS, "utf8")); } catch { return EMPTY_DEMO; } })());

/**
 * A file under `root`, read without leaving it: a relative path, no `..`, no dot folder, no symbolic link on the way.
 * @param {string} root
 * @param {unknown} rel
 * @param {{ prefixes?: string[] }} [opts]
 */
export function safeFile(root, rel, { prefixes } = {}) {
  if (typeof rel !== "string" || !rel || rel.length > 512 || rel.includes("\0") || rel.includes("\\") || isAbsolute(rel)) return null;
  const parts = rel.split("/");
  if (parts.some(p => !p || p === "." || p === ".." || p.startsWith("."))) return null;
  if (prefixes && !prefixes.includes(parts[0])) return null;
  try {
    if (lstatSync(root).isSymbolicLink()) return null;
    let p = root;
    for (const part of parts) { p = join(p, part); if (lstatSync(p).isSymbolicLink()) return null; }
    const fd = openSync(p, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    try {
      const st = fstatSync(fd);
      if (!st.isFile()) return null;
      const buf = Buffer.alloc(Math.min(st.size, MAX_FILE_VIEW));
      let at = 0;
      while (at < buf.length) { const n = readSync(fd, buf, at, buf.length - at, at); if (!n) break; at += n; }
      return fileView(rel, buf.subarray(0, at), st.size);
    } finally { closeSync(fd); }
  } catch { return null; }
}

const flowCopies = new Map();
/** The flow a run started with (its own copy, which never changes). */
function runFlowOf(id) {
  if (flowCopies.has(id)) return flowCopies.get(id);
  let flow = null;
  try { flow = JSON.parse(readFileSync(join(runDir(id), "flow", "flow.json"), "utf8")); } catch { /* no copy of the flow in the run: null */ }
  if (flow) flowCopies.set(id, flow);
  return flow;
}

/** A flow of the machine with what the page needs: its problems and the files to approve. */
function flowInfo(entry) {
  if (!entry.flow) return null;
  const problems = F.checkFlow(entry.flow, { files: entry.files });
  let todo = [];
  try { todo = unapproved(entry.dir, entry.flow); } catch { /* files not readable: nothing listed to approve */ }
  return { ...entry, problems, unapproved: todo };
}

async function engines() {
  const up = await inngestAvailable();
  const first = await defaultEngine();
  return [
    { id: "local", title: ENGINES.local.title, available: true, ...(first === "local" ? { default: true } : {}) },
    { id: "inngest", title: ENGINES.inngest.title, available: up, ...(first === "inngest" ? { default: true } : {}), ...(up ? { dashboard: inngestDashboard() } : {}) },
  ];
}

async function index() {
  const runs = listRuns();
  const flows = listLibrary().map(flowInfo).filter(Boolean)
    .map(f => flowSummary({ flow: f.flow, problems: f.problems, unapproved: f.unapproved, key: f.id, space: f.space, runs: runs.filter(r => r.flow?.id && flowKey(r.flow.id, r.space) === f.id) }));
  return { flows, engines: await engines(), asking: askingRows(runs.map(run => ({ run, flow: runFlowOf(run.id) })), { countOf: (run, key) => pickItemsOf(runFlowOf(run.id), run, key, runDir(run.id))?.length }), can: { write: !!CAPS.flows } };
}

function flowDetail(id) {
  const dir = libraryDir(id);
  if (!dir) return null;
  const entry = flowInfo({ id, ...readFlowFolder(dir), dir });
  if (!entry) return null;
  const runs = listRuns().filter(r => r.flow?.id && flowKey(r.flow.id, r.space) === id);
  return {
    flow: entry.flow, files: entry.files, problems: entry.problems, warnings: F.flowWarnings(entry.flow, { files: entry.files }), unapproved: entry.unapproved,
    secrets: flowSecrets(entry.flow, keyOf(id).space), secretsPlace: secretsPlace(keyOf(id).space),
    summary: flowSummary({ flow: entry.flow, problems: entry.problems, unapproved: entry.unapproved, runs, key: id, space: keyOf(id).space }),
  };
}

async function dashboardOf(run) {
  if (run.engine !== "inngest") return undefined;
  const ref = loadEngineRef(run.id);
  let runId = ref?.runID;
  if (!runId && ref?.event && await inngestAvailable()) {
    runId = await inngestRunOf(ref.event);
    if (runId) { try { saveEngineRef(run.id, { ...ref, runID: runId }); } catch { /* a cache only: looked up again next time */ } }
  }
  return inngestRunPage(run.id, runId);
}

async function runDetail(id) {
  const run = loadRun(id);
  const flow = run && runFlowOf(id);
  if (!run || !flow) return null;
  const dir = runDir(id);
  const files = ["work", "inputs"].flatMap(p => existsSync(join(dir, p)) && !lstatSync(join(dir, p)).isSymbolicLink() ? listFiles(join(dir, p)).map(f => `${p}/${f}`) : []);
  const dashboard = await dashboardOf(run);
  return { run, flow, summary: runSummary(run), files, ...(dashboard ? { dashboard } : {}) };
}

/**
 * What a pick instance offers (alta-flow-0.1 §5.4, §12): the items of the `items.json` it chooses among, read as the
 * engine reads them (`pickItemsOf`), the folder they are in (a relative path of the run, for the file view of an item's
 * `file`), the bounds of `pickBounds` and whether keeping nothing is a no (`verdict`). Null when the run, the instance
 * or a valid items.json is missing.
 */
function pickView(id, key) {
  const run = loadRun(id);
  const flow = run && runFlowOf(id);
  if (!run || !flow || typeof key !== "string" || !run.steps[key]) return null;
  const folder = pickFolderOf(flow, run, key);
  const items = folder && pickItemsOf(flow, run, key, runDir(id));
  if (!items) return null;
  const step = flow.steps.find(s => s.id === run.steps[key].step);
  return { key, folder, items, ...P.pickBounds(step, items.length), verdict: !!step.verdict };
}

// ---- acting ------------------------------------------------------------------------------------------------------

const bad = (res, problems, status = 400) => send(res, status, { error: "bad input", problems });
const notFound = (res, what) => send(res, 404, { error: `no ${what}` });

/** A path this server gave out from /uploads, or null: inside the uploads folder, a plain file, no symbolic link. */
function uploaded(p) {
  if (typeof p !== "string" || !isAbsolute(p) || p.includes("\0")) return null;
  try {
    const home = realpathSync(uploadsHome());
    if (lstatSync(p).isSymbolicLink() || lstatSync(dirname(p)).isSymbolicLink()) return null;
    const real = realpathSync(p);
    if (!real.startsWith(home + sep) || real.slice(home.length + 1).split(sep).length !== 2 || !statSync(real).isFile()) return null;
    return real;
  } catch { return null; }
}
const forget = paths => { for (const p of paths) { try { rmSync(dirname(p), { recursive: true, force: true }); } catch { /* best-effort cleanup */ } } };

async function start(req, res, id) {
  const dir = libraryDir(id);
  if (!dir) return notFound(res, `flow ${id} on this machine`);
  const body = await readBody(req);
  const { flow, files } = readFlowFolder(dir);
  const problems = F.checkFlow(flow, { files });
  if (problems.length) return bad(res, problems);
  const todo = unapproved(dir, flow);
  if (todo.length) return send(res, 409, { error: "not approved", unapproved: todo });
  const inputs = body.inputs ?? {};
  if (!inputs || typeof inputs !== "object" || Array.isArray(inputs)) return bad(res, ["inputs: an object of name → value"]);
  const p = [...R.checkInputs(flow, inputs)];
  const tp = R.titleProblem(body.title);
  if (tp) p.push(tp);
  const given = [];
  for (const [name, v] of Object.entries(inputs)) {
    const kind = flow.inputs[name]?.kind;
    if (kind !== "file" && kind !== "files") continue;
    for (const f of Array.isArray(v) ? v : [v]) {
      if (typeof f !== "string") continue;
      const real = uploaded(f);
      if (real) given.push(real); else p.push(`${name}: ${f} is not a file sent to this server (PUT /api/flows/uploads/<name>)`);
    }
  }
  const space = flowSpace(flow, dir);   // the space of the instance that added the flow (RFC 0020 §7)
  // A secret a script step needs is checked before anything starts (the engine's worker reads the same secrets file).
  const secrets = flowSecrets(flow, space);
  if (secrets.some(x => !x.set)) return send(res, 409, { error: "secret not set", secrets, problems: secretProblems(flow, space), place: secretsPlace(space) });
  // A flow whose `requires` does not hold does not start: one line per block (alta-knowledge-0.1 §7).
  const waits = flowWaitLines(flow, { space });
  if (waits.length) return send(res, 409, { error: "waits for blocks", reason: "BlocksWaiting", lines: waits, problems: waits.map(l => l.en) });
  const engineId = body.engine ?? await defaultEngine();
  if (!["local", "inngest"].includes(engineId)) p.push(`engine: local or inngest`);
  if (p.length) return bad(res, p);
  const title = body.title === undefined ? undefined : String(body.title).trim();
  let run;
  if (engineId === "inngest") {
    if (!(await inngestAvailable())) return send(res, 409, { error: "engine not available", engine: "inngest" });
    const why = await notServed(flowKey(flow.id, space));
    if (why) return send(res, 409, { error: "flow not served", engine: "inngest", why });
    const rid = newRunId();
    run = saveRun({ ...R.startRun(flow, rid, prepareRun(rid, dir, flow, inputs), new Date().toISOString(), { title, ...(space ? { space } : {}) }), engine: "inngest" });
    try {
      const ids = await sendEvent("alta/flow.start", { run: rid, flow: flowKey(flow.id, space) });
      if (ids?.[0]) saveEngineRef(rid, { engine: "inngest", event: ids[0] });
    } catch (e) {
      run = saveRun({ ...run, state: "failed", error: String(e.message).slice(0, 300), endedAt: new Date().toISOString() });
    }
  } else {
    try { run = local().start({ folder: dir, inputs, title, space }); }
    catch (e) { return bad(res, String(e.message).split("\n")); }
  }
  forget(given);
  return send(res, 201, { run: runSummary(loadRun(run.id) ?? run) });
}

/**
 * Answers the `asking` instance `key` of run `id` with `a` (`{ decision?, comment?, text?, files?, picked? }`, files
 * already checked as uploads), as `by` (`owner`, `cli`, `agreement`): what the answer route and a standing agreement
 * (server/decisions/build.mjs) share. Returns `{ status, body }`; never throws.
 */
export async function answerStep(id, key, a, by) {
  try {
    const run = loadRun(id);
    const flow = run && runFlowOf(id);
    if (!run || !flow) return { status: 404, body: { error: `no run ${id}` } };
    const r = typeof key === "string" ? run.steps[key] : undefined;
    if (!r) return { status: 400, body: { error: "bad input", problems: [`key: an instance of the run (${Object.keys(run.steps).slice(0, 4).join(", ")}…)`] } };
    if (r.state !== "asking" || ["done", "failed", "cancelled"].includes(run.state)) return { status: 409, body: { error: `${key} is ${r.state}, not waiting for an answer` } };
    if (R.heldForBlocks(r)) return { status: 409, body: { error: `${key} waits for blocks of its space, not for an answer`, reason: "BlocksWaiting", note: r.note } };
    const step = flow.steps.find(s => s.id === r.step);
    const answer = prepareAnswer({ flow, run, key, dir: runDir(id), answer: a, by });
    const problem = answerProblem(step, answer);
    if (problem) return { status: 400, body: { error: "bad input", problems: [problem] } };
    let next;
    if ((run.engine ?? "local") === "inngest") {
      keepAnswer({ flow, run, key, dir: runDir(id), answer });
      writeAnswer(id, key, answer);
      noteAnswer({ run: id, key, ask: step.ask, answer, by });
      try { await sendEvent("alta/flow.answer", { run: id, key }); }
      catch (e) { return { status: 502, body: { error: "Inngest did not take the answer; it is kept and taken at its next turn", reason: String(e.message).slice(0, 300) } }; }
      next = loadRun(id);
    } else {
      try { next = await local().answer(id, key, answer); } catch (e) { return { status: 409, body: { error: String(e.message) } }; }
      noteAnswer({ run: id, key, ask: step.ask, answer, by });
    }
    queueSoon();
    return { status: 200, body: { run: runSummary(next) } };
  } catch (e) { return { status: 500, body: { error: String(e?.message ?? e).slice(0, 300) } }; }
}

/**
 * Who answers through this route: a page of a browser (it always sends `Sec-Fetch-Site`, which a page cannot take
 * off) is the owner's page; any other program holding the token is the command line. Never what the body says.
 */
const answeredBy = req => (req.headers["sec-fetch-site"] ? "owner" : "cli");

async function answer(req, res, id) {
  if (!loadRun(id)) return notFound(res, `run ${id}`);
  const body = await readBody(req);
  if (body.by !== undefined) return bad(res, ["by: who answered is set by the server from where the answer came, never by the request"]);
  const a = {};
  if (body.decision !== undefined) a.decision = body.decision;
  if (body.comment !== undefined) a.comment = String(body.comment).slice(0, 4000);
  if (body.text !== undefined) a.text = typeof body.text === "string" ? body.text.slice(0, 1024 * 1024) : body.text;
  if (body.picked !== undefined) a.picked = body.picked;
  const given = [];
  if (body.files !== undefined) {
    if (!Array.isArray(body.files)) return bad(res, ["files: a list of paths"]);
    const p = [];
    a.files = body.files.map(f => { const real = uploaded(f); if (!real) p.push(`files: ${f} is not a file sent to this server (PUT /api/flows/uploads/<name>)`); else given.push(real); return real; });
    if (p.length) return bad(res, p);
  }
  const r = await answerStep(id, body.key, a, answeredBy(req));
  if (r.status === 200) forget(given);
  return send(res, r.status, r.body);
}

async function cancel(res, id) {
  const run = loadRun(id);
  if (!run) return notFound(res, `run ${id}`);
  if (["done", "failed", "cancelled"].includes(run.state)) return send(res, 409, { error: `the run is ${run.state}` });
  if (run.engine === "inngest") { try { await sendEvent("alta/flow.cancel", { run: id }); } catch { /* Inngest not reachable: the run is cancelled here all the same */ } }
  return send(res, 200, { run: runSummary(local().cancel(id)) });
}

async function retry(res, id) {
  const run = loadRun(id);
  if (!run) return notFound(res, `run ${id}`);
  const problem = R.retryProblem(run);
  if (problem) return send(res, 409, { error: problem });
  if (run.engine === "inngest" && run.state === "asking") {
    writeRetry(id);
    try { await sendEvent("alta/flow.answer", { run: id, key: "_retry" }); }
    catch (e) { return send(res, 502, { error: "Inngest did not take the run up again; it is kept and taken at its next turn", reason: String(e.message).slice(0, 300) }); }
    return send(res, 200, { run: runSummary(run) });
  }
  const next = local().retry(id);
  if (run.engine === "inngest") {
    try {
      const ids = await sendEvent("alta/flow.start", { run: id, flow: flowKey(next.flow.id, next.space) });
      if (ids?.[0]) saveEngineRef(id, { engine: "inngest", event: ids[0] });
    }
    catch (e) { return send(res, 502, { error: "Inngest did not take the run up again", reason: String(e.message).slice(0, 300) }); }
  }
  return send(res, 200, { run: runSummary(next) });
}

async function approveFlow(req, res, id) {
  const dir = libraryDir(id);
  if (!dir) return notFound(res, `flow ${id} on this machine`);
  const body = await readBody(req);
  if (!body.files || typeof body.files !== "object" || Array.isArray(body.files)) return bad(res, ["files: { path: sha256 } as GET /api/flows/<id>/digests gave them"]);
  const { flow } = readFlowFolder(dir);
  const now = scriptDigests(dir, flow);
  const same = Object.keys(now).length === Object.keys(body.files).length && Object.entries(now).every(([p, h]) => body.files[p] === h);
  if (!same) return send(res, 409, { error: "the folder changed since it was shown: read it again", files: now });
  approve(dir);
  return send(res, 200, { unapproved: unapproved(dir, flow) });
}

const NAME = /^[^/\\\0-\x1f\x7f]{1,200}$/;
async function upload(req, res, url) {
  let name;
  try { name = decodeURIComponent(url.pathname.slice("/api/flows/uploads/".length)); } catch { return bad(res, ["the file name is not well encoded"]); }
  if (!NAME.test(name) || name.startsWith(".") || name.includes("..")) return bad(res, ["the file name: no /, no \\, not starting with a dot, 200 characters at most"]);
  const length = Number(req.headers["content-length"] ?? NaN);
  if (Number.isFinite(length) && length > MAX_UPLOAD) return send(res, 413, { error: "too large", max: MAX_UPLOAD });
  const dir = join(uploadsHome(), randomBytes(9).toString("hex"));
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const path = join(dir, name);
  let size = 0;
  const limit = new Transform({ transform(c, _e, done) { size += c.length; if (size > MAX_UPLOAD) done(Object.assign(new Error("too large"), { status: 413 })); else done(null, c); } });
  try { await pipeline(req, limit, createWriteStream(path, { mode: 0o600, flags: "wx" })); }
  catch (e) {
    rmSync(dir, { recursive: true, force: true });
    if (e?.status === 413) return send(res, 413, { error: "too large", max: MAX_UPLOAD });
    return send(res, 400, { error: "the file did not arrive whole" });
  }
  return send(res, 201, { path, size });
}

// ---- the routes --------------------------------------------------------------------------------------------------

const off = res => send(res, 403, turnedOff("flows"));
const okId = (res, id) => (FLOW_ID.test(id) ? true : (bad(res, ["not a flow id"]), false));
const okRun = (res, id) => (R.RUN_ID.test(id) ? true : (bad(res, ["not a run id"]), false));

export default [
  { method: "GET", path: "/api/flows", handler: async (req, res) => send(res, 200, DEMO ? demo().index : await index()) },
  { method: "GET", path: "/api/flows/runs", handler: async (req, res, url) => {
    const flow = url.searchParams.get("flow");
    if (flow !== null && !okId(res, flow)) return;
    const all = DEMO ? Object.values(demo().runs).map(d => d.summary) : listRuns().map(runSummary);
    // `flow`: a flow's key, `<space>--<id>` for a flow of a space other than default (FlowSummary.key).
    return send(res, 200, { runs: newestFirst(all.filter(r => flow === null || flowKey(r.flow.id, r.space) === flow)) });
  } },
  { method: "GET", path: "/api/flows/runs/:run", handler: async (req, res, url, { run }) => {
    if (!okRun(res, run)) return;
    const d = DEMO ? demo().runs[run] : await runDetail(run);
    return d ? send(res, 200, d) : notFound(res, `run ${run}`);
  } },
  { method: "GET", path: "/api/flows/runs/:run/file", handler: async (req, res, url, { run }) => {
    if (!okRun(res, run)) return;
    const path = url.searchParams.get("path") ?? "";
    const v = DEMO ? demo().runFiles?.[`${run}:${path}`] : loadRun(run) ? safeFile(runDir(run), path, { prefixes: RUN_PARTS }) : null;
    return v ? send(res, 200, v) : notFound(res, `file ${path} in the run`);
  } },
  { method: "GET", path: "/api/flows/runs/:run/pick", handler: async (req, res, url, { run }) => {
    if (!okRun(res, run)) return;
    const key = url.searchParams.get("key") ?? "";
    // The demo's picks are built with its runs (scripts/flows-demo.mjs).
    const v = DEMO ? demo().picks?.[`${run}:${key}`] ?? null : pickView(run, key);
    return v ? send(res, 200, v) : notFound(res, `pick ${key} in the run`);
  } },
  { method: "POST", path: "/api/flows/runs/:run/answer", cap: "flows", handler: async (req, res, url, { run }) => (DEMO ? off(res) : okRun(res, run) && answer(req, res, run)) },
  { method: "POST", path: "/api/flows/runs/:run/cancel", cap: "flows", handler: async (req, res, url, { run }) => (DEMO ? off(res) : okRun(res, run) && cancel(res, run)) },
  { method: "POST", path: "/api/flows/runs/:run/retry", cap: "flows", handler: async (req, res, url, { run }) => (DEMO ? off(res) : okRun(res, run) && retry(res, run)) },
  { method: "PUT", path: "/api/flows/uploads/", prefix: true, cap: "flows", handler: async (req, res, url) => (DEMO ? off(res) : upload(req, res, url)) },
  { method: "GET", path: "/api/flows/:id", handler: async (req, res, url, { id }) => {
    if (!okId(res, id)) return;
    const d = DEMO ? demo().flows[id] : flowDetail(id);
    return d ? send(res, 200, d) : notFound(res, `flow ${id} on this machine`);
  } },
  { method: "GET", path: "/api/flows/:id/file", handler: async (req, res, url, { id }) => {
    if (!okId(res, id)) return;
    const path = url.searchParams.get("path") ?? "";
    let v = null;
    if (DEMO) v = demo().files[`${id}:${path}`] ?? null;
    else { const dir = libraryDir(id); if (dir) v = safeFile(dir, path); }
    return v ? send(res, 200, v) : notFound(res, `file ${path} in the flow`);
  } },
  { method: "GET", path: "/api/flows/:id/digests", handler: async (req, res, url, { id }) => {
    if (!okId(res, id)) return;
    if (DEMO) { const d = demo().digests?.[id]; return d ? send(res, 200, { files: d }) : notFound(res, `flow ${id}`); }
    const dir = libraryDir(id);
    if (!dir) return notFound(res, `flow ${id} on this machine`);
    const { flow } = readFlowFolder(dir);
    return send(res, 200, { files: scriptDigests(dir, flow) });
  } },
  { method: "POST", path: "/api/flows/:id/runs", cap: "flows", handler: async (req, res, url, { id }) => (DEMO ? off(res) : okId(res, id) && start(req, res, id)) },
  { method: "POST", path: "/api/flows/:id/approve", cap: "flows", handler: async (req, res, url, { id }) => (DEMO ? off(res) : okId(res, id) && approveFlow(req, res, id)) },
];
