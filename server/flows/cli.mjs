#!/usr/bin/env node
// alta-flow: check, approve, start and follow flows (docs/standards/alta-flow-0.1.md §9). The same commands drive the
// local engine (in this process: a run moves while a command runs, and stops at a person's step) or an Inngest server
// (the run moves in the worker; the command only prepares the run and sends events).
//
//   alta-flow add <folder>                         add the flow to this machine (<state>/flows/<id>/; replaces the same id)
//   alta-flow remove <id>                          take it off this machine (its runs stay)
//   alta-flow list                                 the flows of this machine
//   alta-flow check <folder | id>                  the flow's rules, its warnings, and its scripts not yet approved
//   alta-flow approve <folder | id>                agree to run its scripts as they are now (sha256 kept)
//   alta-flow start <folder | id> name=value... [name=a,b] [--title "<a few words>"]   start a run; files are copied into the run
//   alta-flow status [run [--watch]]               the runs, or one run step by step (--watch: until it ends)
//   alta-flow answer <run> <step> yes | no "<comment>"   a person's review
//   alta-flow answer <run> <step> --files <path>...      a person gives files
//   alta-flow answer <run> <step> --text "<text>"        a person gives a text
//   alta-flow answer <run> <step> --pick id,id ["<comment>"]   a person keeps some of the items proposed
//   alta-flow retry <run> [--flow <folder>]        take a run up again from the steps that failed (what was done stays)
//   alta-flow cancel <run>
// start --engine local | inngest (default: inngest where the module flows-inngest is installed and answers, else local);
// the other commands follow the engine the run started on. Inngest: INNGEST_BASE_URL (http://127.0.0.1:8288),
// INNGEST_EVENT_KEY (dev), or the module's <flows home>/inngest.env.

import { resolve } from "node:path";
import { approveHint, createLocalEngine, flowProblems } from "./local.mjs";
import { claudeProblems, secretProblems } from "./doers.mjs";
import { F, R, answerProblem, keepAnswer, prepareAnswer } from "./execute.mjs";
import { noteAnswer } from "../decisions/store.mjs";
import { addFlow, approve, flowKey, changedSince, lastApproval, libraryDir, replaceRunFlow, writeRetry, chartAgentIds, everApproved, loadEngineRef, listLibrary, listRuns, loadRun, newRunId, prepareRun, readFlowFolder, removeFlow, resolveFlowFolder, runDir, runFlow, saveEngineRef, saveRun, unapproved, writeAnswer } from "./store.mjs";
import { defaultEngine, inngestRunPage, notServed, sendEvent } from "./inngest.mjs";
import { flowSpace } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";

const args = process.argv.slice(2);
const flagAt = args.indexOf("--engine");
const engineName = flagAt >= 0 ? args.splice(flagAt, 2)[1] : (process.env.ALTA_FLOW_ENGINE ?? await defaultEngine());
const titleAt = args.indexOf("--title");
const title = titleAt >= 0 ? args.splice(titleAt, 2)[1] : undefined;
const [cmd, ...rest] = args;
process.stdout.on("error", e => { if (e.code === "EPIPE") process.exit(0); throw e; });
const out = s => process.stdout.write(s + "\n");
const fail = (s, code = 1) => { process.stderr.write(s + "\n"); process.exit(code); };

const { saidIn } = await core("flows/said.ts");
// The language of the step titles and of what the steps say: French when the system speaks it (LANG fr_*), else English.
const LANG = /^fr/i.test(process.env.LANG ?? "") ? "fr" : "en";
const HELP = `alta-flow: check, approve, start and follow flows on this machine
  add <folder>                       add the flow to this machine (replaces the same id)
  remove <id>                        take it off this machine (its runs stay)
  list                               the flows of this machine
  check <folder | id>                the flow's rules, its warnings, and its files not yet approved
  approve <folder | id>              agree to run its files as they are now
  start <folder | id> name=value... [--title "<words>"] [--engine local|inngest]
  status [run [--watch]]             the runs, or one run step by step; --watch follows it until it ends
  answer <run> <step[@item]> yes | no "<comment>" | --text "<text>" | --files <path>... | --pick <id,id> ["<comment>"]
  retry <run> [--flow <folder>]      the steps that failed go again, what was done stays; --flow takes the flow
                                     of <folder> (corrected and approved) in place of the run's copy
  cancel <run>
  resume                             the local engine picks up the runs a stopped process left`;
