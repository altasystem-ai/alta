// One instance of a step, done: the bridge between the pure run rules (core/flows/run.ts) and the doers. Both engines
// (local.mjs here, runners/inngest/) call `doStep` for an agent or a script step, and `answerOf` for a person's answer.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { doAgent, doScript } from "./doers.mjs";
import { changedInRun } from "./store.mjs";
import { keepSkill } from "../skills/store.mjs";

const F = await core("flows/flow.ts");
const R = await core("flows/run.ts");
export { F, R };

/**
 * `R.settle`, then what the engine itself does when that ends the run done: each folder the flow names in `skills`
 * goes to the machine's store of skills as a new revision (alta-flow §2, alta-skill-0.1). `dir`: the run's folder.
 * The same run never adds two revisions, so an engine that plays its steps again gets the same answer.
 */
export function settled(flow, run, key, outcome, at, dir) {
  const next = R.settle(flow, run, key, outcome, at);
  if (next.state !== "done" || run.state === "done" || !flow.skills?.length) return next;
  // A skill whose step did not run (its `when`) is not there to keep.
  const written = name => next.steps[flow.steps.find(s => (s.writes ?? []).includes(name))?.id]?.state === "done";
  const kept = flow.skills.filter(written).map(name => ({ name, ...keepSkill(join(dir, "work", name), { flow: flow.id, run: run.id, at }) }));
  return R.delivered(next, kept, at);
}

const DEFAULT_TIMEOUT_MS = 60 * 60 * 1000;

/**
 * Does the instance `key` of `run` (an agent or a script step), with the flow folder `flowDir` (the run's copy) and
 * the run's folder `dir`. `agents`: how agents are reached (doers.mjs `doAgent` `via`). Never throws.
 */
export async function doStep({ flow, flowDir, dir, run, key, agents, signal }) {
  try {
    const r = run.steps[key];
    const step = flow.steps.find(s => s.id === r.step);
    const timeoutMs = F.durationMs(step.timeout) ?? DEFAULT_TIMEOUT_MS;
    const parse = text => R.parseAnswer(text, !!step.verdict);
    // What runs is the run's copy of the flow, as it was when the run took it: a file changed there since never runs.
    const changed = changedInRun(run.id);
    if (changed.length) return { ok: false, final: true, error: `the run's copy of the flow changed since it was taken (${changed.slice(0, 5).join(", ")}): it does not run; npx alta-flow retry ${run.id} --flow <folder> takes the flow again, approved` };
    const input = R.scriptInput(flow, run, key, dir);
    // Folder times may be kept to the second: a file written in the second the step began counts as written by it.
    const since = Math.floor(Date.now() / 1000) * 1000;
    const written = outcome => listsWritten(flow, step, dir, wroteSince(outcome, input, since));
    if (step.by === "script") {
      const secret = step.service ? flow.services?.find(s => s.id === step.service)?.secret : undefined;
      return written(await doScript({ flowDir, step, secret, input, timeoutMs, parse, signal }), input);
    }
    if (step.by === "agent") {
      const brief = readFileSync(join(flowDir, step.brief), "utf8");
      const text = R.agentMessage(flow, run, key, dir, brief, filesIn);
      return written(await doAgent({ via: agents, chart: flow.chart, flowDir, step, input, text, session: R.sessionOf(run, key), timeoutMs, parse, signal }), input);
    }
    return { ok: false, error: `${key}: a person's step is not done by the engine` };
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e) };
  }
}

/** The files under a folder, relative names, sorted (dot files left out); null when the path is not a folder. */
export function filesIn(folder) {
  try { if (!statSync(folder).isDirectory()) return null; } catch { return null; }
  const out = [];
  const walk = (d, rel) => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith(".")) continue;
      if (e.isDirectory()) walk(join(d, e.name), `${rel}${e.name}/`);
      else if (e.isFile()) out.push(`${rel}${e.name}`);
      if (out.length > 10000) return;
    }
  };
  walk(folder, "");
  return out;
}

/**
 * A step that says it is done has written what it names (alta-flow §6): each of its `writes` holds a file written since
 * the step began. A step sent back finds its last round's files in place, to start from them; leaving them as they were
 * is not doing the work again. An agent that may not write, or a script that forgot, is a failed attempt with its
 * reason, never a step done with nothing new in it.
 */
