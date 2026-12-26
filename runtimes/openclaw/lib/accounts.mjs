// The verb `accounts` (alta-runtime §3, RFC 0039 §4), read only: the logins OpenClaw keeps for each mind, as its auth
// profiles, in its order. Two reads, both of OpenClaw's own documented commands, never a secret:
//
//   openclaw models auth list --json     the saved profiles: id, provider, type, email or name, until when one is held
//                                        (cooldownUntil, disabledUntil, blockedUntil of the whole profile), expiresAt
//   openclaw models auth order get --provider <p> --json
//                                        the order OpenClaw uses a provider's profiles in (`auth list` keeps the order
//                                        they were saved in, not this one)
//   openclaw models status --json        the Claude Code route (`claude-cli`): Claude through the Mac's own Claude Code
//                                        sign-in, which keeps no profile of OpenClaw's, listed as one account
//
// The answer is keyed by Alta's provider ids: anthropic → claude, openai (a ChatGPT sign-in, not a key) → codex,
// google → gemini. Claude and ChatGPT are always listed (an empty list: no login OpenClaw can use); Gemini with no
// login is left out. Cached 5 s, like the `model` check.

import { ocJson } from "./oc.mjs";

/** OpenClaw's provider of each mind that keeps logins. */
export const RUNTIME_PROVIDER = { claude: "anthropic", codex: "openai", gemini: "google" };
/** The minds the agents reach only through OpenClaw's own logins: listed even with none. */
export const KEPT = ["claude", "codex"];
/**
 * A route through another program's own sign-in (`auth.runtimeAuthRoutes` of `models status`: Claude through Claude
 * Code, ChatGPT through Codex) keeps no profile of OpenClaw's: it is listed as one account `<provider>:route-<runtime>`,
 * never put in OpenClaw's order, never signed out from here.
 */
export const ROUTE = ":route-";
export const isRoute = id => typeof id === "string" && id.includes(ROUTE);
const ROUTE_WHO = { "claude-cli": "Claude Code", codex: "Codex", "codex-cli": "Codex" };
/** A login with no email nor name: the name of its profile (`google:account-2` → `account-2`), so two keys differ. */
const nameOf = id => (typeof id === "string" && id.includes(":") ? id.slice(id.indexOf(":") + 1) : undefined);

/** The agent whose auth store is the shared one every other agent reads through (OpenClaw's main agent). */
export const AUTH_AGENT = "main";
const PLANS = { api_key: { en: "API key" }, token: { en: "Token" } };

const later = (...xs) => xs.filter(x => typeof x === "string" && !Number.isNaN(Date.parse(x))).sort().pop();

/**
 * Alta's answer from OpenClaw's two JSON documents (pure: tested on its own). `list`: `models auth list --json`;
 * `status`: `models status --json`; `now`: an ISO date.
 * @returns {Record<string, Array<{ id: string, who?: string, plan?: string, limitedUntil?: string, signedOut?: boolean }>>}
 */
export function accountsFrom(list, status, now = new Date().toISOString(), orders = {}) {
  /** @type {Record<string, any[]>} */
  const out = {};
  const profiles = Array.isArray(list?.profiles) ? list.profiles : [];
  for (const [mind, rp] of Object.entries(RUNTIME_PROVIDER)) {
    const order = Array.isArray(orders[rp]) ? orders[rp] : [];
    const rank = p => { const i = order.indexOf(p.id); return i < 0 ? order.length + profiles.indexOf(p) : i; };
    const mine = profiles.filter(p => p?.provider === rp && typeof p.id === "string" && (mind !== "codex" || p.type !== "api_key")).sort((a, b) => rank(a) - rank(b));
    const rows = mine.map(p => {
      const held = later(p.cooldownUntil, p.disabledUntil, p.blockedScope === "model" ? undefined : p.blockedUntil);
      const expired = p.type === "token" && typeof p.expiresAt === "string" && Date.parse(p.expiresAt) <= Date.parse(now);
      const who = typeof p.email === "string" && p.email ? p.email : typeof p.displayName === "string" && p.displayName ? p.displayName : nameOf(p.id);
      return { id: p.id, ...(who ? { who } : {}), ...(PLANS[p.type] ? { plan: PLANS[p.type].en } : {}), ...(held ? { limitedUntil: held } : {}), ...(expired ? { signedOut: true } : {}) };
    });
    const routes = Array.isArray(status?.auth?.runtimeAuthRoutes) ? status.auth.runtimeAuthRoutes : [];
    for (const r of routes.filter(r => r?.provider === rp && typeof r.runtime === "string" && /^[a-z][a-z0-9-]{0,30}$/.test(r.runtime)).reverse())
      if (!rows.some(x => x.id === `${rp}${ROUTE}${r.runtime}`)) rows.unshift({ id: `${rp}${ROUTE}${r.runtime}`, who: ROUTE_WHO[r.runtime] ?? r.runtime });
    // Claude and ChatGPT are used by the agents only through a login OpenClaw holds: with none, an empty list says
    // so (a sign-in of Claude Code or Codex alone, which OpenClaw does not use, is not an account of it). Gemini's key
    // may be held by Alta's own key store, which OpenClaw reads too: with no login it is left out.
    if (rows.length || KEPT.includes(mind)) out[mind] = rows;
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
    // One after the other: OpenClaw's local store answers one reader at a time.
    // `--agent main`: with several agents OpenClaw asks which store; the main agent's is the shared one.
    const l = await ocJson(["models", "auth", "list", "--agent", AUTH_AGENT, "--json"], { timeout: 20000 });
    const s = await ocJson(["models", "status", "--agent", AUTH_AGENT, "--json"], { timeout: 20000 });
    const held = new Set((Array.isArray(l.json?.profiles) ? l.json.profiles : []).map(p => p?.provider));
    /** @type {Record<string, string[]>} */
    const orders = {};
    for (const rp of Object.values(RUNTIME_PROVIDER)) if (held.has(rp)) {
      const o = await ocJson(["models", "auth", "order", "get", "--provider", rp, "--agent", AUTH_AGENT, "--json"], { timeout: 20000 });
      if (Array.isArray(o.json?.order)) orders[rp] = o.json.order.filter(x => typeof x === "string");
    }
    return { accounts: accountsFrom(l.json, s.json, new Date().toISOString(), orders) };
  })() };
  m.p.then(() => { m.at = Date.now(); });
  return m.p;
}
