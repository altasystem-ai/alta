// The input of the verb `agent.render` (docs/standards/alta-runtime-0.1.md §3, `RenderInput`): everything a runtime
// needs to give one agent of an installed chart, resolved here from the chart and its release, so an adapter never
// reads Alta's files and can run in another process.
//
//   renderInput({ chart, agent, space? }) → RenderInput | { error }
//   automationOwner(key)          → { chart, agent, owner } of the one installed instance whose automation has that
//                                   runtime name, or {}: the input of automation.set
//   automationsWith(id, scope, release)   the automations of an instance as another revision of its release gives them
//   madeAutomation({ chart, space?, project?, key })   an automation its own step makes, as the runtime keeps it: a
//                                   project instance's (RFC 0047) or one of the main agent's: { agent, title, when,
//                                   text, owner }, or { error }
//   roleAgent(space, role)        the runtime name of the agent that holds a role of a space, or null
//   ownerLabel(release)           → the owner label of an installed chart's objects: { chart, revision, space? }
//   chartOwner(chart, space?)     → the owner label of an installed chart, or undefined (not installed): what a skill
//                                   install a chart's part runs carries (agent.render with `skills` only)
//
//   space            the instance's space as the step names it (absent: the machine scope, else `default`)
//   chart            as asked
//   agent            the agent's runtime name (RFC 0020 §5): its id in the machine scope and in `default`,
//                    `<space>--<id>` in any other space; the automations' keys likewise
//   owner            the owner label the adapter writes on the agent and its automations (alta-runtime §3.2): the
//                    chart's id and the release's revision; only the server gives it, never a chart
//   name             the agent's name (Text), when the chart gives one
//   files            its text files, `{{name}}` marks replaced by the release's render values (read when the revision
//                    was recorded, server/lib/render-values.mjs) and `home`; an engine mark the machine did not know is
//                    left as it is (alta-chart §9, "Render marks"), paths relative to its workspace, in the chart's order
//   model            the model its entry resolves to (RFC 0028 §5): `{ id }`; a `$value` of the release; `need:<id>`:
//                    the need's pinned `model`, else the model of the need's tier (`strong` by default) of the provider
//                    the release binds it to (`bindings`), `ollama/<the model of the machine>` for `local`; absent: the
//                    runtime's default (a need not bound, `none`, or `{ decision }`)
//   modelDefault     true with a `model` that only comes from the default tier (`strong`): the runtime's own default
//                    model wins when it is one of the same provider, so the agent thinks as the machine is set
//   tools            its permissions.tools as Alta tools { allow, deny }; absent when the chart gives none
//   exec             its permissions.exec: allowlist → { mode: "allowlist", programs }, deny → { mode: "allowlist",
//                    programs: [] }
//   alta             the runtime name of the instance's own Alta server (`alta-<10 hex>`, RFC 0020 §6), when an agent of
//                    the chart allows one of its tools: the adapter writes it for every unit of the server `alta`
//                    (runtimes/lib/tools.mjs altaUnits), so the agent's switches name its own instance's server only
//   instanceAgents   the runtime names of every agent of the instance, this one included (RFC 0020 §6, RFC 0023
//                    §10): the only agents the runtime may let it send to or start, never one of another instance
//   skills           the chart's own skills its entry lists (`agents[].skills`, alta-chart §9) whose `when` holds for the
//                    release's values: { id: slug, dir }, `dir` the absolute folder of the skill in the installed chart;
//                    absent when it gets none
//   host             with a plugin installed alone that goes to an agent already there (alta-plugin-0.1 §8): that agent's
//                    { owner, tools?, alta?, instanceAgents }, without the plugin's; `tools` is then the plugin's own
//   voice            with an entry that has a `voice` whose speech need is bound: { program, args }, the engine's command
//                    `alta-say` and the word of the voice bound. Followed by `-` and the path of an audio file, it says
//                    aloud, in that file, the text of its standard input
//   automations      the chart's automations this agent runs that the game creates: { key, title, when, text,
//                    optional }; `when` is { cron, tz? } (cron as written, `tz: owner` the owner's zone; daily HH:MM
//                    becomes a cron in the owner's zone) or { every }; `text` the message file, rendered, trimmed, at
//                    most 16000 characters after what the engine puts before it. One with no schedule (started by a runtime's own block, §7), a daily time
//                    that is not HH:MM, or no message file is left out.
//
// Read only. Never a secret: the release keeps none.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { agentRuntimeName, CHART_ID, guestsOf, hostAgents, inside, installedChart, instanceFile, instances, MACHINE, mainHolderOf, releaseBindings } from "../lib/charts.mjs";
import { isProjectScope, projectScope, spaceOfScope } from "../spaces/paths.mjs";
import { projectOf } from "../spaces/store.mjs";
import { agentTexts, RENDER, withAnswers } from "../lib/agent-texts.mjs";
import { core } from "../lib/core.mjs";
import { localModel } from "../lib/local-model.mjs";

