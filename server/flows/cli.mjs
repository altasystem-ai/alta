#!/usr/bin/env node
// alta-flow: check, approve, start and follow flows (docs/standards/alta-flow-0.1.md §9). The same commands drive the
// local engine (in this process: a run moves while a command runs, and stops at a person's step) or an Inngest server
// (the run moves in the worker; the command only prepares the run and sends events).
//
//   alta-flow check <folder>                       the flow's rules, its warnings, and its scripts not yet approved
//   alta-flow approve <folder>                     agree to run its scripts as they are now (sha256 kept)
//   alta-flow start <folder> name=value... [name=a,b]   start a run; files are copied into the run
//   alta-flow status [run]                         the runs, or one run step by step
//   alta-flow answer <run> <step> yes | no "<comment>"   a person's review
//   alta-flow answer <run> <step> --files <path>...      a person gives files
//   alta-flow answer <run> <step> --text "<text>"        a person gives a text
//   alta-flow cancel <run>
// start --engine local (default) | inngest; the other commands follow the engine the run started on. Inngest: INNGEST_BASE_URL (http://127.0.0.1:8288), INNGEST_EVENT_KEY (dev).

import { createLocalEngine, flowProblems } from "./local.mjs";
import { F, R, answerProblem, keepAnswer } from "./execute.mjs";
import { approve, listRuns, loadRun, newRunId, prepareRun, readFlowFolder, runDir, runFlow, saveRun, unapproved, writeAnswer } from "./store.mjs";

const args = process.argv.slice(2);
const flagAt = args.indexOf("--engine");
const engineName = flagAt >= 0 ? args.splice(flagAt, 2)[1] : (process.env.ALTA_FLOW_ENGINE ?? "local");
const [cmd, ...rest] = args;
process.stdout.on("error", e => { if (e.code === "EPIPE") process.exit(0); throw e; });
const out = s => process.stdout.write(s + "\n");
const fail = (s, code = 1) => { process.stderr.write(s + "\n"); process.exit(code); };

const MARK = { waiting: "○", running: "✱", asking: "?", done: "✓", skipped: "–", failed: "✗" };
function show(run) {
  const { flow } = runFlow(run.id);
  out(`${run.id}  ${flow.id} ${flow.version}  ${run.state}${run.error ? `: ${run.error}` : ""}`);
  const order = flow.steps.map(s => s.id);
  const keys = Object.keys(run.steps).sort((a, b) => order.indexOf(run.steps[a].step) - order.indexOf(run.steps[b].step) || a.localeCompare(b));
  for (const key of keys) {
    const r = run.steps[key];
    const s = flow.steps.find(x => x.id === r.step);
    const extra = [r.round > 1 ? `round ${r.round}` : "", r.note ?? "", r.error ? `error: ${r.error}` : "", r.state === "asking" ? `(${s.ask})` : ""].filter(Boolean).join(" · ");
    out(`  ${MARK[r.state]} ${key.padEnd(24)} ${s.title.fr ?? s.title.en}${extra ? `  ${extra}` : ""}`);
  }
  out(`  folder: ${runDir(run.id)}`);
}

