// Where an installed Agent Chart is kept on this machine (docs/standards/alta-chart-extensions-0.2.md §14, §9), read only here:
//
//   ~/.local/state/alta/charts/<id>/release.json     a chart of the machine scope: { chart, space: "machine", version,
//                                                    digest, values, installedAt, conditions, folder }
//   ~/.local/state/alta/spaces/<space>/charts/<id>/release.json   an instance of a chart of space scope in one space
//                                                    (RFC 0020 §2, §3): the same record, `space` its space id
//   ~/.local/state/alta/spaces/<space>/projects/<project>/charts/<id>/release.json   a project instance (RFC 0029 §2):
//                                                    the same record with `space` and `project`; its scope word inside
//                                                    the server is `<space>@<project>` (server/spaces/paths.mjs)
//   ~/.local/state/alta/services/<id>.json           { id, owner, label, port, since }   one owner per service
//   ~/.local/share/archive/<date>/                   where anything replaced or removed goes (never deleted)
//
// `folder` of a release is the chart folder it was installed from: a folder of this checkout for Alta's own charts, the
// unpacked copy under ~/.local/share/alta/charts/<id>/<version>/ for a downloaded one. Nothing here writes.

import { readChart } from "./chart-file.mjs";
import { folderSpace } from "../flows/store.mjs";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { HOME } from "./paths.mjs";
import { core } from "./core.mjs";
import { DEFAULT_SPACE, isProjectScope, projectScope, projectState, scopeParts, spaceOfScope, spaceState } from "../spaces/paths.mjs";
import { spaceBindings } from "../spaces/store.mjs";
import { releaseChart, releaseFolder } from "./release-folder.mjs";
import { storedReadings } from "../system/signins.mjs";

const N = await core("charts/needs.ts");
const B = await core("charts/bindings.ts");
const SP = await core("spaces/spaces.ts");
const SI = await core("system/signins.ts");

export const STATE = () => join(HOME, ".local/state/alta");
export const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
export const SERVICE_ID = /^[a-z][a-z0-9-]{1,31}$/;

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/** The scope of the machine (RFC 0020 §1): what is installed once per machine and belongs to no space. */
export const MACHINE = SP.MACHINE_SCOPE;
/**
 * The folder of the release records of one scope: `machine`, or a space id. `home`: the home folder read (this
 * server's own by default; a reader given a home in its call, as Alta's MCP server and the tests do, passes it).
 */
export const chartsDir = (scope, home = HOME) => {
  if (scope === MACHINE) return join(home, ".local/state/alta/charts");
  const { space, project } = scopeParts(scope);
  return project ? join(projectState(space, project, home), "charts") : join(spaceState(space, home), "charts");
};
/**
 * The scopes the server reads releases from, the machine first: `machine`, then each space folder on disk, each
 * followed by the project instances' scopes of that space (`<space>@<project>`, RFC 0029 §2).
 */
export function scopes(home = HOME) {
  let dirs = [];
  try { dirs = readdirSync(join(home, ".local/state/alta/spaces")).filter(SP.isSpaceId).sort((a, b) => (a === DEFAULT_SPACE ? -1 : b === DEFAULT_SPACE ? 1 : a < b ? -1 : 1)); } catch { /* no spaces yet */ }
  const projects = space => { try { return readdirSync(join(spaceState(space, home), "projects")).filter(SP.isSpaceId).sort().map(p => projectScope(space, p)); } catch { return []; } };
  return [MACHINE, ...(dirs.includes(DEFAULT_SPACE) ? [] : [DEFAULT_SPACE]), ...dirs.flatMap(d => [d, ...projects(d)])];
}
const isScopeWord = x => x === MACHINE || SP.isSpaceId(x) || isProjectScope(x);
/** The release record of `id` in exactly one scope (no fallback to another scope), or null. */
export function readRelease(id, scope, home = HOME) {
  if (!CHART_ID.test(String(id ?? "")) || !isScopeWord(scope)) return null;
  const r = readJson(join(chartsDir(scope, home), id, "release.json"));
  return r && typeof r === "object" && r.chart === id ? r : null;
}
const readRecord = readRelease;
/**
 * The scope an installed chart's release is in: `space` when given and it holds one (a chart of the machine scope
 * named with a space is still found in the machine scope), else the machine scope, else `default`. Null: not installed.
 */
