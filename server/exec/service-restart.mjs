// Executor service.restart { id } (docs/standards/alta-chart-extensions-0.2.md §9, §13): restarts a service an installed chart
// owns, found in the services registry (~/.local/state/alta/services/<id>.json, server/lib/charts.mjs). It is one of
// the repairs a grant may run: it restarts what is there, never installs, never widens.
//
//   macOS   launchctl kickstart -k gui/<uid>/<label>
//           launchd no longer holds it (it was unloaded, an update of macOS dropped it): its own file,
//           ~/Library/LaunchAgents/<label>.plist, is loaded again (launchctl bootstrap gui/<uid> <file>), then started;
//           never one the owner paused (launchctl disable)
//           a frozen program does not stop when asked: launchd kills it after a while, longer than the command is
//           waited for. The restart goes on without it, and is done once the service runs under another process
//   Linux   systemctl --user restart <unit>
//
// The label comes from the registry, never from the arguments: only a registered service is restarted. Nothing to undo.
// Proof: the check `service { id }`.

import { existsSync } from "node:fs";
import { platform, userInfo } from "node:os";
import { join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { SERVICE_ID, service } from "../lib/charts.mjs";
import { HOME } from "../lib/paths.mjs";
import { runProgram } from "./proc.mjs";

const LABEL = /^[A-Za-z0-9][A-Za-z0-9._@-]{0,120}$/;
const say = (en, fr) => ({ en, fr });
const uid = () => { try { return userInfo().uid; } catch { return process.getuid?.() ?? 501; } };

/** The command that restarts `label` on this system, or null. */
export function restartArgv(label, os = platform()) {
  if (!LABEL.test(String(label ?? ""))) return null;
  if (os === "darwin") return { program: "launchctl", args: ["kickstart", "-k", `gui/${uid()}/${label}`] };
  if (os === "linux") return { program: "systemctl", args: ["--user", "restart", label] };
  return null;
}

/** How long a restart is waited for: the command itself, then the new process when launchd still stops the old one. */
export const WAIT = { commandMs: 60_000, processMs: 90_000, everyMs: 2000 };

/** What launchd says of `label`: held or not, and the process that runs it now. */
async function held(label, signal) {
  const r = await runProgram(bin("launchctl"), ["print", `gui/${uid()}/${label}`], { signal, timeoutMs: 10_000 });
  return { held: r.code === 0, pid: r.code === 0 ? /^\s*pid = (\d+)/m.exec(r.stdout)?.[1] : undefined };
}
/** Whether the service runs under another process than `before`, waited for. */
async function replaced(label, before, signal) {
  for (const end = Date.now() + WAIT.processMs; !signal?.aborted; await new Promise(r => setTimeout(r, WAIT.everyMs))) {
    const { pid } = await held(label, signal);
    if (pid && pid !== before) return true;
    if (Date.now() >= end) break;
  }
  return false;
}

/** launchd does not hold `label`: loads its own file again and starts it; { ok, error? }. */
async function load(label, signal) {
  const gui = `gui/${uid()}`, run = args => runProgram(bin("launchctl"), args, { signal, timeoutMs: 60000, lines: "both" });
  const file = join(HOME, "Library", "LaunchAgents", `${label}.plist`);
  if (!existsSync(file)) return { ok: false, error: `${label} is not loaded, and its file is gone` };
  const off = await run(["print-disabled", gui]);
  if (off.stdout.split("\n").some(l => l.includes(`"${label}"`) && /=> (disabled|true)/.test(l))) return { ok: false, error: `${label} is paused by its owner` };
  const r = await run(["bootstrap", gui, file]);
  if (r.code !== 0) return { ok: false, error: r.stderrTail.at(-1) ?? `launchctl ended with ${r.code}` };
  const s = await run(["kickstart", `${gui}/${label}`]);
  return s.code === 0 ? { ok: true } : { ok: false, error: s.stderrTail.at(-1) ?? `launchctl ended with ${s.code}` };
}

function target(a) {
  const s = service(a.id);
  if (!s) return { error: `no service ${a.id} is registered` };
  const label = typeof s.label === "string" ? s.label : s.label?.[platform() === "darwin" ? "macos" : "linux"];
  const cmd = restartArgv(label);
  return cmd ? { owner: s.owner, label, cmd } : { error: `the service ${a.id} has no label for this system` };
}

export default {
  id: "service.restart",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "id").map(k => `unknown argument ${k}`);
    if (typeof a?.id !== "string" || !SERVICE_ID.test(a.id)) p.push("id: a service id");
    return p;
  },
  probe: async a => target(a),
  plan(a, probe) {
    return {
      summary: `Restart the service ${a.id}`,
      title: say(`Restart ${a.id}`, `Redémarrer ${a.id}`),
      body: say(
        `The service ${a.id} stops and starts again, as the system does at login. Nothing else changes.`,
        `Le service ${a.id} s'arrête et redémarre, comme le système le fait à la connexion. Rien d'autre ne change.`),
      ...(probe?.cmd ? { command: [probe.cmd.program, ...probe.cmd.args].join(" ") } : {}),
      writes: [say(`the running service ${a.id}`, `le service ${a.id} en cours`)],
      ...(probe?.error ? { blocked: say(`Not possible: ${probe.error}.`, `Pas possible : ${probe.error}.`) } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log } = {}) {
    const t = target(a);
    if (t.error) return { ok: false, error: t.error };
    const mac = t.cmd.program === "launchctl", before = mac ? (await held(t.label, signal)).pid : undefined;
    const r = await runProgram(bin(t.cmd.program), t.cmd.args, { signal, timeoutMs: WAIT.commandMs });
    if (mac && r.timedOut) {
      const ok = await replaced(t.label, before, signal);
      log?.(ok ? `service ${a.id} restarted, its old process ended by the system` : `restart of ${a.id} failed`);
      return ok ? { ok: true } : { ok: false, error: `${t.label} did not start again in time` };
    }
    // One launchd still holds has its own error: loading it a second time would only hide it.
    if (r.code !== 0 && mac && !(await held(t.label, signal)).held) {
      const l = await load(t.label, signal);
      log?.(l.ok ? `service ${a.id} loaded again and started` : `restart of ${a.id} failed`);
      return l;
    }
    log?.(r.code === 0 ? `service ${a.id} restarted` : `restart of ${a.id} failed`);
    return r.code === 0 ? { ok: true } : { ok: false, error: r.stderrTail.at(-1) ?? `${t.cmd.program} ended with ${r.code}` };
  },
};
