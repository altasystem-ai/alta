// The runtime and its adapter (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md): the manifest of an adapter
// (`runtimes/<id>/runtime.json`), the closed list of capabilities a chart may ask of a runtime, and `checkRuntime`, the
// rules of a manifest (rule ids `runtime.*`). Pure: no disk, no network.

import type { Support } from "../platform/platform";
import { checkSupport } from "../platform/platform";
import { isRange, isVersion } from "../charts/semver";
import { PROVIDERS } from "../charts/needs";
import { REPAIR_KIND_IDS } from "../charts/repairs";
import { isAltaTool, isInnerTool, TOOLS, UNIT, type ToolsBlock } from "./tools";

/** A text in English and French, both required. */
export interface Text2 { en: string; fr: string }

export const RUNTIME_SCHEMA = "alta.runtime/0.1";
export const RUNTIME_ID = /^[a-z][a-z0-9-]{1,31}$/;

/** What a chart may ask of a runtime (closed, alta-runtime §2.1). */
export const RUNTIME_CAPABILITIES = [
  "agent.persistent", "agent.files", "skills", "schedule", "channel", "browser", "mcp", "multi-agent",
  "permissions.tools", "exec.allowlist", "mind.choice", "mind.local", "transcription",
] as const;
export type RuntimeCapability = (typeof RUNTIME_CAPABILITIES)[number];

/** How a runtime offers a capability: itself, through its adapter, or not at all. */
export type CapLevel = "native" | "assisted" | "none";
export const CAP_LEVELS: readonly CapLevel[] = ["native", "assisted", "none"];

/** The provider kinds of `provides` (alta-chart §4a). */
export const PROVIDE_KINDS = ["mind", "channel", "browser"] as const;
export type ProvideKind = (typeof PROVIDE_KINDS)[number];

export interface RuntimeManifest {
  schema: typeof RUNTIME_SCHEMA;
  id: string;
  title: Text2;
  /** The adapter's own version (semver). */
  adapter: string;
  /** The versions of the runtime program it speaks to (a Range of alta-chart §7). */
  runtime: string;
  /** `runtime-<id>`: the chart that installs it. */
  chart: string;
  hosts: Support;
  /** True: it runs on the machine and needs no online service of its own. */
  local: boolean;
  capabilities: Record<RuntimeCapability, CapLevel>;
  provides: Record<ProvideKind, string[]>;
  repairs: string[];
  /** How it gives the Alta tools (alta-runtime §6): its own units for each, the inner tools it always gives, MCP names. */
  tools: ToolsBlock;
  /** Where the runtime keeps its state on the machine (`~/` or absolute): its config, agents, workspaces (alta-runtime §2.3). */
  home: string;
  /** A named second install of the runtime on the same account, when the runtime has them (alta-runtime §2.3). */
  profile?: RuntimeProfile;
  /** Folders where the runtime keeps the programs it installs (`~/` allowed). */
  bin?: string[];
  /** The hosts its installer reaches (https; one leading "*." allowed). */
  installHosts?: string[];
  /** The runtime settings a step may change (`runtime.config-set`); never a credential. */
  settings?: string[];
  /**
   * The settings that keep the agents of one space from another's where the runtime has no per-agent switch for it
   * (alta-runtime §2, RFC 0020 §6): `{ <path of settings>: <value> }`. The plan of an instance of a space other than
   * `default` sets each one with `runtime.config-set` (its own card), and skips it once set.
   */
  separation?: Record<string, string>;
  /** The key of its private block in a chart (alta-runtime §7); default `x-<id>`. */
  extension?: string;
}

/**
 * How a runtime keeps a named second install on the same account (alta-runtime §2.3): `home` is the home of a profile,
 * with `{profile}` where its name goes (`~/.<runtime>-{profile}`); `env` the variable the runtime's program reads to
 * select it (`<RUNTIME>_PROFILE`), set on every program the server starts.
 */
export interface RuntimeProfile { home: string; env?: string }

/** A profile's name (alta-runtime §2.3). */
export const PROFILE_ID = /^[a-z][a-z0-9-]{0,31}$/;

export interface RuntimeProblem { id: string; at: string; msg: string; level?: "warning" }

const KEYS = ["$comment", "schema", "id", "title", "adapter", "runtime", "chart", "hosts", "local", "capabilities", "provides", "repairs", "tools", "home", "profile", "bin", "installHosts", "settings", "separation", "extension"];
const TOOL_KEYS = ["map", "always", "mcp"];
const PROFILE_KEYS = ["home", "env"];
/** A folder of `bin`: absolute or under the home (`~/`), no `..`. */
const binDir = (b: string) => /^(~\/|\/)/.test(b) && !b.split("/").includes("..") && !b.includes("\0");
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(s => typeof s === "string" && !!s);
const bothLangs = (t: unknown) => isObj(t) && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();