const SP = await core("spaces/spaces.ts");
const MC = await core("charts/mcp.ts");
const C = await core("charts/chart.ts");
const V = await core("charts/values.ts");
const PC = await core("projects/chart.ts");
const B = await core("charts/bindings.ts");
const X = await core("plugins/expand.ts");

const N = await core("charts/needs.ts");
const PZ = await core("charts/personalize.ts");
const A = await core("charts/asked.ts");
const { MAX_AUTOMATION_TEXT } = await core("automations/automation.ts");

/**
 * The model an agent entry asks for (RFC 0028 §5), from the release's values and bindings and the chart's needs; null
 * leaves the runtime's default. `local` is the model of this machine (`local`, a function, for tests).
 */
export function modelOf(entry, values = {}, { bindings = {}, needs = {}, local = localModel } = {}) {
  const need = N.needRefOf(entry?.model);
  if (need !== undefined) {
    const decl = needs?.[need] && typeof needs[need] === "object" ? needs[need] : {};   // a need written `true`: no pin, no tier
    if (typeof decl.model === "string" && decl.model) return decl.model;
    const p = bindings?.[need];
    if (typeof p !== "string" || !p || p === "none") return null;
    if (p === "local") return `ollama/${local()}`;
    return N.tierModel(p, decl) ?? null;
  }
  const m = entry?.model && typeof entry.model === "object" ? entry.model : {};
  if (typeof m.id === "string") return m.id;
  if (typeof m.from === "string" && m.from.startsWith("$")) { const v = values[m.from.slice(1)]; return typeof v === "string" && v ? v : null; }
  return null;
}

/** Is the model of an entry only the default tier's of its need's provider: the one the machine is set on wins over it. */
export function modelDefaultOf(entry, { bindings = {}, needs = {} } = {}) {
  const need = N.needRefOf(entry?.model), decl = need !== undefined && needs?.[need] && typeof needs[need] === "object" ? needs[need] : {};
  return need !== undefined && N.tierModel(bindings?.[need]) !== undefined && N.machineModelFirst(decl);
}

/** The voice an agent entry answers with: the provider its speech need is bound to, or the one an answer picked (RFC 0064); null: it writes only. */
export function voiceOf(entry, chart, release = {}) {
  const need = N.needRefOf(entry?.voice), asked = need === undefined ? undefined : A.askedNeeds(chart).find(n => n.id === need);
  const picked = asked && V.withDefaults(chart.values, release.values ?? {})[asked.value];
  const word = need === undefined ? undefined : (asked ? asked.answers.find(x => x.choice === picked)?.provider : N.provider(release.bindings?.[need]))?.word;
  return word ? { program: join(HOME, ".local", "bin", "alta-say"), args: [word] } : null;
}

/** When an automation runs, or null when the game does not create its schedule. */
function whenOf(au, release) {
  const v = release.values ?? {};
  const val = x => (typeof x === "string" && x.startsWith("$") ? v[x.slice(1)] : x);
  const zone = release.render?.timezone;
  const s = au.schedule ?? {};
  if (typeof s.cron === "string") {
    const tz = s.tz === "owner" ? zone : s.tz;
    return { cron: s.cron, ...(typeof tz === "string" && tz ? { tz } : {}) };
  }
  if (s.daily !== undefined) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(val(s.daily)));
    if (!m) return null;
    return { cron: `${Number(m[2])} ${Number(m[1])} * * *`, ...(typeof zone === "string" && zone ? { tz: zone } : {}) };
  }
  if (typeof s.every === "string") return { every: s.every };
  return null;
}