const MARK = { waiting: "○", running: "✱", asking: "?", done: "✓", skipped: "–", failed: "✗", stopped: "■" };
const ENDED = ["done", "failed", "cancelled"];
/** The command that answers a waiting instance, as a person types it. */
const answerHint = (run, key, ask) => ask === "review" ? `npx alta-flow answer ${run} ${key} yes   (or: no "<what to change>")` : ask === "pick" ? `npx alta-flow answer ${run} ${key} --pick <id,id>   (the ids of items.json)` : ask === "text" ? `npx alta-flow answer ${run} ${key} --text "<text>"` : `npx alta-flow answer ${run} ${key} --files <path>…`;
function show(run) {
  const { flow } = runFlow(run.id);
  out(`${run.id}${run.title ? `  "${run.title}"` : ""}  ${flow.id} ${flow.version}  ${run.state}${run.error ? `: ${saidIn(R.runError(run), LANG)}` : ""}`);
  const order = flow.steps.map(s => s.id);
  const keys = Object.keys(run.steps).sort((a, b) => order.indexOf(run.steps[a].step) - order.indexOf(run.steps[b].step) || a.localeCompare(b));
  for (const key of keys) {
    const r = run.steps[key];
    const s = flow.steps.find(x => x.id === r.step);
    // In a run that ended, an instance still running or asking was stopped (alta-flow §6): never shown as moving.
    const state = ENDED.includes(run.state) && (r.state === "running" || r.state === "asking") ? "stopped" : r.state;
    // a person asked again (the work came back after a later no): said, so a re-ask is never taken for the first ask
    const again = s.by === "human" && state === "asking" && r.attempt > 1 ? `asked again (time ${r.attempt})` : "";
    const extra = [r.round > 1 ? `round ${r.round}` : "", again, r.state === "done" && r.note ? saidIn(r.note, LANG) : "", r.until && r.state === "waiting" ? `begins again at ${new Date(r.until).toLocaleString()} at the latest: ${saidIn(r.error, LANG)}` : r.error ? `error: ${saidIn(r.error, LANG)}` : "", state === "stopped" ? "stopped" : ""].filter(Boolean).join(" · ");
    out(`  ${MARK[state]} ${key.padEnd(24)} ${s.title[LANG] ?? s.title.en}${extra ? `  ${extra}` : ""}`);
    if (state === "failed" && run.state !== "cancelled") out(`      once the cause is fixed: npx alta-flow retry ${run.id}   (a corrected script: --flow <folder | id>)`);
    if (state === "asking" && R.heldForBlocks(r)) out(`      waits for the block ${r.block} of its space: the owner confirms it (alta knowledge show)`);
    else if (state === "asking") out(`      asks ${s.ask}${s.to ? ` of ${s.to[LANG] ?? s.to.en}` : ""}: ${answerHint(run.id, key, s.ask)}`);
  }
  out(`  folder: ${runDir(run.id)}`);
  if (run.engine === "inngest") out(`  engine's page: ${inngestRunPage(run.id, loadEngineRef(run.id)?.runID)}`);
}

async function send(name, data) {
  try { return await sendEvent(name, data); } catch (e) { fail(String(e.message)); }
}
const folderOf = arg => { try { return resolveFlowFolder(arg); } catch (e) { fail(String(e.message)); } };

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
  if (list[0] === "--pick" && list.length >= 2) return { picked: list[1].split(",").filter(Boolean), ...(list.length > 2 ? { comment: list.slice(2).join(" ") } : {}) };
  if (list[0] === "yes" || list[0] === "no") return { decision: list[0], ...(list.length > 1 ? { comment: list.slice(1).join(" ") } : {}) };
  fail("answer: yes | no \"<comment>\" | --files <path>... | --text \"<text>\" | --pick <id,id> [\"<comment>\"]", 2);
}

const engine = createLocalEngine({ agents: process.env.ALTA_FLOW_AGENTS });

/**
 * An agent step needs someone to do it: Claude Code (ALTA_FLOW_AGENTS=claude) or the machine's runtime. Without
 * either, said at once, never after the agent steps waited out their tries.
 */
