// The manifests of the adapters of this build (runtimes/<id>/runtime.json), read as data, with no adapter code loaded,
// in the registry's order: the order core/runtimes/registry.gen.ts lists them (`npm run runtimes:gen`), the runtime
// preferred when nothing else decides first. An adapter folder the generated file does not list yet comes after, by id.
// Read once per process; nothing here names a runtime.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIR = join(ROOT, "runtimes");
const GEN = join(ROOT, "core", "runtimes", "registry.gen.ts");
const ID = /^[a-z][a-z0-9-]{1,31}$/;

let cache = null;

/** The adapter ids that have a manifest, in the registry's order. */
export function registryOrder() {
  if (cache) return cache.order;
  const folders = existsSync(DIR) ? readdirSync(DIR).filter(id => ID.test(id) && existsSync(join(DIR, id, "runtime.json"))).sort() : [];
  let listed = [];
  try { listed = [...readFileSync(GEN, "utf8").matchAll(/runtimes\/([a-z][a-z0-9-]{1,31})\/runtime\.json/g)].map(m => m[1]); } catch { /* no generated list: the folders' order */ }
  const order = [...new Set([...listed.filter(id => folders.includes(id)), ...folders])];
  const manifests = new Map();
  for (const id of order) { try { const m = JSON.parse(readFileSync(join(DIR, id, "runtime.json"), "utf8")); if (m?.id === id) manifests.set(id, m); } catch { /* no or bad manifest: the runtime is not listed */ } }
  cache = { order: order.filter(id => manifests.has(id)), manifests };
  return cache.order;
}

/** The manifest of an adapter, read as data, or null. */
export function manifestOf(id) {
  registryOrder();
  return cache.manifests.get(String(id ?? "")) ?? null;
}

/**
 * The variables that select the owner's runtime profile (alta-runtime §2.3), for every child the server starts: for each
 * manifest with a `profile.env`, { <env>: profile }. Empty with no profile. So a runtime's program run by an adapter, a
 * check, a Terminal window or the engine uses the same install.
 */
export function profileEnvs(profile) {
  if (!profile || !/^[a-z][a-z0-9-]{0,31}$/.test(profile)) return {};
  return Object.fromEntries(registryOrder().map(id => manifestOf(id)?.profile?.env)
    .filter(e => typeof e === "string" && /^[A-Z][A-Z0-9_]{1,63}$/.test(e)).map(e => [e, profile]));
}

/** The folders where the runtimes keep the programs they install (manifests' `bin`, `~/` expanded), registry order. */
export function runtimeBins(home) {
  return [...new Set(registryOrder().flatMap(id => (Array.isArray(manifestOf(id)?.bin) ? manifestOf(id).bin : [])
    .filter(b => typeof b === "string" && (b.startsWith("/") || b.startsWith("~/")))
    .map(b => (b.startsWith("~/") ? join(home, b.slice(2)) : b))))];
}
