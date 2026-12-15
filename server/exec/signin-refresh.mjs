// Executor signin.refresh { tool } (docs/standards/alta-chart-0.1.md §13): the tool's own command that renews its
// session with what it already holds (`refresh` of its row in core/runs/signin.ts). No secret is typed, the account and
// the scopes stay the same. A tool without a verified `refresh` command is refused at validation: the repair is then
// never offered, the owner signs in again (a new sign-in is always asked).
//
//   run   <program> <refresh argv>      constant, from the core's table
//
// Nothing to undo. Proof: the check `signin { tool }`.

import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bin } from "../lib/bins.mjs";
import { runProgram } from "./proc.mjs";

const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
const S = await import(pathToFileURL(join(CORE, "runs", "signin.ts")).href);
const say = (en, fr) => ({ en, fr });

export default {
  id: "signin.refresh",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "tool").map(k => `unknown argument ${k}`);
    const t = S.signinTool(a?.tool);
    if (!t) p.push("tool: a tool of the sign-in table");
    else if (!t.refresh) p.push(`tool: ${a.tool} has no refresh command`);
    return p;
  },
  plan(a) {
    const t = S.signinTool(a.tool);
    return {
      summary: `Renew the ${a.tool} session`,
      title: say(`Renew the ${t.product} session`, `Renouveler la session ${t.product}`),
      body: say(
        `${t.product} renews its session with what it already holds: same account, same access, nothing to type.`,
        `${t.product} renouvelle sa session avec ce qu'il a déjà : même compte, mêmes accès, rien à taper.`),
      command: [t.program, ...t.refresh.argv].join(" "),
      writes: [say(`${t.product}'s own session`, `la session de ${t.product}`)],
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log } = {}) {
    const t = S.signinTool(a.tool);
    const r = await runProgram(bin(t.program), [...t.refresh.argv], { signal, timeoutMs: 120000 });
    log?.(r.code === 0 ? `${a.tool} session renewed` : `${a.tool} refresh failed`);
    return r.code === 0 ? { ok: true } : { ok: false, error: `${t.program} ended with ${r.code}` };
  },
};
