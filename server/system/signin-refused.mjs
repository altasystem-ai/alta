// A turn of an agent failed because an account is signed out (the runtime's fact `turn.failed`, reason `signed-out`,
// server/runtimes/listen.mjs): the tool that keeps the account may still say "signed in". Each account the machine thinks
// with is then asked to its provider, once; one that is refused is read again at once, so the document says it and the
// guard asks the owner to sign in again.

import { core } from "../lib/core.mjs";
import { runCheck } from "../checks/index.mjs";
import { connectionInputs, installedReleases } from "./document.mjs";
import { readSignins, refusedOf, signinReleases, signinsOfRun } from "./signins.mjs";

const N = await core("charts/needs.ts");
const S = await core("runs/signin.ts");
/** An account that answered is not asked again before this, whatever else fails: each question goes to the mind. */
export const QUIET_MS = 30 * 60 * 1000;
const answered = new Map();

/** The tools that keep the accounts the machine's minds are signed in to, with a question that makes them answer. */
export function mindTools(releases) {
  const out = new Set();
  for (const r of signinReleases(releases)) for (const p of Object.values(r.bindings)) {
    const row = N.provider(p);
    if (row?.kind === "mind") for (const s of row.signins ?? []) if (S.signinTool(s.args?.tool)?.live) out.add(s.args.tool);
  }
  return [...out];
}

/** Asks them. Resolves to the tools whose account is refused now and was not known to be. Never rejects. */
export async function askSignedOut({ now = Date.now(), releases = installedReleases(), check = runCheck } = {}) {
  const found = [];
  for (const tool of mindTools(releases)) {
    if (refusedOf(tool) || now - (answered.get(tool) ?? -Infinity) < QUIET_MS) continue;
    try {
      const r = await check({ type: "signin", tool, live: true }, { home: undefined, map: null, bridges: null });
      if (refusedOf(tool)) found.push(tool);
      else if (r.status === "pass") answered.set(tool, now);
    } catch { /* asked again at the next one that fails */ }
  }
  if (found.length) {
    const only = found.map(tool => signinsOfRun("signin.cli", { tool }));
    try { await readSignins(releases, { only: tg => only.some(f => f(tg)), carries: connectionInputs().carries }); } catch { /* read at the next document */ }
  }
  return found;
}
