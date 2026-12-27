// The owner's standing grants (alta.grants/0.1, docs/standards/alta-chart-extensions-0.2.md §13): ~/.config/alta/grants.json,
// mode 600, written only here, after the owner's click (the page or `alta repairs grant`), atomically (a temporary
// file renamed). A chart never writes it; nothing is ticked by default, Alta's own charts included.
//
//   readGrants()                 the file, or an empty one; a file that fails checkGrants is never used: no grant, and
//                                every automatic repair paused (what the owner had paused is not known)
//   grantRepair(chart, repair, space?)  one repair of one installed instance (its `space`, absent for the machine
//                                scope), of a kind that can be granted, for its current digest
//   revokeRepair(chart, repair)  takes it back
//   setPaused(true|false)        "Pause automatic repairs" / resume
//   repairsOf(chart)             each repair of an installed chart: kind, class, policy, grantable, granted, void (its digest changed)
//   dropChart(chart)             a removed chart loses its grants
//   readPolicy()                 the machine's repair policy (RFC 0004 §5a): `repair = "auto" | "ask"` in
//                                ~/.config/alta/system.toml, `auto` when absent; a value that is neither is read as
//                                `ask` (the more careful), with the problem
//   setPolicy("auto"|"ask")      writes that one line (`alta repairs policy`, POST /api/repairs/policy): the other keys,
//                                the comments and the tables stay as they are; mode 600, written atomically
//   repairPolicy(chart, repair)  the policy that applies to one repair: the machine's, or `ask` under a careful part
//   readSwitch()                 the machine switch: `allow_repair = true` in system.toml (what the guard job obeys)
//
// Under `auto` a `safe` repair runs without a grant and a grant adds nothing to it; under `ask` only a granted repair
// runs (decideRepair, core/charts/repairs.ts).
//
// A grant whose digest no longer matches the installed chart (a new version changed the repair or its target) is void:
// the box shows unticked again and the guard never uses it; readGrants leaves it in the file so the owner can be told.

import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { installedChart, releaseScope } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";
import { onlyTarget, parseTopBool, parseTopString, systemTomlPath } from "../lib/target.mjs";
import { scopeFields, scopeOfRecord } from "../spaces/paths.mjs";
import { assertSandbox } from "../lib/sandbox.mjs";

const R = await core("charts/repairs.ts");
const V = await core("charts/values.ts");
const S = await core("system/document.ts");

const err = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
export const grantsPath = () => join(HOME, ".config/alta/grants.json");
const sha = s => createHash("sha256").update(s).digest("hex");

/** sha256 of what a grant of this repair covers, or null when the chart has no such repair. */
export function repairDigest(chart, repairId) {
  const s = R.grantSubject(chart, repairId);
  return s === null ? null : sha(s);
}

export function readGrants() {
  let g;
  try { g = JSON.parse(readFileSync(grantsPath(), "utf8")); } catch { return R.emptyGrants(); }
  return R.checkGrants(g).length ? { ...R.emptyGrants(), paused: true, broken: true } : g;
}

