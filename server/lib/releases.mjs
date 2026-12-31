// Agent Charts on this machine (docs/standards/alta-chart-extensions-0.2.md §9, §14, §15): the charts the server can offer (the
// local catalog), the admission of one (the same checks as `alta lint`, the machine, the values), its release record,
// the services registry, and the install plan of each chart (the game renders it as quests, server/game.mjs).
//
//   catalog    server/lib/catalog.mjs: which folder each chart is read from
//   release    ~/.local/state/alta/charts/<id>/release.json, mode 600: { chart, version, revision, digest, values,
//              valuesDigest, installedAt, conditions, folder, kept, reason, replaced?, from?, pinned?, pinReason?,
//              render, removing?, runtime?, labels?, updating? }: the current revision (`updating` { rewrite }: an update
//              the server drives and has not finished, taken up again at its next start) (`labels`: the revision whose owner label
//              each object kept from an earlier revision still carries) (`render`: what its agents' render marks become,
//              read when the revision is recorded, server/lib/render-values.mjs); a release replaced or removed goes to
//              the archive first. `runtime` { id, version?, adapter } is the runtime the chart is bound to
//              (alta-runtime §9): written at install from the adapter's `detect` and manifest, kept by an upgrade and a
//              rollback.
//   history    ~/.local/state/alta/charts/<id>/releases/<revision>.json, mode 600: one record per revision (alta.chart
//              §14, ReleaseRecord in core/charts/catalog.ts); rewritten only by an answer given before the release is
//              Ready ("change", RFC 0003 §7), never after: a provider changed after Ready is a new revision (reason
//              `change`, changePlan then change); moved to the archive with the release
//   consent    the install plan's `consent` step writes revision 1 (reason install) before any part runs: the values
//              `from` fills, the bindings answered with no question; each value step and need step then writes its
//              answer into it (a need of a `system` chart also into the owner profile, the engine's answers file)
//   versions   ~/.local/share/alta/charts/.versions/<id>/<version>/: a copy of each chart folder installed, checked
//              against its digest, what `alta rollback` installs again (a copy replaced goes to the archive)
//   services   ~/.local/state/alta/services/<id>.json, mode 600: { id, owner, label, port, protocol, since }; one owner each
//   owners     an agent, an automation or an MCP server belongs to one installed chart (core/charts/owners.ts): read
//              from the releases (each one's kept chart.json), the first installed is the owner; an install that
//              would take one is refused (409, reason ObjectOwned), a removal leaves what another chart declares too
//
// Values are never secrets (a chart cannot declare one); a release never holds one. Nothing here runs a program.

import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { readChart } from "./chart-file.mjs";
import { HOME, ROOT } from "./paths.mjs";
import { adding, addingPath, answersPath, archiveSlot, carriesFor, CHART_ID, chartsDir, guestsOf, hostAgents, installedChart, instances, MACHINE, mainHolderOf, release, releaseBindings, releaseArchiveSub, releasePath, releaseScope, sources, ownerSetup, STATE } from "./charts.mjs";
import { DEFAULT_SPACE, isProjectScope, listSpaces, projectScope, scopeFields, scopeOfRecord, scopeParts, spaceOfScope } from "../spaces/paths.mjs";
import { projectOf, readSpaces, setSpaceBinding } from "../spaces/store.mjs";
import { core } from "./core.mjs";
import { dropChart, grantRepair, readPolicy } from "../charts/grants.mjs";
import { catalogFolders, catalogFrom, catalogPlaces, refusedBy, replaceable } from "./catalog.mjs";
import { digest, tree } from "./chart-tree.mjs";
import { noteRevision, unlayRemoved } from "./module-files.mjs";
import { notePaused } from "../automations/paused.mjs";
import { agentTexts as renderAgentTexts, RENDER, withAnswers } from "./agent-texts.mjs";
import { pathProblems, resolvePath } from "../exec/args.mjs";
import { renderValues } from "./render-values.mjs";
import { boundRuntime, locate, machineRuntime, runtimeRecord } from "../runtimes/index.mjs";
import { blockConflictOf, knowledgePlanOptions } from "../knowledge/install.mjs";
import { consentPeers } from "../threads/index.mjs";
import { releaseChart, releaseFolder } from "./release-folder.mjs";
import { forgetPersonalized } from "../charts/personalize.mjs";
import { beforePathOf, preferencesPathOf, renderInput } from "../runtimes/render-input.mjs";
import { pluginsDataDir, sharedDataDir } from "../runtimes/mcp-input.mjs";

const C = await core("charts/chart.ts");
const X = await core("plugins/expand.ts");
const P = await core("charts/plan.ts");
const V = await core("charts/values.ts");
const K = await core("charts/catalog.ts");
const RP = await core("charts/repairs.ts");
const N = await core("charts/needs.ts");
const RQ = await core("charts/requires.ts");
const B = await core("charts/bindings.ts");
const CONDS = await core("charts/conditions.ts");
const OWN = await core("charts/owners.ts");
const L = await core("charts/listing.ts");
// Alta OS's extension of a chart (importing it registers its validator): the tabs of the page of an instance.
const OS = await core("os/extension.ts");
const SP = await core("spaces/spaces.ts");
const FC = await core("charts/plan-uid.ts");
const SV = await core("charts/semver.ts");
const BU = await core("charts/bundle.ts");
/** The uid of an instance's generated quest (core/charts/plan-uid.ts planUid): its space outside default, its project. */
const questOf = (id, scope, what = "install") => { const { space, project } = scopeParts(scope); return FC.planUid(id, space, what, "core", project); };

const err = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const sha = b => createHash("sha256").update(b).digest("hex");
const { HEAD_BYTES, runs } = await core("plugins/plugin.ts");
const TEXT_EXT = /\.(md|json|txt|toml|ya?ml|sh|py|js|mjs|ts)$/i;

/** The files of a chart folder as checkChart takes them. */
function filesOf(dir) {
  const out = {};
  for (const f of tree(dir)) out[f.path] = f.bytes ? { size: f.bytes.length, ...(TEXT_EXT.test(f.path) && f.bytes.length <= 1 << 20 ? { text: f.bytes.toString("utf8") } : {}), ...(f.path.startsWith("plugins/") && runs(f.path, f.bytes.subarray(0, HEAD_BYTES)) ? { runs: true } : {}) } : { size: 0, escapes: true };
  return out;
}

export { digest } from "./chart-tree.mjs";
export { catalogFolders, catalogFrom } from "./catalog.mjs";

// ---------------------------------------------------------------- catalog

/**
 * The installed charts one space sees: id → version, the machine scope's and that space's instances (`default` when
 * none is named). `requires.charts` is resolved so (RFC 0020 §3): a machine chart once, a chart of space scope in the
 * same space.
 */
export function installed(space = DEFAULT_SPACE) {
  const out = {};
  // A project instance sees its project's instances, then its space's, then the machine's (RFC 0029 §3).
  const sees = [space, ...(isProjectScope(space) ? [spaceOfScope(space)] : []), MACHINE];
  for (const at of sees) for (const x of instances()) if (x.scope === at) { const r = release(x.id, x.scope); if (r && !(x.id in out)) out[x.id] = r.version; }
  return out;
}

/**
 * What a chart's install plan finds there: `installed`, without the charts agreed to whose install did not end, as the
 * machine's document says it (alta.system/1 §6: a todo on a part that is not there). The agreement writes the release, so
 * a page closed right after it leaves a release and nothing on the machine: the plan still asks for that chart first.
 * Never the system chart: what is missing of it has its own todo, no other chart plays the machine's setup.
 */
function installedToTheEnd(space = DEFAULT_SPACE) {
  const todo = readJson(join(HOME, ".local/state/alta/system.json"))?.todo, out = installed(space);
  for (const t of Array.isArray(todo) ? todo : []) if (/^part-/.test(t.step) && t.why === "ObjectMissing" && [MACHINE, DEFAULT_SPACE, space].includes(t.space) && t.chart in out && installedChart(t.chart)?.chart.kind !== "system") delete out[t.chart];
  return out;
}

// ---------------------------------------------------------------- spaces (RFC 0020 §2, §3)

/** The spaces of the machine (the spaces file, `default` alone when there is none). */
const spaceIds = () => listSpaces(HOME).map(x => x.id);
/**
 * The scope a new instance of `c` is installed in: `machine` for a chart of the machine scope (a space named is not
 * used), else the space named, else `default`. `strict` (an install): with two spaces or more, a chart of space scope
 * names its space (400 SpaceMissing). A space not in the spaces file: 404.
 */
export function scopeFor(c, space, { strict = false } = {}) {
  if (SP.chartScope(c) === "machine") return MACHINE;
  // A project chart (RFC 0029 §3): installed in one project of a space, `<space>@<project>`; 400 ProjectMissing without one.
  const { space: sp, project } = scopeParts(space);
  if (SP.chartScope(c) === "project") {
    if (!project) throw err(400, `${c.id} is installed in one project of a space: name it (project)`, { reason: "ProjectMissing" });
    const at = scopeFor({ ...c, space: { scope: "space" } }, sp, { strict });
    if (!projectOf(at, project)) throw err(404, `no project ${project} in the space ${at}`);
    return projectScope(at, project);
  }
  if (project) throw err(400, `${c.id} is not installed per project: leave project out`, { reason: "ProjectMissing" });
  if (space === undefined || space === null || space === "") {
    if (strict && spaceIds().length > 1) throw err(400, `${c.id} is installed in one space: name it (space)`, { reason: "SpaceMissing", spaces: spaceIds() });
    return DEFAULT_SPACE;
  }
  if (space === MACHINE) throw err(400, `${c.id} is installed in a space, not in the machine scope`, { reason: "SpaceMissing" });
  if (!SP.isSpaceId(space) || !spaceIds().includes(space)) throw err(404, `no space ${String(space)} on this machine`);
  return space;
}
/** A space a request names: undefined when none, else a scope word or 400. */
const spaceArg = space => {
  if (space === undefined || space === null || space === "") return undefined;
  if (!SP.isScope(space) && !isProjectScope(space)) throw err(400, "space: a space id, or machine");
  return space;
};
/** The scope of an installed chart a request names (`space` or as the release is found), or 404. */
function scopeOfInstalled(id, space) {
  const scope = releaseScope(id, spaceArg(space));
  if (!scope) throw err(404, space ? `the chart ${id} is not installed in ${space}` : `the chart ${id} is not installed`);
  return scope;
}
/** Where a removed or replaced record of an instance goes in the archive: the space's own folder outside `default`. */
const archSub = releaseArchiveSub;
/** Today's folder of the archive of an instance, as the owner reads it (relative to the home): what its removal's
 *  summary names (core/charts/plan.ts `PlanOptions.archive`). */
const archiveShown = (id, scope) => `~/${join(".local/share/archive", new Date().toISOString().slice(0, 10), archSub(id, scope))}`;
/**
 * The charts (their kept chart.json) of the instances of one space, `c`'s own excluded. A project instance's roles
 * and connections are resolved in its space (RFC 0029 §3): its space's instances.
 */
function spaceCharts(scope0, except) {
  if (scope0 === MACHINE) return [];
  const scope = spaceOfScope(scope0);
  const list = instances().filter(x => x.scope === scope && x.id !== except).map(x => {
    const r = release(x.id, scope);
    const c = releaseChart(r);
    return c?.id === x.id && !r.removing ? c : null;
  }).filter(Boolean);
  // The machine chart's main agent holds its role of `default` first (RFC 0032 §2).
  const main = mainHolderOf(scope);
  return main && main.id !== except ? [main, ...list] : list;
}
/** The charts installed in the projects of a space, each once, those being removed left out. */
function projectCharts(space) {
  const out = new Map();
  for (const x of instances()) {
    if (!isProjectScope(x.scope) || spaceOfScope(x.scope) !== space) continue;
    const r = release(x.id, x.scope), c = releaseChart(r);
    if (c?.id === x.id && !r.removing) out.set(x.id, c);
  }
  return [...out.values()];
}
/**
 * The agents of `c` that are the main agent in `scope` (RFC 0032 §3): as its release recorded them, else, before its
 * consent, its `space.main` role when the main agent holds it there.
 */
function onMainFor(c, scope) {
  if (scope === MACHINE) return SP.guestAgents(c);
  const r = release(c.id, scope);
  if (r) return Array.isArray(r.main) ? r.main : [];
  return SP.onMainAgents(c, spaceCharts(scope, c.id));
}
/** An agent's name for people, from its name in the runtime; that one when nothing here names it. */
const agentTitle = name => (name === SP.MAIN_AGENT ? { ...SP.MAIN_TITLE } : hostAgents().find(a => a.name === name)?.title ?? name);
/** Why a plugin installed alone stays with the agent it was given to. */
const movedPlugin = (id, had, has) => `${id} was given to the agent ${had}: remove it, then add it again for ${has}`;
/**
 * The refusals of the agent chosen for a plugin installed alone (alta-plugin-0.1 §8): one that is not on this machine
 * (409 AgentMissing), one that already has a skill of the same name (409 SkillTaken).
 */
function refuseHost(c, scope, values) {
  const to = SP.hostOf(X.GUEST_AGENT, values);
  if (to === SP.MAIN_AGENT || !SP.guestAgents(c).length) return;
  const all = hostAgents(), at = all.find(a => a.name === to);
  if (!at) throw err(409, `there is no agent ${to} on this machine: ${[SP.MAIN_AGENT, ...all.map(a => a.name)].join(", ")}`, { reason: "AgentMissing", agents: [SP.MAIN_AGENT, ...all.map(a => a.name)] });
  const has = new Set((renderInput({ chart: at.chart, agent: at.agent, space: at.scope, without: { id: c.id, scope } }).skills ?? []).map(k => k.id));
  const twice = SP.guestAgents(c).flatMap(a => C.agentSkills(c, a, V.withDefaults(c.values, values))).filter(k => has.has(k));
  if (twice.length) throw err(409, `the agent ${to} already has the skill ${twice.join(", ")}`, { reason: "SkillTaken", skills: twice });
}
/** 409 MainChanged: an upgrade or a rollback that would move an instance onto the main agent, or off it (RFC 0032 §7). */
function refuseMainChange(before, c, scope, values) {
  if (!before) return;
  const had = SP.hostOf(X.GUEST_AGENT, before.values), has = SP.hostOf(X.GUEST_AGENT, values);
  if (SP.guestAgents(c).length && had !== has) throw err(409, movedPlugin(c.id, had, has), { reason: "AgentChanged" });
  if (scope === MACHINE) return;
  const was = Array.isArray(before.main) ? before.main : [];
  const next = SP.onMainAgents(c, spaceCharts(scope, c.id));
  if (SP.guestAgents(c).length) return;   // its plugins go to the main agent, before as after
  if (JSON.stringify(was) !== JSON.stringify(next)) throw err(409, was.length
    ? `${c.id} works as the main agent in ${scope}; this version would create its agent: remove it, then add it again`
    : `${c.id} has its own agent in ${scope}, whose role the main agent holds now: remove it, then add it again: its agent is put in the archive, then its work goes to the main agent`, { reason: "MainChanged" });
}
/**
 * The refusals of an instance's consent in its space, before anything is written (RFC 0020 §4, §5, §9): a runtime name
 * too long for the runtime (409 NameTooLong), a role another instance holds (409 RoleTaken, naming the holder), a
 * shared server another instance declares another way (409 ConnectionDiffers).
 */
