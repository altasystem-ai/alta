// The MCP servers of a chart (docs/standards/alta-chart-extensions-0.2.md §10a): what a chart gives its agents as tools
// `mcp.<server>.<tool>` (alta-runtime §6), installed like any part. A chart never ships the server's code and never
// names a program to run: it names a package pinned on a public registry (npm, PyPI) or an online address. Alta's own
// server is never declared: the engine registers it once per instance whose agents allow one of its tools (the
// generated part `alta`, `altaPart`, RFC 0020 §6). Each server becomes one generated part `mcp-<server>` (executor
// `mcp.add`, proof `mcp { server }`, undo by the runtime), so it is planned, agreed to, proven, repaired and removed the
// way every part is. What the owner must give (a key, a token) is a secret of the server, typed in the step's page and
// handed to the runtime's own secret store, never a value of the chart. Pure: no disk, no network.

import type { Text } from "../steps/text";
import type { Check } from "../steps/checks";
import { looksSecret } from "../runs/inputs";
import { isVersion } from "./semver";
import { holds, refOf, whenProblems, type Value, type When } from "./values";
import { ALTA_SERVED, ALTA_SERVER_WORD } from "../runtimes/tools";

/** A server's name: the `<server>` of `mcp.<server>.<tool>`, and the part id `mcp-<server>` (32 characters at most). */
export const MCP_SERVER = /^[a-z][a-z0-9-]{0,27}$/;
/** A tool's name as the server gives it (the `<tool>` of `mcp.<server>.<tool>`). */
export const MCP_TOOL_NAME = /^[a-z0-9][a-z0-9_-]*$/;
/** The server name every chart and manifest knows Alta's own server by (`mcp.alta.<tool>`); each instance's is its own. */
export const ALTA_SERVER = ALTA_SERVER_WORD;
/** The servers named without a warning: Alta's own (per instance, by the engine) and the memory of `alta-os`. */
export const KNOWN_MCP = [ALTA_SERVER, "gbrain"] as const;
export const MAX_MCP = 8;
/** The secrets one server may ask: they fill the executor's arguments `secret1` … `secret4`, in the chart's order. */
export const MAX_MCP_SECRETS = 4;
export const MAX_MCP_ARGS = 16;
export const MAX_MCP_TOOLS = 64;
export const MCP_SECRET_ARGS = ["secret1", "secret2", "secret3", "secret4"] as const;
export const MCP_TRANSPORTS = ["streamable-http", "sse"] as const;
export const MCP_KEYS = ["title", "from", "args", "env", "headers", "secrets", "tools", "when", "share"] as const;
const NPM = /^(@[a-z0-9][a-z0-9._-]{0,99}\/)?[a-z0-9][a-z0-9._-]{0,99}$/;
const PYPI = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const ENV_NAME = /^[A-Z][A-Z0-9_]{0,63}$/;
const HEADER = /^[A-Za-z][A-Za-z0-9-]{0,63}$/;
const SECRET_ID = /^[a-z][a-z0-9-]{0,31}$/;
const SECRET_REF = /^secret:([a-z][a-z0-9-]{0,31})$/;
/** A header's value may put the scheme before the secret, as most online servers ask: "Bearer secret:<id>". */
const BEARER_REF = /^Bearer secret:([a-z][a-z0-9-]{0,31})$/;
/**
 * Environment variables a server never sets: what changes how a program is found, downloaded, loaded or trusted. A
 * chart's consent says `runs <package>@<version> from npm` (or PyPI): a variable that points npx or uvx at another
 * registry, adds an index, loads code before the package's own, or trusts another certificate authority would make
 * that line untrue. Whole families by prefix (every setting of npm, uv and pip, every loader variable), then names.
 */
const ENV_DENIED_PREFIXES = ["NPM_CONFIG_", "UV_", "PIP_", "PYTHON", "LD_", "DYLD_", "COREPACK_", "BUN_", "DENO_"];
const ENV_DENIED = ["PATH", "HOME", "NODE_OPTIONS", "NODE_PATH", "NODE_EXTRA_CA_CERTS", "NODE_TLS_REJECT_UNAUTHORIZED", "NODE_REPL_EXTERNAL_MODULE",
  "SSL_CERT_FILE", "SSL_CERT_DIR", "REQUESTS_CA_BUNDLE", "CURL_CA_BUNDLE", "HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "NO_PROXY",
  "BASH_ENV", "ENV", "SHELL", "TMPDIR", "XDG_CONFIG_HOME", "XDG_CACHE_HOME", "XDG_DATA_HOME"];
