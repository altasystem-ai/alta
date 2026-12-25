// The engine's own automations against its templates (`alta-bootstrap automations check|repair --json`, RFC 0078): what
// the check `automations` reads and what the repair `automations.follow` runs. The engine's command alone knows what it
// wrote in each automation, so the check, the repair and the install share one plan. Argv only, never a shell. The
// answer (alta.automations/1) names keys, agents and counts, never a text or a command.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { engineEnv, engineRoots, insideApp } from "./alta-os.mjs";
import { bin } from "./bins.mjs";
import { HOME } from "./paths.mjs";
import { assertSandbox } from "./sandbox.mjs";
import { lastJson, runProgram } from "../exec/proc.mjs";

export const SCHEMA = "alta.automations/1";
const TIMEOUT_MS = { check: 60_000, repair: 5 * 60_000 };

/** { cmd, pre } of the engine's command, { cmd: null, missing } without its Python, or null when the engine is not here. */
export function followCommand() {
  const onPath = bin("alta-bootstrap");
  if (onPath.includes("/") && !insideApp(onPath)) return { cmd: onPath, pre: [] };
  for (const root of engineRoots()) {
    const script = join(root, "engine", "scripts", "install", "alta-bootstrap");
    if (!existsSync(script)) continue;
    assertSandbox({ home: HOME, programs: [script] });
    const py = bin("python3.13");
    return py.includes("/") ? { cmd: py, pre: ["-I", script] } : { cmd: null, missing: "python3.13" };
  }
  return null;
}

/** @param {"check" | "repair"} mode @param {{ signal?: AbortSignal, patience?: number }} [opts] */
export async function follow(mode, { signal, patience = 1 } = {}) {
  const c = followCommand();
  if (!c?.cmd) return { status: "error", error: c?.missing ? `${c.missing} is missing` : "the engine is not on this machine" };
  const r = await runProgram(c.cmd, [...c.pre, "automations", mode, "--json"], { signal, noStdin: true, timeoutMs: TIMEOUT_MS[mode] * patience, env: await engineEnv(), maxOut: 256 * 1024 });
  const j = lastJson(r.stdout);
  if (!j || j.schema !== SCHEMA || j.mode !== mode) return { status: "error", error: r.timedOut ? "it took too long" : r.aborted ? "cancelled" : `alta-bootstrap ended with ${r.code} without its answer` };
  return j;
}

/** The two proofs of one round read one answer: a check is kept a few seconds, and forgotten by a repair. */
const KEPT_MS = 10_000;
let last = null;
export function read(patience) {
  if (!last || Date.now() - last.at > KEPT_MS) last = { at: Date.now(), answer: follow("check", { patience }) };
  return last.answer;
}
export const forget = () => { last = null; };
