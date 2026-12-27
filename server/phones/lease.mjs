// The lease of a phone (RFC 0036 §4, alta-flow-0.1 §4.1): what a step with `phone` lends the agent of its instance
// while it runs. The engine writes it when the step starts and removes it when the step ends, whatever the outcome
// (server/flows/execute.mjs); Alta's own MCP server reads it and keeps the last look and the acts left in it
// (server/alta-mcp/tools/phone.mjs). One file per agent of an instance, in the machine's state, mode 600:
//
//   ~/.local/state/alta/phones/leases/<scope>/<chart>/<agent>.json     scope: the instance's space, or `machine`
//
// A lease holds only until it expires (the step's timeout) and while its run says the step's instance runs: a file
// left by an engine that stopped lends nothing.

import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";

const WORD = /^[a-z][a-z0-9-]{0,63}$/;
export const leasesDir = (home = HOME) => join(home, ".local/state/alta/phones/leases");

/** The file of the lease of an agent of an instance, or null when a word is malformed. */
export function leaseFile({ scope, chart, agent }, home = HOME) {
  if (![scope, chart, agent].every(w => typeof w === "string" && WORD.test(w))) return null;
  return join(leasesDir(home), scope, chart, `${agent}.json`);
}

/** Does the lease's run still say its instance runs? */
function running(lease) {
  try {
    const run = JSON.parse(readFileSync(join(lease.dir, "run.json"), "utf8"));
    return run?.id === lease.run && run.steps?.[lease.step]?.state === "running" && !["done", "failed", "cancelled"].includes(run.state);
  } catch { return false; }
}

/** The live lease of an agent of an instance, or null (none, expired, its step no longer running, unreadable). */
export function readLease(who, { home = HOME, now = Date.now() } = {}) {
  const f = leaseFile(who, home);
  if (!f) return null;
  let lease;
  try { lease = JSON.parse(readFileSync(f, "utf8")); } catch { return null; }
  if (!lease || typeof lease !== "object" || Date.parse(lease.expires) <= now || !running(lease)) return null;
  return lease;
}

/** Every live lease of the machine. */
export function liveLeases({ home = HOME, now = Date.now() } = {}) {
  const out = [];
  const root = leasesDir(home);
  const ls = d => { try { return readdirSync(d); } catch { return []; } };
  for (const scope of ls(root)) for (const chart of ls(join(root, scope))) for (const f of ls(join(root, scope, chart))) {
    if (!f.endsWith(".json")) continue;
    const l = readLease({ scope, chart, agent: f.slice(0, -5) }, { home, now });
    if (l) out.push(l);
  }
  return out;
}

const write = (f, lease) => {
  mkdirSync(dirname(f), { recursive: true, mode: 0o700 });
  const tmp = `${f}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(lease) + "\n", { mode: 0o600 });
  renameSync(tmp, f);
};

/**
 * Lends a phone (the engine, when a step starts). Refused, `{ error }`, when the agent or the phone is already lent
 * by a live lease of another instance.
 */
export function lend(lease, { home = HOME, now = Date.now() } = {}) {
  const f = leaseFile(lease, home);
  if (!f) return { error: { en: "the instance's words are malformed", fr: "les mots de l'instance sont mal formés" } };
  for (const l of liveLeases({ home, now })) {
    if (l.run === lease.run && l.step === lease.step) continue;
    if (l.scope === lease.scope && l.chart === lease.chart && l.agent === lease.agent) return { error: { en: `the agent ${lease.agent} already drives a phone (run ${l.run}, step ${l.step})`, fr: `l'agent ${lease.agent} pilote déjà un téléphone (exécution ${l.run}, étape ${l.step})` } };
    if (l.node === lease.node) return { error: { en: `the phone ${lease.node} is already driven (run ${l.run}, step ${l.step})`, fr: `le téléphone ${lease.node} est déjà piloté (exécution ${l.run}, étape ${l.step})` } };
  }
  write(f, lease);
  return { ok: true, file: f };
}

/** Keeps a changed lease (Alta's MCP server: the last look, the acts left), only while the same lease is there. */
export function keep(lease, { home = HOME } = {}) {
  const f = leaseFile(lease, home);
  if (!f || !existsSync(f)) return false;
  try { const now = JSON.parse(readFileSync(f, "utf8")); if (now.run !== lease.run || now.step !== lease.step || now.startedAt !== lease.startedAt) return false; } catch { return false; }
  write(f, lease);
  return true;
}

/** Takes a lease back (the engine, when the step ends): only the one this instance wrote. Returns what it held, or null. */
export function takeBack(lease, { home = HOME } = {}) {
  const f = leaseFile(lease, home);
  if (!f) return null;
  let now;
  try { now = JSON.parse(readFileSync(f, "utf8")); } catch { return null; }
  if (now.run !== lease.run || now.step !== lease.step || now.startedAt !== lease.startedAt) return null;
  rmSync(f, { force: true });
  return now;
}

/** Adds one line to the run's journal of the phone (mode 600). Never throws. */
export function journal(lease, line) {
  try {
    mkdirSync(dirname(lease.journal), { recursive: true });
    writeFileSync(lease.journal, JSON.stringify({ at: new Date().toISOString(), ...line }) + "\n", { flag: "a", mode: 0o600 });
  } catch { /* the journal is best effort: never throws */ }
}