function write(g) {
  if (g.broken) throw err(409, "grants.json does not pass its check: it is left as is; move it aside to start again");
  const wrong = R.checkGrants(g);
  if (wrong.length) throw err(500, `grants.json was not written: ${wrong[0]}`);
  const f = grantsPath();
  mkdirSync(dirname(f), { recursive: true, mode: 0o700 });
  const tmp = `${f}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(g, null, 1) + "\n", { mode: 0o600 });
  renameSync(tmp, f);
}

/**
 * The policy that applies to one repair of a chart: `ask` when an alive proof that lists it is under `ask` (its part
 * says so: proofPolicy), else the machine's. The more careful wins when two proofs list the same repair.
 */
export function repairPolicy(chart, repairId, machine) {
  const proofs = (chart.proofs?.alive ?? []).filter(a => (a.repair ?? []).includes(repairId));
  return proofs.some(a => R.proofPolicy(chart, a.id, machine) === "ask") ? "ask" : machine;
}

/** The `space` of a grant of an instance in `scope` (absent for the machine scope), and its `project` for a project instance. */
const spaceField = scope => (scope && scope !== "machine" ? scopeFields(scope) : {});
/** Whether a grant is of the instance of `chartId` in `scope`. */
const ofInstance = (x, chartId, scope) => x.chart === chartId && (scopeOfRecord(x) ?? "machine") === (scope ?? "machine");
/** The scope of an installed chart (where its release is), `scope` when given. */
const scopeOf = (chartId, scope) => scope ?? scopeOfRecord(installedChart(String(chartId ?? ""))?.release) ?? releaseScope(String(chartId ?? "")) ?? "machine";

/** Each repair of an installed chart, as the page and `alta repairs list` show it: its class and the policy that applies. */
export function repairsOf(chartId, g = readGrants(), machine = readPolicy().policy, space) {
  const scope = scopeOf(chartId, space);
  const ic = installedChart(chartId, scope);
  if (!ic) return [];
  const chosen = V.withDefaults(ic.chart.values, ic.release?.values ?? {});
  return (ic.chart.repairs ?? []).filter(r => R.repairUsed(ic.chart, r.id, chosen)).map(r => {
    const k = R.repairKind(r.kind);
    const digest = repairDigest(ic.chart, r.id);
    const held = g.grants.find(x => ofInstance(x, chartId, scope) && x.repair === r.id);
    return {
      chart: chartId, ...spaceField(scope), repair: r.id, kind: r.kind, class: k?.class ?? null, policy: repairPolicy(ic.chart, r.id, machine),
      title: r.title ?? null, suggested: r.suggest === true,
      grantable: k?.grant === "yes", ...(k?.grant === "not-yet" ? { later: true } : {}),
      granted: !!held && held.digest === digest && held.kind === r.kind,
      ...(held && (held.digest !== digest || held.kind !== r.kind) ? { void: true } : {}),
      ...(held ? { grantedAt: held.grantedAt } : {}),
    };
  });
}

/** The owner ticks one box: one repair of one installed chart. */
export function grantRepair(chartId, repairId, space) {
  const scope = scopeOf(chartId, space);
  const ic = installedChart(String(chartId ?? ""), scope);
  if (!ic) throw err(404, `the chart ${chartId} is not installed`);
  const r = (ic.chart.repairs ?? []).find(x => x.id === repairId);
  if (!r) throw err(404, `the chart ${chartId} has no repair ${repairId}`);
  if (!R.grantable(r.kind)) throw err(409, `${r.kind} is always asked: it cannot be allowed in advance`, { kind: r.kind });
  const g = readGrants();
  const grants = g.grants.filter(x => !(ofInstance(x, chartId, scope) && x.repair === repairId));
  const grant = { id: `g_${randomBytes(5).toString("hex")}`, chart: chartId, ...spaceField(scope), repair: repairId, kind: r.kind, digest: repairDigest(ic.chart, repairId), grantedAt: new Date().toISOString(), expiresAt: null };
  write({ ...(g.broken ? { broken: true } : {}), schema: R.GRANTS_SCHEMA, paused: !!g.paused, grants: [...grants, grant] });
  return { ok: true, grant };
}

export function revokeRepair(chartId, repairId, space) {
  const scope = scopeOf(chartId, space);
  const g = readGrants();
  const grants = g.grants.filter(x => !(ofInstance(x, chartId, scope) && x.repair === repairId));
  if (grants.length === g.grants.length) throw err(404, `no grant for ${chartId} ${repairId}`);
  write({ ...(g.broken ? { broken: true } : {}), schema: R.GRANTS_SCHEMA, paused: !!g.paused, grants });
  return { ok: true, chart: chartId, repair: repairId };
}

export function setPaused(paused) {
  const g = readGrants();
  write({ ...(g.broken ? { broken: true } : {}), schema: R.GRANTS_SCHEMA, paused: !!paused, grants: g.grants });
  return { ok: true, paused: !!paused };
}

/** A removed instance loses its grants. */
export function dropChart(chartId, space) {
  const scope = scopeOf(chartId, space);
  const g = readGrants();
  const grants = g.grants.filter(x => !ofInstance(x, chartId, scope));
  if (grants.length !== g.grants.length) write({ schema: R.GRANTS_SCHEMA, paused: !!g.paused, grants });
}

/** The machine's repair policy: `{ policy, problem }` (problem null when the file says nothing wrong). */
export function readPolicy(home = HOME) {
  const p = systemTomlPath(home);
  if (!existsSync(p)) return { policy: S.DEFAULT_REPAIR_POLICY, problem: null };
  let text;
  try { text = readFileSync(p, "utf8"); } catch { return { policy: "ask", problem: "system.toml cannot be read: every repair is asked" }; }
  const v = parseTopString(text, "repair");
  if (v === undefined) return { policy: S.DEFAULT_REPAIR_POLICY, problem: null };
  if (R.REPAIR_POLICIES.includes(v)) return { policy: v, problem: null };
  return { policy: "ask", problem: `repair in system.toml must be "auto" or "ask" in double quotes: every repair is asked` };
}

/**
 * The machine switch: `allow_repair = true` in system.toml, written by the installer (RFC 0004 D11). The guard job
 * (alta-guard) passes --allow-repair to its round only then, so this, not the flags of the server that answers, says
 * whether a repair can run by itself. `{ on, problem }`: off when absent or false; a value that is not a boolean is off,
 * with the problem.
 */
export function readSwitch(home = HOME) {
  const p = systemTomlPath(home);
  if (!existsSync(p)) return { on: false, problem: null };
  let text;
  try { text = readFileSync(p, "utf8"); } catch { return { on: false, problem: "system.toml cannot be read: automatic repairs are off" }; }
  const v = parseTopBool(text, "allow_repair");
  if (v === null) return { on: false, problem: "allow_repair in system.toml must be true or false: automatic repairs are off" };
  return { on: v === true, problem: null };
}

/** The switch as the routes answer it: `{ value, problem? }`. */
export function switchView(home = HOME) {
  const s = readSwitch(home);
  return { value: s.on, ...(s.problem ? { problem: s.problem } : {}) };
}

/**
 * The owner sets the machine's repair policy: `repair = "<value>"` in system.toml, in place of the top-level `repair`
 * line (its comment kept), or after the last top-level line. Nothing else of the file changes. A file that cannot be
 * read is left as is (409). Answers the policy as GET /api/repairs shows it.
 */
export function setPolicy(value, home = HOME) {
  if (!R.REPAIR_POLICIES.includes(value)) throw err(400, `the repair policy is "auto" or "ask"`);
  try { assertSandbox({ home }); } catch (e) { throw err(409, e.message); }
  const p = systemTomlPath(home);
  // A machine with no install has no system.toml, or one holding only its name (onlyTarget): the policy waits for the
  // install, so that a `repair` line never makes the fresh start take the machine for an installed one.
  if (!existsSync(p)) throw err(409, "Alta is not installed on this machine yet: the policy is set after the install");
  let text;
  try { text = readFileSync(p, "utf8"); } catch { throw err(409, "system.toml cannot be read: it is left as is"); }
  if (onlyTarget(text)) throw err(409, "Alta is not installed on this machine yet: the policy is set after the install");
  const lines = text.replace(/\r?\n$/, "").split(/\r?\n/);
  let top = lines.findIndex(l => /^\s*\[/.test(l));
  if (top < 0) top = lines.length;
  const at = lines.slice(0, top).findIndex(l => /^\s*repair\s*=/.test(l));
  const line = `repair = "${value}"`;
  if (at >= 0) {
    const comment = /^\s*repair\s*=\s*(?:"[^"\\]*"|[^"#]*?)\s*(#.*)$/.exec(lines[at])?.[1];
    lines[at] = comment ? `${line}  ${comment}` : line;
  } else {
    while (top > 0 && lines[top - 1].trim() === "") top--;
    lines.splice(top, 0, line);
  }
  mkdirSync(dirname(p), { recursive: true, mode: 0o700 });
  const tmp = `${p}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, lines.join("\n") + "\n", { mode: 0o600 });
  renameSync(tmp, p);
  const now = readPolicy(home);
  return { ok: true, policy: { value: now.policy, ...(now.problem ? { problem: now.problem } : {}) } };
}
