// The plugins of a chart (docs/standards/alta-chart-extensions-0.2.md §10b, RFC 0073), turned into what a chart is made of: each skill given to the agents that
// name the plugin, each MCP server a server of the chart, each thing it asks a value or a secret, each address a service.
// Everything after (the plan, the proofs, the repairs, the removal) reads the chart so expanded, and knows no plugin.
// Pure: the caller reads the folders (`server/lib/plugin-files.mjs`, `packages/sdk/src/node.ts`).

import type { Chart } from "../charts/chart";
import { MCP_SERVER, type McpServer } from "../charts/mcp";
import type { ExternalService } from "../charts/external";
import { whenProblems, type Value, type When } from "../charts/values";
import type { PluginLeft, PluginRead } from "./plugin";
import { pluginsIn, type FileOf } from "./files";
import { localityWorkedOut } from "../charts/external";
import { localityUnsaid, shortOf } from "../charts/short";
import { isPin, judgePlugin, titleIn, type AskWords, type PluginVerdict } from "./policy";

export const PLUGIN_ID = /^[a-z][a-z0-9-]{0,31}$/;
export const MAX_PLUGINS = 16;
/** Where a plugin that comes from elsewhere was taken: its address, its commit, its folder there, and the digest of its files (alta.tree/1). */
export interface PluginFrom { git: string; commit: string; path?: string; sha256: string }
export interface ChartPlugin {
  from?: PluginFrom;
  /** The versions of the packages the plugin leaves open: "npm:<package>" or "pypi:<project>" → version. */
  versions?: Record<string, string>;
  /** What to ask for its variables, as its author could say it (alta-plugin-0.1 §6). */
  asks?: Record<string, AskWords>;
  /** Another name here for a skill (its folder) or a server (its id) of the plugin. */
  names?: { skills?: Record<string, string>; servers?: Record<string, string> };
  /** `space`: its servers are registered once per space, for every chart that brings them, their secrets asked once (RFC 0020 §9). */
  share?: "space";
  when?: When;
}
export const pluginFolder = (id: string): string => `plugins/${id}`;
/** The plugins a chart declares (none when the field is not an object). */
export const pluginsOf = (c: { plugins?: unknown }): Record<string, ChartPlugin> => (isObj(c?.plugins) ? (c.plugins as Record<string, ChartPlugin>) : {});

/** What a plugin became: the names its skills and servers have here, by the names they have in the plugin. */
export interface ExpandedPlugin { verdict: PluginVerdict; left: PluginLeft[]; skills: Record<string, string>; servers: Record<string, string> }
const EXPANDED = Symbol.for("alta.plugins");
interface Expanded { written: unknown; plugins: Record<string, ExpandedPlugin> }
const expansion = (c: unknown): Expanded | undefined => (isObj(c) ? (c as { [EXPANDED]?: Expanded })[EXPANDED] : undefined);
/** What each plugin of an expanded chart became; undefined when the chart is not expanded. */
export const expandedOf = (c: unknown): Record<string, ExpandedPlugin> | undefined => expansion(c)?.plugins;
/** The chart as its author wrote it. */
export const writtenOf = (c: unknown): unknown => expansion(c)?.written ?? c;

/** The plugin of an expanded chart that is nothing but one plugin (`chartOfPlugin`, alta-plugin-0.1 §8); undefined for any other chart. */
export function pluginAlone(c: unknown): ExpandedPlugin | undefined {
  const plugins = Object.values(expandedOf(c) ?? {});
  return plugins.length === 1 && onlyPlugin(writtenOf(c) as Record<string, unknown>) ? plugins[0] : undefined;
}

/** The agent a chart with none of its own gives its plugins to: the machine's main agent, under this id in the chart. */
export const GUEST_AGENT = "main-agent";
/** The value of a plugin installed alone that says which agent of the machine gets it: its name in the runtime, `main` by default. */
export const GUEST_VALUE = "to-agent";
/** The runtime name of the agent an agent entry of a chart stands for, once it is known to be one already there: the one
 *  chosen for a plugin installed alone, else the machine's main agent. */
