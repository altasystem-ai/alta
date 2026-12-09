// One instance of a step, done: the bridge between the pure run rules (core/flows/run.ts) and the doers. Both engines
// (local.mjs here, runners/inngest/) call `doStep` for an agent or a script step, and `answerOf` for a person's answer.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { doAgent, doScript } from "./doers.mjs";

const F = await core("flows/flow.ts");
const R = await core("flows/run.ts");
export { F, R };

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
    const input = R.scriptInput(flow, run, key, dir);
    if (step.by === "script") {
      const secret = step.service ? flow.services?.find(s => s.id === step.service)?.secret : undefined;
      return await doScript({ flowDir, step, secret, input, timeoutMs, parse, signal });
    }
    if (step.by === "agent") {
      const brief = readFileSync(join(flowDir, step.brief), "utf8");
      const text = R.agentMessage(flow, run, key, dir, brief);
      return await doAgent({ via: agents, chart: flow.chart, step, input, text, timeoutMs, parse, signal });
    }
    return { ok: false, error: `${key}: a person's step is not done by the engine` };
  } catch (e) {
    return { ok: false, error: String(e?.message ?? e) };
  }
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
