// The owner labels of OpenClaw's objects and the verb `observe` (docs/standards/alta-runtime-0.1.md §3.2).
//
// Where the label lives (runtimes/openclaw/README.md): one file of the adapter's own in OpenClaw's home,
// <home>/alta-owners.json (mode 0600). OpenClaw has no field for it: its config refuses unknown keys (the Gateway does
// not start), a cron job has no metadata (its display name is shown to the person), a skill folder is OpenClaw's (and
// ClawHub's `.clawhub/`), and an agent's workspace is what the agent reads. The file sits beside OpenClaw's state, in
// the same profile, and goes with it: an OpenClaw home made again has no label. Nothing of OpenClaw reads it.
//
//   { "agents": { <agent>: Owner }, "automations": { <declaration key>: Owner }, "skills": { <slug>: Owner } }
//   Owner { chart, revision }
//
// An automation is labelled by its declaration key: OpenClaw keeps one job per key (a second `cron add` with the same
// key reconciles the job). A skill by its slug: OpenClaw installs skills for every agent.
//
//   ownerOf(x)                 a well-formed Owner, else null
//   label(kind, name, owner)   writes one label (owner null: nothing changes)
//   unlabel(kind, name)        removes one label
//   observe()                  the closed answer: what OpenClaw holds, each object with its label
//
// observe costs nothing: three read-only commands of OpenClaw (`agents list`, `cron list --all`, `skills list`), which
// read its local state (the Gateway on 127.0.0.1 for cron), no model call. It returns names, states and dates only:
// never a model, an account, a path or a file's content. What OpenClaw does not answer is "unknown".

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "./manifest.mjs";
import { ocJson } from "./oc.mjs";

const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
/** A runtime's own name for an object (core/runtimes/observe.ts OBJECT_NAME). */
const NAME = /^[A-Za-z0-9][A-Za-z0-9._:@\/-]{0,127}$/;
const VERSION = /^[A-Za-z0-9][A-Za-z0-9.+_-]{0,63}$/;
const KINDS = ["agents", "automations", "skills"];
const UNKNOWN = "unknown";

export const FILE = "alta-owners.json";
/** The labels file: { path, shown } (shown: as a plan card says it). */
export function labelsFile() {
  const h = runtimeHome(manifest);
  return { path: join(h.home, FILE), shown: `${h.shown}/${FILE}` };
}

/** A well-formed owner label { chart, revision }, or null. */
export function ownerOf(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  if (Object.keys(x).some(k => k !== "chart" && k !== "revision")) return null;
  if (typeof x.chart !== "string" || !CHART_ID.test(x.chart)) return null;
  if (!Number.isInteger(x.revision) || x.revision < 1) return null;
  return { chart: x.chart, revision: x.revision };
}

/** The labels kept: an object of the three kinds; null when the file is there but cannot be read as labels. */
function read() {
  const { path } = labelsFile();
  if (!existsSync(path)) return { agents: {}, automations: {}, skills: {} };
  let x;
  try { x = JSON.parse(readFileSync(path, "utf8")); } catch { return null; }
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const out = {};
  for (const k of KINDS) {
    const m = x[k] ?? {};
    if (!m || typeof m !== "object" || Array.isArray(m)) return null;
    out[k] = {};
    for (const [name, o] of Object.entries(m)) {
      const owner = ownerOf(o);
      if (!NAME.test(name) || !owner) return null;
      out[k][name] = owner;
    }
  }
  return out;
}

function write(labels) {
  const { path } = labelsFile();
  mkdirSync(join(path, ".."), { recursive: true, mode: 0o700 });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(labels, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, path);
}

/** Writes the label of one object. A file that cannot be read is started again (labels are rewritten at each render). */
export function label(kind, name, owner) {
  const o = ownerOf(owner);
  if (!o || !KINDS.includes(kind) || typeof name !== "string" || !NAME.test(name)) return false;
  const labels = read() ?? { agents: {}, automations: {}, skills: {} };
  if (JSON.stringify(labels[kind][name]) === JSON.stringify(o)) return true;
  labels[kind][name] = o;
  write(labels);
  return true;
}

/** Removes the label of one object (it is gone from OpenClaw, or it was archived). */
export function unlabel(kind, name) {
  const labels = read();
  if (!labels || !KINDS.includes(kind) || !Object.hasOwn(labels[kind], name)) return;
  delete labels[kind][name];
  write(labels);
}

const listOf = (json, key) => (Array.isArray(json) ? json : Array.isArray(json?.[key]) ? json[key] : null);
const iso = ms => (Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : undefined);
const byName = k => (a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : String(a.agent ?? "").localeCompare(String(b.agent ?? "")));