function refuseInSpace(c, scope) {
  if (scope === MACHINE) return;
  // What the catalog greys (RoleMissing, ConnectionMissing) is never added: the plan's steps would act for a role or
  // a connection that no instance of the space holds.
  const blocked = spaceBlock(c, scope);
  if (blocked) throw err(409, blocked.detail, blocked);
  // A runtime name the runtime cannot hold (RFC 0020 §5): `<space>--<id>` over 64 characters, a server's over 30.
  const long = SP.runtimeNamesTooLong(scope, c);
  if (long.length) throw err(409, long.map(x => `${x.name} is ${x.name.length} characters: the runtime takes ${x.max} at most for ${x.kind === "mcp" ? "an MCP server" : x.kind === "agent" ? "an agent" : "an automation"}; install it in a space${isProjectScope(scope) ? " and a project" : ""} with a shorter id`).join("\n"), { reason: "NameTooLong", names: long });
  const others = spaceCharts(scope, c.id);
  const taken = SP.rolesTaken(c, others);
  if (taken.length) throw err(409, taken.map(t => roleTakenWords(t, scope)).join("\n"), { reason: "RoleTaken", taken });
  const differ = SP.connectionsDiffer(c, others);
  if (differ.length) throw err(409, differ.map(d => `the shared server ${d.server} is declared another way by ${d.chart} in ${scope}`).join("\n"), { reason: "ConnectionDiffers", servers: differ });
}
/** Why a role is taken, in words: by the machine's main agent (RFC 0032 §2), or by an agent of another instance. */
const roleTakenWords = (t, scope) => (t.agent === SP.MAIN_AGENT
  ? `the role ${t.role} of ${scope} is held by the main agent of ${t.chart}: a chart there that requires it is satisfied by the main agent`
  : `the role ${t.role} is held in ${scope} by the agent ${t.agent} of ${t.chart}`);
/**
 * What blocks an instance in its space (condition `Blocked`, RFC 0020 §4, §9): a role it requires that no instance
 * holds (RoleMissing), a shared server it uses that no instance declares (ConnectionMissing). Null when nothing does.
 */
export function spaceBlock(c, scope) {
  if (scope === MACHINE) return null;
  const others = spaceCharts(scope, c.id);
  const roles = SP.rolesMissing(c, others);
  if (roles.length) return { reason: "RoleMissing", detail: `needs an agent of ${scope} with the role ${roles.join(", ")}: add one first`, roles };
  const servers = SP.connectionsMissing(c, others);
  if (servers.length) return { reason: "ConnectionMissing", detail: `uses the shared server ${servers.join(", ")} of ${scope}: add the chart that declares it first`, servers };
  return null;
}

const isText = t => !!t && typeof t === "object" && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();
const text = t => ({ en: t.en, fr: t.fr });
/**
 * A chart's agents as the catalog shows them: `{ id, name, summary? }`, never their files, prompt or model. A system
 * chart's main agent comes last, named as in the document of alta.system/1: the value its chart names (`$<id>`) as
 * chosen in `values` (the release's), else a fixed word.
 */
export function catalogAgents(c, values = {}) {
  const out = (Array.isArray(c?.agents) ? c.agents : []).filter(a => a && typeof a.id === "string" && a.on === undefined).map(a => ({
    id: a.id, name: isText(a.name) ? text(a.name) : { en: a.id, fr: a.id }, ...(isText(a.summary) ? { summary: text(a.summary) } : {}),
  }));
  if (c?.kind === "system" && c.main) out.push({ id: "main", name: SP.mainName(c.main, values) });
  return out;
}

/** A file of a chart of the catalog that a page may show: its icon or one of its previews, inside its folder. */
export function catalogFile(id, file) {
  const folder = catalogPlaces().get(id)?.folder;
  if (!folder) throw err(404, "not found");
  const c = readChart(folder);
  if (!L.servedFiles(c).includes(file)) throw err(404, "not found");
  const path = join(folder, file);
  let real;
  try { real = realpathSync(path); } catch { throw err(404, "not found"); }
  // A link that leaves the chart folder is never followed.
  if (!real.startsWith(realpathSync(folder) + sep) || !statSync(real).isFile()) throw err(404, "not found");
  return readFileSync(real);
}

/** The demo machine's owner setup, from its document: its defaults (and its channel) are the owner's answers, its connected providers connected. */
function demoSetup(demo) {
  const connected = (demo.connections ?? []).filter(c => c.status === "connected" && c.provider).map(c => c.provider);
  // Its channel: the one it has connected (the owner's answer `channel`, on a real machine).
  const channel = connected.find(p => N.provider(p)?.kind === "channel");
  return { owner: { ...(channel ? { channel } : {}), ...Object.fromEntries((demo.defaults ?? []).filter(d => d.provider).map(d => [d.kind, d.provider])) }, connected };
}

/**
 * The catalog as the page reads it, for one space (`default` when none is named): `scope` where a chart would be
 * installed (`machine` or the space), `installed` its version there, `blocked` what its space lacks (RoleMissing,
 * ConnectionMissing: greyed, never hidden, RFC 0020 §4), `roles` the roles its agents would hold there. `demo`: the demo
 * machine's document, whose spaces and releases are read in place of this machine's (a demo server, a space named).
 */
export function catalog(host, space, demo) {
  // Asked for one project (`<space>@<project>`): the space's catalog, a project chart said installed there or not.
  const { space: inSpace, project: only } = isProjectScope(space) ? scopeParts(space) : { space, project: undefined };
  const want = spaceArg(inSpace);
  if (want && want !== MACHINE && !(demo ? demo.spaces.map(x => x.id) : spaceIds()).includes(want)) throw err(404, `no space ${want} on this machine`);
  const sp = want && want !== MACHINE ? want : DEFAULT_SPACE;
  // The demo machine (`demo`: its document, content/demo/system.demo.json): its spaces and its releases, never a file of
  // this machine; nothing is blocked there, nothing is added.
  const have = demo ? Object.fromEntries(demo.releases.filter(x => (x.space === sp || x.space === MACHINE) && x.project === undefined).map(x => [x.chart, x.version])) : installed(sp);
  const releaseOf = (id, scope) => (demo ? demo.releases.find(x => x.chart === id && x.space === scope && x.project === undefined) : release(id, scope));
  // The projects of the space (RFC 0029 §3): a project chart is installed once per project, never in the space itself.
  const projectIds = demo ? (demo.spaces.find(x => x.id === sp)?.projects ?? []).map(x => x.id) : (readSpaces()?.spaces.find(x => x.id === sp)?.projects ?? []).map(x => x.id);
  const inProjects = id => projectIds.flatMap(p => {
    const r = demo ? demo.releases.find(x => x.chart === id && x.space === sp && x.project === p) : release(id, projectScope(sp, p));
    return r && (demo || r.project === p) ? [{ project: p, version: r.version, ...(r.removing ? { removing: true } : {}) }] : [];
  });
  // What each chart uses (RFC 0031 §7): which charts it requires are connectors, and which are installed here.
  const places = catalogPlaces(), folders = [...places].map(([id, p]) => [id, p.folder]);
  const charts = Object.fromEntries(folders.map(([id, folder]) => [id, readChart(folder)]));
  const everywhere = demo ? [...new Set(demo.releases.map(x => x.chart))] : [...new Set(instances().map(x => x.id))];
  // The owner's choices and what is connected: this machine's, or the demo machine's (its defaults, its connections).
  const setup = demo ? demoSetup(demo) : ownerSetup();
  let more;
  const several = () => (more ??= hostAgents().length > 0);
  return folders.map(([id, folder]) => {
    const c = charts[id], { by, off } = places.get(id);
    const perProject = SP.chartScope(c) === "project";
    const scope = SP.chartScope(c) === "machine" ? MACHINE : sp;
    const r = perProject ? null : releaseOf(id, scope);
    const projects = perProject ? inProjects(id) : [];
    const here = only !== undefined && perProject ? projects.find(x => x.project === only) : undefined;
    const blocked = r || demo ? null : spaceBlock(c, scope) ?? takenBlock(c, scope);
    // Its agent that would be, or is, the machine's main agent there (RFC 0032 §3): the option of the main agent's work.
    const onMain = perProject ? [] : scope === MACHINE ? SP.guestAgents(c) : r ? (Array.isArray(r.main) ? r.main : []) : demo ? demoOnMain(c, demo, scope) : SP.onMainAgents(c, spaceCharts(scope, id));
    return {
      id, version: c.version, kind: c.kind, title: c.title, summary: c.summary, origin: by === "other" ? "community" : c.origin ?? "community", price: c.price, scope: perProject ? "project" : scope,
      // A project chart: the projects of the space it is installed in, with the version there.
      ...(perProject ? { projects } : {}),
      installable: off ? { ok: false, reason: "NotOffered", detail: off } : P.installability(c, host, setup), ...(have[id] && r ? { installed: have[id] } : {}), ...(r?.removing ? { removing: true } : {}),
      ...(here ? { installed: here.version, ...(here.removing ? { removing: true } : {}) } : {}),
      // A newer version in the catalog than the one installed here (RFC 0031 §7): `pinned` while its automatic updates
      // are off, `left` when the owner went back from it (it waits for them, or for a newer one), `asks` when it asks for more than the owner agreed to (it waits for their update), `due` until the next
      // automatic update takes it. A version this machine cannot take is not announced: a tool of other charts comes
      // with them, and no update of it alone would ever run.
      ...(r && have[id] && !off && P.installability(c, host).ok && SV.isVersion(c.version) && SV.isVersion(r.version) && SV.compare(r.version, c.version) < 0 ? { update: r.pinned ? "pinned" : K.wasLeft(r, c.version) ? "left" : !demo && widerThan(r, c).length ? "asks" : "due" } : {}),
      ...(blocked ? { blocked: { state: "Blocked", ...blocked } } : {}),
      // The roles its agents hold in their space (`space.roles`, alta-chart §3b): `lead` or the author's words; none, a member.
      ...(scope !== MACHINE && Object.keys(SP.chartRoles(c)).length ? { roles: SP.chartRoles(c) } : {}),
      ...(onMain.length ? { onMain } : {}),
      // Asked when it is added though it has a default: which agent gets it, on a machine of several.
      ...(!r && !demo && several() && X.pluginAlone(c) ? { ask: [X.GUEST_VALUE] } : {}),
      // The agent that has it, by the name its owner knows.
      ...(r && !demo && X.pluginAlone(c) ? { valueNames: { [X.GUEST_VALUE]: agentTitle(SP.hostOf(SP.guestAgents(c)[0], r.values)) } } : {}),
      values: c.values ?? {}, ...(c.needs ? { needs: N.bind(c, setup, host) } : {}), agents: catalogAgents(c, r?.values),
      // What a catalog shows before it is added (RFC 0019): the card, the previews, what comes with it, why not here.
      ...L.listingOf(c, host, setup, { charts, installed: everywhere }),
      ...(!demo && downloaded(c) ? { downloaded: true } : {}),
      // The tabs of the page of an instance (`extensions["alta.os"]`, alta-os-extension-0.1), once checked: those of the
      // installed release's kept chart.json when there is one, else the catalog's.
      ...viewsOf(c, r, folder),
    };
  });
}

/** What its parts download is on this machine already (`parts[].downloads`, RFC 0060): only looked for, never read. */
function downloaded(c) {
  const files = (Array.isArray(c?.parts) ? c.parts : []).flatMap(p => (Array.isArray(p?.downloads) ? p.downloads : []));
  return files.length > 0 && files.every(f => !pathProblems(f).length && existsSync(resolvePath(f)));
}

/** A role a chart would take that another holder of its space has (RoleTaken, RFC 0032 §2): greyed in the catalog, with why. */
function takenBlock(c, scope) {
  if (scope === MACHINE) return null;
  const taken = SP.rolesTaken(c, spaceCharts(scope, c.id));
  return taken.length ? { reason: "RoleTaken", detail: taken.map(t => roleTakenWords(t, scope)).join("\n"), roles: taken.map(t => t.role), taken } : null;
}
/** On the demo machine: the agent of a chart that would be the main agent, from the holders its document says. */
function demoOnMain(c, demo, scope) {
  const role = SP.chartMainRole(c);
  const held = role ? demo.spaces?.find(x => x.id === scope)?.roles?.[role] : null;
  return held && held.agent === SP.MAIN_AGENT ? [SP.chartRoles(c)[role]] : [];
}

/**
 * `{ views, viewFlows? }` of a catalog row: the checked views of the release's chart (its kept copy), else of the
 * catalog's; and, for each flow a section lists, its title (its `flow.json`) and the value that turns it on (the `when`
 * of the `flow.add` part that adds it), so the page names a flow the machine does not list (alta-os-extension-0.1 §3).
 */
function viewsOf(c, r, folder) {
  const kept = releaseChart(r);
  const chart = kept?.id === c.id ? kept : c;
  const dir = kept?.id === c.id ? releaseFolder(r) : folder;
  const views = OS.osViewsOf(chart);
  if (!views) return {};
  const ids = [...new Set(views.flatMap(v => v.sections.flatMap(x => (x.kind === "flows" || x.kind === "decisions" ? x.flows : []))))];
  const viewFlows = {};
  for (const id of ids) {
    const file = (chart.flows ?? []).find(f => typeof f === "string" && f.split("/").pop() === id);
    const flow = file && dir ? readJson(join(dir, file, "flow.json")) : null;
    const part = (chart.parts ?? []).find(x => x?.do === "flow.add" && x.args?.flow === id);
    const value = typeof part?.when?.value === "string" && chart.values?.[part.when.value] ? part.when.value : undefined;
    if (flow?.title || value) viewFlows[id] = { ...(flow?.title ? { title: flow.title } : {}), ...(value ? { value } : {}) };
  }
  return { views, ...(Object.keys(viewFlows).length ? { viewFlows } : {}) };
}

// ---------------------------------------------------------------- admission

function writePrivate(file, data) {
  mkdirSync(join(file, ".."), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(data, null, 1) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
}

function archiveFile(file, sub) {
  if (!existsSync(file)) return;
  const slot = archiveSlot(sub);
  mkdirSync(slot.dir, { recursive: true, mode: 0o700 });
  renameSync(file, join(slot.dir, `${basename(file, ".json")}.${slot.stamp}.json`));
}

const serviceFile = id => join(STATE(), "services", `${id}.json`);

/** When a release was first installed (its revision 1), for the order of owners. */
const firstInstalled = (id, scope) => String(history(id, scope)[0]?.date ?? release(id, scope)?.installedAt ?? "");

/**
 * The other installed charts (their kept chart.json). `before`: only those installed before the release of that chart,
 * the first installed first (an installed chart owns what it declared first; a later one is the one to rename).
 */
function otherReleases(id, scope, { before = false } = {}) {
  // The other instances whose objects share one set of runtime names with `scope` (RFC 0020 §5, core/charts/owners.ts).
  const all = instances().filter(x => x.id !== id && OWN.sameNameSet(x.scope, scope)).map(x => {
    const r = release(x.id, x.scope);
    const c = releaseChart(r);
    return c?.id === x.id ? { c, scope: x.scope } : null;
  }).filter(Boolean);
  if (!before) return all.map(x => x.c);
  const mine = release(id, scope) ? firstInstalled(id, scope) : "";
  return all.map(x => ({ c: x.c, at: firstInstalled(x.c.id, x.scope) })).filter(x => !mine || x.at < mine)
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.c.id < b.c.id ? -1 : 1)).map(x => x.c);
}

/** The objects `c` would own that an installed chart owns already (an installed `c` only against those before it). */
const ownerConflicts = (c, scope) => OWN.ownerConflicts(c, otherReleases(c.id, scope, { before: true }));
/** `<kind>:<id>` → the other installed chart that declares it too: what removing `c` leaves in place. */
const keepOnRemove = (c, scope) => OWN.sharedWith(c, otherReleases(c.id, scope));
const refuseOwned = (c, scope) => {
  const x = ownerConflicts(c, scope);
  if (x.length) throw err(409, OWN.conflictDetail(c.id, x), { reason: "ObjectOwned", owned: x });
};

/**
 * A chart of the catalog (or the kept copy a rollback installs again: `kept`), checked for this machine and these
 * values, as `alta lint` checks it: { c, folder } or an error with its status.
 * @param {{ id: string, values?: Record<string, any>, bindings?: any, localOnly?: boolean, partial?: boolean, space?: string }} req
 * @param {any} host
 * @param {{ folder: string, repo?: string }} [kept] with the repository its release came from
 */