/**
 * The message of an automation, rendered, or null when its file is not there. Before it, what the engine adds: how to make
 * its edition of the chart's output (alta-chart §9b), or to read what the owner asked of a chart that is personalised
 * (§9a), since a session of its own knows nothing of a conversation.
 */
function textOf(c, au, render) {
  const file = typeof au.message === "string" ? inside(c.folder, au.message) : null;
  if (typeof au.message === "string" && (!file || !existsSync(file))) return null;
  const said = file ? readFileSync(file, "utf8") : au.message.text;
  const marks = withAnswers(render, c.raw ?? c.chart, c.release.values);
  const lines = PZ.firstLines(c.raw ?? c.chart, au, join(HOME, preferencesPathOf(c.release)), namedSpace(c.release)), first = lines && `${lines}\n\n`;
  return first + said.replace(RENDER, (m, n) => (typeof marks[n] === "string" ? marks[n] : m)).trim().slice(0, MAX_AUTOMATION_TEXT);
}
/** The space of a release when it has to be named: undefined for the machine and for `default`. */
export const namedSpace = release => ([undefined, MACHINE, SP.DEFAULT_SPACE].includes(release.space) ? undefined : release.space);
/** Where the preferences of an installed chart are, from the home folder. */
export const preferencesPathOf = release => PZ.preferencesPath(release.chart, namedSpace(release));
/** What was kept before their last change, from their path. */
export const beforePathOf = PZ.beforePath;

function execOf(exec) {
  if (!exec || typeof exec !== "object") return null;
  if (exec.mode === "allowlist") return { mode: "allowlist", programs: (exec.allow ?? []).map(b => b?.bin).filter(b => typeof b === "string") };
  if (exec.mode === "deny") return { mode: "allowlist", programs: [] };
  return null;
}

/**
 * The owner label of an installed chart's objects (alta-runtime §3.2): its id, the release's current revision, and its
 * space when it is an instance of a space (`space` of the record; absent for the machine scope), its project when it is
 * a project instance (RFC 0047).
 */
export const ownerLabel = release => ({ chart: release.chart, revision: Number.isInteger(release.revision) && release.revision >= 1 ? release.revision : 1,
  ...(SP.isSpaceId(release.space) ? { space: release.space, ...(typeof release.project === "string" ? { project: release.project } : {}) } : {}) });

/** The scope of an installed instance, as the record says it (a record from before spaces: the machine scope or `default`). */
const scopeOfRecord = r => (SP.isScope(r?.space) ? r.space : SP.DEFAULT_SPACE);

/** The owner label of an installed chart (alta-runtime §3.2), or undefined when it is not installed. */
export function chartOwner(chart, space) {
  if (typeof chart !== "string" || !CHART_ID.test(chart)) return undefined;
  const c = installedChart(chart, space);
  return c ? ownerLabel({ ...c.release, chart }) : undefined;
}

/**
 * The runtime name of an instance's Alta server (RFC 0020 §6), or undefined when no agent of the chart allows one of its
 * tools. `space`: the instance's (absent: `default`); a chart of the machine scope is `machine`.
 */
export function altaOf(c, chart, space) {
  if (!MC.altaToolsOf(c).length) return undefined;
  return SP.altaServerName(SP.chartScope(c) === "machine" ? SP.MACHINE_SCOPE : space ?? SP.DEFAULT_SPACE, chart);
}

/**
 * An agent's tools with each MCP server of its chart (`mcp`, or a server of the space it `uses`) written by the name
 * the runtime registers it under in the instance's scope (`<space>--<server>`, RFC 0020 §5, as mcp-input names it):
 * `mcp.posts.list` of an instance of `atelier-nord` is `mcp.atelier-nord--posts.list`. Alta's own server and the
 * machine's servers are left as they are (the adapter writes Alta's per instance, `altaUnits`).
 */