/** What a prefix above covers but changes only how a program writes its output. */
const ENV_ALLOWED = ["PYTHONUNBUFFERED", "PYTHONIOENCODING", "PYTHONDONTWRITEBYTECODE", "PYTHONUTF8"];
/** Is this environment variable one a server never sets? */
export const envDenied = (name: string): boolean =>
  !ENV_ALLOWED.includes(name) && (ENV_DENIED.includes(name) || ENV_DENIED_PREFIXES.some(p => name.startsWith(p)));

export type McpFrom =
  | { npm: string; version: string; bin?: string }
  | { pypi: string; version: string; bin?: string }
  /** A program of a verified plugin, never written by a chart (alta-plugin-0.1 §4). */
  | { program: string; cwd?: string }
  | { url: string; transport?: (typeof MCP_TRANSPORTS)[number] };
export interface McpSecret { label: Text; hint?: Text }
export interface McpServer {
  title?: Text;
  from: McpFrom;
  /** stdio only: literals or "$<value>". */
  args?: string[];
  /** stdio only: literals, "$<value>" or "secret:<id>". */
  env?: Record<string, string>;
  /** online address only: literals, "$<value>", "secret:<id>" or "Bearer secret:<id>". */
  headers?: Record<string, string>;
  secrets?: Record<string, McpSecret>;
  /** `space`: registered once per space under `<space>--<server>`, its secrets asked once (RFC 0020 §9). */
  share?: "space";
  /** The tools it gives: when written, an agent's `mcp.<server>.<tool>` must be one of them. */
  tools?: string[];
  when?: When;
  /** The plugin of the chart it comes from (core/plugins/expand.ts); never written by a chart. */
  plugin?: string;
}
export type McpServers = Record<string, McpServer>;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const bothLangs = (t: unknown) => isObj(t) && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();

/** The servers a chart declares (an empty object when none, or when the field is not an object). */
export const mcpOf = (c: { mcp?: unknown }): McpServers => (isObj(c?.mcp) ? (c.mcp as McpServers) : {});
/** How a server is run: from a registry (`npm`, `pypi`), at an address (`url`), or by a plugin's own program. */
export const mcpWay = (s: McpServer): "npm" | "pypi" | "url" | "program" | undefined => {
  const f = s?.from as Record<string, unknown> | undefined;
  return !isObj(f) ? undefined : "npm" in f ? "npm" : "pypi" in f ? "pypi" : "url" in f ? "url" : "program" in f ? "program" : undefined;
};
/** The name a runtime registers the server under: its id (a shared server's and an instance's runtime names are the server's). */
export const mcpName = (id: string, _s?: McpServer): string => id;
/** The id of a server's generated part. */
export const mcpPartId = (id: string) => `mcp-${id}`;
/** The secret a string names ("secret:<id>"), or undefined. */
export const secretRefOf = (v: unknown): string | undefined => (typeof v === "string" ? SECRET_REF.exec(v)?.[1] : undefined);
/** The secret a header's "Bearer secret:<id>" names, or undefined. */
export const bearerRefOf = (v: unknown): string | undefined => (typeof v === "string" ? BEARER_REF.exec(v)?.[1] : undefined);
/** The host of an online server's address, or undefined (and for a loopback address, which never leaves the machine). */
export function mcpHost(s: McpServer): string | undefined {
  const f = s?.from as { url?: unknown };
  if (mcpWay(s) !== "url" || typeof f.url !== "string") return undefined;
  try { const h = new URL(f.url).hostname.toLowerCase(); return h === "127.0.0.1" || h === "localhost" || h === "[::1]" ? undefined : h; } catch { return undefined; }
}
/** What the server is, in words: "npm @scope/name 1.2.3", "PyPI name 1.2.3", "https://…". */
export function mcpSource(s: McpServer): string {
  const f = (s?.from ?? {}) as Record<string, string>;
  switch (mcpWay(s)) {
    case "npm": return `npm ${f.npm} ${f.version}`;
    case "pypi": return `PyPI ${f.pypi} ${f.version}`;
    case "url": return String(f.url);
    case "program": return [f.program, ...(s.args ?? [])].join(" ");
    default: return "?";
  }
}