async function agentsProblem(flow, on = engineName) {
  // On Inngest, the worker does the steps (its own ALTA_FLOW_AGENTS): this command does none.
  if (on === "inngest" || process.env.ALTA_FLOW_AGENTS || !flow.steps.some(s => s.by === "agent")) return [];
  const { runtimeOnMachine } = await import("../runtimes/index.mjs");
  return runtimeOnMachine() ? [] : ["no agent runtime on this machine: export ALTA_FLOW_AGENTS=claude to have Claude Code do the agent steps (flow.agent)"];
}
/** A version of this flow not approved yet: the owner's approval of an earlier one, in this folder or the served copy. */
function priorApproval(flow, folder) {
  if (everApproved(flow, folder)) return null;
  const served = libraryDir(flow.id);
  return lastApproval(flow, folder) ?? (served && resolve(served) !== resolve(folder) ? lastApproval(flow, served) : null);
}
switch (cmd) {
  case "add": {
    const folder = rest[0] ?? fail("add <folder>", 2);
    // A flow the machine serves, approved, is never replaced by files not approved yet: the worker would stop serving
    // it, and the runs that wait on it would wait for nothing, until the next approve.
    try {
      const { flow: next } = readFlowFolder(folder);
      const served = libraryDir(next.id);
      const was = served ? readFlowFolder(served).flow : null;
      if (served && resolve(served) !== resolve(folder) && everApproved(was, served) && !unapproved(served, was).length) {
        const todo = unapproved(folder, next);
        if (todo.length && next.version !== was.version && !everApproved(next, folder)) fail(`${next.id}: the machine serves ${was.version}, approved; ${next.version} is a new version, not approved yet. Approve it first, then add: npx alta-flow approve ${folder} && npx alta-flow add ${folder}`);
        const differ = changedSince(folder, next, lastApproval(was, served));
        if (todo.length) fail(`${next.id}: the machine serves an approved copy; ${folder} is not approved as it is now (${differ.length ? `${differ.length} file(s) differ from the served copy: ${differ.slice(0, 3).join(", ")}${differ.length > 3 ? ", …" : ""}` : "the same files, never approved in this folder"}). Approve it first, then add: npx alta-flow approve ${folder} && npx alta-flow add ${folder}`);
      }
    } catch { /* a folder that cannot be read: addFlow below says why */ }
    let added;
    try { added = addFlow(folder); } catch (e) { fail(String(e.message)); }
    const { flow, files } = readFlowFolder(added.dir);
    const p = F.checkFlow(flow, { files });
    out(`${added.replaced ? "replaced" : "added"} ${flow.id} ${flow.version}  ${added.dir}`);
    for (const x of p) out(`error    ${x}`);
    const todo = p.length ? [] : unapproved(added.dir, flow);
    if (todo.length) out(`approve  its scripts before it may start: ${approveHint(added.dir, flow)}`);
    break;
  }
  case "remove": {
    const id = rest[0] ?? fail("remove <id>", 2);
    let gone;
    try { gone = removeFlow(id); } catch (e) { fail(String(e.message)); }
    if (!gone) fail(`${id}: not a flow of this machine (alta flow list)`);
    out(`removed ${id} (its runs stay)`);
    break;
  }
  case "list": {
    const all = listLibrary();
    if (!all.length) out("no flow on this machine yet: alta-flow add <folder>");
    for (const f of all) {
      if (!f.flow) { out(`${f.id.padEnd(24)} unreadable: ${f.error}`); continue; }
      const p = F.checkFlow(f.flow, { files: f.files });
      const todo = p.length ? [] : unapproved(f.dir, f.flow);
      out(`${f.id.padEnd(24)} ${String(f.flow.version).padEnd(8)} ${f.flow.steps?.length ?? 0} steps  ${p.length ? `${p.length} problem(s)` : todo.length ? "scripts to approve" : "ready"}`);
    }
    break;
  }
  case "check": {
    const folder = folderOf(rest[0] ?? fail("check <folder | id>", 2));
    const { flow, files } = readFlowFolder(folder);
    const agents = chartAgentIds(folder, flow) ?? undefined;
    const p = [...F.checkFlow(flow, { files, agents }), ...(process.env.ALTA_FLOW_AGENTS === "claude" ? claudeProblems(folder, flow).map(x => `${x} (flow.agent)`) : [])];
    const w = F.flowWarnings(flow, { files, agents });
    for (const x of p) out(`error    ${x}`);
    for (const x of w) out(`warning  ${x}`);
    for (const x of secretProblems(flow, flowSpace(flow, folder))) out(`secret   ${x}`);
    // who does the agent steps is the engine's matter, not the flow's: said, never an error of the flow
    for (const x of await agentsProblem(flow, "local")) out(`agents   ${x.replace(/ \(flow\.agent\)$/, "")} (on Inngest, the worker's own setting counts)`);
    const todo = p.length ? [] : unapproved(folder, flow);
    const prior = todo.length ? priorApproval(flow, folder) : null;
    const shown = prior ? changedSince(folder, flow, prior) : todo;
    if (todo.length) out(`approve  ${prior ? `version ${flow.version} is new, ${shown.length} file(s) changed since ${prior.version}` : `${todo.length} file(s) ${everApproved(flow, folder) ? "changed since the owner approved this flow's scripts" : "not approved yet"}`}${shown.length ? `: ${shown.slice(0, 3).join(", ")}${shown.length > 3 ? ", …" : ""}` : ""} (${approveHint(folder, flow)})`);
    if (!p.length) out(`${flow.id} ${flow.version}: ${flow.steps.length} steps, valid`);
    process.exit(p.length ? 1 : 0);
    break;
  }
  case "approve": {
    const folder = folderOf(rest[0] ?? fail("approve <folder | id>", 2));
    const { flow } = readFlowFolder(folder);
    // a new version: what changed since the version approved before comes first, the rest in one line
    const before = priorApproval(flow, folder);
    const changed = before ? changedSince(folder, flow, before) : null;
    const a = approve(folder);
    if (changed) out(`${flow.id} ${flow.version}: ${changed.length} file(s) changed since ${before.version}${changed.length ? `: ${changed.join(", ")}` : ""}`);
    for (const [path, sha] of Object.entries(a.scripts)) if (!changed || changed.includes(path)) out(`approved ${path}  ${sha.slice(0, 12)}…`);
    const same = changed ? Object.keys(a.scripts).filter(p => !changed.includes(p)).length : 0;
    if (same) out(`approved ${same} file(s) unchanged since ${before.version}`);
    if (!Object.keys(a.scripts).length) out("this flow runs no script");
    break;
  }
  case "start": {
    const folder = folderOf(rest[0] ?? fail("start <folder | id> name=value... [--title \"<a few words>\"]", 2));
    const { flow } = readFlowFolder(folder);
    const inputs = parseInputs(flow, rest.slice(1));
    const ap = await agentsProblem(flow);
    if (ap.length) fail(ap.join("\n"));
    if (engineName === "inngest") {
      const p = flowProblems(folder);
      if (p.length) fail(p.join("\n"));
      const sp = secretProblems(flow, flowSpace(flow, folder));
      if (sp.length) fail(`not started:\n${sp.join("\n")}`);
      const ip = R.checkInputs(flow, inputs);
      if (ip.length) fail(`inputs: ${ip.join("; ")}`);
      const tp = R.titleProblem(title);
      if (tp) fail(tp);
      const space = flowSpace(flow, folder);   // the space of the instance that added the flow (RFC 0020 §7)
      const why = await notServed(flowKey(flow.id, space));
      if (why) fail(why);
      const id = newRunId();
      let given;
      try { given = prepareRun(id, folder, flow, inputs); } catch (e) { fail(String(e.message)); }
      const run = saveRun({ ...R.startRun(flow, id, given, new Date().toISOString(), { title, ...(space ? { space } : {}) }), engine: "inngest" });
      const ids = await send("alta/flow.start", { run: run.id, flow: flowKey(flow.id, space) });
      if (ids?.[0]) saveEngineRef(run.id, { engine: "inngest", event: ids[0] });
      show(run);
    } else {
      let run;
      try { run = engine.start({ folder, inputs, title }); } catch (e) { fail(String(e.message)); }
      out(`${run.id}: started; this command returns when the run waits for a person, ends or fails (npx alta-flow status ${run.id} from another terminal)`);
      await engine.idle(run.id);
      show(engine.get(run.id));
    }
    break;
  }
  case "status": {
    const watch = rest.includes("--watch");
    const runId = rest.find(x => x !== "--watch");
    if (runId) {
      let run = loadRun(runId) ?? fail(`no run ${runId}`);
      show(run);
      // --watch: the run again each time it moves, until it ends (a run moved by another process: Inngest, a server)
      for (let seen = JSON.stringify(run); watch && !ENDED.includes(run.state);) {
        await new Promise(res => setTimeout(res, 2000));
        run = loadRun(runId);
        const now = JSON.stringify(run);
        if (now !== seen) { seen = now; out(""); show(run); }
      }
      break;
    }
    // Oldest first, so the run started last is the last line.
    const runs = listRuns().sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)) || a.id.localeCompare(b.id));
    // the version of the run's own copy of the flow: `retry --flow` replaces it while an engine holds the run
    const versionOf = r => { try { return runFlow(r.id).flow.version; } catch { return r.flow.version; } };
    for (const r of runs) out(`${r.id}  ${String(r.startedAt ?? "").slice(0, 16).replace("T", " ")}  ${r.flow.id} ${versionOf(r)}  ${r.state}${r.title ? `  ${r.title}` : ""}`);
    break;
  }
  case "answer": {
    const [id, key, ...a] = rest;
    if (!id || !key) fail("answer <run> <step> ...", 2);
    const given = parseAnswerArgs(a);
    const run = loadRun(id) ?? fail(`no run ${id}`);
    const { flow } = runFlow(id);
    const r = run.steps[key] ?? fail(`${key}: no such step in the run (status ${id})`);
    if (ENDED.includes(run.state)) fail(`the run is ${run.state}: an answer is no longer taken${run.state === "failed" ? ` (npx alta-flow retry ${id} takes it up again)` : ""}`);
    if (r.state !== "asking") fail(r.state === "waiting" ? `${key} is not asked yet: it waits for the steps before it (npx alta-flow status ${id})` : `${key} is ${r.state}, not waiting for an answer`);
    // Who answers is where the answer comes from: this command (never an option of it).
    const answer = prepareAnswer({ flow, run, key, dir: runDir(id), answer: given, by: "cli" });
    const ask = flow.steps.find(s => s.id === r.step)?.ask;
    const problem = answerProblem(flow.steps.find(s => s.id === r.step), answer);
    if (problem) fail(problem);
    if ((run.engine ?? "local") === "inngest") {
      keepAnswer({ flow, run, key, dir: runDir(id), answer });
      writeAnswer(id, key, answer);
      noteAnswer({ run: id, key, ask, answer, by: "cli" });
      // Inngest down: the answer is kept in the run; the worker tells it again once Inngest runs (alta-flow §8.2).
      try { await sendEvent("alta/flow.answer", { run: id, key }); out(`${key}: answer sent`); }
      catch (e) { out(`${key}: answer kept, not sent yet: ${String(e.message).replace(/: start it again/, ". Start it again")}. The run takes the answer by itself once Inngest and the worker run again; nothing to give again.`); }
    } else {
      const ap = await agentsProblem(flow, "local");
      if (ap.length) fail(ap.join("\n"));
      try { await engine.answer(id, key, answer); } catch (e) { fail(String(e.message)); }
      noteAnswer({ run: id, key, ask, answer, by: "cli" });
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
  case "retry": {
    const id = rest[0] ?? fail("retry <run> [--flow <folder>]", 2);
    const at = rest.indexOf("--flow");
    const from = at >= 0 ? (rest[at + 1] ?? fail("retry <run> --flow <folder>", 2)) : null;
    const before = loadRun(id) ?? fail(`no run ${id}`);
    const problem = R.retryProblem(before);
    // a run that waits for people and has no failed step takes the corrected flow for what comes next: nothing to retry
    if (from && problem && before.state === "asking") {
      try { replaceRunFlow(id, resolveFlowFolder(from)); } catch (e) { fail(String(e.message)); }
      out(`${id}: its next steps run the corrected flow (what was done stays)`);
      break;
    }
    if (problem) fail(problem);
    if (from) { try { replaceRunFlow(id, resolveFlowFolder(from)); } catch (e) { fail(String(e.message)); } }
    // On Inngest, a run that waits for people is held by its function: it is told, and takes the run up itself.
    if (before.engine === "inngest" && before.state === "asking") {
      writeRetry(id);
      await send("alta/flow.answer", { run: id, key: "_retry" });
      out(`${id}: taken up again by its engine (npx alta-flow status ${id})`);
      break;
    }
    if (before.engine !== "inngest") { const ap = await agentsProblem(runFlow(id).flow, "local"); if (ap.length) fail(ap.join("\n")); }
    let run;
    try { run = engine.retry(id); } catch (e) { fail(String(e.message)); }
    if (before.engine === "inngest") {
      const ids = await send("alta/flow.start", { run: id, flow: flowKey(run.flow.id, run.space) });
      if (ids?.[0]) saveEngineRef(id, { engine: "inngest", event: ids[0] });
    } else await engine.idle(id);
    show(engine.get(id));
    break;
  }
  case "resume": {
    engine.resume();
    for (const r of listRuns()) await engine.idle(r.id);
    for (const r of listRuns()) if (!["done", "failed", "cancelled"].includes(r.state)) show(r);
    break;
  }
  default:
    out(HELP);
    process.exit(cmd ? 2 : 0);
}