export function spacedTools(list, c, scope) {
  const own = new Set([...Object.keys(c?.mcp && typeof c.mcp === "object" ? c.mcp : {}),
    ...(Array.isArray(c?.space?.uses) ? c.space.uses : []).filter(u => typeof u === "string" && u.startsWith("mcp:")).map(u => u.slice(4))]);
  return list.map(t => {
    const m = typeof t === "string" ? /^mcp\.([a-z][a-z0-9-]*)\.(.+)$/.exec(t) : null;
    return m && own.has(m[1]) ? `mcp.${SP.runtimeName(scope, m[1])}.${m[2]}` : t;
  });
}

/**
 * RenderInput for one agent of an installed instance, or { error } (no chart named, not installed there, no such agent,
 * a runtime name too long for the runtime). `space`: the instance's (absent: the machine scope, else `default`).
 * An agent that has plugins installed alone gets their skills and tools with its own, but for the plugin `without`.
 * @param {{ chart?: string, agent?: string, space?: string, without?: { id: string, scope: string } }} [args]
 */
export function renderInput({ chart, agent, space, without } = {}) {
  if (!chart) return { error: "no chart named" };
  const c = installedChart(chart, space);
  if (!c) return { error: `the chart ${chart} is not installed${space ? ` in ${space}` : ""}` };
  const scope = SP.chartScope(c.raw) === "machine" ? MACHINE : scopeOfRecord(c.release);
  const long = SP.runtimeNamesTooLong(scope, c.raw);
  if (long.length) return { error: `${long[0].name} is longer than the runtime takes (${long[0].max})` };
  const entry = (c.chart.agents ?? []).find(x => x?.id === agent);
  if (!entry) return { error: `the chart ${chart} has no agent ${agent}` };
  const render = { home: HOME, ...(c.release.render ?? {}) };
  const { files } = agentTexts(c.folder, entry, withAnswers(render, c.raw ?? c.chart, c.release.values));
  const minds = { bindings: c.release.bindings ?? {}, needs: N.needsOf(c.raw ?? c.chart) };
  const model = modelOf(entry, c.release.values, minds);
  const voice = voiceOf(entry, c.raw ?? c.chart, c.release);
  const tools = entry.permissions?.tools;
  const exec = execOf(entry.permissions?.exec);
  const skills = skillsFor(c, agent);
  const automations = [];
  for (const au of (c.chart.automations ?? []).filter(x => x?.agent === agent)) {
    const when = whenOf(au, c.release);
    const text = when ? textOf(c, au, render) : null;
    if (!when || text === null) continue;
    automations.push({ key: SP.runtimeName(scope, au.key), ...(au.title ? { title: au.title } : {}), when, text, optional: au.optional === true });
  }
  // The agent is the machine's main agent (RFC 0032 §3, the release's `main`): the runtime gives `main` its skills and
  // automations only; no file, model, identity or tool policy of the main agent is written.
  if (Array.isArray(c.release.main) && c.release.main.includes(agent)) {
    const to = SP.hostOf(agent, c.release.values);
    // A plugin installed alone, for another agent of this machine (alta-plugin-0.1 §8): its skills and tools, beside those the agent has.
    if (to !== SP.MAIN_AGENT) {
      const host = hostInput(to, { id: chart, scope });
      return { chart, agent: to, owner: ownerLabel({ ...c.release, chart }), files: [], ...(host.error ? { error: host.error } : { host }),
        ...(skills.length ? { skills } : {}), tools: { allow: spacedTools(tools?.allow ?? [], c.raw, scope), deny: [] } };
    }
    return {
      chart, agent: SP.MAIN_AGENT, main: true, owner: ownerLabel({ ...c.release, chart }),
      files: [],
      ...(skills.length ? { skills } : {}),
      ...(automations.length ? { automations } : {}),
      ...(altaOf(c.raw, chart, scope) ? { alta: altaOf(c.raw, chart, scope) } : {}),
    };
  }
  const guests = guestWork(SP.runtimeName(scope, agent), without);
  skills.push(...guests.skills.filter(k => !skills.some(x => x.id === k.id)));
  return {
    chart, agent: SP.runtimeName(scope, agent), owner: ownerLabel({ ...c.release, chart }),
    ...(entry.name ? { name: entry.name } : {}),
    files: Object.entries(files).map(([path, text]) => ({ path, text })),
    ...(model ? { model, ...(modelDefaultOf(entry, minds) ? { modelDefault: true } : {}) } : {}),
    ...(voice ? { voice } : {}),
    ...(tools ? { tools: { allow: [...new Set([...spacedTools(tools.allow ?? [], c.raw, scope), ...guests.tools])], deny: spacedTools(tools.deny ?? [], c.raw, scope) } } : {}),
    ...(exec ? { exec } : {}),
    ...(skills.length ? { skills } : {}),
    ...(automations.length ? { automations } : {}),
    instanceAgents: (c.chart.agents ?? []).map(x => x?.id).filter(id => typeof id === "string" && id !== "main").map(id => SP.runtimeName(scope, id)),
    ...(altaOf(c.raw, chart, scope) ? { alta: altaOf(c.raw, chart, scope) } : {}),
  };
}