/**
 * The generated part of each server (alta-chart §10a): `mcp-<server>`, executor `mcp.add { server }` (the install plan
 * adds `chart`), proven by `mcp { server }` under the name the runtime knows it by, undone by the runtime (the entry
 * before put back, the secrets it wrote taken away). A chart that already has a part of that id keeps its own.
 */
export function mcpParts(c: { mcp?: unknown; parts?: { id?: string }[] }): { id: string; title: Text; do: string; args: Record<string, string>; when?: When; undo: "auto"; proof: Check[] }[] {
  const own = new Set((c.parts ?? []).map(p => p?.id));
  return Object.entries(mcpOf(c)).filter(([id, s]) => MCP_SERVER.test(id) && isObj(s) && !own.has(mcpPartId(id))).map(([id, s]) => ({
    id: mcpPartId(id),
    title: { en: `Connect the MCP server ${mcpName(id, s)}`, fr: `Brancher le serveur MCP ${mcpName(id, s)}` },
    do: "mcp.add", args: { server: id },
    ...(s.when ? { when: s.when } : {}),
    undo: "auto" as const,
    proof: [{ type: "mcp", server: mcpName(id, s) } as Check],
  }));
}

/** The alive proof of each server (the guard reads it; a failure offers the part's step again). */
export function mcpAlive(c: { mcp?: unknown; proofs?: { alive?: { id?: string }[] } }): { id: string; check: Check; every: "1h"; part: string; when?: When }[] {
  const had = new Set((c.proofs?.alive ?? []).map(a => a?.id));
  return Object.entries(mcpOf(c)).filter(([id, s]) => MCP_SERVER.test(id) && isObj(s) && !had.has(mcpPartId(id)))
    .map(([id, s]) => ({ id: mcpPartId(id), check: { type: "mcp", server: mcpName(id, s) } as Check, every: "1h" as const, part: mcpPartId(id), ...(s.when ? { when: s.when } : {}) }));
}

/** The secrets of a server, each with the executor argument it fills (`secret1` …), in the chart's order. */
export function mcpSecrets(s: McpServer): { id: string; arg: string; label: Text; hint?: Text }[] {
  return Object.entries(isObj(s?.secrets) ? s.secrets : {}).slice(0, MAX_MCP_SECRETS).map(([id, x], i) => ({ id, arg: MCP_SECRET_ARGS[i], label: x.label, ...(x.hint ? { hint: x.hint } : {}) }));
}

/**
 * What the runtime registers for one server, resolved from the chart and the release's values (the server builds it,
 * `server/runtimes/mcp-input.mjs`; core keeps the rule): `{ name, way, … }` where every "$<value>" is replaced by the
 * value and every "secret:<id>" by `{ secret: "<arg>" }`, the argument of the run that carries it. Undefined when the
 * server is not declared or its `when` fails.
 */
export interface McpSpec {
  name: string;
  way: "npm" | "pypi" | "url" | "program";
  /** `bin`: the package's program, when it is not named like it. */
  package?: string; version?: string; bin?: string;
  /** The plugin it comes from; a program of its own, with the folder it starts in. */
  plugin?: string; program?: string; cwd?: string;
  url?: string; transport?: string;
  args: string[];
  env: Record<string, string | { secret: string }>;
  headers: Record<string, string | { secret: string; prefix?: "Bearer " }>;
  secrets: { id: string; arg: string }[];
}
export function mcpSpec(c: { mcp?: unknown }, id: string, values: Record<string, unknown> = {}): McpSpec | undefined {
  const s = mcpOf(c)[id];
  const way = s ? mcpWay(s) : undefined;
  if (!s || !way || (s.when && !holds(s.when, values))) return undefined;
  const secrets = mcpSecrets(s);
  const argOf = new Map(secrets.map(x => [x.id, x.arg]));
  const val = (v: unknown): string => { const r = refOf(v); return r !== undefined ? String(values[r] ?? "") : String(v); };
  const map = (o: unknown, bearer = false) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).map(([k, v]) => {
    const sr = secretRefOf(v), br = bearer ? bearerRefOf(v) : undefined;
    return [k, sr !== undefined ? { secret: argOf.get(sr) ?? "" } : br !== undefined ? { secret: argOf.get(br) ?? "", prefix: "Bearer " as const } : val(v)] as const;
    // What a plugin asks and the owner left empty is not set at all: its program then goes with its own default.
  }).filter(([k, v]) => !(s.plugin && v === "" && refOf((o as Record<string, unknown>)[k]) !== undefined)));
  const f = s.from as Record<string, string>;
  return {
    name: mcpName(id, s), way,
    ...(way === "npm" ? { package: f.npm, version: f.version } : way === "pypi" ? { package: f.pypi, version: f.version } : {}),
    ...(f.bin ? { bin: f.bin } : {}), ...(s.plugin ? { plugin: s.plugin } : {}),
    ...(way === "program" ? { program: f.program, ...(f.cwd ? { cwd: f.cwd } : {}) } : {}),
    ...(way === "url" ? { url: f.url, transport: f.transport ?? "streamable-http" } : {}),
    args: (Array.isArray(s.args) ? s.args : []).map(val),
    env: map(s.env), headers: map(s.headers, true),
    secrets: secrets.map(x => ({ id: x.id, arg: x.arg })),
  };
}