export function hostOf(agent: string, values?: Record<string, unknown> | null): string {
  const v = agent === GUEST_AGENT ? values?.[GUEST_VALUE] : undefined;
  return typeof v === "string" && v ? v : "main";
}
/** Is a chart nothing but one plugin, as its author wrote it (alta-plugin-0.1 §8)? */
function onlyPlugin(w: Record<string, unknown>): boolean {
  const has = (k: string) => (Array.isArray(w[k]) ? (w[k] as unknown[]).length > 0 : isObj(w[k]) && Object.keys(w[k] as object).length > 0);
  return w.kind === "skill" && Object.keys(pluginsOf(w)).length === 1 && !["skills", "mcp", "agents", "parts", "automations", "flows", "hooks"].some(has);
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const slug = (s: string, max: number): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+/, "").slice(0, max).replace(/-+$/, "");
/** The name of a plugin's server in a chart. */
export const serverName = (id: string): string => slug(id, 28);
/** The first of these names that is free, else the last with a number. */
function free(names: string[], taken: (n: string) => boolean, max: number): string {
  const ok = names.find(n => n && !taken(n));
  if (ok) return ok;
  const base = names.at(-1) || "x";
  for (let i = 2; ; i++) { const n = `${base.slice(0, max - String(i).length - 1)}-${i}`; if (!taken(n)) return n; }
}

const SKILL_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
const namedIn = (m: unknown, key: string, valid: RegExp): string | undefined => { const n = isObj(m) && Object.hasOwn(m, key) ? m[key] : undefined; return typeof n === "string" && valid.test(n) ? n : undefined; };

export interface ExpandOptions {
  /** Is its publisher verified? By default: the chart is Alta's own. */
  verified?: boolean;
}

/**
 * The chart with its plugins turned into skills, servers, values and services. `read`: the plugin of a folder of the chart.
 * A plugin that cannot be read, or that the rule refuses, gives nothing here (`chart.plugin` says why). A chart without
 * plugins, or already expanded, is given back as it is.
 */
