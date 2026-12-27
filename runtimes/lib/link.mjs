// The files between a runtime's plugin `alta-link` and its adapter (docs/standards/alta-runtime-0.1.md §3.7), in one
// folder of the runtime's home, the same for every runtime:
//
//   events.jsonl, events.1.jsonl   the facts the plugin wrote down, one per line, each with its number (`seq`)
//   limits.json                    the owner's caps and today's count, for the plugin to hold between agents
//   alerts.json                    the owner's modes for the days ahead (alta-alerts-0.1 §4)
//   quiet.jsonl, quiet.1.jsonl     what left without a sound, with its words
//
// Files only: no program runs, so the verbs `events`, `limits.set`, `alerts` and `alerts.set` cost nothing.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const PLUGIN = "alta-link";
const MAX_EVENTS = 500;

/** A file's text, or null when it cannot be read. */
export const read = path => { try { return readFileSync(path, "utf8"); } catch { return null; } };
/** A JSON text's value, or null. */
export const json = text => { try { return JSON.parse(text ?? "null"); } catch { return null; } };
/** Is this process there? */
export const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e?.code === "EPERM"; } };

/** The lines of a file kept in two parts, written since `after`, oldest first: { lines, last }. */
function since(dir, name, i) {
  const after = Number.isSafeInteger(i?.after) && i.after >= 0 ? i.after : 0;
  const out = [];
  for (const f of [`${name}.1.jsonl`, `${name}.jsonl`]) for (const line of (read(join(dir, f)) ?? "").split("\n")) {
    const e = line ? json(line) : null;
    if (!e || !Number.isSafeInteger(e.seq) || e.seq <= after || !Number.isFinite(e.at)) continue;
    out.push({ ...e, at: new Date(e.at).toISOString() });
  }
  out.sort((a, b) => a.seq - b.seq);
  const page = out.slice(0, MAX_EVENTS);
  return { lines: page, last: page.at(-1)?.seq ?? after };
}
/** The answer of `events { after? }`: the facts written down since `after`: { events, last }. */
export const factsSince = (dir, i) => { const { lines, last } = since(dir, "events", i); return { events: lines, last }; };
/** The answer of `alerts { after? }`: what left without a sound since `after`: { quiet, last }. */
export const quietSince = (dir, i) => { const { lines, last } = since(dir, "quiet", i); return { quiet: lines, last }; };

/** `limits.set { limits }`: the caps, written whole then renamed. */
export function writeLimits(dir, i) {
  const l = i?.limits;
  if (!l || typeof l !== "object" || !Number.isInteger(l.perAgent) || !Number.isInteger(l.perSpace) || typeof l.day !== "string" || typeof l.tz !== "string" || !Number.isSafeInteger(l.seq)) return { error: "limits: the caps, the day, its time zone and the last event counted", code: "BadInput" };
  return give(dir, "limits.json", { schema: "alta.limits/0.1", ...l });
}
/** `alerts.set { plan }`: the owner's modes for the days ahead. */
export function writePlan(dir, i) {
  const p = i?.plan;
  if (!p || !Array.isArray(p.segments) || p.segments.some(s => Number.isNaN(Date.parse(s?.from)) || Number.isNaN(Date.parse(s?.to)) || !s.interrupt) || !p.owner || typeof p.owner !== "object") return { error: "plan: the segments of the days ahead, and the owner's address per channel", code: "BadInput" };
  return give(dir, "alerts.json", { schema: "alta.alert-plan/0.1", segments: p.segments, owner: p.owner });
}
/** A file for the plugin, written whole then renamed. */
function give(dir, name, value) {
  const path = join(dir, name), tmp = `${path}.${process.pid}.tmp`;
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    writeFileSync(tmp, JSON.stringify(value) + "\n", { mode: 0o600 });
    renameSync(tmp, path);
  } catch (e) { return { error: String(e?.message ?? e).slice(0, 200), code: "RuntimeRefused" }; }
  return {};
}
