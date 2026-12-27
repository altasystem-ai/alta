// The version a package has now on npm or PyPI, to fix the one a plugin leaves open (docs/standards/alta-plugin-0.1.md §5).
// One read of the public registry; the only thing sent is the package's name.

import { core } from "./core.mjs";

const { isPin } = await core("plugins/policy.ts");
const TIMEOUT_MS = 15_000;

/**
 * The exact version `tag` names today, or { error }.
 * @param {{ registry: "npm" | "pypi", name: string, tag?: string }} pin
 * @returns {Promise<{ version: string } | { error: string }>}
 */
export async function versionNow({ registry, name, tag = "latest" }, { fetch: get = fetch } = {}) {
  // PyPI has no tags: what uvx calls `latest` is the project's current version.
  if (registry === "pypi" && tag !== "latest") return { error: `PyPI has no version ${tag} of ${name}` };
  const url = registry === "npm" ? `https://registry.npmjs.org/-/package/${name.replace("/", "%2f")}/dist-tags` : `https://pypi.org/pypi/${encodeURIComponent(name)}/json`;
  try {
    const r = await get(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (r.status === 404) return { error: `${registry === "npm" ? "npm" : "PyPI"} has no package ${name}` };
    if (!r.ok) return { error: `${new URL(url).host} answered ${r.status} for ${name}` };
    const j = /** @type {any} */ (await r.json()), version = registry === "npm" ? (Object.hasOwn(j ?? {}, tag) ? j[tag] : undefined) : j?.info?.version;
    return isPin(registry, version) ? { version } : { error: `${registry === "npm" ? "npm" : "PyPI"} gives no version ${tag} of ${name}` };
  } catch (e) { return { error: `${new URL(url).host} did not answer for ${name}: ${e instanceof Error ? e.message : String(e)}` }; }
}

/** Every open version of a plugin fixed: { pins: { "<registry>:<name>": version }, errors }. */
export async function fixVersions(open, opts) {
  const got = await Promise.all(open.map(async p => [p, await versionNow(p, opts)]));
  return {
    pins: Object.fromEntries(got.flatMap(([p, r]) => ("version" in r ? [[`${p.registry}:${p.name}`, r.version]] : []))),
    errors: got.flatMap(([, r]) => ("error" in r ? [r.error] : [])),
  };
}
