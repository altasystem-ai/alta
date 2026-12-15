// Executor service.restart { id } (docs/standards/alta-chart-0.1.md §9, §13): restarts a service an installed chart
// owns, found in the services registry (~/.local/state/alta/services/<id>.json, server/lib/charts.mjs). It is one of
// the repairs a grant may run: it restarts what is there, never installs, never widens.
//
//   macOS   launchctl kickstart -k gui/<uid>/<label>
//   Linux   systemctl --user restart <unit>
//
// The label comes from the registry, never from the arguments: only a registered service is restarted. Nothing to undo.
// Proof: the check `service { id }`.

import { platform, userInfo } from "node:os";
import { bin } from "../lib/bins.mjs";
import { SERVICE_ID, service } from "../lib/charts.mjs";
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

function target(a) {
  const s = service(a.id);
  if (!s) return { error: `no service ${a.id} is registered` };
  const label = typeof s.label === "string" ? s.label : s.label?.[platform() === "darwin" ? "macos" : "linux"];
  const cmd = restartArgv(label);
  return cmd ? { owner: s.owner, cmd } : { error: `the service ${a.id} has no label for this system` };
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
    log?.(r.code === 0 ? `service ${a.id} restarted` : `restart of ${a.id} failed`);
    return r.code === 0 ? { ok: true } : { ok: false, error: r.stderrTail.at(-1) ?? `${t.cmd.program} ended with ${r.code}` };
  },
};
