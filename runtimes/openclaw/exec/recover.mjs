// Repair runtime.recover of OpenClaw (was gateway.recover) (docs/standards/alta-chart-extensions-0.2.md §13): the engine's recovery of a Gateway whose lock is held
// by a process that died (engine/scripts/run/pulse.py `gateway-recover`). Every safety check is the engine's own: no
// holder, a live holder, an update or a doctor running, a listener on the port… and it refuses (exit 3), changing
// nothing. Only when all hold does it clear the lock once and restart the Gateway through the app that hosts it.
//
//   run   python3.13 <engine>/scripts/run/pulse.py gateway-recover
//
// The engine is the one shipped with the game, or the Alta OS checkout (as alta-step is found, ./alta.mjs). Nothing to
// undo. Proof: the step's own check (`service`, `config gateway…`).

import { existsSync } from "node:fs";
import { join } from "node:path";
import { bin } from "../../../server/lib/bins.mjs";
import { HOME, ROOT } from "../../../server/lib/paths.mjs";
import { runProgram } from "../../../server/exec/proc.mjs";

const say = (en, fr) => ({ en, fr });
const EXIT = { 0: "ok", 1: "failed", 3: "refused" };

/** The engine's pulse.py, or null. */
export function pulseScript() {
  for (const root of [ROOT, join(HOME, "alta_system", "alta-os")]) {
    const p = join(root, "engine", "scripts", "run", "pulse.py");
    if (existsSync(p)) return p; // an argument of python3.13, which the sandbox checks (bins.mjs)
  }
  return null;
}

export default {
  id: "runtime.recover",
  validate(a) { return Object.keys(a ?? {}).map(k => `unknown argument ${k}`); },
  async probe() { return { script: pulseScript(), python: bin("python3.13").includes("/") }; },
  plan(_a, probe) {
    return {
      summary: "Recover the Gateway",
      title: say("Get the Gateway going again", "Relancer la Gateway"),
      body: say(
        "When the Gateway's lock is held by a program that is gone, the engine clears it once and restarts the Gateway through its app. If anything looks alive or busy, it refuses and changes nothing.",
        "Quand le verrou de la Gateway est tenu par un programme disparu, le moteur le libère une fois et relance la Gateway par son app. Si quelque chose semble vivant ou occupé, il refuse et ne change rien."),
      command: "python3.13 pulse.py gateway-recover",
      writes: [say("the Gateway's lock, and the Gateway itself", "le verrou de la Gateway, et la Gateway elle-même")],
      ...(!probe?.script ? { blocked: say("The engine is not on this machine.", "Le moteur n'est pas sur cette machine.") }
        : !probe?.python ? { blocked: say("Python 3.13 is missing.", "Python 3.13 manque.") } : {}),
    };
  },
  /**
   * @param {any} _a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(_a, { signal, log } = {}) {
    const script = pulseScript();
    if (!script) return { ok: false, error: "the engine is not on this machine" };
    const r = await runProgram(bin("python3.13"), [script, "gateway-recover"], { signal, timeoutMs: 10 * 60 * 1000, lines: "both" });
    const how = EXIT[r.code] ?? "failed";
    log?.(`gateway recover: ${how}`);
    if (r.code === 0) return { ok: true };
    return { ok: false, error: how === "refused" ? "the engine refused: the Gateway's lock does not look abandoned" : (r.stderrTail.at(-1) ?? `pulse.py ended with ${r.code}`) };
  },
};
