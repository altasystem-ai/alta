// The owner label and the verb `observe` of the adapter hermes (docs/standards/alta-runtime-0.1.md §3.2).
//
//   the label      Hermes has no field of its own for it: a profile has a description, a job a name, a skill its
//                  SKILL.md. So the adapter keeps it beside them, in each profile: <profile>/alta-owner.json
//                  (mode 600, written whole then renamed), { agent?, jobs: { <Hermes job id>: Owner },
//                  skills: { <skill folder>: Owner } }. It goes with the profile (agent.remove archives both). It is
//                  written by agent.render (the agent, the jobs of its automations, its skills), by automation.set
//                  (the job) and by a skill install that names its owner; never from a chart's files.
//   observe        reads files only, no program, no network, no model: the default profile (`main`) and each folder
//                  of ~/.hermes/profiles/ with a config.yaml (agents), each profile's cron/jobs.json (automations),
//                  each profile's skills/ (skills), and the labels above. Never a model, a key, an account, a prompt
//                  or a file's text: a skill's SKILL.md is read for its `version:` line only.
//
// "unknown" where Hermes cannot tell: a jobs.json that is there and cannot be read makes the automations "unknown"; a
// job whose `enabled` is not true or false is in state "unknown"; a run's status other than ok or error is "unknown".
// A date: Hermes writes it with its offset (`hermes_time.now().isoformat()`); one written without its zone (by an older
// Hermes) is local time of this machine, as Hermes itself reads it (cron/jobs.py `_ensure_aware`), and Hermes runs on
// the same machine as the adapter.

import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CHART_ID } from "../../../server/lib/charts.mjs";
import { agentHome, hermesHome } from "./hm.mjs";

const OWNER_FILE = "alta-owner.json";
/** A name `observe` may answer (core/runtimes/observe.ts OBJECT_NAME): one word. */
const NAME = /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$/;
const VERSION = /^[A-Za-z0-9][A-Za-z0-9.+_-]{0,63}$/;
const ISO = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;
const SPACE_ID = /^[a-z][a-z0-9-]{1,31}$/;
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);

/** An owner label { chart, revision, space?, project? }, as the server gives it; null when it is not one. */
export function ownerOf(o) {
  if (!isObj(o) || typeof o.chart !== "string" || !CHART_ID.test(o.chart) || !Number.isInteger(o.revision) || o.revision < 1) return null;
  // The space of an instance (RFC 0020 §5): a label without it is the machine scope's or default's.
  if (o.space !== undefined && (typeof o.space !== "string" || !SPACE_ID.test(o.space))) return null;
  // The project of a project instance (RFC 0047), always with its space.
  if (o.project !== undefined && (typeof o.project !== "string" || !SPACE_ID.test(o.project) || o.space === undefined)) return null;
  return { chart: o.chart, revision: o.revision, ...(o.space !== undefined ? { space: o.space } : {}), ...(o.project !== undefined ? { project: o.project } : {}) };
}
/** The problem of an `owner` field of an input, or null (absent is not a problem: nothing is labelled). */
export const ownerProblem = o => (o === undefined || ownerOf(o) ? null : "owner: { chart, revision, space?, project? } of the release");
const same = (a, b) => !!a && !!b && ["chart", "revision", "space", "project"].every(k => a[k] === b[k]);

/** The labels of one profile (`main`: the default profile). */
export function labelsOf(agent) {
  let x = null;
  try { x = JSON.parse(readFileSync(join(agentHome(agent), OWNER_FILE), "utf8")); } catch { /* no labels file, or not JSON: no labels */ }
  return { agent: ownerOf(x?.agent), jobs: isObj(x?.jobs) ? x.jobs : {}, skills: isObj(x?.skills) ? x.skills : {} };
}

/**
 * Whether writing these labels would change the profile's file: { agent?: Owner, jobs?: { id: Owner },
 * skills?: { name: Owner } }. A label absent from `want` is kept as it is.
 */
export function labelsDiffer(agent, want) {
  const have = labelsOf(agent);
  if (want.agent && !same(have.agent, want.agent)) return true;
  for (const [id, o] of Object.entries(want.jobs ?? {})) if (!same(ownerOf(have.jobs[id]), o)) return true;
  for (const [id, o] of Object.entries(want.skills ?? {})) if (!same(ownerOf(have.skills[id]), o)) return true;
  return false;
}

