// What the plugin `alta-link` (../plugin) tells Alta, and what Alta tells it (docs/standards/alta-runtime-0.1.md §3.7):
//
//   events { after? }        the facts the plugin wrote down since `after`, oldest first: { events, last }, or
//                            "unknown" when the plugin never ran here
//   limits.set { limits }    the owner's caps and today's count, for the plugin to hold between agents
//   linkState()              is the plugin loaded in the Gateway, in the version this adapter ships?
//
// Files only, all under <OpenClaw's home>/alta/: no program runs, so both verbs cost nothing.

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeHome } from "../../lib/home.mjs";
import { alive, factsSince, json, PLUGIN, read, writeLimits } from "../../lib/link.mjs";
import { manifest } from "./manifest.mjs";

export { PLUGIN };
/** The plugin's folder, as this adapter ships it. */
export const pluginDir = join(dirname(fileURLToPath(import.meta.url)), "..", "plugin");
export const shipped = () => json(read(join(pluginDir, "package.json"))).version;

const folder = profile => join(runtimeHome(manifest, profile).home, "alta");
const file = (name, profile) => join(folder(profile), name);

export const events = (i, ctx = {}) => (existsSync(file("link.json", ctx.profile)) ? factsSince(folder(ctx.profile), i) : "unknown");
export const setLimits = (i, ctx = {}) => writeLimits(folder(ctx.profile), i);

/** When a Gateway last loaded the plugin, another one at each load; null when none ever did. */
export const loadedAt = profile => json(read(file("link.json", profile)))?.at ?? null;

/**
 * "linked"; "old" (another version than the one shipped); "absent" (not in OpenClaw); "stopped" (in OpenClaw, but no
 * running Gateway has it loaded: the Gateway is down, or its owner turned the plugin off); "none" (no OpenClaw here).
 */
export function linkState(profile) {
  const { home } = runtimeHome(manifest, profile);
  if (!existsSync(join(home, "openclaw.json"))) return "none";
  const there = json(read(join(home, "extensions", PLUGIN, "package.json")));
  if (!there) return "absent";
  if (there.version !== shipped()) return "old";
  const l = json(read(file("link.json", profile)));
  return l && l.version === there.version && Number.isInteger(l.pid) && alive(l.pid) ? "linked" : "stopped";
}