export function withPlugins<T>(chart: T, read: (folder: string) => PluginRead | undefined, o: ExpandOptions = {}): T {
  const c = chart as unknown as Chart & { plugins?: unknown };
  const list = Object.entries(pluginsOf(c ?? {})).filter(([id, d]) => PLUGIN_ID.test(id) && isObj(d));
  if (!list.length || expandedOf(c)) return chart;
  const verified = o.verified ?? c.origin === "alta";
  const skills = [...(Array.isArray(c.skills) ? c.skills : [])];
  const mcp: Record<string, McpServer> = { ...(isObj(c.mcp) ? (c.mcp as Record<string, McpServer>) : {}) };
  const values = { ...(isObj(c.values) ? c.values : {}) } as NonNullable<Chart["values"]>;
  const services: ExternalService[] = [...(Array.isArray(c.external?.services) ? c.external!.services : [])];
  const done: Record<string, ExpandedPlugin> = {};
  // A name the chart chooses for one is never given to another.
  const kept = { skills: new Set<string>(), servers: new Set<string>() };
  for (const [, d] of list) for (const k of ["skills", "servers"] as const) for (const n of Object.values(isObj(d.names?.[k]) ? d.names![k]! : {})) if (typeof n === "string") kept[k].add(n);
  for (const [id, d] of list) {
    const r = read(pluginFolder(id));
    if (!r?.ok) continue;
    const verdict = judgePlugin(r.plugin, { verified, pins: d.versions, asks: d.asks });
    const out: ExpandedPlugin = { verdict, left: r.left, skills: {}, servers: {} };
    done[id] = out;
    if (!verdict.ok) continue;
    const when = d.when ? { when: d.when } : {};
    for (const s of r.plugin.skills) {
      const has = (n: string) => kept.skills.has(n) || skills.some(x => "slug" in x && x.slug === n);
      const name = namedIn(d.names?.skills, s.slug, SKILL_NAME) ?? free([s.slug, `${id}-${s.slug}`.slice(0, 64)], has, 64);
      out.skills[s.slug] = name;
      const title = titleIn(r.plugin, "skills", s.slug);
      skills.push({ slug: name, path: `${pluginFolder(id)}/${s.path}`, plugin: id, ...(title ? { title } : {}), ...(s.programs.length ? { programs: true as const } : {}), ...when });
    }
    for (const run of verdict.runs) {
      if (run.way === "package" && !run.version) continue;
      const has = (n: string) => kept.servers.has(n) || Object.hasOwn(mcp, n) || n === "alta" || n === "gbrain" || n.startsWith("alta-");
      const name = namedIn(d.names?.servers, run.id, MCP_SERVER) ?? free([serverName(run.id), slug(`${id}-${run.id}`, 28)], has, 28);
      out.servers[run.id] = name;
      const secrets: NonNullable<McpServer["secrets"]> = {};
      const extra: Record<string, string> = {};
      for (const a of verdict.asks.filter(x => x.server === run.id)) {
        let ref: string;
        if (a.secret) {
          const sid = slug(a.name, 32) || "secret";
          secrets[sid] = { label: a.label, ...(a.hint ? { hint: a.hint } : {}) };
          ref = `${a.prefix ?? ""}secret:${sid}`;
        } else {
          const vid = free([slug(a.name, 32), slug(`${id}-${a.name}`, 32)], n => n === GUEST_VALUE || Object.hasOwn(values, n), 32);
          values[vid] = { kind: "text", label: a.label, ...(a.hint ? { hint: a.hint } : {}), ...(a.optional ? { required: false } : {}), ...when } as (typeof values)[string];
          ref = `$${vid}`;
        }
        extra[(a.env ?? a.header)!] = ref;
      }
      const filled = (m: Record<string, string>) => { const x = { ...m, ...extra }; return Object.keys(x).length ? x : undefined; };
      const title = titleIn(r.plugin, "servers", run.id);
      const base = { plugin: id, ...(title ? { title } : {}), ...(d.share !== undefined ? { share: d.share } : {}), ...(Object.keys(secrets).length ? { secrets } : {}), ...when };
      if (run.way === "online") {
        const headers = filled(run.headers);
        mcp[name] = { from: run.from, ...(headers ? { headers } : {}), ...base };
      } else {
        const env = filled(run.way === "package" ? run.env : run.server.env);
        const args = run.way === "package" ? run.args : run.server.args;
        const from: McpServer["from"] = run.way === "program" ? { program: run.server.command, ...(run.server.cwd ? { cwd: run.server.cwd } : {}) }
          : run.registry === "npm" ? { npm: run.name, version: run.version!, ...(run.bin ? { bin: run.bin } : {}) } : { pypi: run.name, version: run.version!, ...(run.bin ? { bin: run.bin } : {}) };
        mcp[name] = { from, ...(args.length ? { args } : {}), ...(env ? { env } : {}), ...base };
      }
      const svc = serviceOf(name, mcp[name], out.servers[run.id], Object.keys(secrets).length > 0);
      if (svc && !services.some(s => s.id === svc.id)) services.push({ ...svc, ...when } as ExternalService);
    }
  }
  const ofPlugin = (id: string) => ({ skills: Object.values(done[id]?.skills ?? {}), tools: Object.values(done[id]?.servers ?? {}).map(s => `mcp.${s}.*`) });
  type Agent = NonNullable<Chart["agents"]>[number];
  const own = Array.isArray(c.agents) ? c.agents : [];
  const agents: Agent[] = own.map(a => {
    const names = Array.isArray(a?.plugins) ? a.plugins.filter(p => Object.hasOwn(done, p)) : [];
    if (!names.length) return a;
    const got = names.map(ofPlugin), tools = a.permissions?.tools;
    // An agent that names tools of a server gets those; any other gets them all.
    const named = (all: string) => (tools?.allow ?? []).some(t => typeof t === "string" && t.startsWith(all.slice(0, -1)));
    return { ...a, skills: [...new Set([...(a.skills ?? []), ...got.flatMap(g => g.skills)])],
      permissions: { ...a.permissions, tools: { ...tools, allow: [...new Set([...(tools?.allow ?? []), ...got.flatMap(g => g.tools).filter(t => !named(t))])] } } } as Agent;
  });
  const parts = [...(Array.isArray(c.parts) ? c.parts : [])];
  // A module of the engine installs its skills itself (`workflow.install`); any other chart with no agent gives them to
  // the main agent, through the same part an agent of its own would have.
  // Servers for a whole space go to the agents that use them.
  const mine = Object.keys(done).filter(id => pluginsOf(c)[id].share !== "space" || Object.keys(done[id].skills).length);
  const guest = !own.length && mine.length > 0 && !parts.some(p => p?.do === "workflow.install");
  if (guest) {
    const got = mine.map(ofPlugin);
    agents.push({ id: GUEST_AGENT, on: "main", name: { en: "The main agent", fr: "L'agent principal" }, files: [], skills: got.flatMap(g => g.skills),
      permissions: { tools: { allow: got.flatMap(g => g.tools), deny: [] } } } as unknown as Agent);
    const alone = onlyPlugin(c as unknown as Record<string, unknown>);
    // The agent that gets a plugin installed alone is its owner's choice.
    if (alone) values[GUEST_VALUE] = { kind: "text", label: { en: "The agent that gets it", fr: "L'agent qui le reçoit" }, hint: { en: "The name of an agent of this machine; main is the main agent.", fr: "Le nom d'un agent de cette machine ; main est l'agent principal." },
      default: "main", pattern: "^[a-z][a-z0-9-]{0,63}$", ideas: { agents: true } };
    // Its agent was there before: the proof is what it has now, each skill and each server's tools.
    const has = alone ? [...got.flatMap(g => g.skills).map(name => ({ type: "skill", name, agent: GUEST_AGENT })), ...Object.values(done[mine[0]].servers).map(server => ({ type: "agent", id: GUEST_AGENT, server }))] : [];
    if (alone || got.some(g => g.skills.length)) parts.unshift({ id: GUEST_AGENT, title: { en: "Give its skills to the main agent", fr: "Donner ses skills à l'agent principal" }, do: "agent.create", args: { agent: GUEST_AGENT, ...(alone ? { host: `$${GUEST_VALUE}` } : {}) }, undo: "archive", proof: has.length ? has : [{ type: "agent", id: GUEST_AGENT }] });
  }
  // A short chart with plugins alone is ready when the main agent has their skills and the runtime their servers.
  const ready = shortOf(c) && c.kind === "skill" && !(c.proofs?.ready ?? []).length ? { proofs: { ...c.proofs, ready: [
    ...skills.flatMap(s => ("slug" in s ? [{ type: "skill", name: s.slug, agent: GUEST_AGENT }] : [])), ...Object.keys(mcp).map(server => ({ type: "mcp", server }))] } } : {};
  const caps = new Set(Array.isArray(c.capabilities) ? c.capabilities : []);
  if (Object.keys(mcp).length || guest) caps.add("install");
  const out = {
    ...c, ...ready, skills, ...(Object.keys(mcp).length ? { mcp } : {}), ...(Object.keys(values).length ? { values } : {}), ...(services.length ? { external: { ...c.external, services } } : {}),
    ...(agents.length ? { agents } : {}), parts, capabilities: [...caps], [EXPANDED]: { written: chart, plugins: done } satisfies Expanded,
  };
  // Where the author of a short chart does not say whether it goes online, its servers count too.
  if (localityUnsaid(c)) (out as { locality?: string }).locality = localityWorkedOut(out as unknown as Parameters<typeof localityWorkedOut>[0]);
  return out as unknown as T;
}

