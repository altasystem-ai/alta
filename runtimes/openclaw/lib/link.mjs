// What the plugin `alta-link` (../plugin) tells Alta, and what Alta tells it (docs/standards/alta-runtime-0.1.md §3.7):
//
//   events { after? }        the facts the plugin wrote down since `after`, oldest first: { events, last }, or
//                            "unknown" when the plugin never ran here
//   limits.set { limits }    the owner's caps and today's count, for the plugin to hold between agents
//   linkState()              is the plugin loaded in the Gateway, in the version this adapter ships?
//
// Files only, all under <OpenClaw's home>/alta/: no program runs, so both verbs cost nothing.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "./manifest.mjs";

export const PLUGIN = "alta-link";
/** The plugin's folder, as this adapter ships it. */
export const pluginDir = join(dirname(fileURLToPath(import.meta.url)), "..", "plugin");
export const shipped = () => JSON.parse(readFileSync(join(pluginDir, "package.json"), "utf8")).version;
const MAX_EVENTS = 500;

const file = (name, profile) => join(runtimeHome(manifest, profile).home, "alta", name);
const read = path => { try { return readFileSync(path, "utf8"); } catch { return null; } };
const json = text => { try { return JSON.parse(text); } catch { return null; } };

export function events(i, ctx = {}) {
  const after = Number.isSafeInteger(i?.after) && i.after >= 0 ? i.after : 0;
  if (!existsSync(file("link.json", ctx.profile))) return "unknown";
  const out = [];
  for (const f of ["events.1.jsonl", "events.jsonl"]) for (const line of (read(file(f, ctx.profile)) ?? "").split("\n")) {
    const e = line ? json(line) : null;
    if (!e || !Number.isSafeInteger(e.seq) || e.seq <= after || !Number.isFinite(e.at)) continue;
    out.push({ ...e, at: new Date(e.at).toISOString() });
  }
  out.sort((a, b) => a.seq - b.seq);
  const page = out.slice(0, MAX_EVENTS);
  return { events: page, last: page.at(-1)?.seq ?? after };
}

export function setLimits(i, ctx = {}) {
  const l = i?.limits;
  if (!l || typeof l !== "object" || !Number.isInteger(l.perAgent) || !Number.isInteger(l.perSpace) || typeof l.day !== "string" || typeof l.tz !== "string" || !Number.isSafeInteger(l.seq)) return { error: "limits: the caps, the day, its time zone and the last event counted", code: "BadInput" };
  const path = file("limits.json", ctx.profile), tmp = `${path}.${process.pid}.tmp`;
  try {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    writeFileSync(tmp, JSON.stringify({ schema: "alta.limits/0.1", ...l }) + "\n", { mode: 0o600 });
    renameSync(tmp, path);
  } catch (e) { return { error: String(e?.message ?? e).slice(0, 200), code: "RuntimeRefused" }; }
  return {};
}

const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e?.code === "EPERM"; } };

/**
 * "linked"; "old" (another version than the one shipped); "absent" (not in OpenClaw); "stopped" (in OpenClaw, but no
 * running Gateway has it loaded: the Gateway is down, or its owner turned the plugin off); "none" (no OpenClaw here).
 */
export function linkState(profile) {
  const { home } = runtimeHome(manifest, profile);
  if (!existsSync(join(home, "openclaw.json"))) return "none";
  const there = json(read(join(home, "extensions", PLUGIN, "package.json")) ?? "null");
  if (!there) return "absent";
  if (there.version !== shipped()) return "old";
  const l = json(read(file("link.json", profile)) ?? "null");
  return l && l.version === there.version && Number.isInteger(l.pid) && alive(l.pid) ? "linked" : "stopped";
}