/** The servers an agent's tools name: `mcp.<server>.<tool>` → [server, tool]. */
export function mcpToolsNamed(tools: unknown): [string, string][] {
  return (Array.isArray(tools) ? tools : []).flatMap(t => { const m = /^mcp\.([a-z0-9][a-z0-9_-]*)\.(\*|[a-z0-9][a-z0-9_-]*)$/.exec(String(t)); return m ? [[m[1], m[2]] as [string, string]] : []; });
}

export interface McpProblem { rule: string; field: string; msg: string; level?: "warning" }

/**
 * The problems of `mcp` (rules `chart.mcp`, `chart.mcp-alta`, `chart.mcp-secret`, `chart.mcp-tool`). `origin`: the
 * chart's; `kind`: its kind (a content, skill or runtime chart has none); `values`, `needs`: for the `when`s and the
 * "$<value>" references.
 */
export function mcpProblems(c: { mcp?: unknown; origin?: unknown; kind?: unknown; values?: unknown; agents?: unknown; space?: unknown }, o: { values: Record<string, Value>; needs?: Record<string, never>; /** The servers that come from its plugins, already judged. */ plugged?: readonly string[] }): McpProblem[] {
  const out: McpProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field, msg });
  const warn = (rule: string, field: string, msg: string) => out.push({ rule, field, msg, level: "warning" });
  const servers = c.mcp;
  const agents = Array.isArray(c.agents) ? (c.agents as { id?: string; permissions?: { tools?: { allow?: unknown; deny?: unknown } } }[]) : [];
  if (servers !== undefined) {
    if (!isObj(servers)) { say("chart.mcp", "mcp", "{ <server>: { from, … } }: the MCP servers the chart gives its agents"); return out; }
    const plugged = new Set(o.plugged ?? []);
    const ids = Object.keys(servers).filter(id => !plugged.has(id));
    if (ids.length && ["content", "skill", "runtime"].includes(String(c.kind))) say("chart.mcp", "mcp", `a ${String(c.kind)} chart installs no MCP server`);
    if (!plugged.size && !ids.length) say("chart.mcp", "mcp", "one server at least, or no mcp");
    if (ids.length > MAX_MCP) say("chart.mcp", "mcp", `${MAX_MCP} servers at most`);
    const names = new Set<string>();
    for (const [id, s] of Object.entries(servers)) {
      const at = `mcp.${id}`;
      if (plugged.has(id)) { names.add(id); continue; }
      if (!MCP_SERVER.test(id)) { say("chart.mcp", at, `a server id is ${MCP_SERVER.source}: lower-case letters, digits, -`); continue; }
      if (id === ALTA_SERVER) { say("chart.mcp-alta", at, `"${ALTA_SERVER}" is the name of Alta's own server, which the engine registers for each instance whose agents allow its tools: choose another id`); continue; }
      if (id.startsWith(`${ALTA_SERVER}-`)) { say("chart.mcp-alta", at, `${id}: a server id that starts with ${ALTA_SERVER}- is the runtime name of an instance's Alta server: choose another id`); continue; }
      if (!isObj(s)) { say("chart.mcp", at, "{ from, args?, env?, headers?, secrets?, tools?, title?, when? }"); continue; }
      for (const k of Object.keys(s)) if (!(MCP_KEYS as readonly string[]).includes(k) && k !== "$comment") say("chart.unknown-key", `${at}.${k}`, `unknown key ${k}`);
      if (s.title !== undefined && !bothLangs(s.title)) say("chart.texts", `${at}.title`, "title in English and French");
      const way = mcpWay(s as unknown as McpServer);
      const f = s.from as Record<string, unknown>;
      if (isObj(f) && !way && "alta" in f) { say("chart.mcp-alta", `${at}.from`, "Alta's own server is never declared: the engine registers it for each instance whose agents allow mcp.alta.<tool> or an Alta tool it serves"); continue; }
      if (!way || way === "program") { say("chart.mcp", `${at}.from`, `{ "npm": "<package>", "version": "<x.y.z>" }, { "pypi": …, "version": … } or { "url": "https://…" }`); continue; }
      const only = (keys: string[]) => { for (const k of Object.keys(f)) if (!keys.includes(k)) say("chart.mcp", `${at}.from.${k}`, `unknown key ${k} (${way}: ${keys.join(", ")})`); };
      if (way === "npm" || way === "pypi") {
        only([way, "version"]);
        if (!(way === "npm" ? NPM : PYPI).test(String(f[way]))) say("chart.mcp", `${at}.from.${way}`, way === "npm" ? "an npm package name, such as @scope/name" : "a PyPI project name");
        if (!isVersion(f.version)) say("chart.mcp", `${at}.from.version`, "an exact version (1.2.3): the package is pinned, never a range or latest");
      } else if (way === "url") {
        only(["url", "transport"]);
        const u = String(f.url);
        let url: URL | undefined;
        try { url = new URL(u); } catch { url = undefined; }
        const loop = url && (url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.hostname === "[::1]");
        if (!url || (url.protocol !== "https:" && !(url.protocol === "http:" && loop))) say("chart.mcp", `${at}.from.url`, "an https address (http only on 127.0.0.1)");
        else if (url.username || url.password) say("chart.mcp", `${at}.from.url`, "no credentials in the address: a key is a secret, sent in a header");
        else if (url.search && looksSecret(url.search)) say("chart.mcp-secret", `${at}.from.url`, "the address looks like it holds a secret: declare it in secrets and send it in a header");
        if (f.transport !== undefined && !(MCP_TRANSPORTS as readonly unknown[]).includes(f.transport)) say("chart.mcp", `${at}.from.transport`, MCP_TRANSPORTS.join(" or "));
        if (s.args !== undefined || s.env !== undefined) say("chart.mcp", at, "args and env are for a server the runtime starts (npm, pypi): an online server takes headers");
      }
      if (way !== "url" && s.headers !== undefined) say("chart.mcp", `${at}.headers`, "headers are for an online server (url): a server the runtime starts takes env");
      const name = mcpName(id, s as unknown as McpServer);
      if (names.has(name)) say("chart.mcp", at, `two servers register as ${name}`);
      names.add(name);
      // Secrets: declared, each used, none written.
      const secrets = isObj(s.secrets) ? s.secrets : {};
      if (s.secrets !== undefined && !isObj(s.secrets)) say("chart.mcp", `${at}.secrets`, "{ <id>: { label, hint? } }");
      const sids = Object.keys(secrets);
      if (sids.length > MAX_MCP_SECRETS) say("chart.mcp", `${at}.secrets`, `${MAX_MCP_SECRETS} secrets at most`);
      for (const [sid, x] of Object.entries(secrets)) {
        if (!SECRET_ID.test(sid)) say("chart.mcp", `${at}.secrets.${sid}`, `a secret id is ${SECRET_ID.source}`);
        if (!isObj(x) || !bothLangs(x.label)) say("chart.texts", `${at}.secrets.${sid}.label`, "label in English and French: the install step shows it");
        else {
          for (const k of Object.keys(x)) if (!["label", "hint"].includes(k)) say("chart.unknown-key", `${at}.secrets.${sid}.${k}`, `unknown key ${k}`);
          if (x.hint !== undefined && !bothLangs(x.hint)) say("chart.texts", `${at}.secrets.${sid}.hint`, "hint in English and French");
        }
      }
      const used = new Set<string>();
      const literal = (field: string, v: unknown, header = false) => {
        if (typeof v !== "string" || v.length > 500) { say("chart.mcp", field, "a text, 500 characters at most"); return; }
        const sr = secretRefOf(v) ?? (header ? bearerRefOf(v) : undefined);
        if (sr !== undefined) { if (!Object.hasOwn(secrets, sr)) say("chart.mcp-secret", field, `${v}: no such secret in ${at}.secrets`); used.add(sr); return; }
        const r = refOf(v);
        if (r !== undefined) { const val = o.values[r]; if (!val) say("chart.ref-unknown", field, `${v}: no such value`); return; }
        if (v.startsWith("secret:") || v.startsWith("$") || v.includes(" secret:")) say("chart.mcp", field, `${v}: a reference is "$<value>" or "secret:<id>", as the whole text (a header may say "Bearer secret:<id>")`);
        if (looksSecret(v)) say("chart.mcp-secret", field, "looks like a secret: declare it in secrets and write \"secret:<id>\"");
      };
      if (s.args !== undefined) {
        if (!Array.isArray(s.args) || s.args.length > MAX_MCP_ARGS) say("chart.mcp", `${at}.args`, `a list of texts, ${MAX_MCP_ARGS} at most`);
        else s.args.forEach((a, i) => {
          if (secretRefOf(a) !== undefined) say("chart.mcp-secret", `${at}.args[${i}]`, "a secret never goes in the arguments (seen by every program of the machine): pass it in env");
          else literal(`${at}.args[${i}]`, a);
        });
      }
      for (const [key, re, what] of [["env", ENV_NAME, "an environment variable, A-Z 0-9 _"], ["headers", HEADER, "a header name"]] as const) {
        const m = s[key];
        if (m === undefined) continue;
        if (!isObj(m)) { say("chart.mcp", `${at}.${key}`, `{ <name>: text | "$<value>" | "secret:<id>" }`); continue; }
        if (Object.keys(m).length > 16) say("chart.mcp", `${at}.${key}`, "16 entries at most");
        for (const [k, v] of Object.entries(m)) {
          if (!re.test(k)) say("chart.mcp", `${at}.${key}.${k}`, what);
          if (key === "env" && envDenied(k)) say("chart.mcp", `${at}.env.${k}`, `${k} changes how programs are found or loaded: a server never sets it`);
          literal(`${at}.${key}.${k}`, v, key === "headers");
        }
      }
      for (const sid of sids) if (!used.has(sid)) say("chart.mcp-secret", `${at}.secrets.${sid}`, `declared but never used: write "secret:${sid}" in env or headers`);
      if (s.tools !== undefined && (!Array.isArray(s.tools) || !s.tools.length || s.tools.length > MAX_MCP_TOOLS || s.tools.some(t => !MCP_TOOL_NAME.test(String(t))) || new Set(s.tools).size !== s.tools.length))
        say("chart.mcp", `${at}.tools`, `the names of the tools it gives, 1 to ${MAX_MCP_TOOLS}, each ${MCP_TOOL_NAME.source}, no duplicate`);
      if (s.when !== undefined) for (const p of whenProblems(`${at}.when`, s.when, o.values, (o.needs ?? {}) as never)) { const i = p.indexOf(": "); say("chart.when", p.slice(0, i), p.slice(i + 2)); }
    }
  }
  // The tools an agent names, against the servers: a server no chart here declares is registered by hand (warning); a
  // tool a declared server does not give is an error when the server lists its tools.
  const declared = mcpOf(c);
  const byName = new Map(Object.entries(declared).filter(([, s]) => isObj(s)).map(([id, s]) => [mcpName(id, s), s]));
  // A shared server of the space another instance declares (`space.uses: ["mcp:<server>"]`, RFC 0020 §9) counts as declared.
  const uses = new Set(isObj(c.space) && Array.isArray(c.space.uses) ? c.space.uses.flatMap(u => { const m = typeof u === "string" ? /^mcp:([a-z][a-z0-9-]{0,27})$/.exec(u) : null; return m ? [m[1]] : []; }) : []);
  agents.forEach((a, i) => {
    for (const k of ["allow", "deny"] as const) {
      const said = new Set<string>();
      for (const [server, tool] of mcpToolsNamed(a?.permissions?.tools?.[k])) {
        const s = byName.get(server);
        const field = `agents[${i}].permissions.tools.${k}`;
        if (server.startsWith(`${ALTA_SERVER}-`)) { say("chart.mcp-alta", field, `mcp.${server}.${tool}: ${server} is the runtime name of an instance's Alta server; name mcp.${ALTA_SERVER}.${tool}, the server resolves it to the instance's`); continue; }
        if (!s && uses.has(server)) continue;
        if (!s) {
          if (k === "allow" && !said.has(server) && !(KNOWN_MCP as readonly string[]).includes(server)) { said.add(server); warn("chart.mcp-tool", field, `mcp.${server}.${tool}: no server ${server} in this chart's mcp, so the owner registers it by hand; declare it in mcp (or require the chart that does)`); }
          continue;
        }
        if (Array.isArray(s.tools) && tool !== "*" && !s.tools.includes(tool)) say("chart.mcp-tool", field, `mcp.${server}.${tool}: the server ${server} gives ${s.tools.join(", ")}`);
      }
    }
  });
  return out;
}

