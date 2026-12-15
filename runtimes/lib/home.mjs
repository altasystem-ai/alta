// Where a runtime keeps its state (docs/standards/alta-runtime-0.1.md §2.3), for the adapters: the manifest's `home`,
// or, when the owner chose a profile (the server's --runtime-profile, lent to every verb as `ctx.profile`), the home of
// that profile from the manifest's `profile` block. `~/` is the home folder the server runs in (ALTA_USER_HOME in tests).
// Every path an adapter writes or reads under the runtime's state starts here; no adapter writes its home literally.

import { join } from "node:path";
import { HOME, RUNTIME_PROFILE } from "../../server/lib/paths.mjs";

/**
 * What the server lends a verb or an executor's run and undo (server/exec/proc.mjs RunCtx), with what an adapter is
 * also given: the secrets typed in the card, the runtime profile, the host's services.
 * @typedef {import("../../server/exec/proc.mjs").RunCtx & { secrets?: Record<string, string | Buffer>, profile?: string, host?: any }} RunCtx
 */

const PROFILE = /^[a-z][a-z0-9-]{0,31}$/;
const expand = (p, home) => (p.startsWith("~/") ? join(home, p.slice(2)) : p === "~" ? home : p);

/**
 * The runtime's home: { home (absolute), shown (as the manifest writes it, for a plan card), profile?, env? }. Throws
 * (code RuntimeProfile) when a profile is asked of a runtime that has none, or its name is malformed.
 * @returns {{ home: string, shown: string, profile?: string, env?: string }}
 */
export function runtimeHome(manifest, profile = RUNTIME_PROFILE, home = HOME) {
  if (profile === null || profile === undefined || profile === "") return { home: expand(manifest.home, home), shown: manifest.home };
  if (!PROFILE.test(profile)) throw Object.assign(new Error(`runtime profile ${profile}: a lowercase name`), { code: "RuntimeProfile" });
  if (!manifest.profile?.home) throw Object.assign(new Error(`the runtime ${manifest.id} has no profiles (asked: ${profile})`), { code: "RuntimeProfile" });
  const shown = manifest.profile.home.split("{profile}").join(profile);
  return { home: expand(shown, home), shown, profile, ...(manifest.profile.env ? { env: manifest.profile.env } : {}) };
}

/** The environment a program of the runtime runs with so that it uses the same install: { <profile.env>: profile } or {}. */
export function profileEnv(manifest, profile = RUNTIME_PROFILE) {
  const h = runtimeHome(manifest, profile);
  return h.profile && h.env ? { [h.env]: h.profile } : {};
}

/** The answer of `locate` about the runtime itself: { home, profile? }. */
export function locateRuntime(manifest, ctx = {}) {
  const h = runtimeHome(manifest, ctx.profile ?? RUNTIME_PROFILE);
  return { home: h.home, ...(h.profile ? { profile: h.profile } : {}) };
}