function wroteSince(outcome, input, since) {
  if (!outcome?.ok) return outcome;
  const fresh = d => (filesIn(d) ?? []).some(f => { try { return statSync(join(d, f)).mtimeMs >= since; } catch { return false; } });
  const stale = Object.entries(input.writes ?? {}).filter(([, d]) => !fresh(d)).map(([name]) => name);
  return stale.length ? { ok: false, error: `the step wrote nothing new under ${stale.join(", ")}` } : outcome;
}

/**
 * A step that writes a list (a name a later step's `each` names, alta-flow §4) left `items.json` in its folder: the
 * items go with its outcome, so the run's rules make one instance per item. A file that is missing or is not a list is
 * a failed attempt with its reason: a retry, or a round more, may write it right.
 */
function listsWritten(flow, step, dir, outcome) {
  if (!outcome?.ok) return outcome;
  const items = {};
  for (const [name, w] of F.listsOf(flow)) {
    if (w !== step.id) continue;
    let doc;
    try { doc = JSON.parse(readFileSync(join(dir, "work", name, F.LIST_FILE), "utf8")); }
    catch { return { ok: false, error: `the step wrote no list under ${name}: ${F.LIST_FILE} is missing or is not JSON` }; }
    const got = F.listItems(doc);
    if (got.problem) return { ok: false, error: `${name}: ${got.problem}` };
    items[name] = got.items;
  }
  return Object.keys(items).length ? { ...outcome, items } : outcome;
}

/**
 * A person's answer to an `asking` instance, as an Outcome. review: `{ decision: "yes" | "no", comment? }`;
 * files: `{ files: [paths] }` (copied into the step's folder by the caller first); text: `{ text }` (written by the caller).
 */
export function answerOf(step, answer) {
  if (!answer || typeof answer !== "object") return { ok: false, error: "no answer" };
  if (step.ask === "review") {
    if (answer.decision !== "yes" && answer.decision !== "no") return { ok: false, error: "decision must be yes or no" };
    if (answer.decision === "no" && !String(answer.comment ?? "").trim()) return { ok: false, error: "a no says what to change (comment)" };
    return { ok: true, verdict: answer.decision, ...(answer.comment ? { comment: String(answer.comment) } : {}), by: answer.by ? String(answer.by) : "human" };
  }
  return { ok: true, note: answer.note ? String(answer.note).slice(0, 300) : step.ask === "files" ? "files given" : "text given", by: answer.by ? String(answer.by) : "human" };
}

/** Why a person's answer cannot be taken (null: it can). */
export function answerProblem(step, answer) {
  if (!answer || typeof answer !== "object") return "no answer";
  if (step.ask === "review") {
    if (answer.decision !== "yes" && answer.decision !== "no") return "decision must be yes or no";
    if (answer.decision === "no" && !String(answer.comment ?? "").trim()) return "a no says what to change (comment)";
  }
  if (step.ask === "files" && !(Array.isArray(answer.files) && answer.files.length && answer.files.every(f => typeof f === "string"))) return "files: a list of paths";
  if (step.ask === "text" && !(typeof answer.text === "string" && answer.text.trim())) return "text: the answer";
  return null;
}

/** Puts what a person gave where the step writes: the files copied into its first `writes` folder, a text as `text.md`. */
export async function keepAnswer({ flow, run, key, dir, answer }) {
  const { cpSync, mkdirSync, writeFileSync, existsSync, statSync } = await import("node:fs");
  const { basename } = await import("node:path");
  const step = flow.steps.find(s => s.id === run.steps[key].step);
  const io = R.ioOf(flow, run, key);
  const first = Object.values(io.writes)[0];
  if (!first) return;
  const into = join(dir, first);
  mkdirSync(into, { recursive: true });
  if (step.ask === "files") for (const f of answer.files) {
    if (!existsSync(f) || !statSync(f).isFile()) throw new Error(`no file ${f}`);
    cpSync(f, join(into, basename(f)));
  }
  if (step.ask === "text") writeFileSync(join(into, "text.md"), String(answer.text));
}