/** The key of a runtime's private block in a chart. */
/**
 * Where the runtime keeps its state (alta-runtime §2.3), as the manifest writes it (`~/` not expanded): its `home`, or,
 * with a profile, the profile's home with the name put in. Null when a profile is asked of a runtime that has none, or
 * the name is malformed. Pure.
 */
export function runtimeHome(m: Pick<RuntimeManifest, "home" | "profile">, profile?: string): { home: string; profile?: string; env?: string } | null {
  if (profile === undefined || profile === "") return { home: m.home };
  if (!PROFILE_ID.test(profile) || !m.profile) return null;
  return { home: m.profile.home.split("{profile}").join(profile), profile, ...(m.profile.env ? { env: m.profile.env } : {}) };
}

export const extensionKey = (m: Pick<RuntimeManifest, "id" | "extension">) => m.extension ?? `x-${m.id}`;

/** The problems of a manifest (empty: valid). */
export function checkRuntime(input: unknown): RuntimeProblem[] {
  const out: RuntimeProblem[] = [];
  const say = (id: string, at: string, msg: string) => out.push({ id, at, msg });
  if (!isObj(input)) return [{ id: "runtime.schema", at: "", msg: "a manifest is a JSON object" }];
  const m = input as Record<string, unknown>;
  if (m.schema !== RUNTIME_SCHEMA) say("runtime.schema", "schema", `schema must be ${RUNTIME_SCHEMA}`);
  for (const k of Object.keys(m)) if (!KEYS.includes(k)) say("runtime.unknown-key", k, `unknown key ${k}; a manifest accepts ${KEYS.slice(1).join(", ")}`);
  if (typeof m.id !== "string" || !RUNTIME_ID.test(m.id)) say("runtime.id", "id", "2 to 32 lower-case letters, digits and dashes, starting with a letter");
  else if (m.chart !== `runtime-${m.id}`) say("runtime.id", "chart", `the chart that installs it is runtime-${m.id}`);
  if (!bothLangs(m.title)) say("runtime.schema", "title", "a title in English and French");
  if (!isVersion(m.adapter)) say("runtime.version", "adapter", "the adapter's version, semver such as 0.1.0");
  if (!isRange(m.runtime)) say("runtime.version", "runtime", "a range such as \">=1.2.0\"");
  for (const x of checkSupport(m.hosts)) say("runtime.hosts", "hosts", x.replace(/^support(\.[\w-]+)*:? ?/, ""));
  if (typeof m.local !== "boolean") say("runtime.schema", "local", "true or false");
  // capabilities: every one of the closed list, each with a level
  if (!isObj(m.capabilities)) say("runtime.capabilities", "capabilities", "an object: every capability with its level");
  else {
    const caps = m.capabilities;
    for (const c of RUNTIME_CAPABILITIES) if (!(c in caps)) say("runtime.capabilities", `capabilities.${c}`, `${c} is missing: write native, assisted or none`);
    for (const [c, lv] of Object.entries(caps)) {
      if (c === "$comment") continue;
      if (!(RUNTIME_CAPABILITIES as readonly string[]).includes(c)) say("runtime.capabilities", `capabilities.${c}`, `${c} is not a capability (${RUNTIME_CAPABILITIES.join(", ")})`);
      else if (!(CAP_LEVELS as readonly unknown[]).includes(lv)) say("runtime.capabilities", `capabilities.${c}`, "native, assisted or none");
    }
  }
  // provides
  if (!isObj(m.provides)) say("runtime.provides", "provides", "{ mind: [], channel: [], browser: [] }");
  else for (const [k, xs] of Object.entries(m.provides)) {
    if (k === "$comment") continue;
    if (!(PROVIDE_KINDS as readonly string[]).includes(k)) { say("runtime.provides", `provides.${k}`, `${k} is not a provider kind (${PROVIDE_KINDS.join(", ")})`); continue; }
    if (!strings(xs)) { say("runtime.provides", `provides.${k}`, "a list of provider ids"); continue; }
    const ofKind = PROVIDERS.filter(p => (p.kind as string) === k).map(p => p.id);
    for (const x of xs) if (!ofKind.includes(x)) say("runtime.provides", `provides.${k}`, `${x} is not a provider of a ${k}${ofKind.length ? ` (${ofKind.join(", ")})` : ""}`);
  }
  // repairs
  if (!strings(m.repairs)) say("runtime.repairs", "repairs", "a list of repair kinds");
  else for (const r of m.repairs) if (!REPAIR_KIND_IDS.includes(r)) say("runtime.repairs", "repairs", `${r} is not a repair kind (${REPAIR_KIND_IDS.join(", ")})`);
  // tools: the Alta tools it gives, by its own units
  const t = m.tools;
  if (!isObj(t)) say("runtime.tools", "tools", "{ map: { <Alta tool>: unit or [units] }, always?, mcp? }");
  else {
    for (const k of Object.keys(t)) if (k !== "$comment" && !TOOL_KEYS.includes(k)) say("runtime.unknown-key", `tools.${k}`, `unknown key ${k}; tools accepts ${TOOL_KEYS.join(", ")}`);
    if (!isObj(t.map)) say("runtime.tools", "tools.map", "an object: each Alta tool it gives, with its own unit or units");
    else for (const [tool, units] of Object.entries(t.map)) {
      if (tool === "$comment") continue;
      if (!isAltaTool(tool)) { say("runtime.tools", `tools.map.${tool}`, `${tool} is not an Alta tool (alta-runtime §6)`); continue; }
      const us = typeof units === "string" ? [units] : units;
      if (!Array.isArray(us) || !us.length || us.some(u => typeof u !== "string" || !UNIT.test(u))) say("runtime.tools", `tools.map.${tool}`, "a unit, or a list of units: words such as read_file or web");
    }
    if (t.always !== undefined) {
      if (!strings(t.always)) say("runtime.tools", "tools.always", "a list of inner Alta tools");
      else for (const x of t.always) if (!isInnerTool(x)) say("runtime.tools", "tools.always", `${x} is not an inner tool: only those act on the agent alone (${TOOLS.filter(x => x.inner).map(x => x.id).join(", ")})`);
    }
    if (t.mcp !== undefined && (typeof t.mcp !== "string" || !t.mcp.includes("{server}") || !t.mcp.includes("{tool}") || !UNIT.test(t.mcp.split("{server}").join("s").split("{tool}").join("t"))))
      say("runtime.tools", "tools.mcp", "how it names an MCP tool, with {server} and {tool}, such as {server}__{tool}");
  }
  // home and profile: where the runtime keeps its state (§2.3)
  if (typeof m.home !== "string" || !binDir(m.home)) say("runtime.home", "home", "the folder where the runtime keeps its state, absolute or under ~/ (such as ~/.<runtime>)");
  if (m.profile !== undefined) {
    const p = m.profile;
    if (!isObj(p)) say("runtime.home", "profile", "{ home: \"~/.<runtime>-{profile}\", env?: \"<VARIABLE>\" }");
    else {
      for (const k of Object.keys(p)) if (k !== "$comment" && !PROFILE_KEYS.includes(k)) say("runtime.unknown-key", `profile.${k}`, `unknown key ${k}; profile accepts ${PROFILE_KEYS.join(", ")}`);
      if (typeof p.home !== "string" || !p.home.includes("{profile}") || !binDir(p.home))
        say("runtime.home", "profile.home", "the home of a profile, absolute or under ~/, with {profile} where its name goes (such as ~/.<runtime>-{profile})");
      if (p.env !== undefined && (typeof p.env !== "string" || !/^[A-Z][A-Z0-9_]{1,63}$/.test(p.env))) say("runtime.home", "profile.env", "the variable the runtime's program reads to select a profile, such as <RUNTIME>_PROFILE");
    }
  }
  if (m.bin !== undefined && (!strings(m.bin) || m.bin.some(b => !binDir(b)))) say("runtime.schema", "bin", "a list of folders, absolute or under ~/");
  if (m.installHosts !== undefined && (!strings(m.installHosts) || m.installHosts.some(h => !/^(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(h)))) say("runtime.schema", "installHosts", "a list of host names");
  if (m.settings !== undefined && !strings(m.settings)) say("runtime.schema", "settings", "a list of setting paths");
  if (m.separation !== undefined) {
    const sep = m.separation;
    const known = strings(m.settings) ? m.settings as string[] : [];
    if (!isObj(sep) || !Object.keys(sep).length) say("runtime.schema", "separation", "{ <path of settings>: <value> }, at least one");
    else for (const [k, v] of Object.entries(sep)) {
      if (!known.includes(k)) say("runtime.schema", `separation.${k}`, `${k} is not one of its settings: a setting it changes is listed in settings`);
      if (typeof v !== "string" || !v || v.length > 500) say("runtime.schema", `separation.${k}`, "a value, as runtime.config-set takes it (a text, 500 characters at most)");
    }
  }
  if (m.extension !== undefined && (typeof m.extension !== "string" || !/^x-[a-z][a-z0-9-]{1,31}$/.test(m.extension))) say("runtime.schema", "extension", "x-<id>");
  return out;
}