async function send(name, data) {
  const base = process.env.INNGEST_BASE_URL ?? "http://127.0.0.1:8288";
  const key = process.env.INNGEST_EVENT_KEY ?? "dev";
  const r = await fetch(`${base}/e/${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, data }) });
  if (!r.ok) fail(`Inngest refused the event ${name}: ${r.status} ${await r.text()}`);
}

function parseInputs(flow, pairs) {
  const inputs = {};
  for (const p of pairs) {
    const i = p.indexOf("=");
    if (i < 1) fail(`${p}: write name=value`);
    const name = p.slice(0, i), v = p.slice(i + 1);
    const kind = flow.inputs[name]?.kind;
    inputs[name] = kind === "files" || kind === "choices" ? v.split(",").filter(Boolean) : v;
  }
  return inputs;
}

function parseAnswerArgs(list) {
  if (list[0] === "--files") return { files: list.slice(1) };
  if (list[0] === "--text") return { text: list.slice(1).join(" ") };
  if (list[0] === "yes" || list[0] === "no") return { decision: list[0], ...(list.length > 1 ? { comment: list.slice(1).join(" ") } : {}) };
  fail("answer: yes | no \"<comment>\" | --files <path>... | --text \"<text>\"", 2);
}

const engine = createLocalEngine({ agents: process.env.ALTA_FLOW_AGENTS });
switch (cmd) {
  case "check": {
    const folder = rest[0] ?? fail("check <folder>", 2);
    const { flow, files } = readFlowFolder(folder);
    const p = F.checkFlow(flow, { files });
    const w = F.flowWarnings(flow, { files });
    for (const x of p) out(`error    ${x}`);
    for (const x of w) out(`warning  ${x}`);
    const todo = p.length ? [] : unapproved(folder, flow);
    if (todo.length) out(`approve  ${todo.length} file(s) changed since the owner approved this flow's scripts: ${todo.slice(0, 3).join(", ")}${todo.length > 3 ? ", …" : ""} (alta-flow approve ${folder})`);
    if (!p.length) out(`${flow.id} ${flow.version}: ${flow.steps.length} steps, valid`);
    process.exit(p.length ? 1 : 0);
  }
  case "approve": {
    const folder = rest[0] ?? fail("approve <folder>", 2);
    const a = approve(folder);
    for (const [path, sha] of Object.entries(a.scripts)) out(`approved ${path}  ${sha.slice(0, 12)}…`);
    if (!Object.keys(a.scripts).length) out("this flow runs no script");
    break;
  }
  case "start": {
    const folder = rest[0] ?? fail("start <folder> name=value...", 2);
    const { flow } = readFlowFolder(folder);
    const inputs = parseInputs(flow, rest.slice(1));
    if (engineName === "inngest") {
      const p = flowProblems(folder);
      if (p.length) fail(p.join("\n"));
      const ip = R.checkInputs(flow, inputs);
      if (ip.length) fail(`inputs: ${ip.join("; ")}`);
      const id = newRunId();
      const run = saveRun({ ...R.startRun(flow, id, prepareRun(id, folder, flow, inputs), new Date().toISOString()), engine: "inngest" });
      await send("alta/flow.start", { run: run.id, flow: flow.id });
      show(run);
    } else {
      let run;
      try { run = engine.start({ folder, inputs }); } catch (e) { fail(String(e.message)); }
      await engine.idle(run.id);
      show(engine.get(run.id));
    }
    break;
  }
  case "status": {
    if (rest[0]) { const run = loadRun(rest[0]) ?? fail(`no run ${rest[0]}`); show(run); break; }
    for (const r of listRuns()) out(`${r.id}  ${r.flow.id} ${r.flow.version}  ${r.state}`);
    break;
  }
  case "answer": {
    const [id, key, ...a] = rest;
    if (!id || !key) fail("answer <run> <step> ...", 2);
    const answer = parseAnswerArgs(a);
    const run = loadRun(id) ?? fail(`no run ${id}`);
    const { flow } = runFlow(id);
    const r = run.steps[key] ?? fail(`${key}: no such step in the run (status ${id})`);
    if (r.state !== "asking") fail(`${key} is ${r.state}, not waiting for an answer`);
    const problem = answerProblem(flow.steps.find(s => s.id === r.step), answer);
    if (problem) fail(problem);
    if ((run.engine ?? "local") === "inngest") {
      await keepAnswer({ flow, run, key, dir: runDir(id), answer });
      writeAnswer(id, key, answer);
      await send("alta/flow.answer", { run: id, key });
      out(`${key}: answer sent`);
    } else {
      try { await engine.answer(id, key, answer); } catch (e) { fail(String(e.message)); }
      await engine.idle(id);
      show(engine.get(id));
    }
    break;
  }
  case "cancel": {
    const id = rest[0] ?? fail("cancel <run>", 2);
    if (loadRun(id)?.engine === "inngest") await send("alta/flow.cancel", { run: id });
    show(engine.cancel(id));
    break;
  }
  case "resume": {
    engine.resume();
    for (const r of listRuns()) await engine.idle(r.id);
    for (const r of listRuns()) if (!["done", "failed", "cancelled"].includes(r.state)) show(r);
    break;
  }
  default:
    out("alta-flow check | approve | start | status | answer | cancel | resume  (see the head of server/flows/cli.mjs)");
    process.exit(cmd ? 2 : 0);
}