function vet({ id, values = {}, bindings, localOnly, partial = false, space }, host, kept) {
  if (!CHART_ID.test(String(id ?? ""))) throw err(400, "id: a chart id");
  if (!values || typeof values !== "object" || Array.isArray(values)) throw err(400, "values: an object");
  const place = kept ?? catalogPlaces().get(id);
  if (!place) throw err(404, `no chart ${id} here`);
  const { folder } = place, c = readChart(folder);
  if (c?.id !== id) throw err(409, `the folder of ${id} holds another chart`);
  // Its repository withdrew or blocked this version since it was pulled (alta-index-0.1 §4), or it says it is Alta's.
  const off = kept ? refusedBy(kept.repo, id, c.version) : place.off;
  if (off) throw err(409, `${id} ${c.version} is not installable: ${off}`, { reason: "NotOffered" });
  const others = [...catalogFolders()].filter(([x]) => x !== id).map(([, f]) => readChart(f)).filter(Boolean);
  const problems = C.checkChart(c, { files: filesOf(folder), folder: kept ? id : basename(folder), others });
  if (problems.length) throw err(422, "this chart does not pass its check", { problems });
  if (bindings !== undefined && (!bindings || typeof bindings !== "object" || Array.isArray(bindings) || Object.values(bindings).some(x => typeof x !== "string"))) throw err(400, "bindings: an object of need id → provider");
  // In a space, the space's defaults per kind come first (rule 4 of `bind`, RFC 0020 §9); a chart of the machine scope
  // reads the owner's.
  const where = SP.chartScope(c) === "machine" ? MACHINE : spaceArg(space) && space !== MACHINE ? space : DEFAULT_SPACE;
  // What the installed release answered for its needs stays answered (alta-chart-extensions-0.2 §4a: an upgrade reads the record's
  // bindings back): a provider, or `none` for an optional need left unticked. A new pick comes over it; an answer the
  // machine can no longer take (its provider is gone) is decided again.
  let answered = {};
  try { answered = release(id, scopeFor(c, spaceArg(space)))?.bindings ?? {}; } catch { /* no instance named yet: nothing answered */ }
  host = N.hostHolding(host, answered);
  const before = N.bind(c, ownerSetup({ localOnly: localOnly === true, space: where }), host);
  const still = Object.fromEntries(Object.entries(answered).filter(([n, p]) => before[n] && !Object.hasOwn(bindings ?? {}, n) && N.canPick(before[n], p)));
  const w = ownerSetup({ picked: { ...still, ...(bindings ?? {}) }, localOnly: localOnly === true, space: where });
  const can = P.installability(c, host, w);
  if (!can.ok) throw err(409, can.detail, { reason: can.reason });
  for (const [need, p] of Object.entries(bindings ?? {})) {
    const b = N.bind(c, w, host)[need];
    if (!b) throw err(400, `bindings: ${need} is not a need of ${id}`);
    if (!N.canPick(b, p)) throw err(400, `bindings: ${p} cannot be bound to ${need} here (${b.candidates.join(", ") || "none"})`);
  }
  // At the consent a value may still wait for its step (partial): only the answers given are checked.
  // A value the installed release holds and this version no longer declares is left behind by the upgrade (§14, as an
  // automatic update does): the new revision does not record it. A key no release holds is still refused.
  let held = {};
  try { held = release(id, scopeFor(c, spaceArg(space)))?.values ?? {}; } catch { /* no instance named yet: nothing held */ }
  const gone = k => !Object.hasOwn(c.values ?? {}, k) && Object.hasOwn(held, k);
  const vp = V.chosenProblems(c.values, Object.fromEntries(Object.entries(values).filter(([k]) => !gone(k)))).filter(x => !partial || !/: a value is needed$/.test(x));
  if (vp.length) throw err(400, "values", { problems: vp });
  return { c, folder, bindings: N.bind(c, w, host), ...(place.by === "alta" || place.by === "other" ? { repo: place.from } : {}) };
}

/**
 * The repairs of the install plan under the machine's policy (RFC 0004 section 5c): `class`, `alone` (runs by itself
 * when its proof fails, then is reported) and `asked` (why not: `person`, `money`, `data`, `policy`, `part`,
 * `no-proof`); and "Repairs I allow", the owner's override under `ask`: every box unticked (a chart never ticks one).
 * `chosen`: the answers; a repair they leave out is not listed.
 */
export const repairChoices = (c, policy = readPolicy().policy, chosen = undefined) => {
  const plan = new Map(RP.repairPlan(c, policy).map(r => [r.id, r]));
  return (c.repairs ?? []).filter(r => RP.repairUsed(c, r.id, chosen)).map(r => {
    const p = plan.get(r.id);
    return { id: r.id, kind: r.kind, title: r.title ?? null, suggested: r.suggest === true, grantable: RP.grantable(r.kind), allowed: false,
      ...(p ? { class: p.class, alone: p.alone, ...(p.asked ? { asked: p.asked } : {}) } : {}) };
  });
};

/** The owner's ticked boxes: repair ids of this chart, each of a kind that can be granted. */
function chosenGrants(c, grants) {
  if (!Array.isArray(grants) || grants.some(g => typeof g !== "string")) throw err(400, "grants: a list of repair ids");
  const bad = grants.filter(g => !RP.grantable((c.repairs ?? []).find(r => r.id === g)?.kind));
  if (bad.length) throw err(400, "grants", { problems: bad.map(g => `${g}: not a repair of ${c.id} that can be allowed in advance`) });
  return [...new Set(grants)];
}

// ---------------------------------------------------------------- history, kept versions, edited files

const historyDir = (id, scope) => join(chartsDir(scope), id, "releases");
const versionsRoot = () => join(HOME, ".local/share/alta/charts/.versions");
const valuesDigest = v => sha(K.canonicalJson(v ?? {}));

/** Moves a file or a folder to today's archive (never deleted). */
function archivePath(path, sub) {
  if (!existsSync(path)) return null;
  const slot = archiveSlot(sub);
  mkdirSync(slot.dir, { recursive: true, mode: 0o700 });
  const to = join(slot.dir, `${basename(path)}.${slot.stamp}`);
  renameSync(path, to);
  return to;
}

/** The records of a release's revisions, oldest first (older installs are read from release.json and the archive). */
export function history(id, space) {
  if (!CHART_ID.test(String(id ?? ""))) return [];
  const scope = releaseScope(id, spaceArg(space)) ?? (SP.isScope(space) || isProjectScope(space) ? space : DEFAULT_SPACE);
  const dir = historyDir(id, scope);
  const records = existsSync(dir) ? readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).map(f => readJson(join(dir, f))) : [];
  const archived = [];
  const arch = join(HOME, ".local/share/archive");
  if (existsSync(arch)) for (const day of readdirSync(arch)) {
    const d = join(arch, day, archSub(id, scope));
    if (existsSync(d)) for (const f of readdirSync(d)) if (/^release\..*\.json$/.test(f)) archived.push(readJson(join(d, f)));
  }
  return K.releaseHistory(id, records, readJson(releasePath(id, scope)), archived);
}

/**
 * A copy of the chart folder this revision is installed from, kept for a rollback: ~/.local/share/alta/charts/
 * .versions/<id>/<version>/. The copy is checked against the digest; a copy of the same version with other files goes
 * to the archive first.
 */
function keepVersion(id, version, folder, want) {
  const to = join(versionsRoot(), id, version);
  if (existsSync(to)) {
    if (digest(to) === want) return to;
    archivePath(to, `alta-charts/${id}/versions`);
  }
  const tmp = `${to}.${randomBytes(3).toString("hex")}`;
  for (const f of tree(folder)) {
    if (!f.bytes) continue;
    const p = join(tmp, f.path);
    mkdirSync(dirname(p), { recursive: true, mode: 0o700 });
    writeFileSync(p, f.bytes, { mode: f.mode || 0o644 });
    chmodSync(p, f.mode || 0o644);
  }
  mkdirSync(dirname(to), { recursive: true, mode: 0o700 });
  renameSync(tmp, to);
  if (digest(to) !== want) throw err(500, `the copy of ${id} ${version} does not match its digest`);
  return to;
}

/** The chart folder a release's files can be compared with: its kept copy, or its folder when it still holds them. */
function sourceOf(r) {
  for (const f of [r?.kept, r?.folder]) if (typeof f === "string" && existsSync(join(f, "chart.json")) && digest(f) === r.digest) return f;
  return null;
}

/** The text files an agent of a chart gets in its workspace, as agent.create writes them: { path in the workspace → text }. */
const agentTexts = (folder, entry, render) => renderAgentTexts(folder, entry, render).files;

/**
 * Where the bound runtime keeps an agent's files (its verb `locate`): path in the chart → absolute path, for the files
 * present; null when it keeps none on disk (or its folders are not there).
 */
function locatedFiles(agent, chartId) {
  const l = locate(boundRuntime(chartId), agent);
  if (!l || ![l.home, l.work].some(d => existsSync(d))) return null;
  return new Map(l.files.filter(f => typeof f?.path === "string" && typeof f?.at === "string").map(f => [f.path, f.at]));
}

/**
 * The agent files of an installed release that are no longer what it wrote: { state: "same" | "edited" | "unknown",
 * files: [{ agent, file, state: "changed" | "missing" }] }. "unknown": the files it was installed from are not here
 * any more (a release from before the kept copies). An agent whose workspace is not there is not compared.
 */
export function editedFiles(r) {
  const src = sourceOf(r);
  if (!src) return { state: "unknown", files: [] };
  const c = readChart(src);
  const render = { home: HOME, ...(r.render ?? {}) };
  const files = [];
  for (const a of c?.agents ?? []) {
    const at = locatedFiles(SP.runtimeName(SP.isScope(r.space) ? spaceOfScope(scopeOfRecord(r)) : MACHINE, a.id), r.chart);
    if (!at) continue;
    for (const [rel, want] of Object.entries(agentTexts(src, a, withAnswers(render, c, r.values)))) {
      const p = at.get(rel);
      let have = null;
      try { have = p ? readFileSync(p, "utf8") : null; } catch { /* unreadable: counts as missing */ }
      if (have !== want) files.push({ agent: a.id, file: rel, state: have === null ? "missing" : "changed" });
    }
  }
  return { state: files.length ? "edited" : "same", files };
}

/**
 * The steps whose files the new revision writes again even though their proof holds: each agent.create part whose
 * agent's files differ between the installed revision and `folder` (all of them when the installed files are unknown),
 * or differ on the machine from those the installed revision wrote.
 */
function rewriteSteps(before, c, folder, values) {
  if (!before) return [];
  // An agent whose files on the machine are not those the installed revision wrote (edited, missing) is written again
  // too: an upgrade goes on past them only with "replace edited", and then leaves none of them as it was.
  const changed = new Set([...rewrittenAgents(before, c, folder, values), ...editedFiles(before).files.map(f => f.agent)]);
  const autos = rewrittenAutomations(before, c, folder, values);
  // A plugin's server names the folder of its version: it is registered again with the new one (alta-chart §10b).
  const servers = Object.entries(c.mcp ?? {}).filter(([, s]) => s?.plugin).map(([id]) => `part-mcp-${id}`);
  // A part these answers leave out (its `when`) is not run: an automation just turned off is not written again.
  const chosen = chosenOf(c, before, values ?? before.values);
  return (c.parts ?? []).filter(p => V.holds(p.when, chosen)).filter(p => (p.do === "agent.create" && changed.has(String(p.args?.agent))) || (p.do === "automation.enable" && autos.has(p.args?.key))).map(p => `part-${p.id}`).concat(before.digest === digest(folder) ? [] : servers);
}

/**
 * The keys of the automations that differ from the installed revision's: the entry, its message or the values its
 * schedule reads. Their step runs again, and the step of the agent that has them (rewrittenAgents).
 */
function rewrittenAutomations(before, c, folder, values) {
  const src = sourceOf(before), old = src ? readChart(src) : null;
  const marked = (text, chart, given) => { const said = withAnswers({}, chart, given); return text.replace(RENDER, (m, n) => said[n] ?? m); };
  const of = (root, chart, a, given) => {
    let text = null;
    try { text = marked(typeof a.message === "string" ? readFileSync(join(root, a.message), "utf8") : a.message.text, chart, given); } catch { /* no message: it differs from one that has it */ }
    const chosen = V.withDefaults(chart.values, given ?? {});
    return K.canonicalJson({ a: { ...a, schedule: V.resolveRefs(a.schedule, chosen) }, text, personalized: !!chart.personalize });
  };
  return new Set((c.automations ?? []).filter(a => {
    const o = (old?.automations ?? []).find(x => x.key === a.key);
    return !o || of(src, old, o, before.values) !== of(folder, c, a, values ?? before.values);
  }).map(a => a.key));
}

/**
 * The agents of `c` whose files differ from those the installed revision wrote (every agent when those are unknown), or
 * whose skills do: a skill with a `when` follows the values (`values`: the new revision's; absent: the installed ones).
 * An agent's automations are written with it: one of them changed, or gone, writes the agent again.
 */
function rewrittenAgents(before, c, folder, values) {
  const src = sourceOf(before);
  const old = src ? readChart(src) : null;
  // The installed files with the render values they were written with; the new ones with this machine's values now,
  // which the new revision keeps (a changed name, language or zone writes the files again).
  const render = { home: HOME, ...(before.render ?? {}) }, next = renderValues(SP.isScope(before.space) ? scopeOfRecord(before) : releaseScope(before.chart) ?? MACHINE);
  const was = chosenOf(old, before, before.values), now = chosenOf(c, before, values ?? before.values);
  const same = a => { const o = (old?.agents ?? []).find(x => x.id === a.id); return !!o && !!old.personalize === !!c.personalize && K.canonicalJson(agentTexts(src, o, withAnswers(render, old, before.values))) === K.canonicalJson(agentTexts(folder, a, withAnswers(next, c, values ?? before.values))) && skillsDigest(src, old, o, was) === skillsDigest(folder, c, a, now); };
  const autos = rewrittenAutomations(before, c, folder, values), keys = new Set((c.automations ?? []).map(a => a.key));
  const theirs = new Set([...(c.automations ?? []).filter(a => autos.has(a.key)), ...(old?.automations ?? []).filter(a => !keys.has(a.key))].map(a => a.agent));
  return new Set((c.agents ?? []).filter(a => !same(a) || theirs.has(a.id)).map(a => a.id));
}

/** The values a chart's conditions read for a release: `values` with the chart's defaults, and the release's bindings. */
const chosenOf = (chart, r, values) => (chart ? B.withBindings(V.withDefaults(chart.values, values ?? {}), releaseBindings(chart, r)) : {});

/** The sha256 of the chart's own skills an agent gets for the chosen values (`agents[].skills`, a skill's `when`,
 *  alta-chart §9): their slugs and every file in their folders, so a new revision that changes a skill, or a value that
 *  turns a skill on or off, writes the agent again. */
function skillsDigest(folder, chart, a, chosen) {
  const h = createHash("sha256");
  for (const slug of chart ? C.agentSkills(chart, a?.id, chosen) : []) {
    const decl = (chart?.skills ?? []).find(x => x?.slug === slug && typeof x?.path === "string");
    h.update(`skill ${slug}\0`);
    if (!decl || typeof folder !== "string") continue;
    const root = join(folder, decl.path);
    const walk = (dir, depth) => {
      let names;
      try { names = readdirSync(dir).sort(); } catch { return; }
      for (const n of names) {
        const p = join(dir, n);
        const st = lstatSync(p);
        if (st.isDirectory() && depth < 8) walk(p, depth + 1);
        else if (st.isFile()) h.update(`${relative(root, p)}\0`).update(readFileSync(p)).update("\0");
      }
    };
    walk(root, 0);
  }
  return h.digest("hex");
}

const skillName = s => (typeof s?.slug === "string" ? s.slug : typeof s?.ref === "string" ? s.ref.split("/").pop() : null);
/** The runtime objects a chart wants, as the owner labels name them: `"<kind>/<name>"`. */
const labelKeys = c => [...(c?.agents ?? []).map(a => `agent/${a.id}`), ...(c?.kind === "system" && c?.main ? ["agent/main"] : []),
  ...(c?.automations ?? []).map(a => `automation/${a.key}`), ...(c?.skills ?? []).map(skillName).filter(Boolean).map(x => `skill/${x}`)];

/**
 * The release record's `labels` for a new revision (alta-chart §14): for each object the new revision keeps from the
 * one before without writing it again (it was wanted before; an agent whose files the new revision changes is written
 * again), the revision its owner label still carries: the one before's, or the one it already carried. Nothing for a
 * first install.
 */
