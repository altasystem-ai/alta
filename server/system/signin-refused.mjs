// A turn of an agent failed because an account is signed out (the runtime's fact `turn.failed`, reason `signed-out`,
// server/runtimes/listen.mjs): the tool that keeps the account may still say "signed in". Each account the machine thinks
// with is then asked to its provider, once; one that is refused is read again at once, so the document says it and the
// guard asks the owner to sign in again.

import { core } from "../lib/core.mjs";
import { runCheck } from "../checks/index.mjs";
import { connectionInputs, installedReleases } from "./document.mjs";
import { readSignins, refusedOf, signinReleases, signinsOfRun, signinTargets } from "./signins.mjs";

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

/**
 * The owner asks whether the accounts still work (the button that checks the sign-ins): each account signed in is asked to
 * its provider now, whatever was known. A tool's own status cannot tell a token its provider revoked. What they answer is
 * kept (`noteRefused`), for the reading that follows. Never rejects.
 * @param {{ releases?: any[], carries?: (p: any) => boolean, check?: (k: any, env: any) => Promise<any> }} [opts]
 */
export async function askAccounts({ releases = installedReleases(), carries, check = runCheck } = {}) {
  const asks = new Map();
  for (const { check: p } of signinTargets(signinReleases(releases), carries)) {
    if (p.type === "signin" && S.signinTool(p.tool ?? p.mind)?.live) asks.set(`signin:${p.tool ?? p.mind}`, { type: "signin", tool: p.tool ?? p.mind, live: true });
    if (p.type === "account") asks.set(`account:${p.service}`, { type: "account", service: p.service, live: true });
  }
  await Promise.all([...asks.values()].map(k => check(k, { home: undefined, map: null, bridges: null }).catch(() => null)));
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