/** Every agent OpenClaw lists, then each labelled one it no longer lists (`present: false`). */
function agentsOf(list, labels) {
  if (!list) return UNKNOWN;
  const ids = list.map(a => a?.id);
  if (ids.some(id => typeof id !== "string" || !NAME.test(id)) || new Set(ids).size !== ids.length) return UNKNOWN;
  const out = ids.map(agent => ({ agent, ...(labels.agents[agent] ? { owner: labels.agents[agent] } : {}), present: true }));
  for (const [agent, owner] of Object.entries(labels.agents)) if (!ids.includes(agent)) out.push({ agent, owner, present: false });
  return out.sort(byName("agent"));
}

/**
 * A job's last run: { at, ok }. A job with a trigger looks first and runs only when there is something to do; OpenClaw
 * keeps the last run's status until it runs again. When that status is the trigger's own failure and the trigger has
 * looked well since (no error in a row), the failure is over: the last good look is the last run (as engine/scripts/run/pulse.py
 * `recovered_trigger_job` reads it). An agent's run that failed stays failed until the next run.
 */
function lastRunOf(j) {
  const s = j.state ?? {}, at = iso(s.lastRunAtMs);
  if (!at) return null;
  const status = s.lastRunStatus ?? s.lastStatus;
  if (status === "error" && j.trigger && !(s.consecutiveErrors > 0) && s.lastTriggerEvalAtMs > s.lastRunAtMs + (s.lastDurationMs ?? 0)
    && /trigger evaluation failed|interrupted by gateway restart/i.test(String(s.lastError ?? ""))) return { at: iso(s.lastTriggerEvalAtMs), ok: true };
  return { at, ok: status === "ok" ? true : status === "error" ? false : UNKNOWN };
}

/** Every job of OpenClaw's cron, named by its declaration key (else its id), with its state, last run and next. */
function automationsOf(jobs, labels) {
  if (!jobs) return UNKNOWN;
  const out = [], seen = new Set();
  for (const j of jobs) {
    if (!j || typeof j !== "object") return UNKNOWN;
    const agent = [j.agentId, j.effectiveAgentId].find(a => typeof a === "string" && NAME.test(a));
    const id = (k) => `${agent ?? ""}\0${k}`;
    const declared = typeof j.declarationKey === "string" && NAME.test(j.declarationKey) && !seen.has(id(j.declarationKey)) ? j.declarationKey : null;
    const key = declared ?? (typeof j.id === "string" && NAME.test(j.id) && !seen.has(id(j.id)) ? j.id : null);
    if (!key) return UNKNOWN;
    seen.add(id(key));
    const state = j.enabled === true ? "on" : j.enabled === false ? "off" : UNKNOWN;
    const lastRun = lastRunOf(j), next = iso(j.state?.nextRunAtMs);
    out.push({
      key, ...(agent ? { agent } : {}), ...(declared && labels.automations[declared] ? { owner: labels.automations[declared] } : {}), state,
      ...(lastRun ? { lastRun } : {}),
      ...(next && state === "on" ? { next } : {}),
    });
  }
  return out.sort(byName("key"));
}

/** Every skill OpenClaw lists (for every agent), then each labelled one it no longer lists (`present: false`). */
function skillsOf(list, labels) {
  if (!list) return UNKNOWN;
  const out = [], seen = new Set();
  for (const s of list) {
    const id = s?.name ?? s?.id;
    if (typeof id !== "string" || !NAME.test(id)) return UNKNOWN;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, ...(labels.skills[id] ? { owner: labels.skills[id] } : {}), present: true, ...(typeof s.version === "string" && VERSION.test(s.version) ? { version: s.version } : {}) });
  }
  for (const [id, owner] of Object.entries(labels.skills)) if (!seen.has(id)) out.push({ id, owner, present: false });
  return out.sort(byName("id"));
}

/**
 * The verb `observe {}`: every agent, automation and skill OpenClaw holds, from a chart or not, each with its owner
 * label when a chart created it. A list OpenClaw does not answer, or a labels file that cannot be read, is "unknown".
 */
export async function observe(_input, ctx = {}) {
  const labels = read();
  if (!labels) return { agents: UNKNOWN, automations: UNKNOWN, skills: UNKNOWN };
  const opts = { signal: ctx.signal, timeout: 20000 };
  const [agents, cron, skills] = await Promise.all([
    ocJson(["agents", "list", "--json"], opts), ocJson(["cron", "list", "--all", "--json"], opts), ocJson(["skills", "list", "--agent", "main", "--json"], opts),
  ]);
  return {
    agents: agentsOf(agents.ok ? listOf(agents.json, "agents") : null, labels),
    automations: automationsOf(cron.ok ? listOf(cron.json, "jobs") : null, labels),
    skills: skillsOf(skills.ok ? listOf(skills.json, "skills") : null, labels),
  };
}