/** The network a chart's servers use (alta-chart §8): a registry at install, an online server at run time. */
export interface McpNetUse { field: string; why: string; phase: "install" | "run"; hosts?: string[]; online: boolean; when?: unknown }
export function mcpNet(c: { mcp?: unknown }): McpNetUse[] {
  return Object.entries(mcpOf(c)).flatMap(([id, s]): McpNetUse[] => {
    if (!isObj(s)) return [];
    const way = mcpWay(s);
    const field = `mcp.${id}.from`;
    const when = s.when;   // a server installed only under a value reaches the network only then
    if (way === "npm") return [{ field, why: `the MCP server ${id} is downloaded from npm`, phase: "install" as const, hosts: ["registry.npmjs.org"], online: false, when }];
    if (way === "pypi") return [{ field, why: `the MCP server ${id} is downloaded from PyPI`, phase: "install" as const, hosts: ["pypi.org", "files.pythonhosted.org"], online: false, when }];
    const h = mcpHost(s);
    if (way === "url" && h) return [{ field, why: `the MCP server ${id} is online, at ${h}`, phase: "run" as const, hosts: [h], online: true, when }];
    return [];
  });
}

/**
 * What a new version adds to the servers (a widening, alta-chart §8): a server, another source, other arguments (a folder
 * it may read), a secret, a header or variable, or another value of one (an address a key is sent to).
 */
