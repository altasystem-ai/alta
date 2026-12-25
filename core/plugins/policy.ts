// What a plugin may do on the machine (docs/standards/alta-plugin-0.1.md §4 to §6, RFC 0073): how each of its MCP servers would run,
// what has to be fixed or asked before, and what only a verified plugin may bring. The rule is the same for a plugin
// of a chart and for one installed alone. Pure: the versions are looked up by server/lib/registry.mjs.

import { bearerRefOf, envDenied, MAX_MCP_SECRETS, secretRefOf, type McpFrom } from "../charts/mcp";
import { refOf } from "../charts/values";
import type { Plugin, PluginOnline, PluginServer, PluginStdio, Said } from "./plugin";

/** How risky it is: `low`, text only; `medium`, an online server; `high`, a published package runs here; `critical`, a program of the plugin itself does. */
export const PLUGIN_RISKS = ["low", "medium", "high", "critical"] as const;
export type PluginRisk = (typeof PLUGIN_RISKS)[number];

/** Something the owner gives at install: a variable or a header whose value the plugin leaves as `${NAME}`, or one its author declares. */
export interface PluginAsk {
  name: string;
  server: string;
  /** Where it goes. `prefix`: what the header says before it. */
  env?: string;
  header?: string;
  prefix?: "Bearer ";
  /** A secret goes to the runtime's secret store; anything else is a value of the release. */
  secret: boolean;
  optional: boolean;
  label: Said;
  hint?: Said;
}
/** A package whose version the plugin leaves open: fixed before anything is installed. */
export interface PluginPin { registry: "npm" | "pypi"; name: string; tag: string }
export type ServerRun =
  | { id: string; way: "package"; registry: "npm" | "pypi"; name: string; version?: string; tag?: string; bin?: string; args: string[]; env: Record<string, string> }
  | { id: string; way: "online"; from: Extract<McpFrom, { url: string }>; headers: Record<string, string> }
  /** A program of the plugin, or a command Alta cannot name a package for. `why`: the end of the sentence "it …". */
  | { id: string; way: "program"; server: PluginStdio; why: Said };

