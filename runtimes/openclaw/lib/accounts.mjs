// The verb `accounts` (alta-runtime §3, RFC 0039 §4), read only: the logins OpenClaw keeps for each mind, as its auth
// profiles, in its order. Two reads, both of OpenClaw's own documented commands, never a secret:
//
//   openclaw models auth list --json     the saved profiles: id, provider, type, email or name, until when one is held
//                                        (cooldownUntil, disabledUntil, blockedUntil of the whole profile), expiresAt
//   openclaw models status --json        the Claude Code route (`claude-cli`): Claude through the Mac's own Claude Code
//                                        sign-in, which keeps no profile of OpenClaw's, listed as one account
//
// The answer is keyed by Alta's provider ids: anthropic → claude, openai (a ChatGPT sign-in, not a key) → codex,
// google → gemini. A provider OpenClaw has no login for is left out. Cached 5 s, like the `model` check.

import { ocJson } from "./oc.mjs";

/** OpenClaw's provider of each mind that keeps logins. */
export const RUNTIME_PROVIDER = { claude: "anthropic", codex: "openai", gemini: "google" };
/** The profile id of the Claude Code route (no profile of OpenClaw's: the Mac's own sign-in). */
export const CLAUDE_CLI = "anthropic:claude-code";
const PLANS = { api_key: { en: "API key" }, token: { en: "Token" } };

const later = (...xs) => xs.filter(x => typeof x === "string" && !Number.isNaN(Date.parse(x))).sort().pop();

/**
 * Alta's answer from OpenClaw's two JSON documents (pure: tested on its own). `list`: `models auth list --json`;
 * `status`: `models status --json`; `now`: an ISO date.
 * @returns {Record<string, Array<{ id: string, who?: string, plan?: string, limitedUntil?: string, signedOut?: boolean }>>}
 */
export function accountsFrom(list, status, now = new Date().toISOString()) {
  /** @type {Record<string, any[]>} */
  const out = {};
  const profiles = Array.isArray(list?.profiles) ? list.profiles : [];
  for (const [mind, rp] of Object.entries(RUNTIME_PROVIDER)) {
    const mine = profiles.filter(p => p?.provider === rp && typeof p.id === "string" && (mind !== "codex" || p.type !== "api_key"));
    const rows = mine.map(p => {
      const held = later(p.cooldownUntil, p.disabledUntil, p.blockedScope === "model" ? undefined : p.blockedUntil);
      const expired = p.type === "token" && typeof p.expiresAt === "string" && Date.parse(p.expiresAt) <= Date.parse(now);
      const who = typeof p.email === "string" && p.email ? p.email : typeof p.displayName === "string" && p.displayName ? p.displayName : p.type === "api_key" ? "API key" : undefined;
      return { id: p.id, ...(who ? { who } : {}), ...(PLANS[p.type] ? { plan: PLANS[p.type].en } : {}), ...(held ? { limitedUntil: held } : {}), ...(expired ? { signedOut: true } : {}) };
    });
    const routes = Array.isArray(status?.auth?.runtimeAuthRoutes) ? status.auth.runtimeAuthRoutes : [];
    if (mind === "claude" && routes.some(r => r?.provider === "anthropic" && r?.runtime === "claude-cli") && !rows.some(r => r.id === CLAUDE_CLI))
      rows.unshift({ id: CLAUDE_CLI, who: "Claude Code" });
    if (rows.length) out[mind] = rows;
  }
  return out;
}

let memo = { at: 0, p: null };
/** Tests reset the cache between two states of the fake. */
export const forget = () => { memo = { at: 0, p: null }; };

/** The verb: `{ accounts: { <provider>: [...] } }`, or `{ accounts: {} }` when OpenClaw does not answer. */
export async function accounts() {
  if (memo.p && Date.now() - memo.at < 5000) return memo.p;
  const m = memo = { at: Date.now(), p: (async () => {
    const [l, s] = await Promise.all([ocJson(["models", "auth", "list", "--json"], { timeout: 20000 }), ocJson(["models", "status", "--json"], { timeout: 20000 })]);
    return { accounts: accountsFrom(l.json, s.json) };
  })() };
  m.p.then(() => { m.at = Date.now(); });
  return m.p;
}