export function releaseScope(id, space, home = HOME) {
  if (space !== undefined && space !== null && space !== MACHINE) return readRecord(id, space, home) ? space : readRecord(id, MACHINE, home) ? MACHINE : null;
  if (readRecord(id, MACHINE, home)) return MACHINE;
  if (space === MACHINE) return null;
  return readRecord(id, DEFAULT_SPACE, home) ? DEFAULT_SPACE : null;
}
/**
 * Where a release record is: in `scope` when given (`machine` or a space id), else where the chart is installed (the
 * machine scope, then `default`), else `default` (a record not written yet of a chart of space scope).
 */
export const releasePath = (id, scope, home = HOME) => join(chartsDir(scope ?? releaseScope(id, undefined, home) ?? DEFAULT_SPACE, home), id, "release.json");
/** The release record of an installed chart (in `space`, or as `releaseScope` finds it), or null. */
export function release(id, space, home = HOME) {
  const scope = releaseScope(id, space, home);
  return scope ? readRecord(id, scope, home) : null;
}

/**
 * Where the answers of a chart being added are kept until the owner confirms the add (alta-chart §14, "Before the
 * agreement"): `adding.json`, next to where its release will be. It is no release: the chart is not installed.
 */
export const addingPath = (id, scope, home = HOME) => join(chartsDir(scope, home), id, "adding.json");
/** What a chart being added is answered so far, `{ chart, version, folder, values, bindings?, talk?, at }`, or null. */
export function adding(id, scope, home = HOME) {
  if (!CHART_ID.test(String(id ?? "")) || !isScopeWord(scope)) return null;
  const r = readJson(addingPath(id, scope, home));
  return r && typeof r === "object" && r.chart === id ? r : null;
}

/** Every installed instance: [{ scope, id }], the machine scope first, then each space. */
export function instances(home = HOME) {
  const out = [];
  for (const scope of scopes(home)) {
    let ids = [];
    try { ids = readdirSync(chartsDir(scope, home)).filter(id => readRecord(id, scope, home)); } catch { /* no charts in this scope */ }
    for (const id of ids.sort()) out.push({ scope, id });
  }
  return out;
}

/**
 * The chart file an installed instance was installed from (its kept copy, else its folder) with its record, or null:
 * { id, scope, record, chart, folder }. A record being removed is still returned (`record.removing`).
 */
export function instanceFile(id, scope, home = HOME) {
  const record = readRecord(id, scope, home);
  if (!record) return null;
  const folder = releaseFolder(record);
  const chart = folder ? readChart(folder) : null;
  return chart?.id === id ? { id, scope, record, chart, folder } : null;
}

/**
 * The installed machine chart's main agent as a holder of a role of `scope` (RFC 0032 §2): a SpaceChart
 * `{ id, space: { roles: { <role>: "main" } } }` from the `main.roles` of an installed system chart, or null.
 */
export function mainHolderOf(scope, home = HOME) {
  if (scope !== DEFAULT_SPACE) return null;
  const charts = instances(home).filter(x => x.scope === MACHINE).map(x => instanceFile(x.id, x.scope, home)).filter(f => f && !f.record.removing).map(f => f.chart);
  return SP.mainHolder(charts, scope);
}
/** The agents of an instance that are the machine's main agent (RFC 0032 §3), as its release recorded them at its consent. */
export function onMainOf(id, scope, home = HOME) {
  const r = scope ? readRecord(id, scope, home) : null;
  return Array.isArray(r?.main) ? r.main.filter(a => typeof a === "string") : [];
}
/** The runtime name of an agent of an instance: `main` when it is the main agent (RFC 0032), the agent chosen for a plugin installed alone, else `runtimeName`. */
export function agentRuntimeName(id, scope, agent, home = HOME) {
  return onMainOf(id, scope, home).includes(agent) ? SP.hostOf(agent, readRecord(id, scope, home)?.values) : SP.runtimeName(scope && SP.isScope(scope) ? scope : MACHINE, agent);
}

/**
 * The agents of this machine a plugin installed alone may go to beside the main one (alta-plugin-0.1 §8): those the
 * installed charts made, by their name in the runtime: [{ name, title, chart, scope, agent }].
 */
export function hostAgents(home = HOME) {
  return instances(home).flatMap(({ id, scope }) => {
    const f = isProjectScope(scope) ? null : instanceFile(id, scope, home);
    if (!f || f.record.removing) return [];
    const main = onMainOf(id, scope, home);
    return (f.chart.agents ?? []).filter(a => typeof a?.id === "string" && !main.includes(a.id)).map(a => ({ name: SP.runtimeName(scope, a.id), title: a.name, chart: id, scope, agent: a.id }));
  });
}
/** The plugins installed alone that the agent of this runtime name has: [{ id, scope }]. */
export function guestsOf(name, home = HOME) {
  return instances(home).filter(({ id, scope }) => {
    const r = readRecord(id, scope, home);
    return !!r && !r.removing && onMainOf(id, scope, home).some(a => SP.hostOf(a, r.values) === name);
  });
}