/** The skills an agent of an installed chart is given: { id, dir }. One whose `when` does not hold for the release's values is not (alta-chart §9). */
function skillsFor(c, agent) {
  const chart = c.raw ?? c.chart, chosen = B.withBindings(V.withDefaults(chart.values, c.release.values ?? {}), releaseBindings(chart, c.release));
  return C.agentSkills(chart, agent, chosen).flatMap(slug => {
    const decl = (c.chart.skills ?? []).find(x => x?.slug === slug && typeof x?.path === "string");
    const dir = decl ? inside(c.folder, decl.path) : null;
    return dir && existsSync(join(dir, "SKILL.md")) ? [{ id: slug, dir }] : [];
  });
}

/** The skills and tools the plugins installed alone give the agent `name` (alta-plugin-0.1 §8), but for the plugin `without`. */
function guestWork(name, without) {
  const out = { skills: [], tools: [] };
  for (const { id, scope } of guestsOf(name)) {
    if (without && without.id === id && without.scope === scope) continue;
    const c = installedChart(id, scope), entry = (c?.chart.agents ?? []).find(a => a?.id === X.GUEST_AGENT);
    if (!entry) continue;
    out.skills.push(...skillsFor(c, X.GUEST_AGENT));
    out.tools.push(...spacedTools(entry.permissions?.tools?.allow ?? [], c.raw, scope));
  }
  return out;
}

/**
 * What the runtime needs to write again the tools of an agent that has plugins installed alone (RenderInput.host): its
 * owner, its tools and its instance, without those of the plugin `without`. `{ error }` when no installed chart made it.
 */
export function hostInput(name, without) {
  const at = hostAgents().find(a => a.name === name);
  if (!at) return { error: `there is no agent ${name} here` };
  const h = renderInput({ chart: at.chart, agent: at.agent, space: at.scope, without });
  return h.error ? h : { owner: h.owner, ...(at.title ? { name: at.title } : {}), ...(h.tools ? { tools: h.tools } : {}), ...(h.alta ? { alta: h.alta } : {}), instanceAgents: h.instanceAgents ?? [] };
}

/**
 * The installed instance and agent of an automation, by its runtime name (automation.set names them, §3): { chart,
 * agent, owner } when exactly one installed instance declares it (`<space>--<key>` for an instance of a space other than
 * `default`, `<space>--<project>--<key>` for a project instance), else {} (an automation of the runtime that no chart declares). `agent` is the agent's runtime name.
 */
export function automationOwner(key) {
  if (typeof key !== "string" || !key) return {};
  const hits = [];
  for (const { id, scope } of instances()) {
    const c = installedChart(id, scope);
    for (const au of c?.chart?.automations ?? []) if (typeof au?.key === "string" && SP.runtimeName(scope, au.key) === key && typeof au.agent === "string") {
      if (isProjectScope(scope)) {
        const role = PC.roleRefOf(au.agent), agent = role ? roleAgent(spaceOfScope(scope), role) : null;
        hits.push({ chart: id, ...(agent ? { agent } : {}), owner: ownerLabel({ ...c.release, chart: id }) });
      } else hits.push({ chart: id, agent: au.agent === SP.MAIN_AGENT || Array.isArray(c.release?.main) && c.release.main.includes(au.agent) ? SP.MAIN_AGENT : SP.runtimeName(scope, au.agent), owner: ownerLabel({ ...c.release, chart: id }) });
    }
  }
  return hits.length === 1 ? hits[0] : {};
}