/** The online service of a server: where it is reached when it runs, or where its package is downloaded from. */
function serviceOf(id: string, s: McpServer, name: string, account: boolean): ExternalService | undefined {
  const f = s.from as Record<string, string>;
  const sid = `plugin-${id}`.slice(0, 32);
  if (f.url) {
    const host = new URL(f.url).hostname.toLowerCase();
    if (host === "localhost" || host === "[::1]" || /^127\./.test(host)) return undefined;
    return { id: sid, name: host.slice(0, 60), purpose: { en: `The tools of ${name} are online, at this address.`, fr: `Les outils de ${name} sont en ligne, à cette adresse.` }, hosts: [host], phase: ["run"], required: true, account: account ? "free" : "none", data: ["prompts"] };
  }
  if (f.npm || f.pypi) return { id: sid, name: f.npm ? "npm" : "PyPI", purpose: { en: `The program of ${name} is downloaded from there.`, fr: `Le programme de ${name} est téléchargé depuis là.` }, hosts: f.npm ? ["registry.npmjs.org"] : ["pypi.org", "files.pythonhosted.org"], phase: ["install"], required: true };
  return undefined;
}

/** A problem of a chart's plugins, as core/charts/chart.ts writes them. */
export interface ChartPluginProblem { rule: string; field: string; msg: string; level?: "warning" }
const DECLARED = ["$comment", "from", "versions", "asks", "names", "share", "when"];
const FROM = ["git", "commit", "path", "sha256"];

