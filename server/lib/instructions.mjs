// The engine's rules in the main agent's instructions file (engine/scripts/run/alta-instructions): what the check
// `instructions` reads (`check`, read only) and what the repair `instructions.restore` runs (`repair`). Both go
// through the engine's own command, so the check, the repair and the install's step M1 share one plan
// (engine/lib/alta_instructions.py). Argv only, never a shell; the runtime's folder comes from its adapter
// (`engineEnv`, alta-runtime §2.3). The answer (alta.instructions/1) names modules and states, never a path.
//
//   instructionsCommand()   { cmd, pre } of the command: on PATH (the fake of the tests), else the engine this server
//                           runs engine commands from (never inside the Mac app), else the base's clone; null when
//                           none is found, { cmd: null, missing } when python3.13 is missing
//   instructions(mode)      the command's answer, or { status: "error", error } when it did not give one

import { existsSync } from "node:fs";
import { join } from "node:path";
import { engineEnv, engineRoots, insideApp } from "./alta-os.mjs";
import { bin } from "./bins.mjs";
import { HOME } from "./paths.mjs";
import { assertSandbox } from "./sandbox.mjs";
import { lastJson, runProgram } from "../exec/proc.mjs";

export const SCHEMA = "alta.instructions/1";
const TIMEOUT_MS = { check: 20000, repair: 60000 };

export function instructionsCommand() {
  const onPath = bin("alta-instructions");
  if (onPath.includes("/") && !insideApp(onPath)) return { cmd: onPath, pre: [] };
  for (const root of engineRoots()) {
    const script = join(root, "engine", "scripts", "run", "alta-instructions");
    if (!existsSync(script)) continue;
    assertSandbox({ home: HOME, programs: [script] });
    const py = bin("python3.13");
    if (py.includes("/")) return { cmd: py, pre: ["-I", script] };
    return { cmd: null, missing: "python3.13" };
  }
  return null;
}

/** @param {"check" | "repair"} mode @param {{ signal?: AbortSignal, patience?: number }} [opts] */
export async function instructions(mode, { signal, patience = 1 } = {}) {
  const c = instructionsCommand();
  if (!c?.cmd) return { status: "error", error: c?.missing ? `${c.missing} is missing` : "the engine's alta-instructions was not found", notFound: true };
  const r = await runProgram(c.cmd, [...c.pre, mode, "--json"], { signal, noStdin: true, timeoutMs: TIMEOUT_MS[mode] * patience, env: await engineEnv(), maxOut: 256 * 1024 });
  const j = lastJson(r.stdout);
  if (!j || j.schema !== SCHEMA || j.mode !== mode) {
    return { status: "error", error: r.timedOut ? "it took too long" : r.aborted ? "cancelled" : `alta-instructions ended with ${r.code} without its answer` };
  }
  return j;
}

/** The modules whose block is not ok, in the engine's order: words the check and the repair say. */
export const notOk = j => (Array.isArray(j?.blocks) ? j.blocks : []).filter(b => b?.state !== "ok").map(b => `${String(b?.module ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 40)} ${String(b?.state ?? "").replace(/[^a-z]/g, "").slice(0, 12)}`);