const NPM_SPEC = /^((?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*)(?:@(.+))?$/;
const PYPI_SPEC = /^([A-Za-z0-9][A-Za-z0-9._-]*?)(?:(?:==|@)(.+))?$/;
const NPM_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
export const PYPI_VERSION = /^\d+(?:\.\d+)*(?:(?:a|b|rc)\d+)?(?:\.post\d+)?(?:\.dev\d+)?$/;
const TAG = /^[a-z][a-z0-9._-]*$/i;
export const isPin = (registry: "npm" | "pypi", version: unknown): version is string => typeof version === "string" && (registry === "npm" ? NPM_VERSION : PYPI_VERSION).test(version);

const free = (command: string): Said => ({ en: `it runs a command of its own (${command.slice(0, 60)})`, fr: `il lance une commande à lui (${command.slice(0, 60)})` });

/** The package a `npx` or `uvx` line runs, or why it is not one Alta can fix to a version. */
function packageOf(s: PluginStdio): { registry: "npm" | "pypi"; name: string; version?: string; tag?: string; bin?: string; args: string[] } | Said {
  const uv = s.command === "uv" && s.args[0] === "tool" && s.args[1] === "run";
  const registry = s.command === "npx" ? "npm" as const : s.command === "uvx" || uv ? "pypi" as const : null;
  if (!registry) return free([s.command, ...s.args].join(" "));
  const rest = uv ? s.args.slice(2) : [...s.args];
  let spec: string | undefined, bin: string | undefined;
  while (rest.length) {
    const a = rest.shift()!;
    if (["-y", "--yes", "-q", "--quiet", "--"].includes(a)) continue;
    // Where npx keeps what it downloads: Alta's own choice.
    if (registry === "npm" && a === "--prefix" && rest[0]?.startsWith("${PLUGIN_DATA}")) { rest.shift(); continue; }
    if (spec === undefined && (registry === "npm" ? ["-p", "--package"] : ["--from"]).includes(a)) { spec = rest.shift(); continue; }
    if (a.startsWith("-")) return free([s.command, ...s.args].join(" "));
    if (spec === undefined) spec = a; else bin = a;
    break;
  }
  const m = spec === undefined ? null : (registry === "npm" ? NPM_SPEC : PYPI_SPEC).exec(spec);
  if (!m || (s.args.includes(spec!) && spec!.includes("${"))) return free([s.command, ...s.args].join(" "));
  const [, name, v] = m;
  if (v !== undefined && !isPin(registry, v) && !TAG.test(v)) return { en: `it asks for a range of versions (${spec!.slice(0, 60)})`, fr: `il demande une plage de versions (${spec!.slice(0, 60)})` };
  const own = name.split("/").at(-1);
  return { registry, name, ...(isPin(registry, v) ? { version: v } : { tag: v ?? "latest" }), ...(bin !== undefined && bin !== own ? { bin } : {}), args: rest };
}

/** How a server of the plugin would run. */
export function serverRun(s: PluginServer): ServerRun {
  if (s.type !== "stdio") return { id: s.id, way: "online", from: { url: s.url, transport: s.type }, headers: s.headers };
  const program = (why: Said): ServerRun => ({ id: s.id, way: "program", server: s, why });
  const denied = Object.keys(s.env).find(envDenied);
  if (denied) return program({ en: `it sets ${denied}, which changes how programs are found or loaded`, fr: `il fixe ${denied}, qui change la façon dont les programmes sont trouvés ou chargés` });
  const p = packageOf(s);
  if ("en" in p) return program(p);
  if ([...p.args, ...Object.values(s.env)].some(x => x.includes("${PLUGIN_ROOT}")) || (s.cwd !== undefined && !s.cwd.startsWith("${PLUGIN_DATA}")))
    return program({ en: "its program reads the plugin's own files", fr: "son programme lit les fichiers du plugin" });
  return { id: s.id, way: "package", ...p, env: s.env };
}

const SECRET_NAME = /(^|_)(KEY|TOKEN|SECRET|PASSWORD|PASSWD|PASS|PAT|CREDENTIALS?|AUTH|APIKEY|JWT)(_|$)/i;
/** `${NAME}` as the whole value, or after "Bearer " in a header. The format gives it no meaning: authors write it for "to be given". */
const OPEN = /^((?:Bearer )?)\$\{([A-Za-z_][A-Za-z0-9_]*)\}$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const said = (v: unknown): v is Said => isObj(v) && ["en", "fr"].every(l => typeof v[l] === "string" && (v[l] as string).trim() && (v[l] as string).length <= 200);
const VARIABLE = /^[A-Z][A-Z0-9_]{0,63}$/;

/**
 * What the author says of a variable, in `extensions["ai.altasystem"].asks`: `{ <NAME>: { label, hint?, secret?, optional?,
 * server? } }`. `server`: the one that takes it, when `mcp.json` does not name the variable; not needed when the plugin has
 * one. A chart says the same of a plugin it holds. An entry that is not of this shape is left out.
 */
export interface AskWords { label?: Said; hint?: Said; secret?: boolean; optional?: boolean; server?: string }
export function askWords(asks: unknown): Record<string, AskWords> {
  return Object.fromEntries(Object.entries(isObj(asks) ? asks : {}).flatMap(([name, a]) =>
    (VARIABLE.test(name) && !envDenied(name) && isObj(a) && (a.label === undefined || said(a.label)) && (a.hint === undefined || said(a.hint))
      && [a.secret, a.optional].every(b => b === undefined || typeof b === "boolean") && (a.server === undefined || typeof a.server === "string") ? [[name, a as unknown as AskWords]] : [])));
}

/**
 * The name for people of a skill or a server, in `extensions["ai.altasystem"]`: `skills: { <skill>: { title } }`,
 * `servers: { <server>: { title } }`, in English and French.
 */
export function titleIn(p: Pick<Plugin, "alta">, what: "skills" | "servers", id: string): Said | undefined {
  const all = p.alta?.[what], one = isObj(all) && Object.hasOwn(all, id) ? all[id] : undefined;
  return isObj(one) && said(one.title) ? { en: one.title.en, fr: one.title.fr } : undefined;
}

/** What the owner is asked for: each open variable and header, then what the author (or the chart, `more`) declares besides. */
export function pluginAsks(p: Pick<Plugin, "servers" | "alta">, more?: unknown): PluginAsk[] {
  const words = { ...askWords(p.alta?.asks), ...askWords(more) };
  const out: PluginAsk[] = [];
  const add = (name: string, server: string, where: Pick<PluginAsk, "env" | "header" | "prefix">) => {
    const w = words[name];
    out.push({ name, server, ...where, secret: w?.secret ?? (where.prefix !== undefined || SECRET_NAME.test(name)), optional: w?.optional ?? false, label: w?.label ?? { en: name, fr: name }, ...(w?.hint ? { hint: w.hint } : {}) });
  };
  for (const s of p.servers) for (const [k, v] of Object.entries(s.type === "stdio" ? s.env : (s as PluginOnline).headers)) {
    const m = OPEN.exec(v);
    if (m && !/^PLUGIN_(ROOT|DATA)$/.test(m[2]) && !(m[1] && s.type === "stdio")) add(m[2], s.id, { [s.type === "stdio" ? "env" : "header"]: k, ...(m[1] ? { prefix: "Bearer " as const } : {}) });
  }
  const local = p.servers.filter(s => s.type === "stdio");
  for (const [name, w] of Object.entries(words)) {
    if (out.some(a => a.name === name)) continue;
    const s = w.server !== undefined ? local.find(x => x.id === w.server) : local.length === 1 ? local[0] : undefined;
    if (s) add(name, s.id, { env: name });
  }
  return out;
}

export interface PluginVerdict {
  /** May it be installed? Each refusal says what and why. */
  ok: boolean;
  refused: Said[];
  risk: PluginRisk;
  reasons: Said[];
  runs: ServerRun[];
  /** The versions to fix first. With one left, nothing is installed. */
  pins: PluginPin[];
  asks: PluginAsk[];
}
/**
 * The rule. `verified`: Alta's own plugin, or one of a repository whose publisher is official or verified. `pins`: the versions
 * already fixed, by `<registry>:<name>`. `asks`: what a chart says of the plugin's variables.
 */
export function judgePlugin(p: Plugin, { verified = false, pins = {}, asks }: { verified?: boolean; pins?: Record<string, string>; asks?: unknown } = {}): PluginVerdict {
  const runs = p.servers.map(serverRun).map((r): ServerRun => {
    if (r.way !== "package" || r.version) return r;
    const v = pins[`${r.registry}:${r.name}`];
    if (!isPin(r.registry, v)) return r;
    const { tag: _tag, ...rest } = r;
    return { ...rest, version: v };
  });
  const programs: Said[] = [
    ...p.skills.filter(s => s.programs.length).map(s => {
      const some = s.programs.slice(0, 3).join(", ") + (s.programs.length > 3 ? ", …" : "");
      return { en: `The skill ${s.slug} brings programs (${some}).`, fr: `Le skill ${s.slug} apporte des programmes (${some}).` };
    }),
    ...runs.flatMap(r => (r.way === "program" ? [{ en: `The MCP server ${r.id}: ${r.why.en}.`, fr: `Le serveur MCP ${r.id} : ${r.why.fr}.` }] : [])),
  ];
  const reasons = [...programs];
  for (const r of runs) {
    if (r.way === "package") {
      const what = `${r.registry === "npm" ? "npm" : "PyPI"} ${r.name} ${r.version ?? r.tag}`;
      reasons.push({ en: `The MCP server ${r.id} runs on this machine, from ${what}.`, fr: `Le serveur MCP ${r.id} tourne sur cette machine, depuis ${what}.` });
    } else if (r.way === "online") reasons.push({ en: `The MCP server ${r.id} is online, at ${r.from.url}.`, fr: `Le serveur MCP ${r.id} est en ligne, à l'adresse ${r.from.url}.` });
  }
  const refused: Said[] = programs.length && !verified ? [{ en: "This plugin brings a program of its own, and its publisher is not verified: it is not installed.", fr: "Ce plugin apporte son propre programme, et son éditeur n'est pas vérifié : il n'est pas installé." }, ...programs] : [];
  if (!p.skills.length && !p.servers.length) refused.push({ en: "This plugin gives no skill and no MCP server that Alta can take.", fr: "Ce plugin ne donne aucun skill ni aucun serveur MCP qu'Alta peut reprendre." });
  const asked = pluginAsks(p, asks);
  for (const s of p.servers) {
    // Written as is, a chart's reference would hand the plugin a value or a secret that is not its own.
    const texts = s.type === "stdio" ? [...s.args, ...Object.values(s.env)] : Object.values(s.headers);
    const odd = texts.find(x => refOf(x) !== undefined || secretRefOf(x) !== undefined || bearerRefOf(x) !== undefined);
    if (odd !== undefined) refused.push({ en: `The MCP server ${s.id} holds a text that Alta reads as a reference (${odd}).`, fr: `Le serveur MCP ${s.id} contient un texte qu'Alta lit comme une référence (${odd}).` });
    if (asked.filter(a => a.server === s.id && a.secret).length > MAX_MCP_SECRETS) refused.push({ en: `The MCP server ${s.id} asks for more than ${MAX_MCP_SECRETS} secrets.`, fr: `Le serveur MCP ${s.id} demande plus de ${MAX_MCP_SECRETS} secrets.` });
  }
  const open = runs.flatMap(r => (r.way === "package" && !r.version ? [{ registry: r.registry, name: r.name, tag: r.tag ?? "latest" }] : []));
  return {
    ok: !refused.length, refused, reasons, runs,
    risk: programs.length ? "critical" : runs.some(r => r.way === "package") ? "high" : runs.length ? "medium" : "low",
    pins: open.filter((x, i) => open.findIndex(y => y.registry === x.registry && y.name === x.name) === i),
    asks: asked,
  };
}

/** What a new version of a plugin adds, shown again before it is put in place: a server, another command or address, something asked, a program. */
export function pluginWidenings(old: Plugin, next: Plugin): string[] {
  const line = (s: PluginServer) => (s.type === "stdio" ? [s.command, ...s.args, s.cwd ?? ""].join("\0") : `${s.type} ${s.url}`);
  const out: string[] = [];
  for (const s of next.servers) {
    const was = old.servers.find(x => x.id === s.id);
    if (!was) { out.push(`server ${s.id}`); continue; }
    if (line(was) !== line(s)) out.push(`server ${s.id} command`);
    const before = was.type === "stdio" ? was.env : was.headers;
    for (const [k, v] of Object.entries(s.type === "stdio" ? s.env : s.headers)) if (before[k] !== v) out.push(`server ${s.id} ${s.type === "stdio" ? "env" : "header"} ${k}`);
  }
  const had = new Set(pluginAsks(old).map(a => a.name));
  for (const a of pluginAsks(next)) if (!had.has(a.name)) out.push(`asks ${a.name}`);
  for (const s of next.skills) for (const f of s.programs) if (!old.skills.find(x => x.slug === s.slug)?.programs.includes(f)) out.push(`program ${s.path}/${f}`);
  return [...new Set(out)];
}