/** Writes these labels in the profile (merged with the ones it has); nothing when they are already there. */
export function writeLabels(agent, want) {
  if (!labelsDiffer(agent, want)) return false;
  const home = agentHome(agent);
  if (!existsSync(home)) return false;
  const have = labelsOf(agent);
  const out = { ...(want.agent ?? have.agent ? { agent: want.agent ?? have.agent } : {}), jobs: { ...have.jobs, ...(want.jobs ?? {}) }, skills: { ...have.skills, ...(want.skills ?? {}) } };
  const file = join(home, OWNER_FILE), tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(out, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
  return true;
}

/**
 * A date of jobs.json as the answer writes it (UTC, with its zone), or undefined when there is none. A date without its
 * zone is this machine's local time (Date.parse reads a date-time with no offset as local time).
 */
function dateOf(x) {
  if (typeof x !== "string" || !ISO.test(x.trim())) return undefined;
  const t = Date.parse(x.trim().replace(" ", "T"));
  return Number.isNaN(t) ? undefined : new Date(t).toISOString();
}
/** Hermes' `last_status` of a job → ok: true, false or "unknown". */
const okOf = s => (s === "ok" || s === "success" ? true : s === "error" || s === "failed" || s === "fail" ? false : "unknown");

/** The profiles Hermes holds: `main` (the default profile, when it has a config) and each profile with a config. */
function profiles() {
  const out = existsSync(join(hermesHome(), "config.yaml")) ? ["main"] : [];
  let names = [];
  try { names = readdirSync(join(hermesHome(), "profiles")).sort(); } catch { /* no profiles folder: main only */ }
  for (const n of names) if (n !== "main" && n !== "default" && NAME.test(n) && existsSync(join(hermesHome(), "profiles", n, "config.yaml"))) out.push(n);
  return out;
}

/** The jobs of a profile; null when cron/jobs.json is there and cannot be read (Hermes cannot tell us). */
function jobsAt(agent) {
  const f = join(agentHome(agent), "cron", "jobs.json");
  if (!existsSync(f)) return [];
  try { const j = JSON.parse(readFileSync(f, "utf8")); return Array.isArray(j?.jobs) ? j.jobs : null; } catch { return null; }
}

/** An automation's key: `<key>` of a job the adapter named alta:<chart>:<key>, else Hermes' job id. */
function keyOf(job) {
  const m = typeof job?.name === "string" ? /^alta:[a-z0-9][a-z0-9-]*:([a-z][a-z0-9-]{0,63})$/.exec(job.name) : null;
  return m ? m[1] : null;
}
/** A one-shot copy automation.set made to run a paused job once (alta:<chart>:<key>:once): a run, not an automation. */
const isOnce = job => typeof job?.name === "string" && /^alta:.*:once$/.test(job.name);

/** The version a skill's SKILL.md declares in its front matter (`version: 1.2.0`), or undefined. Nothing else is read. */
function versionOf(dir) {
  let head;
  try { head = readFileSync(join(dir, "SKILL.md"), "utf8").slice(0, 4096); } catch { return undefined; }
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(head)?.[1] ?? "";
  const v = /^version:[ \t]*['"]?([^'"\s]+)['"]?[ \t]*$/m.exec(fm)?.[1];
  return v && VERSION.test(v) ? v : undefined;
}

/** The skills of a profile: skills/<name>/SKILL.md, or skills/<category>/<name>/SKILL.md (a hub skill), by name. */
function skillsAt(agent) {
  const root = join(agentHome(agent), "skills");
  const found = new Map();
  let top;
  try { top = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(); } catch { return found; }
  for (const n of top) {
    if (existsSync(join(root, n, "SKILL.md"))) { if (!found.has(n)) found.set(n, join(root, n)); continue; }
    let inner = [];
    try { inner = readdirSync(join(root, n), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort(); } catch { /* unreadable folder: no hub skills there */ }
    for (const m of inner) if (!found.has(m) && existsSync(join(root, n, m, "SKILL.md"))) found.set(m, join(root, n, m));
  }
  return found;
}

/** observe {}: every agent, automation and skill Hermes holds on this machine, with their owner labels. Read only. */
export function observe() {
  const agents = [], skills = [];
  /** @type {any[] | "unknown"} */
  let automations = [];
  for (const agent of profiles()) {
    const labels = labelsOf(agent);
    agents.push({ agent, ...(labels.agent ? { owner: labels.agent } : {}), present: true });
    const jobs = automations === "unknown" ? [] : jobsAt(agent);
    if (jobs === null) automations = "unknown";
    else {
      const keys = new Set();
      for (const j of jobs) {
        if (!isObj(j) || isOnce(j)) continue;
        let key = keyOf(j);
        if (!key || keys.has(key)) key = typeof j.id === "string" && NAME.test(j.id) ? j.id : null;
        if (!key || keys.has(key)) continue;
        keys.add(key);
        const owner = typeof j.id === "string" ? ownerOf(labels.jobs[j.id]) : null;
        const at = dateOf(j.last_run_at), next = dateOf(j.next_run_at);
        /** @type {any[]} */ (automations).push({ key, agent, ...(owner ? { owner } : {}), state: j.enabled === true ? "on" : j.enabled === false ? "off" : "unknown",
          ...(at ? { lastRun: { at, ok: okOf(j.last_status) } } : {}), ...(next && j.enabled === true ? { next } : {}) });
      }
    }
    for (const [id, dir] of skillsAt(agent)) {
      if (!NAME.test(id)) continue;
      const owner = ownerOf(labels.skills[id]), version = versionOf(dir);
      skills.push({ id, agent, ...(owner ? { owner } : {}), present: true, ...(version ? { version } : {}) });
    }
  }
  return { agents, automations, skills };
}