/** The installed chart ids (every scope, each id once). */
function releaseIds() {
  return [...new Set(instances().map(x => x.id))];
}

/** @type {() => any} */
let runtime = () => undefined;
/** The registry of the runtimes (server/runtimes/index.mjs), which reads this file, says here how the machine's is read. */
export const runtimeReadBy = read => { runtime = read; };
/** The manifest of the runtime recorded on this machine; undefined before one is: nothing is left out then. */
export const machineManifest = () => runtime();

/**
 * The owner's setup on this machine, for `bind` (docs/standards/alta-chart-extensions-0.2.md, "Needs"): their default mind and channel (the
 * engine's onboarding answers `default_model` and `channel`, ~/.config/alta/onboarding.json), the providers the
 * installed releases are bound to (connected), and what the request adds (`picked`: "change"; `localOnly`). `space`:
 * the scope of the instance; in a space, its `bindings` come before the owner's defaults (rule 4, RFC 0020 §9).
 * @param {{ picked?: any, localOnly?: boolean, except?: string, space?: string }} [opts]
 */
export function ownerSetup({ picked, localOnly, except, space } = {}) {
  const answers = readJson(answersPath()) ?? {};
  const connected = [...new Set(instances().filter(x => x.id !== except).flatMap(x => Object.values(readRecord(x.id, x.scope)?.bindings ?? {})).filter(x => typeof x === "string"))];
  // In a space, rule 4 of `bind` reads the space's choice of a kind before the owner's (RFC 0020 §9).
  const own = space && space !== MACHINE ? spaceBindings(spaceOfScope(space)) : {};
  // The machine's default channel is the default space's (RFC 0040 §2): the answers file has no word for every channel.
  const channel = spaceBindings(DEFAULT_SPACE).channel;
  const provides = machineManifest()?.provides;
  return { ...(provides ? { carried: provides } : {}), owner: { ...N.ownerFromAnswers(answers), ...(typeof channel === "string" ? { channel } : {}), ...own }, connected, ...(localOnly ? { localOnly: true } : {}), ...(picked && typeof picked === "object" ? { picked } : {}) };
}

/** The engine's answers file, the owner profile (docs/standards/alta-chart-extensions-0.2.md §4a): what `bind` and `from` read. */
export const answersPath = () => join(HOME, ".config/alta/onboarding.json");

/**
 * What a value's `from` reads (RFC 0003 §2): `answers.<key>` the engine's answers file, `owner.<key>` the owner profile
 * (the same file: its slug, name, language and time zone, and the owner's default provider of each need kind).
 */
export function sources() {
  const answers = readJson(answersPath()) ?? {};
  // The owner profile: the answers file first, then the system chart's own values (its release: slug, display-name,
  // language, timezone), then the machine's system.toml, where the installer writes the same keys, then what the
  // system itself is set to (its language and its time zone).
  const sys = systemRelease()?.values ?? {};
  const toml = machineKeys();
  const own = machineOwn();
  const one = (k, sysKey = k) => {
    const x = [answers[k], sys[sysKey], toml[k], own[k]].find(v => typeof v === "string" && v !== "");
    return x === undefined ? {} : { [k]: x };
  };
  return { answers, owner: { ...one("slug"), ...one("display_name", "display-name"), ...one("language"), ...one("timezone"), ...N.ownerFromAnswers(answers) }, computer: computerOwn() };
}