/** The runtime name of the agent that holds `role` in a space: the machine's main agent first (RFC 0032), else an instance's; null: nobody. */
export function roleAgent(space, role) {
  if (SP.chartRoles(mainHolderOf(space) ?? {})[role] !== undefined) return SP.MAIN_AGENT;
  for (const { id, scope } of instances()) {
    if (scope !== space) continue;
    const f = instanceFile(id, scope);
    const agent = f && !f.record.removing ? SP.chartRoles(f.chart)[role] : undefined;
    if (typeof agent === "string") return agentRuntimeName(id, scope, agent);
  }
  return null;
}

/**
 * The automations of an installed instance as the runtime would keep them with the release `next` (its values, its
 * revision) in place of the one recorded: `[{ key, agent, title, when, text, owner }]`, those whose schedule and message
 * can be read. `key` and `agent`: their runtime names. Not for a project's instance.
 */
export function automationsWith(id, scope, next) {
  const c = { ...installedChart(id, scope), release: next }, owner = ownerLabel({ ...next, chart: id });
  return (c.chart?.automations ?? []).flatMap(au => {
    const when = whenOf(au, next), text = when ? textOf(c, au, { home: HOME, ...(next.render ?? {}) }) : null;
    const main = au.agent === SP.MAIN_AGENT || (Array.isArray(next.main) && next.main.includes(au.agent));
    return when && text ? [{ key: SP.runtimeName(scope, au.key), agent: main ? SP.MAIN_AGENT : agentRuntimeName(id, scope, au.agent), title: String(au.title?.en ?? au.key), when, text, owner, of: au }] : [];
  });
}

/**
 * An automation its own step makes (`automation.enable`), as the runtime keeps it: a project instance's (RFC 0047), its
 * message without the project's context, or one a chart gives the machine's main agent (`agent: "main"`).
 * `{ agent, title, when, text, owner }`, or `{ error, owner? }`. `key`: its runtime name. The marks `{{project}}` and
 * `{{project_title}}` are the project's now.
 * @param {{ chart?: string, space?: string, project?: string, key?: string }} at
 */
export function madeAutomation({ chart, space, project, key }) {
  const at = project === undefined ? space : projectScope(space ?? SP.DEFAULT_SPACE, project);
  const c = typeof chart === "string" && CHART_ID.test(chart) ? installedChart(chart, at) : null;
  if (!c || c.release.project !== project) return { error: `the chart ${chart} is not installed${project === undefined ? "" : ` in the project ${project}`}` };
  const scope = project !== undefined ? at : SP.chartScope(c.raw) === "machine" ? MACHINE : scopeOfRecord(c.release);
  const owner = ownerLabel({ ...c.release, chart });
  const au = (c.chart.automations ?? []).find(x => typeof x?.key === "string" && SP.runtimeName(scope, x.key) === key);
  if (!au) return { error: `the chart ${chart} has no automation ${key}`, owner };
  const role = PC.roleRefOf(au.agent), agent = au.agent === SP.MAIN_AGENT ? SP.MAIN_AGENT : role ? roleAgent(space ?? SP.DEFAULT_SPACE, role) : null;
  if (!agent) return { error: role ? `no agent holds the role ${role} in ${space ?? SP.DEFAULT_SPACE}` : `the automation ${key} is made with its agent`, owner };
  const when = whenOf(au, c.release);
  const text = textOf(c, au, { home: HOME, ...(c.release.render ?? {}), ...(project === undefined ? {} : { project, project_title: projectOf(space ?? SP.DEFAULT_SPACE, project)?.title ?? project }) });
  if (!when || !text) return { error: `the automation ${key} has no ${when ? "message" : "schedule"} that can be read`, owner };
  return { agent, title: String(au.title?.en ?? au.key), when, text, owner };
}