/** The problems of what a chart says of its plugins, and of the plugins themselves when its files are given. */
export function chartPluginProblems(c: { plugins?: unknown; agents?: unknown; values?: unknown; origin?: unknown; kind?: unknown; parts?: unknown }, files?: Record<string, FileOf>): ChartPluginProblem[] {
  const out: ChartPluginProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field, msg });
  const declared = pluginsOf(c), cited = new Set<string>();
  const agents = (Array.isArray(c.agents) ? c.agents : []) as Record<string, unknown>[];
  agents.forEach((a, i) => {
    if (!isObj(a)) return;
    if ("on" in a) say("chart.unknown-key", `agents[${i}].on`, "unknown key on");
    if (a.plugins === undefined) return;
    if (!Array.isArray(a.plugins)) { say("chart.plugin", `agents[${i}].plugins`, "a list of the chart's plugins, by name"); return; }
    a.plugins.forEach((p, j) => {
      if (typeof p !== "string" || !Object.hasOwn(declared, p)) say("chart.plugin", `agents[${i}].plugins[${j}]`, `${String(p)} is not a plugin of this chart: add it to plugins, with its folder plugins/${String(p)}/`);
      else if ((a.plugins as unknown[]).indexOf(p) !== j) say("chart.plugin", `agents[${i}].plugins[${j}]`, `${p} is listed twice`);
      else cited.add(p);
    });
  });
  if (c.plugins === undefined) return out;
  if (!isObj(c.plugins)) { say("chart.plugin", "plugins", "{ <name>: { from?, versions?, asks?, names?, share?, when? } }: the Agent Plugins the chart gives its agents"); return out; }
  // The engine puts the skills of its own modules on the runtime itself, whatever agents the module has.
  const engine = (Array.isArray(c.parts) ? c.parts : []).some(p => isObj(p) && p.do === "workflow.install");
  if (["content", "runtime", "bundle"].includes(String(c.kind))) say("chart.plugin", "plugins", `a ${String(c.kind)} chart gives no plugin`);
  const ids = Object.keys(c.plugins);
  if (!ids.length) say("chart.plugin", "plugins", "one plugin at least, or no plugins");
  if (ids.length > MAX_PLUGINS) say("chart.plugin", "plugins", `${MAX_PLUGINS} plugins at most`);
  const read = files ? pluginsIn(files) : undefined;
  for (const [id, d] of Object.entries(c.plugins)) {
    const at = `plugins.${id}`;
    if (!PLUGIN_ID.test(id)) { say("chart.plugin", at, `a plugin's name is ${PLUGIN_ID.source}: lower-case letters, digits, -`); continue; }
    if (!isObj(d)) { say("chart.plugin", at, "{ from?, versions?, asks?, names?, share?, when? }"); continue; }
    for (const k of Object.keys(d)) if (!DECLARED.includes(k)) say("chart.unknown-key", `${at}.${k}`, `unknown key ${k}`);
    if (d.from !== undefined) {
      const f = d.from;
      if (!isObj(f)) say("chart.plugin-from", `${at}.from`, "{ git, commit, path?, sha256 }: where the plugin was taken");
      else {
        for (const k of Object.keys(f)) if (!FROM.includes(k)) say("chart.unknown-key", `${at}.from.${k}`, `unknown key ${k}`);
        if (typeof f.git !== "string" || !/^https:\/\/[^\s@]+$/.test(f.git)) say("chart.plugin-from", `${at}.from.git`, "an https address, with no credentials");
        if (!/^[0-9a-f]{40}$/.test(String(f.commit))) say("chart.plugin-from", `${at}.from.commit`, "the whole commit, 40 characters");
        if (f.path !== undefined && (typeof f.path !== "string" || !f.path || f.path.startsWith("/") || f.path.split("/").some(x => x === ".." || x === ""))) say("chart.plugin-from", `${at}.from.path`, "a folder of the repository");
        if (!/^[0-9a-f]{64}$/.test(String(f.sha256))) say("chart.plugin-from", `${at}.from.sha256`, "the digest of its files (alta.tree/1)");
      }
    }
    if (d.when !== undefined) for (const p of whenProblems(`${at}.when`, d.when as When, (isObj(c.values) ? c.values : {}) as Record<string, Value>, {} as never)) { const i = p.indexOf(": "); say("chart.when", p.slice(0, i), p.slice(i + 2)); }
    if (d.share !== undefined && d.share !== "space") say("chart.plugin", `${at}.share`, `share is "space"`);
    if (d.asks !== undefined && !isObj(d.asks)) say("chart.plugin", `${at}.asks`, "{ <variable>: { label, hint?, secret?, optional? } }");
    if (d.names !== undefined && (!isObj(d.names) || Object.entries(d.names).some(([k, m]) => !["skills", "servers"].includes(k) || !isObj(m)))) say("chart.plugin", `${at}.names`, "{ skills?: { <skill>: <name> }, servers?: { <server>: <name> } }");
    if (d.versions !== undefined && !isObj(d.versions)) say("chart.plugin-version", `${at}.versions`, `{ "npm:<package>": "1.2.3", "pypi:<project>": "1.2.3" }`);
    for (const [k, v] of Object.entries(isObj(d.versions) ? d.versions : {})) {
      const m = /^(npm|pypi):.+$/.exec(k);
      if (!m || !isPin(m[1] as "npm" | "pypi", v)) say("chart.plugin-version", `${at}.versions.${k}`, `"npm:<package>" or "pypi:<project>", with an exact version (1.2.3)`);
    }
    if (agents.length && !engine && !cited.has(id)) say("chart.plugin", at, `${id} is given to no agent: list it in the "plugins" of an agent`);
    if (!read) continue;
    const r = read(pluginFolder(id));
    if (!r) { say("chart.plugin", at, `its files are missing: put the plugin in the folder ${pluginFolder(id)}/`); continue; }
    if (!r.ok) { for (const p of r.problems) say("chart.plugin", at, p.en); continue; }
    const has = { skills: r.plugin.skills.map(s => s.slug), servers: r.plugin.servers.map(s => s.id) };
    for (const k of ["skills", "servers"] as const) for (const [from, to] of Object.entries(isObj(d.names) && isObj(d.names[k]) ? (d.names[k] as Record<string, unknown>) : {})) {
      if (!has[k].includes(from)) say("chart.plugin", `${at}.names.${k}.${from}`, `the plugin has no ${k === "skills" ? "skill" : "server"} ${from}`);
      if (!(k === "skills" ? SKILL_NAME : MCP_SERVER).test(String(to))) say("chart.plugin", `${at}.names.${k}.${from}`, "a name in lower-case letters, digits, -");
    }
    const v = judgePlugin(r.plugin, { verified: c.origin === "alta", pins: d.versions as Record<string, string>, asks: d.asks });
    for (const x of v.refused) say("chart.plugin-refused", at, x.en);
    for (const p of v.pins) say("chart.plugin-version", `${at}.versions`, `the plugin leaves the version of ${p.name} open (${p.tag}): write "${p.registry}:${p.name}" with an exact version`);
    const used = new Set(v.runs.flatMap(x => (x.way === "package" ? [`${x.registry}:${x.name}`] : [])));
    for (const k of Object.keys(isObj(d.versions) ? d.versions : {})) if (!used.has(k)) say("chart.plugin-version", `${at}.versions.${k}`, `the plugin runs no ${k}`);
    const known = new Set(v.asks.map(a => a.name));
    for (const k of Object.keys(isObj(d.asks) ? d.asks : {})) if (!known.has(k)) say("chart.plugin", `${at}.asks.${k}`, `no server of the plugin takes ${k}`);
    for (const l of r.left) out.push({ rule: "chart.plugin-left", field: at, msg: l.msg.en, level: "warning" });
  }
  return out;
}