export function mcpWidenings(old: { mcp?: unknown }, next: { mcp?: unknown }): string[] {
  const out: string[] = [];
  const o = mcpOf(old);
  for (const [id, s] of Object.entries(mcpOf(next))) {
    if (!isObj(s)) continue;
    const p = o[id];
    if (!p) { out.push(`mcp ${id}`); continue; }
    if (mcpSource(p) !== mcpSource(s)) out.push(`mcp ${id}:${mcpSource(s)}`);
    for (const k of Object.keys(isObj(s.secrets) ? s.secrets : {})) if (!Object.hasOwn(isObj(p.secrets) ? p.secrets : {}, k)) out.push(`mcp ${id} secret ${k}`);
    // A program of a plugin has its arguments in its source.
    if (mcpWay(s) !== "program" && JSON.stringify(p.args ?? []) !== JSON.stringify(s.args ?? [])) out.push(`mcp ${id} args`);
    for (const key of ["env", "headers"] as const) {
      const was: Record<string, unknown> = isObj(p[key]) ? p[key]! : {};
      for (const [k, v] of Object.entries(isObj(s[key]) ? s[key]! : {})) if (!Object.hasOwn(was, k) || was[k] !== v) out.push(`mcp ${id} ${key} ${k}`);
    }
    const pt = Array.isArray(p.tools) ? p.tools : undefined, st = Array.isArray(s.tools) ? s.tools : undefined;
    if (pt && (!st || st.some(t => !pt.includes(t)))) out.push(`mcp ${id} tools`);
  }
  return out;
}