let account;
/** The name of the account open on this computer, what a value's `suggest` reads (`computer.<key>`). Read once, read only; nothing in the sandbox. */
function computerOwn() {
  if (account) return account;
  let full = process.env.ALTA_BOOTSTRAP_FULLNAME;
  if (full === undefined && process.env.ALTA_SANDBOX !== "1") {
    const read = (bin, args) => execFileSync(bin, args, { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).trim();
    try { full = process.platform === "darwin" ? read("/usr/bin/id", ["-F"]) : read("getent", ["passwd", String(process.getuid())]).split(":")[4]?.split(",")[0]; } catch { /* no name */ }
  }
  full = (full ?? "").trim();
  return (account = full ? { full_name: full, first_name: full.split(/\s+/)[0] } : {});
}

/** The languages the engine names (engine/scripts/install/alta-bootstrap LANG_NAMES). */
const LANGUAGES = { en: "English", fr: "French", de: "German", es: "Spanish", it: "Italian", pt: "Portuguese", nl: "Dutch", th: "Thai", ja: "Japanese", zh: "Chinese", ko: "Korean", ru: "Russian",
  ar: "Arabic", sv: "Swedish", da: "Danish", no: "Norwegian", nb: "Norwegian", fi: "Finnish", pl: "Polish", tr: "Turkish", vi: "Vietnamese", id: "Indonesian", he: "Hebrew", hi: "Hindi" };
let ownKeys;
/** The language and the time zone this system is set to, as the engine's installer reads them. Read once, read only. */
function machineOwn() {
  if (ownKeys) return ownKeys;
  let locale = process.env.ALTA_BOOTSTRAP_LOCALE;
  if (locale === undefined && process.platform === "darwin" && process.env.ALTA_SANDBOX !== "1") {
    try { locale = execFileSync("/usr/bin/defaults", ["read", "-g", "AppleLocale"], { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* not set */ }
  }
  locale ||= process.env.LANG ?? "";
  const timezone = process.env.ALTA_BOOTSTRAP_TZ || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return (ownKeys = { language: LANGUAGES[locale.split(/[_\-.@]/)[0].toLowerCase()] ?? "English", timezone });
}

/** The top-level string (and integer, as a string) keys of ~/.config/alta/system.toml (before any [table]); {} when it
 *  cannot be read. */
export function machineKeys() {
  let text;
  try { text = readFileSync(join(HOME, ".config/alta/system.toml"), "utf8"); } catch { return {}; }
  const out = {};
  for (const line of text.split("\n")) {
    if (/^\s*\[/.test(line)) break;
    const m = /^\s*([a-z_]+)\s*=\s*(?:"([^"\\]*)"|(-?\d+))\s*(?:#.*)?$/.exec(line);
    if (m) out[m[1]] = m[2] ?? m[3];
  }
  return out;
}

/**
 * The bindings of a release: the providers it was installed with, kept (they follow the player only through a new plan).
 * A provider a release picked is not connected by that pick (RFC 0003 §2: the sign-ins of "a bound provider not
 * connected yet"), whatever the need: its sign-in steps stay, each proven by its own check (done at once when the
 * sign-in holds); only the other releases' providers and the owner's defaults count. A system chart's own answers make
 * the owner's defaults (its need answer writes the owner profile): for it, those defaults do not count either.
 */
export function releaseBindings(chart, r, host) {
  const kept = r?.bindings ?? {};
  host = N.hostHolding(host, kept);
  if (chart?.kind !== "system") return N.bind(chart, ownerSetup({ picked: kept, except: chart?.id, space: r?.space }), host);

  const own = Object.values(kept).filter(x => typeof x === "string");
  const w = ownerSetup({ picked: kept, except: chart.id });
  const owner = Object.fromEntries(Object.entries(w.owner ?? {}).filter(([, p]) => !own.includes(p)));
  return N.bind(chart, { ...w, owner, enabled: own }, host);
}

/** The release record of the installed system chart (the one whose chart file has kind `system`), or null. */
export function systemRelease() {
  for (const id of releaseIds()) {
    const r = release(id, MACHINE);
    if (releaseChart(r)?.kind === "system") return r;
  }
  return null;
}

/**
 * once per machine: the system chart (kind `system`) carries the alive proof and repairs of the providers it binds;
 * another chart, the rest. `chart` is the chart file (its `kind` is read, never its id).
 */
export function carriesFor(chart) {
  if (chart?.kind === "system") return () => true;
  const bound = Object.values(systemRelease()?.bindings ?? {});
  return p => !bound.includes(p);
}

/**
 * The chart.json of an installed chart and its folder: { chart, raw, folder, release } or null. `chart` is the chart
 * with its needs bound (core/charts/bindings.ts: the provider's proofs, sign-ins and repairs); `raw` is the file.
 */
export function installedChart(id, space) {
  const r = release(id, space);
  const folder = releaseFolder(r);
  const raw = releaseChart(r);
  if (!folder || raw?.id !== id) return null;
  const chart = B.expandChart(raw, releaseBindings(raw, r), { carries: carriesFor(raw) });
  return { chart: raw.kind === "system" ? B.withHeldChannels(chart, heldChannels()) : chart, raw, folder, release: r };
}

/** The channels the machine holds (their sign-in, as last read) that no installed chart is bound to. */
function heldChannels() {
  const readings = storedReadings();
  const held = N.PROVIDERS.filter(p => SI.channelHeld(p.id, readings)).map(p => p.id);
  if (!held.length) return held;
  const bound = new Set(instances().flatMap(({ id, scope }) => Object.values(release(id, scope)?.bindings ?? {})));
  return held.filter(id => !bound.has(id));
}

/**
 * The installed chart that ships the flow `flowId` (alta-chart §9 `flows`: "flows/<id>"), and that flow's folder in
 * the release's own copy of the chart (its kept copy, else its folder): `{ chart, dir, space? }` or null. Read only.
 * `space`: the instances of that space only (a flow of a space, RFC 0020 §7); absent, those of the machine scope and
 * of `default`, whose flows share the machine's library.
 */
export function shippingChart(flowId, space) {
  for (const { id, scope } of instances()) {
    if (space !== undefined && space !== "default" ? scope !== space : scope !== MACHINE && scope !== "default") continue;
    const r = readRecord(id, scope);
    const root = releaseFolder(r);
    if (!root) continue;
    const raw = readChart(root);
    if (raw?.id !== id || !Array.isArray(raw.flows) || !raw.flows.includes(`flows/${flowId}`)) continue;
    const dir = inside(root, `flows/${flowId}`);
    if (dir && existsSync(join(dir, "flow.json"))) return { chart: id, dir, ...(scope !== MACHINE ? { space: scope } : {}) };
  }
  return null;
}

/**
 * The space a run of a flow belongs to (RFC 0020 §7, `Run.space`): the space whose folder of flows holds it
 * (`folder`), else the space of the instance of the machine scope or of `default` whose chart ships the flow (its
 * `chart`, when it names one), else the one other space whose instance ships it; undefined for a flow of the machine
 * scope, of no installed chart, or shipped in several spaces without its folder.
 */
export function flowSpace(flow, folder) {
  const held = folder ? folderSpace(folder) : undefined;
  if (held) return held;
  if (typeof flow?.id !== "string") return undefined;
  const fits = s => s && (!flow.chart || s.chart === flow.chart);
  const s = shippingChart(flow.id);
  if (fits(s)) return s.space;
  // Not kept in a space's folder of flows (a flow named without its folder): the one space whose instance ships it.
  const spaces = [...new Set(instances().map(x => x.scope).filter(x => x !== MACHINE && x !== "default"))].filter(sp => fits(shippingChart(flow.id, sp)));
  return spaces.length === 1 ? spaces[0] : undefined;
}

/** A path inside `folder` (never outside it), or null. */
export function inside(folder, rel) {
  const root = resolve(folder), p = resolve(root, String(rel ?? ""));
  return p.startsWith(root + sep) ? p : null;
}

/** The services registry entry of `id`, or null. */
export function service(id) {
  if (!SERVICE_ID.test(String(id ?? ""))) return null;
  const s = readJson(join(STATE(), "services", `${id}.json`));
  return s && s.id === id && typeof s.owner === "string" ? s : null;
}

/** The folder of today's archive, and a stamp for a name in it. */
export function archiveSlot(sub) {
  const now = new Date().toISOString();
  return {
    dir: join(HOME, ".local/share/archive", now.slice(0, 10), sub),
    stamp: `${now.slice(11, 23).replace(/[:.]/g, "")}-${randomBytes(3).toString("hex")}`,
  };
}

/** The folder of the archive under which an instance's removal keeps what it takes away (its release record, its
 *  history, its agents' workspaces): `alta-charts/<id>`, or `spaces/<space>/alta-charts/<id>` outside `default`. */
export const releaseArchiveSub = (id, scope) => {
  if (scope === MACHINE || scope === DEFAULT_SPACE) return `alta-charts/${id}`;
  // A project instance (RFC 0029 §3): under its space, then its project.
  const { space, project } = scopeParts(scope);
  return project ? `spaces/${space}/projects/${project}/alta-charts/${id}` : `spaces/${space}/alta-charts/${id}`;
};

/**
 * Today's folder of the archive of an installed chart's instance (alta-chart §15): { dir (absolute), shown (`~/…`) },
 * or null when the chart is not installed there.
 */
export function releaseArchive(id, space) {
  if (!CHART_ID.test(String(id ?? ""))) return null;
  const scope = releaseScope(id, space);
  if (!scope) return null;
  const rel = join(".local/share/archive", new Date().toISOString().slice(0, 10), releaseArchiveSub(id, scope));
  return { dir: join(HOME, rel), shown: `~/${rel}` };
}

export const exists = existsSync;
