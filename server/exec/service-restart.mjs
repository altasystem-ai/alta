// Executor service.restart { id } (docs/standards/alta-chart-extensions-0.2.md §9, §13): restarts a service an installed chart
// owns, found in the services registry (~/.local/state/alta/services/<id>.json, server/lib/charts.mjs). It is one of
// the repairs a grant may run: it restarts what is there, never installs, never widens.
//
//   macOS   launchctl kickstart -k gui/<uid>/<label>
//           launchd no longer holds it (it was unloaded, an update of macOS dropped it): its own file,
//           ~/Library/LaunchAgents/<label>.plist, is loaded again (launchctl bootstrap gui/<uid> <file>), then started;
//           never one the owner paused (launchctl disable)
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
    const r = await runProgram(bin(t.cmd.program), t.cmd.args, { signal, timeoutMs: 60000 });
    if (r.code !== 0 && t.cmd.program === "launchctl") {
      const l = await load(t.label, signal);
      log?.(l.ok ? `service ${a.id} loaded again and started` : `restart of ${a.id} failed`);
      return l;
    }
    log?.(r.code === 0 ? `service ${a.id} restarted` : `restart of ${a.id} failed`);
    return r.code === 0 ? { ok: true } : { ok: false, error: r.stderrTail.at(-1) ?? `${t.cmd.program} ended with ${r.code}` };
  },
};