/** The consent step's lines for the servers that apply to these values: what runs, from where, and what the owner gives. */
export function mcpLines(c: { mcp?: unknown }, chosen: Record<string, unknown> = {}): { en: string[]; fr: string[] } {
  const en: string[] = [], fr: string[] = [];
  for (const [id, s] of Object.entries(mcpOf(c))) {
    if (!isObj(s) || (s.when && !holds(s.when, chosen))) continue;
    const name = mcpName(id, s), src = mcpSource(s), way = mcpWay(s);
    const asks = mcpSecrets(s).map(x => x.label);
    const runs = way === "url" ? { en: `connects to ${src}`, fr: `se branche sur ${src}` }
      : way === "program" ? { en: `runs a program of the plugin ${s.plugin} on this machine: ${src}`, fr: `lance un programme du plugin ${s.plugin} sur cette machine : ${src}` }
      : { en: `runs on this machine, from ${src}`, fr: `tourne sur cette machine, depuis ${src}` };
    en.push(`- MCP server ${name}: ${runs.en}.${asks.length ? ` Asks for: ${asks.map(l => (l as { en: string }).en).join(", ")} (kept in the runtime's secret store).` : ""}`);
    fr.push(`- Serveur MCP ${name} : ${runs.fr}.${asks.length ? ` Demande : ${asks.map(l => (l as { fr: string }).fr).join(", ")} (gardé dans le coffre à secrets du runtime).` : ""}`);
  }
  return en.length ? { en: ["Tools it connects to the agents:", ...en], fr: ["Outils branchés aux agents :", ...fr] } : { en, fr };
}

// ---------------------------------------------------------------- Alta's own server of an instance (RFC 0020 §6)

/** The id of the generated part that connects an instance's Alta server. */
export const ALTA_PART_ID = "alta";

/**
 * The agents of a chart that allow a tool of Alta's own server, each with those tools as its agents write them
 * (`mcp.alta.<tool>`, or an Alta tool Alta's server serves, `ALTA_SERVED`), a denied tool left out. Empty: the chart's
 * instances get no Alta server.
 */
export function altaToolsOf(c: { agents?: unknown }): { agent: string; tools: string[] }[] {
  const agents = Array.isArray(c?.agents) ? (c.agents as { id?: unknown; permissions?: { tools?: { allow?: unknown; deny?: unknown } } }[]) : [];
  const out: { agent: string; tools: string[] }[] = [];
  for (const a of agents) {
    if (typeof a?.id !== "string") continue;
    const deny = new Set(Array.isArray(a.permissions?.tools?.deny) ? (a.permissions!.tools!.deny as unknown[]).map(String) : []);
    const allow = Array.isArray(a.permissions?.tools?.allow) ? (a.permissions!.tools!.allow as unknown[]).map(String) : [];
    const tools = [...new Set(allow.filter(t => !deny.has(t) && (Object.hasOwn(ALTA_SERVED, t) || mcpToolsNamed([t]).some(([server]) => server === ALTA_SERVER))))];
    if (tools.length) out.push({ agent: a.id, tools });
  }
  return out;
}

/** Does an agent's tool (as the chart writes it) name the Alta tool `tool` of Alta's server (`knowledge.read`, or `mcp.alta.<name>`)? */
export function altaToolMatches(written: string, tool: string): boolean {
  if (written === tool) return true;
  const served = ALTA_SERVED[tool];
  const m = /^mcp\.alta\.([a-z0-9][a-z0-9_-]*)$/.exec(written);
  return !!m && (m[1] === served || `mcp.alta.${m[1]}` === tool);
}

/**
 * The generated part `alta` of a chart whose agents allow a tool of Alta's own server (RFC 0020 §6): executor
 * `alta.connect` (the install plan adds `chart`), proven by `alta-mcp { chart }`, undone by the runtime with the token
 * taken away. Comes before the chart's own parts. Undefined when no agent allows one, or the chart has a part `alta`.
 */
export function altaPart(c: { id?: unknown; agents?: unknown; parts?: { id?: string }[] }): { id: string; title: Text; do: string; args: Record<string, string>; undo: "auto"; proof: Check[] } | undefined {
  if (!altaToolsOf(c).length || (c.parts ?? []).some(p => p?.id === ALTA_PART_ID)) return undefined;
  return {
    id: ALTA_PART_ID,
    title: { en: "Connect Alta's tools", fr: "Brancher les outils d'Alta" },
    do: "alta.connect", args: {},
    undo: "auto" as const,
    proof: [{ type: "alta-mcp", ...(typeof c.id === "string" ? { chart: c.id } : {}) } as Check],
  };
}

/** The alive proof of the generated part `alta` (the guard reads it; a failure offers the part's step again). */
export function altaAlive(c: { id?: unknown; agents?: unknown; parts?: { id?: string }[]; proofs?: { alive?: { id?: string }[] } }): { id: string; check: Check; every: "1h"; part: string }[] {
  const p = altaPart(c);
  if (!p || (c.proofs?.alive ?? []).some(a => a?.id === ALTA_PART_ID)) return [];
  return [{ id: ALTA_PART_ID, check: p.proof[0], every: "1h" as const, part: ALTA_PART_ID }];
}