function carriedLabels(before, c, rewritten = new Set(), autos = new Set()) {
  if (!before) return undefined;
  const src = sourceOf(before) ?? releaseFolder(before);
  const was = new Set(labelKeys(src ? readChart(src) : null));
  const prev = before.labels && typeof before.labels === "object" ? before.labels : {};
  const out = {};
  for (const k of labelKeys(c)) {
    if (!was.has(k) || (k.startsWith("agent/") && rewritten.has(k.slice(6))) || (k.startsWith("automation/") && autos.has(k.slice(11)))) continue;
    out[k] = Number.isInteger(prev[k]) ? prev[k] : before.revision ?? 1;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * What a new revision changes, part by part, against the installed one (read only): `{ kept, changed, added, removed }`,
 * part ids. `changed`: the part itself differs, or it creates an agent whose files the new revision writes again (or
 * ships a flow whose files differ). `removed`: parts of the installed revision the new chart no longer has; what they
 * made stays until it is removed (the plan says so). A part the answers leave out is in no list. Null when the
 * installed files are not here.
 */
function partChanges(before, c, folder, values, bindings = {}) {
  const src = sourceOf(before);
  const old = src ? readChart(src) : null;
  if (!old) return null;
  const rewritten = rewrittenAgents(before, c, folder, values);
  const autos = rewrittenAutomations(before, c, folder, values);
  const was = new Map((old.parts ?? []).map(p => [p.id, p]));
  const flowSame = f => { try { return digest(join(src, "flows", f)) === digest(join(folder, "flows", f)); } catch { return false; } };
  const out = { kept: [], changed: [], added: [], removed: [] };
  // A part these answers leave out (its `when`: a value, or a need bound to no provider) is in none of the lists:
  // the plan does not run it.
  const chosen = V.withDefaults(c.values, B.withBindings(values, bindings));
  for (const p of c.parts ?? []) {
    if (!V.holds(p.when, chosen)) continue;
    const o = was.get(p.id);
    if (!o) { out.added.push(p.id); continue; }
    const differs = K.canonicalJson(o) !== K.canonicalJson(p) || (p.do === "agent.create" && rewritten.has(String(p.args?.agent)))
      || (p.do === "automation.enable" && autos.has(p.args?.key))
      || (p.do === "flow.add" && !flowSame(String(p.args?.flow ?? "")));
    out[differs ? "changed" : "kept"].push(p.id);
  }
  const now = new Set((c.parts ?? []).map(p => p.id));
  for (const p of old.parts ?? []) if (!now.has(p.id)) out.removed.push({ id: p.id, do: p.do, ...(p.args?.agent ? { agent: p.args.agent } : {}) });
  // A generated part gone too (an MCP server's `mcp-<id>`, the instance's Alta server), and those the upgrade takes away.
  const gen = new Set(B.withMainPart(c).map(p => p.id));
  for (const p of B.withMainPart(old)) if (!gen.has(p.id) && !out.removed.some(x => x.id === p.id)) out.removed.push({ id: p.id, do: p.do });
  out.retired = retiredParts(before, c).filter(p => P.inverseOf(p.do) && p.undo !== "none").map(p => p.id);
  return out;
}

/**
 * The parts a revision had that `c` no longer has (generated parts included: an MCP server's `mcp-<id>`, the instance's
 * Alta server), with that revision's arguments (its values resolved), read from the revision's kept copy: what an
 * upgrade (or a rollback) takes away with its steps `retire-<id>` (core/charts/plan.ts `retired`). `rec`: the history
 * record or the release of that revision; empty when its files are not kept here. A part still there that makes another
 * object now (a flow renamed, same part id) left its first one behind: that one is taken away too, as a part of its own
 * id, `<part id>-was-<object id>`, so that several renames in a row each keep their step.
 */
function retiredParts(rec, c) {
  const folder = [rec?.kept, rec?.folder].find(f => typeof f === "string" && existsSync(join(f, "chart.json")) && (!rec.digest || digest(f) === rec.digest));
  const old = folder ? readChart(folder) : null;
  if (!old || old.id !== c?.id) return [];
  const now = new Set(B.withMainPart(c).map(p => p.id));
  const chosen = V.withDefaults(old.values, rec.values ?? {});
  // What a part of the new chart makes too, under another id, stays: only the part was renamed.
  const made = objectsOf(c, V.withDefaults(c.values, rec.values ?? {})), makes = new Map(B.withMainPart(c).map(p => [p.id, p.do]));
  const another = p => { const o = OWN.ownedByPart(p, p.args, old); return o && makes.get(p.id) === p.do ? [{ ...p, id: `${p.id}-was-${o.id.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.slice(0, 64).replace(/-+$/, "") }] : []; };
  return B.withMainPart(old).map(p => ({ ...p, args: V.resolveRefs(p.args ?? {}, chosen) }))
    .filter(p => V.holds(p.when, chosen) && !made.has(objectOf(p, old)))
    .flatMap(p => (now.has(p.id) ? another(p) : [p]));
}
/** The object a part makes, `<kind>:<id>` (core/charts/owners.ts), or undefined; those the parts of a chart make. */
const objectOf = (p, c) => { const o = OWN.ownedByPart(p, p.args, c); return o && OWN.ownedKey(o); };
const objectsOf = (c, chosen) => new Set(B.withMainPart(c).map(p => objectOf({ ...p, args: V.resolveRefs(p.args ?? {}, chosen) }, c)).filter(Boolean));

/**
 * What a revision that replaces `before` has to take away (the release's `retiring`): each part of `before` the chart
 * `c` no longer has, and each one `before` had to take away itself and whose step `retire-<id>` has not ended well:
 * `{ id, revision }`, the last revision that had the part.
 */
function retiringAfter(before, c) {
  if (!before || !c) return [];
  const gone = retiredParts(before, c).filter(p => P.inverseOf(p.do) && p.undo !== "none").map(p => ({ id: p.id, revision: before.revision ?? 1 }));
  const now = new Set([...gone, ...B.withMainPart(c)].map(p => p.id));
  return [...stillRetiring(before).filter(x => !now.has(x.id)), ...gone];
}
/** The parts a release has to take away whose step has not ended well yet. */
const stillRetiring = r => (Array.isArray(r?.retiring) ? r.retiring : []).filter(x => !r.undone?.[`retire-${x.id}`]);
/** Those parts (`list`) as the revision that had them made them, for the plan of `c`; never what another installed chart declares now. */
function retiringParts(list, c, scope) {
  if (!list?.length) return [];
  const records = history(c.id, scope), held = new Set(otherReleases(c.id, scope).flatMap(o => OWN.ownedBy(o)).map(OWN.ownedKey));
  return list.flatMap(x => {
    const rec = records.find(h => h.revision === x.revision), p = retiredParts(rec, c).find(q => q.id === x.id);
    return p && !held.has(objectOf(p)) ? [p] : [];
  });
}

/** Refuses a new revision before anything is written: a pinned release, a lower version, agent files edited by hand. */
function guardRevision(before, c, reason, replaceEdited) {
  const no = K.revisionRefusal(before, c.version, reason);
  if (no) throw err(409, no.detail, { reason: no.refusal, ...(before?.pinReason ? { pinReason: before.pinReason } : {}) });
  if (!before) return;
  const e = editedFiles(before);
  if (e.state === "edited" && !replaceEdited) throw err(409, "files of its agents were edited since they were installed: keep a copy of your changes, or replace them (what they replace goes to the archive)", { reason: "FilesEdited", files: e.files });
}

/**
 * Writes the release record of a new revision and its history record; the previous record goes to the archive. Its
 * render values are this machine's now (server/lib/render-values.mjs), unless `fields` keeps them (a provider change
 * writes no agent file).
 */
function record(id, scope, before, fields) {
  if (before) archiveFile(releasePath(id, scope), archSub(id, scope));
  // The revisions of this install only: an uninstall moves its history to the archive, a new install starts at 1.
  const dir = historyDir(id, scope);
  const kept = existsSync(dir) ? readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).map(f => Number(f.slice(0, -5))) : [];
  const last = Math.max(before?.revision ?? 0, ...kept);
  const now = new Date().toISOString();
  const { retiring: _r, undone: _u, paused: _p, left: _l, ...own } = fields;
  const chart = releaseChart(fields), retiring = retiringAfter(before, chart);
  // What was turned off stays off (server/automations/paused.mjs), as long as the chart has it.
  const paused = (before?.paused ?? []).filter(k => (chart?.automations ?? []).some(a => a.key === k));
  const left = K.leftVersion(before, fields.version, fields.reason);
  const rec = { chart: id, ...scopeFields(scope), revision: last + 1, installedAt: now, conditions: {}, render: renderValues(scope), valuesDigest: valuesDigest(fields.values), ...own,
    ...(retiring.length ? { retiring } : {}), ...(paused.length ? { paused } : {}), ...(left ? { left } : {}), ...(before ? { replaced: { revision: before.revision ?? 1, version: before.version } } : {}) };
  const file = join(historyDir(id, scope), `${rec.revision}.json`);
  if (existsSync(file)) archivePath(file, `${archSub(id, scope)}/releases`);   // a record is never overwritten
  writePrivate(file, { chart: id, revision: rec.revision, version: rec.version, digest: rec.digest, valuesDigest: rec.valuesDigest, values: rec.values,
    ...(rec.bindings ? { bindings: rec.bindings } : {}), date: now, reason: rec.reason, ...(rec.auto ? { auto: true } : {}), ...(rec.from ? { from: rec.from } : {}), kept: rec.kept });
  writePrivate(releasePath(id, scope), rec);
  rmSync(addingPath(id, scope), { force: true });   // added now: its answers are the release's
  noteRevision(rec, before);
  return rec;
}

/** The automations of an instance that were turned off and stay so (server/automations/paused.mjs), written in place. */
export function setPaused(id, scope, keys) {
  const r = release(id, scope);
  if (!r || r.removing || K.canonicalJson(r.paused ?? []) === K.canonicalJson(keys)) return;
  const { paused: _, ...rest } = r;
  writePrivate(releasePath(id, scope), { ...rest, ...(keys.length ? { paused: keys } : {}) });
}

/** Refuses an upgrade or a rollback whose chart says another scope than the installed one (409 ScopeChanged). */
function refuseScopeChange(before, c) {
  const oldDir = before ? sourceOf(before) ?? releaseFolder(before) : null;
  const old = oldDir ? readChart(oldDir) : null;
  if (old && SP.scopeChanged(old, c)) throw err(409, `${c.id} ${c.version} is installed ${SP.chartScope(c) === "machine" ? "once per machine" : "in a space"}, the installed version the other way: remove it, then install it`, { reason: "ScopeChanged" });
}

// ---------------------------------------------------------------- install, upgrade, rollback

/** What installing does, read only: the chart, its values with defaults, and its install plan. */
export function template({ id, values: given = {}, bindings: picked, localOnly, space, partial = false }, host) {
  const values = keptHost(id, space, given);
  let vetted;
  // A chart this machine cannot take still says where it is read from: `alta install <folder>` may replace it.
  try { vetted = vet({ id, values, bindings: picked, localOnly, space, partial }, host); } catch (e) {
    if (e.body && CHART_ID.test(String(id ?? ""))) Object.assign(e.body, { from: catalogFrom(id) ?? null, replaceable: replaceable(id) });
    throw e;
  }
  const { c, folder, bindings } = vetted;
  const all = V.withDefaults(c.values, values);
  const scope = scopeFor(c, spaceArg(space));
  const r = release(id, scope);
  const no = r ? K.revisionRefusal(r, c.version, "upgrade") : null;
  const carries = carriesFor(c);
  const repairPolicy = readPolicy().policy;
  // An object another installed chart owns refuses the install (and an upgrade) here, before anything is recorded;
  // the removal leaves in place what another chart declares too.
  const owned = ownerConflicts(c, scope);
  const keep = r ? keepOnRemove(c, scope) : {};
  let inSpace = null;
  try { if (r) refuseMainChange(r, c, scope, all); else refuseInSpace(c, scope); refuseHost(c, scope, all); } catch (e) { inSpace = { reason: e.body.reason, detail: e.message }; }
  const blocked = spaceBlock(c, scope);
  const blocks = blockConflictOf(c, { space: spaceOf(scope) });   // a space block another chart of the space declares otherwise (alta-knowledge-0.1 §1)
  const refusal = owned.length ? { reason: "ObjectOwned", detail: OWN.conflictDetail(id, owned), owned } : inSpace ?? blocks ?? (no ? { reason: no.refusal, detail: no.detail } : null);
  // A bundle whose member this machine cannot take is greyed with that member's reason (RFC 0037, RequiresMissing).
  const bundleOff = BU.isBundle(c) ? bundleBlocked(c, scope, host) : null;
  return { chart: c, space: scope, values: all, digest: digest(folder), from: catalogFrom(id) ?? null, replaceable: replaceable(id), installable: bundleOff ? { ok: false, reason: bundleOff.reason, detail: bundleOff.detail } : P.installability(c, host, ownerSetup({ picked, localOnly })),
    ...(blocked ? { blocked: { state: "Blocked", ...blocked } } : {}),
    ...(c.needs ? { bindings } : {}),
    ...(BU.isBundle(c) ? { members: bundleRows(c, scope, host) } : {}),
    plan: withRemoval(P.installPlan(c, { ...(BU.isBundle(c) ? { members: memberPlans(c, scope, host) } : {}), values: all, installed: ownRuntime(c, installed(scope)), bindings, carries, runtime: boundRuntime(id) ?? undefined, sources: sources(), host, repairPolicy, keep, ...spacePlanOptions(c, scope, bindings), ...(r ? { retired: retiringParts(retiringAfter(r, c), c, scope) } : {}) }), r, scope, host),
    ...(Object.keys(keep).length ? { kept: Object.entries(keep).map(([k, owner]) => ({ kind: k.slice(0, k.indexOf(":")), id: k.slice(k.indexOf(":") + 1), owner })) } : {}),
    ...(refusal && !r ? { refused: refusal } : {}),
    repairPolicy, repairs: repairChoices(B.expandChart(c, bindings, { carries }), repairPolicy, all),
    ...(r ? {
      release: { version: r.version, revision: r.revision ?? 1, values: r.values ?? {}, digest: r.digest ?? "", ...(r.removing ? { removing: true } : {}), ...(r.pinned ? { pinned: true, pinReason: r.pinReason ?? "" } : {}) },
      ...(refusal ? { refused: refusal } : {}),
      edited: editedFiles(r), rewrite: rewriteSteps(r, c, folder, all), changes: partChanges(r, c, folder, all, bindings),
    } : {}) };
}

// ---- a bundle (RFC 0037): its members, each installed as its own instance after the bundle's one consent

/** The members of a bundle the catalog has, with the consent of each one's own install in the scope (P.PlanMember). */
function memberPlans(c, scope, host) {
  const out = [];
  for (const m of BU.bundleMembers(c)) {
    try {
      const v = vet({ id: m.id, values: {}, partial: true, space: scope === MACHINE ? undefined : scope }, host);
      const at = scopeFor(v.c, spaceArg(scope === MACHINE ? undefined : scope));
      out.push({ chart: v.c, consent: P.planConsent(v.c, { values: V.prefilled(v.c.values, sources()), installed: installed(at), bindings: v.bindings, carries: carriesFor(v.c), sources: sources(), host, repairPolicy: readPolicy().policy, ...spacePlanOptions(v.c, at, v.bindings) }) });
    } catch { /* a member this machine cannot take is said by its row (bundleRows) */ }
  }
  return out;
}

/**
 * What the store shows of each member of a bundle here (RFC 0037 §3.3): its id, title, kind, the role it holds in the
 * space, whether it is optional, and its state: `here` (installed at a version in its range), `install` (installed by
 * the bundle) or `blocked` with the reason this machine or this space refuses it.
 */
export function bundleRows(c, scope, host) {
  const given = new Set();   // the roles the members before this one give, or hold here already
  return BU.bundleMembers(c).map(m => {
    const row = bundleRow(m, scope, host, given);
    if (row.state !== "blocked") for (const r of row.roles ?? []) given.add(r);
    return row;
  });
}

function bundleRow(m, scope, host, given) {
  {
    const folder = catalogPlaces().get(m.id)?.folder;
    const mc = folder ? readChart(folder) : null;
    const row = { chart: m.id, ...(m.version ? { version: m.version } : {}), ...(m.optional ? { optional: true } : {}), title: mc?.title ?? { en: m.id, fr: m.id }, ...(mc ? { kind: mc.kind, roles: Object.keys(SP.chartRoles(mc)) } : {}) };
    if (!mc) return { ...row, state: "blocked", reason: "RequiresMissing" };
    const at = scopeFor(mc, spaceArg(scope === MACHINE ? undefined : scope));
    const have = release(m.id, at);
    if (have && SV.satisfies(have.version, m.version ?? ">=0.0.0")) return { ...row, state: "here", installed: have.version };
    if (m.version && !SV.satisfies(mc.version, m.version)) return { ...row, state: "blocked", reason: "RequiresMissing" };
    try { vet({ id: m.id, values: {}, partial: true, space: scope === MACHINE ? undefined : scope }, host); if (!have) refuseInSpace(mc, at); }
    catch (e) {
      // A role a member listed before it gives is held once that one is recorded: the bundle installs them in order.
      if (e.body?.reason === "RoleMissing" && (e.body.roles ?? []).every(r => given.has(r))) return { ...row, state: "install" };
      return { ...row, state: "blocked", reason: e.body?.reason ?? "Blocked" };
    }
    return { ...row, state: "install" };
  }
}

/**
 * Why a bundle cannot be installed here, or null: a member it installs (not left out) that is not in the catalog, or
 * outside its range, or that this machine or this space refuses (the member's own reason in the detail): the bundle is
 * `RequiresMissing`. Nothing is recorded for a bundle that is greyed.
 */
function bundleBlocked(c, scope, host, without = []) {
  const off = bundleRows(c, scope, host).filter(r => r.state === "blocked" && !(r.optional && without.includes(r.chart)));
  if (!off.length) return null;
  return { reason: "RequiresMissing", detail: off.map(r => r.reason === "RequiresMissing" ? `${r.chart}${r.version ? ` ${r.version}` : ""} is not in the catalog here` : `${r.chart} cannot be installed here (${r.reason})`).join("; "), members: off.map(r => ({ chart: r.chart, reason: r.reason })) };
}

/** Refuses a bundle greyed here (bundleBlocked), before anything is written: 409 with the members' reasons. */
function refuseBundle(c, scope, host, without) {
  if (!BU.isBundle(c)) return;
  const b = bundleBlocked(c, scope, host, without);
  if (b) throw err(409, `${c.id}: ${b.detail}`, b);
}

/** The optional members a request leaves out: a list of member ids, each optional (else 400). */
function withoutOf(c, without) {
  if (without === undefined) return [];
  if (!Array.isArray(without) || without.some(x => typeof x !== "string")) throw err(400, "without: a list of chart ids");
  const members = BU.bundleMembers(c);
  for (const id of without) {
    const m = members.find(x => x.id === id);
    if (!m) throw err(400, `without: ${id} is not a member of ${c.id}`);
    if (!m.optional) throw err(400, `without: ${id} is not optional in ${c.id}: the bundle installs it`);
  }
  return without;
}

/**
 * After a bundle's release is written: the release of each member to install, as if its own consent were given
 * (`consent`). A member already installed at a version in its range is left as it is; one that cannot be recorded here
 * is said with its reason and the others go on (the bundle is then not ready: its proof of that member fails).
 */
async function installMembers(c, space, host, without = []) {
  const rows = [];
  for (const m of BU.bundleChosen(c, without)) {
    try {
      const r = await consent({ id: m.id, space }, host);
      rows.push({ chart: m.id, space: r.space, written: r.written === true, ...(r.quest ? { quest: r.quest } : {}) });
    } catch (e) { rows.push({ chart: m.id, written: false, error: e.message, ...(e.body?.reason ? { reason: e.body.reason } : {}) }); }
  }
  return rows;
}

/**
 * The plan with the removal of what the release holds (alta-chart §15): its installed chart, its values and bindings,
 * as the removal quest runs it (installedCharts), never the chart offered now with the values asked for an upgrade (a
 * part whose `when` did not hold at install was never installed: nothing of it to undo). Unchanged with no release.
 */
function withRemoval(plan, r, scope, host) {
  const c = releaseChart(r);
  if (!c || c.id !== plan.chart) return plan;
  const remove = P.installPlan(c, { values: r.values ?? {}, installed: installed(scope === MACHINE ? DEFAULT_SPACE : scope), bindings: releaseBindings(c, r, host), carries: carriesFor(c), runtime: boundRuntime(c.id) ?? undefined, ...(host ? { host } : {}), keep: keepOnRemove(c, scope), archive: archiveShown(c.id, scope), left: retiringParts(stillRetiring(r), c, scope), ...spacePlanOptions(c, scope, releaseBindings(c, r, host)) }).remove;
  return { ...plan, remove };
}

/** The space of a scope for the knowledge of an install: null for the machine scope. */
const spaceOf = scope => (scope === MACHINE ? null : spaceOfScope(scope));
/**
 * What the install plan's consent knows of the space an instance goes to (core/charts/plan.ts `PlanOptions`): the
 * space and the blocks a chart of it fills (alta-knowledge-0.1 §3), the agents the chart's threads reach there now
 * (RFC 0023 §9). Nothing for the machine scope.
 */
function spacePlanOptions(c, scope, bindings) {
  if (scope === MACHINE) {
    const onMain = onMainFor(c, scope);
    return { ...(onMain.length ? { onMain } : {}), ...(X.pluginAlone(c) ? { agentNames: Object.fromEntries(hostAgents().flatMap(a => (a.title?.en && a.title?.fr ? [[a.name, a.title]] : []))) } : {}) };
  }
  // A project instance (RFC 0029 §3): its space and project; it has no agent, so it talks to no one.
  if (isProjectScope(scope)) return scopeFields(scope);
  const held = OWN.sharedHeld(c, otherReleases(c.id, scope, { before: true }));
  const talk = talkOf(c, scope, bindings);
  // An installed instance that is the last to use a server of the space takes it away at its removal (RFC 0020 §9).
  const last = release(c.id, scope) ? OWN.usedLast(c, otherReleases(c.id, scope)) : [];
  const onMain = onMainFor(c, scope);
  return { space: scope, ...(onMain.length ? { onMain } : {}), ...knowledgePlanOptions(c, { space: scope }), threads: consentPeers(scope, c.id), ...(held.length ? { sharedHeld: held } : {}), ...(last.length ? { usedLast: last } : {}), ...(Object.keys(talk).length ? { talk } : {}) };
}

/**
 * The channel group of its space each channel need of an instance goes to (RFC 0020 §8): the release's `talk` when it
 * has one, else from the space's groups and the needs' bindings. {} in the machine scope or a space with no group.
 */
function talkOf(c, scope, bindings) {
  if (scope === MACHINE || isProjectScope(scope)) return {};
  const kept = release(c.id, scope)?.talk;
  if (kept && typeof kept === "object") return kept;
  if (!bindings) return {};
  const groups = readSpaces()?.spaces.find(s => s.id === scope)?.talk;
  return SP.talkOfInstance(groups, Object.hasOwn(SP.chartRoles(c), SP.LEAD_ROLE), bindings);
}

/** The release's `talk` after a channel need `n` moved to the provider `p`: the space's group of that provider, if any. */
function changedTalk(c, scope, kept, n, p) {
  if (scope === MACHINE || isProjectScope(scope)) return kept;
  return SP.talkAfterChange(readSpaces()?.spaces.find(s => s.id === scope)?.talk, Object.hasOwn(SP.chartRoles(c), SP.LEAD_ROLE), kept, n, p);
}

/** Refuses an install whose space block another chart of the space declares with another max (alta-knowledge-0.1 §1). */
function refuseBlockConflict(c, scope) {
  const b = blockConflictOf(c, { space: spaceOf(scope) });
  if (b) throw err(409, b.detail, { reason: b.reason, chart: b.chart, block: b.block });
}

/** What an agreement was given on: the revision, its answers, its pin, whether it is being removed. */
const sealOf = r => (r ? K.canonicalJson([r.revision ?? 1, r.values ?? {}, r.bindings ?? {}, r.talk ?? {}, r.pinned === true, !!r.removing]) : "");

/** Why a release is not recorded when this server does not serve its plan (server/game.mjs servesPlan). */
export const NOT_SERVED = (id, scope) => `this server does not serve the plan of ${id} (${questOf(id, scope)}), so its steps could not run: nothing recorded`;

/**
 * The owner installs a chart, or upgrades its release (a new revision): the checks of `alta lint`, the machine, the
 * values, the services it would own, then the refusals (pinned, lower version, files edited by hand); writes the release
 * and history records and keeps a copy of the chart folder; each change is then planned and agreed as a quest step.
 * @param {{ id: string, values?: Record<string, any>, grants?: any[], replaceEdited?: boolean, bindings?: any, localOnly?: boolean, space?: string, without?: string[] }} req
 * @param {any} host
 * @param {{ drivable?: (id: string, scope: string) => boolean | Promise<boolean>, auto?: boolean, driven?: boolean }} [opts]
 */
export async function admit({ id, values = {}, grants = [], replaceEdited = false, bindings: picked, localOnly, space, without }, host, { drivable, auto = false, driven = auto } = {}) {
  values = keptHost(id, space, values);
  const { c, folder, bindings, repo } = vet({ id, values, bindings: picked, localOnly, space }, host);
  const leftOut = withoutOf(c, without);
  refuseBundle(c, scopeFor(c, spaceArg(space)), host, leftOut);
  const scope = scopeFor(c, spaceArg(space), { strict: true });
  const allow = chosenGrants(B.expandChart(c, bindings, { carries: carriesFor(c) }), grants);
  for (const s of c.services ?? []) {
    const held = readJson(serviceFile(s.id));
    if (held && held.owner !== id) throw err(409, `the service ${s.id} is owned by ${held.owner}`, { reason: "ServiceOwned", owner: held.owner });
  }
  refuseOwned(c, scope);
  refuseBlockConflict(c, scope);
  await notePaused(id, scope);
  const before = release(id, scope);
  if (before) { refuseScopeChange(before, c); refuseMainChange(before, c, scope, values); }
  else refuseInSpace(c, scope);
  refuseHost(c, scope, values);
  const main = onMainFor(c, scope);
  guardRevision(before, c, before ? "upgrade" : "install", replaceEdited === true);
  // A revision whose plan no client could drive is never recorded: the record would say a version the machine never runs.
  if (drivable && !(await drivable(id, scope))) throw err(409, NOT_SERVED(id, scope), { reason: "PlanNotServed" });
  // The runtime the chart is bound to (alta-runtime §9): the one of the release being upgraded, else the machine's; its
  // version read now (detect, read only), the adapter's version from its manifest.
  const runtime = await runtimeRecord(before?.runtime?.id ?? boundRuntime());
  // Pinned, upgraded, installed or put away while the plan and the runtime were read: this agreement was for another state.
  if (sealOf(release(id, scope)) !== sealOf(before)) throw err(409, `${id} changed meanwhile: look at the plan again`, { reason: "Stale" });
  const d = digest(folder);
  const kept = keepVersion(id, c.version, folder, d);
  const bound = B.recordedIds(bindings);
  // The steps that run again though their proof holds: what is there has the files of the revision before.
  const rewrite = rewriteSteps(before, c, folder, V.withDefaults(c.values, values));
  const labels = carriedLabels(before, c, before ? rewrittenAgents(before, c, folder, V.withDefaults(c.values, values)) : undefined, before ? rewrittenAutomations(before, c, folder, values) : undefined);
  const rec = record(id, scope, before, { ...(labels ? { labels } : {}), version: c.version, digest: d, values: (before ? V.revisedValues : V.withDefaults)(c.values, values), ...(Object.keys(bound).length ? { bindings: bound } : {}), ...(Object.keys(talkOf(c, scope, bindings)).length ? { talk: talkOf(c, scope, bindings) } : {}), ...(main.length ? { main } : {}), folder, ...((repo ?? before?.repo) ? { repo: repo ?? before.repo } : {}), kept, reason: before ? "upgrade" : "install",
    ...(auto && before ? { auto: true } : {}), ...(driven && before ? { updating: { rewrite } } : {}), ...(runtime ? { runtime } : {}) });
  const now = rec.installedAt;
  for (const s of c.services ?? []) writePrivate(serviceFile(s.id), { id: s.id, owner: id, label: s.label, ...(s.port ? { port: s.port, protocol: s.protocol ?? "http" } : {}), since: now });
  for (const g of allow) grantRepair(id, g, scope);   // the boxes the owner ticked in the plan, none by default
  // A bundle (RFC 0037): its members are recorded now, each as its own instance, with this one yes.
  const members = BU.isBundle(c) ? await installMembers(c, space, host, leftOut) : undefined;
  return { ok: true, chart: id, space: scope, version: c.version, revision: rec.revision, quest: questOf(id, scope), ...(rewrite.length ? { rewrite } : {}), ...(allow.length ? { grants: allow } : {}), ...(members ? { members } : {}) };
}

/** The answers of an upgrade that does not say which agent gets the plugin: the one that has it (alta-plugin-0.1 §8). */
function keptHost(id, space, values) {
  const at = releaseScope(id, spaceArg(space)), had = at ? release(id, at)?.values?.[X.GUEST_VALUE] : undefined;
  return had === undefined || !values || Object.hasOwn(values, X.GUEST_VALUE) ? values : { ...values, [X.GUEST_VALUE]: had };
}

/** What the version `c` asks for over what the owner agreed to with the release `r` (core/charts/chart.ts `widenings`). */
function widerThan(r, c) {
  const was = r.kept ? readChart(r.kept) : null;
  return was ? C.widenings(was, c) : ["the installed version's files are not kept here"];
}
/**
 * What an update to the version `c` keeps of the release `r`: the values and the bindings the new version still has; a
 * new value takes its default, a new need is bound as at an install.
 */
function keptFor(r, c) {
  const of = (from, declared) => Object.fromEntries(Object.entries(from ?? {}).filter(([k]) => declared && Object.hasOwn(declared, k)));
  return { values: of(r.values, c.values), bindings: of(r.bindings, c.needs) };
}
/** The installed chart a request names, and the newer version the catalog has of it; 409 UpToDate when there is none. */
function newerOf(id, space) {
  const scope = scopeOfInstalled(id, space), r = release(id, scope);
  const folder = catalogPlaces().get(id)?.folder, c = folder ? readChart(folder) : null;
  if (r.removing) throw err(409, `${id} is being removed`, { reason: "Removing" });
  if (!SV.isVersion(c?.version) || !SV.isVersion(r.version) || SV.compare(r.version, c.version) >= 0) throw err(409, `${id} is up to date (${r.version})`, { reason: "UpToDate" });
  return { scope, at: scope === MACHINE ? {} : { space: scope }, r, c };
}

/**
 * What the update of an installed chart to the catalog's version does, read only: the versions, what the new one asks
 * for (`asks`, the words of its consent), the lines of it the installed version's consent did not have (`adds`), and why
 * it would be refused. The values and the bindings are the release's.
 */
export function updatePlan({ id, space }, host) {
  const { scope, at, r, c } = newerOf(id, space);
  const t = template({ id, ...keptFor(r, c), localOnly: undefined, space: at.space }, host);
  const repairPolicy = readPolicy().policy;
  const consentOf = (x, values, bindings) => P.planConsent(x, { values, bindings, carries: carriesFor(x), runtime: boundRuntime(id) ?? undefined, sources: sources(), host, repairPolicy, change: "control", ...spacePlanOptions(x, scope, bindings) }).text;
  const asks = consentOf(c, t.values, t.bindings), was = releaseChart(r);
  const before = was ? consentOf(was, r.values ?? {}, releaseBindings(was, r, host)) : { en: "", fr: "" };
  const adds = l => { const had = new Set(before[l].split("\n")); return asks[l].split("\n").filter(x => x.startsWith("- ") && !had.has(x)).map(x => x.slice(2)); };
  return { chart: id, space: scope, title: c.title, from: { version: r.version, revision: r.revision ?? 1 }, to: { version: c.version }, widens: widerThan(r, c), asks, adds: { en: adds("en"), fr: adds("fr") },
    ...(t.refused ? { refused: t.refused } : t.installable.ok ? {} : { refused: { reason: t.installable.reason, detail: t.installable.detail } }) };
}

/**
 * The owner updates an installed chart, having seen `updatePlan`: a new revision with the release's values and bindings.
 * `version`, `revision`: the plan's `to` and `from`; another version offered or another revision since: 409 Stale.
 * @param {{ id: string, space?: string, version: string, revision: number }} req
 * @param {any} host
 * @param {{ drivable?: (id: string, scope: string) => boolean | Promise<boolean> }} [opts]
 */
export async function update({ id, space, version, revision }, host, { drivable } = {}) {
  const { at, r, c } = newerOf(id, space);
  if (version !== c.version || revision !== (r.revision ?? 1)) throw err(409, `${id} changed meanwhile: look at the update again`, { reason: "Stale" });
  return admit({ id, ...keptFor(r, c), ...at }, host, { drivable, driven: true });
}

/**
 * The hours of an installed chart changed in the conversation that personalises it (server/charts/hours.mjs, alta-chart
 * §9a): `next`, the release its new revision would be, for the caller to write its automations with; then `write()`
 * records it (reason `change`: same version, files and bindings). `autos`: the keys of the automations it changes.
 * @param {string} id @param {string} scope @param {Record<string, string>} hours
 */
export function hoursChange(id, scope, hours) {
  const r = release(id, scope), c = releaseChart(r);
  if (!r || r.removing || c?.id !== id) throw err(409, `${id} is not installed here`, { reason: "NotInstalled" });
  const p = Object.entries(hours).flatMap(([v, x]) => V.answerProblems(c.values, v, x));
  if (p.length) throw err(400, p.join("; "), { problems: p });
  const no = K.revisionRefusal(r, r.version, "change");
  if (no) throw err(409, no.detail, { reason: no.refusal });
  if (r.updating || Object.values(r.conditions ?? {}).some(x => x?.state === "Running")) throw err(409, `${id} is being installed or updated now`, { reason: "NotReady" });
  const values = Object.entries(hours).reduce((all, [v, x]) => V.afterAnswer(c.values, all, v, x), r.values ?? {});
  const autos = rewrittenAutomations(r, c, releaseFolder(r), values);
  return {
    autos, next: { ...r, values, revision: (r.revision ?? 1) + 1 },
    write() {
      const now = unmoved(id, scope, r);
      // No step runs again: what was seen of its parts still holds.
      const { replaced: _p, from: _f, installedAt: _i, revision: _v, valuesDigest: _d, labels: _l, ...keep } = now;
      const labels = carriedLabels(now, c, undefined, autos);
      return record(id, scope, now, { ...keep, ...(labels ? { labels } : {}), values, reason: "change" });
    },
  };
}

/** The updates the server drives and has not finished: { id, space, rewrite } of each (`updating` in its release). */
export function updatesLeft() {
  return instances().flatMap(({ id, scope }) => {
    const r = release(id, scope);
    return r?.updating && !r.removing ? [{ id, space: scope, rewrite: r.updating.rewrite ?? [] }] : [];
  });
}

/** The server's drive of an update came to its end (what is left waits for the owner): its release says so no more. */
export function updateDriven(id, space) {
  const scope = releaseScope(id, space), r = scope ? release(id, scope) : null;
  if (!r?.updating) return;
  const { updating: _, ...rest } = r;
  writePrivate(releasePath(id, scope), rest);
}

/** The charts the installed version of `id` requires that are not on this machine: each is installed before its update goes on. */
export function requiredLeft(id, space) {
  const ic = installedChart(id, space);
  return ic ? RQ.requiredCharts(ic.chart, chosenOf(ic.chart, ic.release, ic.release.values)).filter(q => !q.optional && !installedChart(q.id, space) && !installedChart(q.id)).map(q => q.id) : [];
}

/**
 * Automatic updates: each installed chart the catalog has in a newer version, whose updates are on (not pinned) and
 * whose owner did not go back from that version (`left`), is upgraded with its values and bindings, as the owner's upgrade would (a new revision, `auto` in its record); the
 * steps of the new revision are then planned and agreed like any other. Returns what was tried, one row per chart.
 * @param {any} host
 * @param {{ drivable?: (id: string, scope: string) => boolean | Promise<boolean> }} [opts]
 * @returns {Promise<Array<{ id: string, space?: string, from: string, to: string, ok: boolean, error?: string, widens?: string[], rewrite?: string[] }>>}
 */
export async function updateDueCharts(host, { drivable } = {}) {
  const out = [];
  const folders = catalogFolders();
  for (const { id, scope } of instances()) {
    const r = release(id, scope), folder = folders.get(id);
    const c = folder ? readChart(folder) : null;
    const offered = c?.version;
    if (!K.updateDue(r, offered)) continue;
    const at = scope === MACHINE ? {} : { space: scope };   // the instance's space; none for the machine scope
    // A version that asks for more than the owner agreed to (a widening) never updates in the background: it waits
    // for the owner's update, with its consent screen.
    const wider = widerThan(r, c);
    if (wider.length) { out.push({ id, ...at, from: r.version, to: offered, ok: false, error: "Widens", widens: wider }); continue; }
    try {
      const a = await admit({ id, ...keptFor(r, c), ...at }, host, { drivable, auto: true });
      out.push({ id, ...at, from: r.version, to: a.version, ok: true, ...(a.rewrite ? { rewrite: a.rewrite } : {}) });
    } catch (e) { out.push({ id, ...at, from: r.version, to: offered, ok: false, error: e.body?.reason ?? e.message }); }
  }
  return out;
}

/**
 * The owner agrees to what a chart asks for (the `consent` step of its install plan, RFC 0003 §7): revision 1 of
 * its release is written now, before any part runs, with the values `from` fills (each passing its rules) and the
 * bindings answered with no question (rules 0, 3, 4 of `bind`); a value or a need still to be asked waits for its
 * step. A chart already installed is left as it is (its install dialog was the consent).
 * `adding`: an add drawer opened its questions, the owner has not confirmed yet. Nothing is installed: only the answers
 * are kept (`adding.json`, alta-chart §14 "Before the agreement"), and the consent without it, given when the owner
 * confirms, writes the release with them. Never for a chart of kind `system`, whose setup is agreed to as it opens.
 * @param {{ id: string, space?: string, without?: string[], adding?: boolean }} req
 * @param {any} host
 */
export async function consent({ id, space, without, adding: before = false }, host) {
  const probe = vet({ id, values: {}, partial: true, space }, host);
  const scope = scopeFor(probe.c, spaceArg(space), { strict: true });
  const leftOut = withoutOf(probe.c, without);
  // Read first: from here to the record nothing waits, so two agreements given at once make one revision.
  const runtime = await runtimeRecord(boundRuntime());
  const have = release(id, scope);
  if (!have) refuseBundle(probe.c, scope, host, leftOut);
  if (have) return { ok: true, chart: id, space: scope, version: have.version, revision: have.revision ?? 1, written: false };
  const said = addingAnswers(probe.c, scope, host);
  const values = { ...V.prefilled(probe.c.values, sources()), ...said?.values };
  host = N.hostHolding(host, said?.bindings);
  const { c, folder, bindings, repo } = vet({ id, values, bindings: said?.bindings, partial: true, space }, host);
  for (const s of c.services ?? []) {
    const held = readJson(serviceFile(s.id));
    if (held && held.owner !== id) throw err(409, `the service ${s.id} is owned by ${held.owner}`, { reason: "ServiceOwned", owner: held.owner });
  }
  refuseOwned(c, scope);
  refuseInSpace(c, scope);
  refuseBlockConflict(c, scope);
  refuseHost(c, scope, values);
  const answered = { ...B.bindingIds(Object.fromEntries(Object.entries(bindings).filter(([, b]) => P.answeredBinding(b)))), ...said?.bindings };
  if (before && c.kind !== "system") {
    writePrivate(addingPath(id, scope), { chart: id, ...scopeFields(scope), at: new Date().toISOString(), version: c.version, folder, values, ...(Object.keys(answered).length ? { bindings: answered } : {}), ...(said?.talk ? { talk: said.talk } : {}) });
    return { ok: true, chart: id, space: scope, version: c.version, written: false, adding: true };
  }
  // The lead's instance answers for its space (RFC 0020 §9): the providers picked while it was being added become its defaults.
  if (scope !== MACHINE && Object.hasOwn(SP.chartRoles(c), SP.LEAD_ROLE)) for (const [n, p] of Object.entries(said?.bindings ?? {})) if (p !== N.NO_PROVIDER && bindings[n]) setSpaceBinding(scope, bindings[n].kind, p);
  const d = digest(folder);
  const kept = keepVersion(id, c.version, folder, d);
  const talk = { ...talkOf(c, scope, bindings), ...said?.talk };
  const main = onMainFor(c, scope);
  const rec = record(id, scope, null, { version: c.version, digest: d, values, ...(Object.keys(answered).length ? { bindings: answered } : {}), ...(Object.keys(talk).length ? { talk } : {}), ...(main.length ? { main } : {}), folder, ...(repo ? { repo } : {}), kept, reason: "install", ...(runtime ? { runtime } : {}) });
  for (const s of c.services ?? []) writePrivate(serviceFile(s.id), { id: s.id, owner: id, label: s.label, ...(s.port ? { port: s.port, protocol: s.protocol ?? "http" } : {}), since: rec.installedAt });
  // A bundle (RFC 0037): this one consent records each member to install, as its own instance.
  const members = BU.isBundle(c) ? await installMembers(c, space, host, leftOut) : undefined;
  return { ok: true, chart: id, space: scope, version: c.version, revision: rec.revision, written: true, quest: questOf(id, scope), ...(members ? { members } : {}) };
}

/**
 * What the owner answered while this chart was being added, as the chart offered now takes it (it may have been
 * updated since): an answer its rules refuse, or a provider this machine no longer offers, is asked again. Null: none.
 */
function addingAnswers(c, scope, host) {
  const a = adding(c.id, scope);
  if (!a) return null;
  const values = Object.fromEntries(Object.entries(a.values ?? {}).filter(([k, x]) => Object.hasOwn(c.values ?? {}, k) && !V.answerProblems(c.values, k, x).length));
  const now = N.bind(c, ownerSetup({ space: scope, picked: a.bindings }), N.hostHolding(host, a.bindings));
  const bindings = Object.fromEntries(Object.entries(a.bindings ?? {}).filter(([n, p]) => now[n] && N.canPick(now[n], p)));
  return { values, bindings, ...(a.talk ? { talk: a.talk } : {}) };
}

/**
 * Is the release Ready: every value of the chart is answered (else its condition is NeedsInput, the worst of its
 * steps, RFC 0003 §7) and every ready proof of the chart (its needs bound) passes here, read only.
 */
export async function isReady(id, scope) {
  const ic = installedChart(id, scope);
  if (!ic) return false;
  const given = ic.release.values ?? {}, all = V.withDefaults(ic.raw.values, given);
  for (const v of Object.keys(ic.raw.values ?? {})) {
    if (!V.valueUsed(ic.raw.values[v], all)) continue;
    if (!Object.hasOwn(given, v) || given[v] === "" || given[v] === null || V.answerProblems(ic.raw.values, v, given[v]).length) return false;
  }
  const chosen = B.withBindings(V.withDefaults(ic.raw.values, ic.release.values ?? {}), releaseBindings(ic.raw, ic.release));
  const proofs = (ic.chart.proofs?.ready ?? []).filter(k => !k?.when || V.holds(k.when, chosen));
  if (!proofs.length) return false;
  const { runCheck } = await import("../checks/index.mjs");
  const { space, project } = scopeParts(scope);
  // Together: each proof asks a program, and one after the other they kept a page waiting.
  const read = await Promise.all(proofs.map(k => runCheck(P.projectCheck(space, project, k), { home: HOME })));
  return read.every(x => x?.status === "pass");
}

/**
 * `isReady` for the plan of a default, only looked at (`changePlan` with `kept`): the reading of a release's revision
 * is kept one minute, so that the plans of every agent that follows a default, then of each provider looked at, run
 * the proofs once. A chart's own plan and what writes (`change`, `answer`, the agreement of a default) read again.
 */
const READY_KEPT_MS = 60_000;
const readyKept = new Map();
function readyForPlan(id, scope) {
  const key = `${scope}/${id}@${release(id, scope)?.revision ?? 1}`;
  const had = readyKept.get(key);
  if (had && Date.now() - had.at < READY_KEPT_MS) return had.ready;
  const ready = isReady(id, scope);
  readyKept.set(key, { at: Date.now(), ready });
  ready.catch(() => readyKept.delete(key));
  return ready;
}
/** Starts reading whether these installed charts are Ready, for the plans that follow (nothing is awaited). */
export function warmReady(list) {
  for (const { id, space } of list) {
    try { void readyForPlan(id, scopeOfInstalled(id, space)).catch(() => {}); } catch { /* not installed here: its plan says so */ }
  }
}

/** Merges answers into the engine's answers file (the owner profile), mode 600, atomic. Plain words only. */
function writeOwner(fields) {
  const file = answersPath();
  const before = readJson(file);
  writePrivate(file, { ...(before && typeof before === "object" && !Array.isArray(before) ? before : {}), ...fields });
}

/** The owner's defaults a system chart's needs make: need id → provider, each written as its kind's answer. */
function writeOwnerOf(c, bindings) {
  const needs = N.needsOf(c), all = Object.assign({}, ...Object.entries(bindings).map(([n, p]) => N.ownerAnswer(needs[n]?.kind, p) ?? {}));
  if (Object.keys(all).length) writeOwner(all);
}

/**
 * The machine's default provider of a kind (RFC 0031 §6): the owner's answer in the answers file (`ownerAnswer`), and the
 * default space's binding of the kind when it keeps one (so that its instances follow too). Plain words only; true when
 * something was written.
 */
export function writeDefault(kind, provider) {
  const row = N.provider(provider);
  if (!row || row.kind !== kind) throw err(400, `${provider} is not a provider of ${kind}`);
  // A channel the engine has no word for (WhatsApp, Slack, Discord) has no answer: the default space alone keeps it.
  const o = N.ownerAnswer(kind, provider);
  if (!o && kind !== "channel") throw err(400, `${provider} is not a provider of ${kind}`);
  const before = readJson(answersPath()) ?? {};
  const same = !o || Object.entries(o).every(([k, v]) => before[k] === v);
  if (!same) writeOwner(o);
  // The machine's default channel is always the default space's (RFC 0040 §2); another kind's only when it keeps one.
  const def = readSpaces()?.spaces.find(x => x.id === DEFAULT_SPACE);
  const keeps = kind === "channel" ? !!def : def?.bindings?.[kind] !== undefined;
  const space = keeps && def.bindings?.[kind] !== provider ? setSpaceBinding(DEFAULT_SPACE, kind, provider).written : false;
  return !same || space;
}

/**
 * The release as it is now, after a wait: what was written into it meanwhile is kept by the write that follows. 409
 * `Stale` when it is no longer the revision `was` read before the wait, `Removing` when it is being uninstalled.
 */
function unmoved(id, scope, was) {
  const now = release(id, scope);
  if (!now || (now.revision ?? 1) !== (was.revision ?? 1)) throw err(409, `${id} changed meanwhile: look at it again`, { reason: "Stale" });
  if (now.removing) throw err(409, `${id} is being uninstalled`);
  return now;
}

/** The chart file the catalog offers under this id, or null. */
function catalogChart(id) {
  const folder = catalogFolders().get(id), c = folder && readChart(folder);
  return c && c.id === id ? c : null;
}
/** The scope a chart being added would be installed in, or null (not in the catalog, or a space not here). */
function addingScope(id, space) {
  const c = catalogChart(id);
  try { return c ? scopeFor(c, spaceArg(space)) : null; } catch { return null; }
}
/** The values a chart declares and the answers it has there: its release's, else those kept while it is being added. */
export function valuesNow(id, space) {
  const scope = releaseScope(id, spaceArg(space)) ?? addingScope(id, space), r = scope ? release(id, scope) ?? adding(id, scope) : null;
  const c = r?.revision !== undefined ? releaseChart(r) : catalogChart(id);
  return c ? { declared: c.values ?? {}, answers: r?.values ?? {} } : null;
}
/** Is this chart being added there: its questions answered, no release yet. */
export function isAdding(id, space) {
  const scope = addingScope(id, space);
  return !!scope && !release(id, scope) && !!adding(id, scope);
}

/**
 * The answer of a value step or a need step of a chart's install (RFC 0003 §7), or its "change": written into the
 * current revision of the release, in place, until the release is Ready. After, 409 `Ready`: a value changes with an
 * upgrade, a need's provider with a new revision (changePlan, then change).
 * `{ id, value, answer }`: a value of the chart, checked by its rules. `{ id, need, provider }`: a provider this machine
 * can bind to that need; for a chart of kind `system` it becomes the player's default of the kind (the owner profile).
 * @param {{ id: string, value?: string, answer?: any, need?: string, provider?: string, talk?: string, space?: string }} req
 * @param {any} host
 */
export async function answer({ id, value, answer: x, need, provider, talk, space }, host) {
  const scope = releaseScope(id, spaceArg(space)) ?? addingScope(id, space);
  let r = scope ? release(id, scope) : null;
  // Being added: the answers so far, no release yet.
  const open = r || !scope ? null : adding(id, scope);
  if (!r && !open) throw err(409, `agree to what ${id} asks for first`, { reason: "NotInstalled" });
  if ((value === undefined) === (need === undefined)) throw err(400, "value or need: one of them");
  if (talk !== undefined && (need === undefined || provider !== undefined)) throw err(400, "talk goes with need alone: the group a channel need goes to");
  const c = open ? catalogChart(id) : releaseChart(r);
  if (c?.id !== id) throw err(409, `the files of ${id} are not here`);
  // Installed and working: the answer it already has changes nothing (a setup that says it again goes on), another one is refused.
  if (r && await isReady(id, scope)) {
    if (value !== undefined && Object.hasOwn(r.values ?? {}, String(value)) && String(r.values[String(value)]) === String(x)) return { ok: true, chart: id, revision: r.revision ?? 1, value: String(value), written: false };
    if (need !== undefined && provider !== undefined && r.bindings?.[String(need)] === String(provider)) return { ok: true, chart: id, revision: r.revision ?? 1, need: String(need), provider: String(provider), written: false };
    throw err(409, `${id} is installed and works: a value now changes with an upgrade, a provider with a new revision (POST /api/charts/change/plan)`, { reason: "Ready" });
  }
  // The proofs took a while: what was written meanwhile (another answer, a part's condition) is kept.
  r = open ?? unmoved(id, scope, r);
  const fields = {};
  if (value !== undefined) {
    const v = String(value);
    const p = V.answerProblems(c.values, v, x);
    if (p.length) throw err(400, "values", { problems: p });
    const kind = c.values[v].kind;
    if (v === X.GUEST_VALUE && SP.guestAgents(c).length) {
      // Once a step ran, the agent that has the plugin keeps it.
      if (Object.entries(r?.conditions ?? {}).some(([k, s]) => k.startsWith("part-") && s?.state === "Ready") && SP.hostOf(X.GUEST_AGENT, r.values) !== x) throw err(409, movedPlugin(id, SP.hostOf(X.GUEST_AGENT, r.values), x), { reason: "AgentChanged" });
      refuseHost(c, scope, { ...r?.values, [v]: x });
    }
    // The values the chart makes from this one (`from: "values.<id>"`) follow it.
    fields.values = V.afterAnswer(c.values, r.values ?? {}, v, kind === "boolean" ? x === true || x === "true" : kind === "number" ? Number(x) : x);
  } else if (talk !== undefined) {
    // The need step's "change" (RFC 0020 §8): the need goes to another group of its space, of the provider it is bound to.
    const n = String(need), t = String(talk);
    const b = N.bind(c, ownerSetup({ space: scope }), host)[n];
    if (!b || b.kind !== "channel") throw err(400, `${n} is not a channel need of ${id}`);
    const g = scope === MACHINE ? undefined : readSpaces()?.spaces.find(s => s.id === scope)?.talk?.find(x => x.id === t);
    if (!g) throw err(400, `${t} is not a channel group of ${scope}`);
    const bound = r.bindings?.[n] ?? b.provider;
    if (g.provider !== bound) throw err(400, `the group ${t} is of ${g.provider}; ${n} is bound to ${bound ?? "no provider"}`);
    fields.talk = { ...(r.talk ?? {}), [n]: t };
  } else {
    const n = String(need), p = String(provider ?? "");
    const setup = ownerSetup({ space: scope, picked: r.bindings });
    host = N.hostHolding(host, r.bindings);
    const b = N.bind(c, setup, host)[n];
    if (!b) throw err(400, `${n} is not a need of ${id}`);
    if (!N.canPick(b, p)) throw err(400, `${p} cannot be bound to ${n} here (${b.candidates.join(", ") || "none"})`);
    const follow = N.followingBindings(c, setup, n, p, host);
    if (c.kind === "system" && p !== N.NO_PROVIDER) writeOwnerOf(c, { [n]: p, ...follow });
    // The lead's instance answers for its space: the provider becomes the space's default of the kind (RFC 0020 §9).
    if (!open && scope !== MACHINE && p !== N.NO_PROVIDER && Object.hasOwn(SP.chartRoles(c), SP.LEAD_ROLE)) setSpaceBinding(scope, b.kind, p);
    fields.bindings = { ...(r.bindings ?? {}), [n]: p, ...follow };
    // A channel need's group of its space follows the provider answered (RFC 0020 §8), as after Ready (change).
    if (b.kind === "channel" && scope !== MACHINE && !isProjectScope(scope)) fields.talk = changedTalk(c, scope, r.talk, n, p);
  }
  if (open) {
    writePrivate(addingPath(id, scope), { ...open, ...fields });
    return { ok: true, chart: id, adding: true, ...(value !== undefined ? { value: String(value) } : talk !== undefined ? { need: String(need), talk: String(talk) } : { need: String(need), provider: String(provider) }) };
  }
  const rec = { ...r, ...fields, ...(fields.values ? { valuesDigest: valuesDigest(fields.values) } : {}) };
  // The same revision, rewritten: its history record follows (it is never rewritten once the release is Ready).
  const file = join(historyDir(id, scope), `${rec.revision ?? 1}.json`);
  const h = readJson(file);
  if (h) writePrivate(file, { ...h, values: rec.values, valuesDigest: rec.valuesDigest, ...(rec.bindings ? { bindings: rec.bindings } : {}) });
  writePrivate(releasePath(id, scope), rec);
  if (h && fields.talk) writePrivate(file, { ...readJson(file), talk: fields.talk });
  if (fields.values && c.kind === "system") await rebind(id, scope, file);
  return { ok: true, chart: id, revision: rec.revision ?? 1, ...(value !== undefined ? { value: String(value) } : talk !== undefined ? { need: String(need), talk: String(talk) } : { need: String(need), provider: String(provider) }) };
}

/** A value of the system chart may choose the machine's runtime (`requires.charts`, `when`): its release is bound to that one. */
async function rebind(id, scope, file) {
  const chosen = machineRuntime();
  if (!chosen || release(id, scope)?.runtime?.id === chosen) return;
  const runtime = await runtimeRecord(chosen), r = release(id, scope), h = readJson(file);
  if (!runtime || !r) return;
  if (h) writePrivate(file, { ...h, runtime });
  writePrivate(releasePath(id, scope), { ...r, runtime });
}

/**
 * A need bound to another provider after the release is Ready (alta-chart §14, "A provider changed after Ready"): the
 * release, its chart, the bindings now and with the new provider, checked; `ready`: whether the release is Ready
 * (before, the need step's answer rewrites the current revision instead: answer).
 */
async function changeOf({ id, need, provider, space }, host, { kept = false } = {}) {
  if (!CHART_ID.test(String(id ?? ""))) throw err(400, "id: a chart id");
  const scope = scopeOfInstalled(id, space);
  let r = release(id, scope);
  if (r.removing) throw err(409, `${id} is being uninstalled`);
  const c = releaseChart(r);
  if (c?.id !== id) throw err(409, `the files of ${id} are not here`);
  const n = String(need ?? ""), p = String(provider ?? "");
  const setup = ownerSetup({ space: scope, picked: r.bindings });
  host = N.hostHolding(host, r.bindings);
  const b = N.bind(c, setup, host)[n];
  if (!b) throw err(400, `${n} is not a need of ${id}`);
  if (!N.canPick(b, p)) throw err(400, `${p} cannot be bound to ${n} here (${b.candidates.join(", ") || "none"})`);
  if (!(await (kept ? readyForPlan(id, scope) : isReady(id, scope)))) return { r, scope, n, p, ready: false };
  r = unmoved(id, scope, r);
  const no = K.revisionRefusal(r, r.version, "change");
  if (no) throw err(409, no.detail, { reason: no.refusal, ...(r.pinReason ? { pinReason: r.pinReason } : {}) });
  const now = releaseBindings(c, r, host);
  // The needs that follow this one (the ranking, after the embeddings) are bound with it, in the same revision.
  const changed = { [n]: p, ...N.followingBindings(c, setup, n, p, host) };
  const next = releaseBindings(c, { ...r, bindings: { ...(r.bindings ?? {}), ...changed } }, host);
  return { r, scope, c, n, p, kind: b.kind, now, next, changed, ready: true };
}

/**
 * What binding a need to another provider does, read only: the new revision (same version, files and values, other
 * bindings) and its plan, the steps that run again or come with the new provider, what it adds to what leaves the
 * machine. Nothing is written. Before Ready, `inPlace`: no plan, the need step's answer rewrites the current revision
 * (POST /api/charts/answer).
 */
export async function changePlan({ id, need, provider, space }, host, { kept = false } = {}) {
  const { r, scope, c, n, p, now, next, changed, ready } = await changeOf({ id, need, provider, space }, host, { kept });
  if (!ready) return { chart: id, need: n, provider: p, from: { revision: r.revision ?? 1 }, inPlace: true };
  const from = r.bindings?.[n] ?? now[n]?.provider;
  if (from === p) return { chart: id, need: n, provider: p, from: { revision: r.revision ?? 1 }, same: true };
  const plan = P.changePlan(c, { values: r.values, installed: ownRuntime(c, installed(scope)), bindings: now, carries: carriesFor(c), runtime: boundRuntime(id) ?? undefined, sources: sources(), host }, next, n);
  return { chart: id, need: n, provider: p, from: { revision: r.revision ?? 1, provider: from }, to: { revision: (r.revision ?? 1) + 1, bindings: { ...(r.bindings ?? {}), ...changed } }, plan };
}

/**
 * The owner agrees to the plan of a provider change: a new revision (reason `change`) with the same version, digest,
 * files and values, the new bindings; the record of the revision before is kept as it is. Its parts are then planned
 * and agreed as quest steps, like any revision: those whose proof names the need fail by themselves and run again with
 * the new provider's word. `revision`: the current revision the plan was made for (409 `Stale` when it moved).
 */
export async function change({ id, need, provider, revision, space }, host) {
  await notePaused(id, scopeOfInstalled(id, space));
  const { r, scope, c, n, p, kind, changed, ready } = await changeOf({ id, need, provider, space }, host);
  if (!ready) throw err(409, `${id} is not ready yet: its need step changes the current revision (POST /api/charts/answer)`, { reason: "NotReady" });
  if (!Number.isInteger(revision)) throw err(400, "revision: the current revision the plan was made for");
  if (revision !== (r.revision ?? 1)) throw err(409, `${id} is at revision ${r.revision ?? 1} now: look at the plan again`, { reason: "Stale" });
  if ((r.bindings?.[n]) === p) return { ok: true, chart: id, version: r.version, revision: r.revision ?? 1, written: false, need: n, provider: p };
  if (c.kind === "system" && p !== N.NO_PROVIDER) writeOwnerOf(c, changed);
  const { conditions, replaced, from, installedAt, revision: was, labels: _labels, ...keep } = r;
  // A provider change writes no agent file: every object keeps the label it carries.
  const labels = carriedLabels(r, c);
  const bindings = { ...(r.bindings ?? {}), ...changed };
  // A channel need's group of its space follows the new provider (RFC 0020 §8): the space's first group of it, if any.
  const talk = kind === "channel" ? changedTalk(c, scope, keep.talk, n, p) : keep.talk;
  delete keep.talk;
  const rec = record(id, scope, r, { ...keep, ...(labels ? { labels } : {}), bindings, ...(talk && Object.keys(talk).length ? { talk } : {}), reason: "change" });
  return { ok: true, chart: id, version: rec.version, revision: rec.revision, written: true, from: was ?? 1, need: n, provider: p };
}

/** The revision a rollback goes back to, its kept copy checked: { r, target, folder } or an error. */
function rollbackOf(id, revision, space) {
  if (!CHART_ID.test(String(id ?? ""))) throw err(400, "id: a chart id");
  if (revision !== undefined && revision !== null && !Number.isInteger(revision)) throw err(400, "revision: a whole number");
  const scope = scopeOfInstalled(id, space);
  const r = release(id, scope);
  if (r.removing) throw err(409, `${id} is being uninstalled`);
  const t = K.rollbackTarget(history(id, scope), r.revision ?? 1, revision ?? undefined);
  if (t.error) throw err(409, t.error, { reason: "NoRevision" });
  const target = t.record;
  const folder = typeof target.kept === "string" && existsSync(join(target.kept, "chart.json")) ? target.kept : null;
  if (!folder) throw err(409, `the files of ${id} ${target.version} were not kept on this machine (installed before copies were kept): install that version again from its repository`, { reason: "NotKept" });
  if (digest(folder) !== target.digest) throw err(409, `the kept copy of ${id} ${target.version} changed since it was installed: not used`, { reason: "KeptChanged" });
  return { r, scope, target, folder };
}

/** What going back does, read only: the revision gone back to, its chart, values and plan, and the refusals. */
export function rollbackPlan({ id, revision, space }, host) {
  const { r, scope, target, folder } = rollbackOf(id, revision, space);
  const { c } = vet({ id, values: target.values ?? {}, space: scope }, host, { folder, repo: r.repo });
  const all = V.withDefaults(c.values, target.values ?? {});
  const no = K.revisionRefusal(r, c.version, "rollback");
  const owned = ownerConflicts(c, scope);
  const bindings = releaseBindings(c, r, host);
  return { chart: c, space: scope, values: all, ...(c.needs ? { bindings } : {}), installable: P.installability(c, host),
    from: { revision: r.revision ?? 1, version: r.version }, to: { revision: target.revision, version: target.version },
    plan: P.installPlan(c, { values: all, installed: ownRuntime(c, installed(scope)), rollback: { from: r.version }, bindings, carries: carriesFor(c), runtime: boundRuntime(id) ?? undefined, repairPolicy: readPolicy().policy, keep: keepOnRemove(c, scope), ...spacePlanOptions(c, scope, bindings), retired: retiringParts(retiringAfter(r, c), c, scope) }),
    ...(owned.length ? { refused: { reason: "ObjectOwned", detail: OWN.conflictDetail(id, owned), owned } } : no ? { refused: { reason: no.refusal, detail: no.detail } } : {}),
    edited: editedFiles(r), rewrite: rewriteSteps(r, c, folder, all) };
}

/** The owner goes back to an earlier revision: a new revision with its version, its values and its kept files. */
export function rollback({ id, revision, replaceEdited = false, space }, host) {
  const { r, scope, target, folder } = rollbackOf(id, revision, space);
  const { c } = vet({ id, values: target.values ?? {}, space: scope }, host, { folder, repo: r.repo });
  refuseOwned(c, scope);
  refuseBlockConflict(c, scope);
  refuseScopeChange(r, c);
  refuseMainChange(r, c, scope);
  guardRevision(r, c, "rollback", replaceEdited === true);
  const labels = carriedLabels(r, c, rewrittenAgents(r, c, folder, V.withDefaults(c.values, target.values ?? {})), rewrittenAutomations(r, c, folder, target.values ?? {}));
  const rec = record(id, scope, r, { ...(labels ? { labels } : {}), version: c.version, digest: target.digest, values: V.withDefaults(c.values, target.values ?? {}), ...(r.bindings ? { bindings: r.bindings } : {}), ...(r.talk && Object.keys(r.talk).length ? { talk: r.talk } : {}), ...(Array.isArray(r.main) && r.main.length ? { main: r.main } : {}), folder, ...(r.repo ? { repo: r.repo } : {}), kept: folder, reason: "rollback", from: target.revision,
    ...(r.runtime ? { runtime: r.runtime } : {}) });
  return { ok: true, chart: id, space: scope, version: c.version, revision: rec.revision, from: target.revision, quest: questOf(id, scope, "rollback") };
}

/** Pins the release at its version: no upgrade and no rollback, even asked, until it is unpinned. */
export function pin(id, reason, space) {
  const scope = scopeOfInstalled(id, space);
  const r = release(id, scope);
  const p = K.pinReasonProblem(reason);
  if (p) throw err(400, `reason: ${p}`);
  writePrivate(releasePath(id, scope), { ...r, pinned: true, pinReason: reason.trim() });
  return { ok: true, chart: id, version: r.version, revision: r.revision ?? 1, pinned: true, pinReason: reason.trim() };
}

export function unpin(id, space) {
  const scope = scopeOfInstalled(id, space);
  const r = release(id, scope);
  const { pinned, pinReason, ...rest } = r;
  writePrivate(releasePath(id, scope), rest);
  return { ok: true, chart: id, version: r.version, pinned: false };
}

/**
 * The condition of one part of the current revision (alta-chart §14, `conditions["part-<id>"]`), written by the run
 * engine as the part's install step runs (server/charts/conditions.mjs): `{ state, reason?, since }`, `since` kept
 * while the state and the reason stay the same. Written in place, atomically; nothing when the release is gone, being
 * removed, or no longer the revision the run was planned for (`revision`). Returns the condition written, or null.
 * @param {string} id
 * @param {string} step
 * @param {{ state: string, reason?: string, detail?: string }} condition
 * @param {{ revision?: number, now?: string, space?: string }} [opts]
 */
export function setPartCondition(id, step, { state, reason, detail }, { revision, now = new Date().toISOString(), space } = {}) {
  const scope = releaseScope(id, SP.isScope(space) || isProjectScope(space) ? space : undefined);
  const r = scope ? release(id, scope) : null;
  if (!r || r.removing || !CONDS.PART_CONDITION_KEY.test(String(step)) || !CONDS.CONDITION_STATES.includes(state)) return null;
  if (revision !== undefined && (r.revision ?? 1) !== revision) return null;
  const all = r.conditions && typeof r.conditions === "object" && !Array.isArray(r.conditions) ? r.conditions : {};
  const c = CONDS.nextCondition(all[step], state, reason, now, detail);
  writePrivate(releasePath(id, scope), { ...r, conditions: { ...all, [step]: c } });
  return c;
}

/**
 * A step of a chart's removal ran and ended well: the release being removed notes it (`undone["undo-…"]`: when), which
 * is what proves that step (`chart { id, undone }`). Nothing when the release is gone or is not being removed. A step
 * `retire-…` of an upgrade is noted the same way, so that the next revision knows what is still to take away.
 * @param {string} id
 * @param {string} step
 * @param {{ space?: string, now?: string }} [opts]
 */
export function setUndone(id, step, { space, now = new Date().toISOString() } = {}) {
  const scope = releaseScope(id, SP.isScope(space) || isProjectScope(space) ? space : undefined);
  const r = scope ? release(id, scope) : null;
  const at = /^(undo|retire)-[a-z0-9][a-z0-9-]{0,63}$/.exec(String(step));
  if (!r || !at || (at[1] === "undo") !== !!r.removing) return null;
  const all = r.undone && typeof r.undone === "object" && !Array.isArray(r.undone) ? r.undone : {};
  if (all[step]) return all[step];
  writePrivate(releasePath(id, scope), { ...r, undone: { ...all, [step]: now } });
  return now;
}

/** The steps of a chart's removal as its quest has them (installedCharts): the release's values and bindings, its kept objects. */
function removalSteps(r, c, scope) {
  const plan = P.installPlan(c, { values: r.values ?? {}, installed: installed(scope === MACHINE ? DEFAULT_SPACE : scope), bindings: releaseBindings(c, r), carries: carriesFor(c), runtime: boundRuntime(c.id) ?? undefined, keep: keepOnRemove(c, scope), archive: archiveShown(c.id, scope), left: retiringParts(stillRetiring(r), c, scope), ...spacePlanOptions(c, scope, releaseBindings(c, r)) });
  return (plan.remove?.steps ?? []).filter(s => s?.run && /^undo-/.test(String(s.id)));
}

/**
 * Whether every step of a chart's removal has run (each action of its remove plan noted in `undone`), so that it can be
 * forgotten without its page: the page left while the last step was checked, the removal still ends. False when the
 * release is not being removed.
 * @param {string} id
 * @param {string} [space]
 */
export function removalDone(id, space) {
  const scope = releaseScope(id, SP.isScope(space) || isProjectScope(space) ? space : undefined);
  const r = scope ? release(id, scope) : null;
  if (!r?.removing) return false;
  const c = releaseChart(r);
  if (c?.id !== id) return false;
  const steps = removalSteps(r, c, scope);
  const done = r.undone && typeof r.undone === "object" ? r.undone : {};
  return steps.length > 0 && steps.every(s => done[s.id]);
}

/** The instances that use the connector `id` installed in `scope`, as `usedBy` names them (`<space or machine>/<chart>[@<project>]`). */
export function connectorUsers(id, scope) {
  const mine = N.PROVIDERS.filter(p => p.chart === id).map(p => p.id);
  const out = [];
  for (const x of instances()) {
    if (x.id === id || (scope !== MACHINE && spaceOfScope(x.scope) !== spaceOfScope(scope))) continue;
    const u = release(x.id, x.scope);
    if (!u || u.removing) continue;
    const c = releaseChart(u);
    const requires = RQ.requiredCharts(c, u.values ?? {}).some(q => q.id === id);
    const bound = Object.values(u.bindings ?? {}).some(v => mine.includes(v));
    if (requires || bound) { const { space, project } = scopeParts(x.scope); out.push(`${space}/${x.id}${project ? `@${project}` : ""}`); }
  }
  return [...new Set(out)].sort();
}

/** The release a removal would undo and its scope, or the refusal (RoleNeeded, InUse). Nothing is written. */
function removable(id, space) {
  const scope = scopeOfInstalled(id, space);
  const r = release(id, scope);
  // A role another instance of the space requires and no other holds keeps this one (RFC 0020 §4, 409 RoleNeeded).
  const c = releaseChart(r);
  // The instances of the space's projects require its roles too (RFC 0029 §3), each chart said once.
  const needed = c?.id === id ? SP.rolesNeeded(c, [...spaceCharts(scope, id), ...projectCharts(scope)]) : [];
  if (needed.length) throw err(409, needed.map(x => `${x.chart} requires the role ${x.role} this chart holds in ${scope}: remove ${x.chart} first`).join("\n"), { reason: "RoleNeeded", needed });
  // An agent that has a plugin installed alone stays while it has it (alta-plugin-0.1 §8, 409 HasPlugins).
  const plugins = [...new Set(hostAgents().filter(a => a.chart === id && a.scope === scope).flatMap(a => guestsOf(a.name).map(g => g.id)))];
  if (plugins.length) throw err(409, `${plugins.join(", ")} ${plugins.length === 1 ? "is" : "are"} given to an agent of ${id}: remove ${plugins.length === 1 ? "it" : "them"} first`, { reason: "HasPlugins", plugins });
  // A connector other instances use stays (RFC 0031 §6, 409 InUse): those that require it, or are bound to a provider it
  // puts on the machine, in its space (anywhere for one of the machine scope).
  const usedBy = c?.id === id && c.connects ? connectorUsers(id, scope) : [];
  if (usedBy.length) throw err(409, `${id} is used by ${usedBy.join(", ")}: remove them first, or change what they use`, { reason: "InUse", usedBy });
  return { r, c, scope };
}

/**
 * What removing a chart does, before anything is agreed to: its remove quest and how many steps it has (none: agreeing
 * is asking for the removal itself), `removing` when a removal is already under way. Nothing is written.
 */
export function removalPlan(id, space) {
  const { r, c, scope } = removable(id, space);
  return { ok: true, chart: id, space: scope, quest: questOf(id, scope, "remove"), steps: c?.id === id ? removalSteps(r, c, scope).length : 0, removing: !!r.removing };
}

/** The owner agreed to remove a chart: its release is being removed from here. */
export function markRemoving(id, space) {
  const { r, scope } = removable(id, space);
  writePrivate(releasePath(id, scope), { ...r, removing: true });
  return { ok: true, chart: id, space: scope, quest: questOf(id, scope, "remove") };
}

/** The instances the server forgot after the last step of their removal (`<scope>/<id>`): forgetting them again is done. */
const forgottenAfterRemoval = new Set();
/**
 * The last step of a removal ran (removalDone): the instance is forgotten here, with or without its page. A forget
 * asked afterwards (the page's, the CLI's) answers that it is done.
 */
export function forgetAfterRemoval(id, space) {
  const r = forget(id, space);
  forgottenAfterRemoval.add(`${r.space}/${id}`);
  return r;
}

/** After its remove quest: the release and the services it owned go to the archive. */
export function forget(id, space) {
  const asked = releaseScope(id, spaceArg(space));
  if (!asked) {
    const done = [...forgottenAfterRemoval].find(k => k.endsWith(`/${id}`) && (space === undefined || space === null || space === "" || k === `${space}/${id}`));
    if (done) return { ok: true, chart: id, space: done.slice(0, -id.length - 1), already: true };
  }
  const scope = scopeOfInstalled(id, space);
  forgottenAfterRemoval.delete(`${scope}/${id}`);
  const r = release(id, scope);
  if (!r.removing) throw err(409, "remove it first: its remove quest undoes what it made");
  const c = releaseChart(r);
  for (const s of c?.services ?? []) { const held = readJson(serviceFile(s.id)); if (held?.owner === id) archiveFile(serviceFile(s.id), "alta-services"); }
  archiveFile(releasePath(id, scope), archSub(id, scope));
  archivePath(historyDir(id, scope), archSub(id, scope));   // its history too: a new install starts at revision 1
  dropChart(id, scope);   // a removed instance loses its grants
  // And what was asked of it, with the programs of its sections: installed again, it asks again.
  const wishes = join(HOME, preferencesPathOf({ ...r, space: scope }));
  for (const [f, sub] of [[wishes, ""], [beforePathOf(wishes), "/before"]]) for (const x of [f, f.replace(/\.md$/, ".blocks")]) archivePath(x, archSub(id, scope) + sub);
  forgetPersonalized(id, scope);
  archivePath(pluginsDataDir(scope, id), `${archSub(id, scope)}/plugins`);   // what its plugins' servers wrote
  // A server of the space: what it wrote goes with the last instance that declares or uses it, as the server does.
  if (c) {
    const others = otherReleases(id, scope), keep = OWN.sharedWith(c, others);
    const last = Object.entries(c.mcp ?? {}).filter(([k, s]) => s?.share === "space" && !keep[`mcp:${k}`]).map(([k]) => k);
    for (const k of [...last, ...OWN.usedLast(c, others)]) archivePath(sharedDataDir(scope, k), `${archSub(id, scope)}/plugins/.shared`);
  }
  if (scope === MACHINE) unlayRemoved(id);   // the engine's folder holds the version Alta OS carries again
  return { ok: true, chart: id, space: scope };
}

/**
 * A chart a quest's `from` names (RFC 0003 §4), and how to render it here: an installed chart from its release (its
 * values and bindings), else the chart of the catalog with the player's bindings. `demo`: the catalog only, nothing
 * of the player's read. Undefined when the server has no chart of that id.
 */
export function fromChart(id, host, { demo = false } = {}) {
  const r = demo ? null : release(id);
  const kept = releaseChart(r);
  // The game draws a Change button on a need or value step answered with no question (RFC 0003 "How it is shown").
  const change = "control";
  if (kept && kept.id === id) {
    return { chart: kept, options: { values: r.values, installed: ownRuntime(kept, installedToTheEnd()), bindings: releaseBindings(kept, r, host), carries: carriesFor(kept), runtime: boundRuntime(id) ?? undefined, sources: sources(), change, ...(host ? { host } : {}), repairPolicy: readPolicy().policy } };
  }
  const folder = catalogFolders().get(id);
  const c = folder && readChart(folder);
  if (!c || c.id !== id) return undefined;
  if (demo) return { chart: c, options: { installed: ownRuntime(c, {}), change, ...(host ? { host } : {}) } };
  return { chart: c, options: { installed: ownRuntime(c, installedToTheEnd()), setup: ownerSetup(), carries: carriesFor(c), sources: sources(), change, ...(host ? { host } : {}), repairPolicy: readPolicy().policy } };
}

/**
 * The runtime chart a system chart requires (alta-os requires the chart of its runtime) is installed by its own part `machine`, never
 * by a separate install (RFC 0003 §10, "The runtime chart"): it counts as there, so no `requires-<chart>` step waits
 * for it before the parts that install it. Any other required chart is asked as before.
 */
function ownRuntime(c, have) {
  if (c?.kind !== "system") return have;
  const out = { ...have };
  const dir = join(ROOT, "runtimes");
  const runtimes = existsSync(dir) ? readdirSync(dir).map(n => readJson(join(dir, n, "runtime.json"))).filter(Boolean) : [];
  for (const req of c.requires?.charts ?? []) {
    if (out[req.id]) continue;
    const m = runtimes.find(x => x.chart === req.id);
    const rc = m && readChart(join(dir, String(m.id ?? ""), req.id));
    if (rc?.id === req.id && rc.kind === "runtime" && typeof rc.version === "string") out[req.id] = rc.version;
  }
  return out;
}

/**
 * A chart of the catalog that has no release yet, and how to render its install plan here (alta-onboarding-0.3, "A
 * chart's install"): its consent first, which writes revision 1 (POST /api/charts/consent), then its steps, bound for
 * this host, with the answers kept while it is being added. Null for a chart the catalog does not have, or one already installed (installedCharts serves it then).
 */
export function catalogInstall(id, host, space) {
  const c = catalogChart(id);
  if (!c) return null;
  // The scope it would be installed in: the space named (a chart of the machine scope ignores it), else `default`. A
  // space not on this machine serves nothing.
  let scope;
  try { scope = scopeFor(c, space); } catch { return null; }
  const have = installedToTheEnd(scope === MACHINE ? DEFAULT_SPACE : scope);
  if (releaseScope(id, scope) === scope) return null;   // installed there: installedCharts serves it
  // Being added: its questions show the answers kept so far.
  const open = addingAnswers(c, scope, host);
  const bindings = open ? releaseBindings(c, { ...scopeFields(scope), bindings: open.bindings }, host) : N.bind(c, ownerSetup({ space: scope }), host);
  return { chart: c, options: { change: "control", installed: ownRuntime(c, have), setup: ownerSetup({ space: scope }), carries: carriesFor(c), sources: sources(), ...(host ? { host } : {}), repairPolicy: readPolicy().policy, asking: true, ...(open ? { adding: true, values: open.values, bindings } : {}), ...spacePlanOptions(c, scope, bindings) } };
}

/**
 * Every installed instance, of every scope, and how to render its plan here, bound for this host (absent: any host):
 * its release's values and bindings, `removing` when the owner asked to remove it, `rollback` when the release went
 * back to an earlier one. `options.space` names the instance's space (none for the machine scope): its quests' uids
 * and its steps' runtime names follow it (RFC 0020 §3, §5).
 */
export function installedCharts(host) {
  const out = [], src = sources(), repairPolicy = readPolicy().policy;
  for (const { id, scope } of instances()) {
    const r = release(id, scope);
    const c = releaseChart(r);
    if (!c || c.id !== id) continue;
    // The system chart's runtime chart counts as there, as at its first install (ownRuntime): without it, the steps of
    // an installed system chart opened on "Install <its runtime chart> first", not proven, its setup long finished.
    const have = ownRuntime(c, installedToTheEnd(scope === MACHINE ? DEFAULT_SPACE : scope));
    const back = r.reason === "rollback" && typeof r.replaced?.version === "string" ? { rollback: { from: r.replaced.version } } : {};
    out.push({ chart: c, removing: !!r.removing, options: { change: "control", values: r.values, installed: have, ...back, bindings: releaseBindings(c, r, host), carries: carriesFor(c), runtime: boundRuntime(id) ?? undefined, sources: src, ...(host ? { host } : {}), repairPolicy, keep: keepOnRemove(c, scope), archive: archiveShown(id, scope), ...spacePlanOptions(c, scope, releaseBindings(c, r, host)), retired: retiringParts(r.retiring, c, scope), left: retiringParts(stillRetiring(r), c, scope) } });
  }
  return out;
}
