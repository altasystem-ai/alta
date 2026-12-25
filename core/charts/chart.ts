// The Agent Chart (alta.chart/0.1, docs/standards/alta-chart-0.1.md): the one format of anything a person installs and
// configures on their own machine. A chart is data: it names executors, checks, sign-in tools and repair kinds from
// closed lists that live in code. Nothing in it is run as code, there is no templating language, and nothing is
// written before the owner agrees to a plan card.
//
// `checkChart(chart, env)` returns the problems, each written "<field>: <message> (<rule id>)"; empty means valid.
// The same function runs in `alta lint` and in the server before an install. `core/` reads no disk: the files of the
// chart folder are given by the caller (`env.files`).

import type { RequiredChart } from "./requires";
import { ownerChannelWarnings } from "./owner-channel";
import type { Text } from "../steps/text";
import { appCheckType, checkProblems, PART_INPUTS, type Check } from "../steps/checks";
import { choiceLookProblems, choicesFor, type Step } from "../steps/step";
import { AGENT_ROLES, type AgentRole } from "../platform/entities";
import { checkSupport, hostedLevel, HOST_CONDS, isHostCond, isPerOSTable, onHost, REF_HOST_IDS, REF_HOSTS, supports, type Host, type HostCond, type OS, type PerOS, type Support } from "../platform/platform";
import { checkResources, missing, SMALLEST_MACHINE, type Resources } from "../platform/resources";
import { EXECUTORS, paramKind, paramValues, type Capability, type ExecutorInfo } from "../runs/executors";
import { paramProblems, pathProblems, looksSecret, TIME } from "../runs/inputs";
import { defaultFlow, FLOW_NEEDS, signinArgsProblems, signinTool, SIGNIN_TOOL_IDS, type SigninFlow } from "../runs/signin";
import { CHART_ID, checkSource, type ChartSource } from "./catalog";
import { CHART_EVENT_NAME, chartOfEvent, EVENT_KEY, MAX_CHART_EVENTS, MAX_EVENT_KEYS, type ChartEventDecl } from "../events/events";
import { checkFlow } from "../flows/flow";
import { isRange, isVersion } from "./semver";
import { fromsOf, groupProblems, ideasProblems, holds, isRef, refOf, valueFits, valueProblems, valueSource, whenProblems, type Value, type ValueGroup, type When } from "./values";
import { REPAIR_KIND_IDS, repairKind, type Repair } from "./repairs";
import { MAX_AUTOMATION_TEXT } from "../automations/automation";
import { externalProblems, externalWidenings, hostProblems, httpsUrlProblem, type External, type Locality } from "./external";
import { RUNTIME_IDS, RUNTIMES, runtimeById } from "../runtimes/registry";
import { altaToolFor, isAltaTool, toolsFloor } from "../runtimes/tools";
import { RUNTIME_NEED_KEYS } from "../runtimes/select";
import { extensionProblems, type ExtensionValidator } from "./extensions";
import { chartPluginProblems, expandedOf, withPlugins, writtenOf, type ChartPlugin } from "../plugins/expand";
import { pluginsIn } from "../plugins/files";
import { altaPart, mcpParts, mcpProblems, mcpWidenings, type McpServers } from "./mcp";
import { chartRequires, chartRoles, chartSpaceProblems, chartUses, DEFAULT_SPACE, isRole, type ChartSpace } from "../spaces/spaces";
import { chartProjectProblems, isProjectChart, projectMarkProblems, PROJECT_RENDER_NAMES } from "../projects/chart";
import { connectsProblems, type Connects } from "./connects";
import { bundleProblems, isBundle } from "./bundle";
import { knowledgeProblems, knowledgeToolFor, knowledgeWidenings, requirableBlocks, type Knowledge } from "./knowledge";
import { outputProblems, type Output } from "./output";
import { PERSONALIZE_KEYS, personalizeProblems, type Personalize } from "./personalize";
import { THREAD_MCP_NAMES, threadsProblems, threadsWidenings } from "./threads";
import type { AgentThreads } from "../threads/thread";
import { ASKED_KINDS, askedNeeds, withAsked } from "./asked";
import { candidates, checkNeedRefs, choiceProvider, fitting, inferredKind, isNeedRef, NO_PROVIDER, MAX_SITES, MIND_TIERS, mindOfModel, NEED_FEATURES, NEED_ID, NEED_KEYS, NEED_KINDS, needKindOf, needRefOf, needsOf, provider, PROVIDERS, providersOf, resolveCheckNeeds, withCheckArg, sitesOf, type NeedDecl, type NeedKind, type NeedOf } from "./needs";

export const CHART_SCHEMA = "alta.chart/0.1";

/**
 * The chart's own skills an agent gets for the chosen values (§9, RFC 0027): the slugs its entry lists, in its order,
 * each one a skill `{ slug, path }` of the chart whose `when` holds. A skill whose `when` does not hold is not wanted:
 * not given, not checked, not missing.
 */
export function agentSkills(chart: { agents?: unknown; skills?: unknown }, agent: unknown, chosen: Record<string, unknown> = {}): string[] {
  const entry = (Array.isArray(chart.agents) ? chart.agents : []).find(a => a?.id === agent) as { skills?: unknown } | undefined;
  const own = (Array.isArray(chart.skills) ? chart.skills : []) as { slug?: unknown; when?: When }[];
  return (Array.isArray(entry?.skills) ? entry.skills : []).filter((slug): slug is string => {
    const s = own.find(x => x?.slug === slug);
    return !!s && holds(s.when, chosen);
  });
}

export type ChartKind = "agent" | "team" | "module" | "package" | "skill" | "system" | "runtime" | "content" | "bundle";
export const CHART_KINDS: readonly ChartKind[] = ["agent", "team", "module", "package", "skill", "system", "runtime", "content", "bundle"];
/**
 * A content chart (kind `content`) is data for an app and nothing else: its extensions (§3a). It has no part, agent,
 * sign-in or need, asks for no capability, writes nothing on the machine, and is local by construction.
 */
export const isContentChart = (c: { kind?: unknown } | null | undefined): boolean => c?.kind === "content";
export const RESERVED_IDS = ["tests", "docs", "index"];
/** Id prefixes kept for Alta's own charts (origin "alta") and the official repository's official publishers
 *  (docs/oss/MARKETPLACE-MODERATION.md#ids). The charts repository's check-pr keeps the same list. */
export const RESERVED_PREFIXES = ["alta-", "core-", "openclaw-", "claude-", "official-"] as const;
export const reservedPrefix = (id: string): string | undefined => RESERVED_PREFIXES.find(p => id.startsWith(p));

/** The connection executors a sign-in may use: they declare `secret` and connect an account or a device. */
export const SIGNIN_EXECUTORS = ["signin.cli", "setup.other-signin", "channel.connect", "channel.pair-approve", "connector.connect", "tablet.pair", "flow.secret"] as const;
/** A flow a chart ships: the folder `flows/<flow id>` of the chart. */
export const CHART_FLOW = /^flows\/([a-z][a-z0-9-]{1,40})$/;
export const MAX_CHART_FLOWS = 8;

/**
 * `{{name}}` marks the engine replaces in an agent's text files when it renders the workspace (alta-chart §9, "Render
 * marks"): the owner marks always get a value on any machine; an engine mark only on a machine the engine set up, else
 * it stays as written (`chart.render-engine`, a warning in a community chart).
 */
export const OWNER_RENDER_NAMES = ["owner_slug", "owner_display", "language", "timezone", "home", "space", "space_title"] as const;
export const ENGINE_RENDER_NAMES = ["agents", "engine", "os_repo", "model_primary", "template_ref", "telegram_group", "telegram_topic"] as const;
/** The marks of a project instance (RFC 0029 §3): `project`, `project_title`; `project_path` only for executors (`chart.project-mark`). */
export { PROJECT_RENDER_NAMES };
export const RENDER_NAMES = [...OWNER_RENDER_NAMES, ...ENGINE_RENDER_NAMES, ...PROJECT_RENDER_NAMES] as const;
export const HOOK_KINDS = ["value", "section", "record", "addendum", "extend"] as const;
/**
 * Check types of the protocol a chart's proof may not name: `answer` is the owner's answer, held by the renderer, not
 * a state of the machine. A check type an app registered (core/steps/checks.ts) is refused in a proof too: it reads what
 * the app holds. A proof names the server's read-only checks (and `host`).
 */
export const NOT_A_PROOF = ["answer"];
/**
 * Check types that cost nothing (an `alive` proof may only use these): no model call, no network beyond 127.0.0.1 and
 * the tools' own status commands.
 */
export const CHEAP_CHECKS = ["identity", "module", "automation", "config", "file", "skill", "mcp", "service", "bin", "signin", "model", "permission", "channel", "account", "backup", "disk", "part", "host", "agent", "chart", "need", "runtime", "alert", "embeddings", "memory", "database", "project", "instructions", "automations", "flow-secret"];

export type Duration = string;
const DURATION = /^(\d{1,4})(s|m|h|d)$/;
/** Seconds of a duration ("5m", "1h", "26h", "7d"), or null. */
export function durationS(d: unknown): number | null {
  const m = typeof d === "string" ? DURATION.exec(d) : null;
  return m ? +m[1] * { s: 1, m: 60, h: 3600, d: 86400 }[m[2] as "s"] : null;
}

export interface Signin {
  use: (typeof SIGNIN_EXECUTORS)[number];
  args?: Record<string, string | number | boolean>;
  proof: Check;
  why: Text;
  optional?: boolean;
  when?: When;
  requires?: string[];
}
export interface Permissions {
  tools: { allow: string[]; deny: string[] };
  exec?: { mode: "deny" | "allowlist"; allow?: { bin: string }[] };
  /** Channels it may write to: a pinned kind (telegram, whatsapp, slack, discord) or a channel need ("need:<id>"). */
  channels?: string[];
}
export interface ChartAgent {
  id: string; name: Text; emoji?: string; role?: AgentRole; domain?: string;
  /** One sentence of what the agent does, so an interface shows words (§9). */
  summary?: Text;
  files: string[];
  /** A mind need ("need:<id>"), or a pinned form: a value, an engine decision, an exact model. */
  model: string | { from: string } | { decision: string } | { id: string };
  fallbacks?: string[];
  /** A channel need ("need:<id>"), or a pinned channel. */
  channel?: string | { kind: "telegram" | "whatsapp" | "none"; session?: string };
  permissions: Permissions;
  wake?: string[];
  /** The chart's own skills this agent gets in its workspace: slugs of `skills[]` entries `{ slug, path }` (§9). */
  skills?: string[];
  /** The chart's plugins this agent gets: names of `plugins` (§10b). Their skills and servers' tools are added to its own. */
  plugins?: string[];
  /** Never written by a chart: this entry is the machine's main agent (core/plugins/expand.ts). */
  on?: "main";
  watch?: { function: string; controller: string; mother: string; watches: string[] };
  instance?: string[];
  when?: When;
  /** Origin alta only: what the engine's render of a core agent needs beyond these fields (its own contract). */
  engine?: Record<string, unknown>;
  /** Whom it may open a thread with, who may open one with it, the work it takes (§9, RFC 0023). */
  threads?: AgentThreads;
}
/**
 * The runtime's own main agent, as a system chart describes it (§9, "The main agent"). A closed object: `name` (a Text
 * or a reference "$<id>" to one text value) and `requires` (the parts its generated part `main` comes after). Written so that it can take more fields later (a mind need,
 * `model: "need:<id>"`) without breaking a chart.
 */
export interface MainAgent {
  name?: Text | string;
  /** What the generated part `main` requires: the chart's part that sets the main agent up, as a part's `requires`. */
  requires?: string[];
  /** The role the main agent holds in the space `default` (`{ "default": "lead" }`, RFC 0032). */
  roles?: Record<string, string>;
}
/** The fields `main` accepts. */
export const MAIN_KEYS = ["name", "requires", "roles"] as const;

export interface Automation {
  key: string; title: Text; agent: string;
  /** Required unless an `x-<runtime>` block starts it (alta-runtime §7). */
  schedule?: { cron: string; tz: string } | { daily: string } | { every: Duration };
  message: string;
  /** The edition of the chart's `output` it makes (§9b). */
  edition?: string;
  spends: "none" | "model";
  /** Installed without it on a runtime that cannot schedule (alta-runtime §5.3). */
  optional?: true;
  when?: When;
  /** What only that runtime does (alta-runtime §7): `{ trigger: "automations/<key>.trigger.js" }`, origin alta only. */
  [ext: `x-${string}`]: { trigger?: string } | undefined;
}
/** How a service with a port answers (§9): `http` an HTTP request, `tcp` a plain connection (a queue, a database). */
export const SERVICE_PROTOCOLS = ["http", "tcp"] as const;
export interface Service { id: string; label: PerOS<string>; port?: number; protocol?: (typeof SERVICE_PROTOCOLS)[number]; health?: Check; when?: When }
export interface Hook { kind: (typeof HOOK_KINDS)[number]; contract: 1; doc: string; args?: unknown; pattern?: string; default?: unknown; target?: string; field?: string; maxLines?: number; timeoutS?: number; heading?: string; when?: "render" }
export type Package =
  | { type: "chart" }
  | { type: "alta-module"; scripts: PerOS<{ install: string; check: string; checkArgs?: string[]; selftest?: string; download?: string }>; module?: Record<string, unknown> }
  | { type: "skill"; ref: string; version: string; sha256: string }
  | { type: "data" };
/** At most this many files in a part's `downloads`. */
export const MAX_DOWNLOADS = 16;
export interface ChartPart {
  id: string; title?: Text; do: string;
  args?: Record<string, string | number | boolean>;
  requires?: string[];
  when?: When;
  /** Where this part exists (core/platform/platform.ts `HostCond`): absent, everywhere. Elsewhere it counts as done for `requires`. */
  host?: HostCond;
  resources?: Resources;
  /** What it downloads: files under `~/`, there once the download is whole. All of them there, the add says nothing is left to download. */
  downloads?: string[];
  undo?: "auto" | "command" | "archive" | "none";
  /** More careful than the machine's repair policy, never less: what this part installed is asked, unless the owner gave a standing grant. Absent: the machine's policy. */
  repair?: "ask";
  proof: Check[];
}
/** `part`: the part of this chart the proof watches (its failure offers that part's step); absent, the machine's policy applies. */
export interface AliveProof {
  id: string;
  /** What the proof says, in words; without it, the standard sentence of its check type (§12). */
  title?: Text;
  check: Check; every?: Duration; grace?: number; when?: When; repair?: string[]; part?: string }
export interface Proofs { installed?: Check[]; ready: Check[]; alive?: AliveProof[] }
export interface Requires { alta?: string; runtime?: Record<string, string>; charts?: RequiredChart[] }

export type ChartPrivacy = "personal" | "shareable";
/** The kinds that may say `privacy`: what holds an owner's own words (agents, teams) or code they may share. */
export const PRIVACY_KINDS: readonly ChartKind[] = ["agent", "team", "module", "package", "skill"];
/** A chart's privacy: `shareable` only when it says so; absent means `personal`. */
export const chartPrivacy = (c: { privacy?: unknown }): ChartPrivacy => (c?.privacy === "shareable" ? "shareable" : "personal");

/** What a shareable chart must not hold (pure): each finding names the rule, never the text it found. */
const HOME_PATH = /(^|[^A-Za-z0-9_.~-])(\/Users\/|\/home\/|[A-Za-z]:\\Users\\)(?!Shared\b)[A-Za-z0-9._-]+/;
const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g;
const EXAMPLE_MAIL = /@(?:[A-Za-z0-9-]+\.)*(example\.(com|org|net)|[A-Za-z0-9-]+\.(invalid|example|test))$/i;
const TOKENISH = /[A-Za-z0-9_-]{32,}/g;
const tokenLike = (s: string) => (s.match(TOKENISH) ?? []).some(t => /[A-Z]/.test(t) && /[a-z]/.test(t) && /[0-9]/.test(t));
export function privacyFindings(text: string, keywords: readonly RegExp[] = []): string[] {
  const out: string[] = [];
  if (looksSecret(text)) out.push("chart.privacy-secret");
  if (tokenLike(text)) out.push("chart.privacy-token");
  if (HOME_PATH.test(text)) out.push("chart.privacy-home-path");
  if ((text.match(EMAIL) ?? []).some(m => !EXAMPLE_MAIL.test(m))) out.push("chart.privacy-email");
  if (keywords.some(k => { k.lastIndex = 0; return k.test(text); })) out.push("chart.privacy-keyword");
  return out;
}
/** A file whose name says it holds secrets: `.env` (never its `.env.example`), a private key, a key store. */
export const SECRET_FILE = /(^|\/)(\.env(?!\.(example|sample|template)$)(\.[^/]*)?|\.netrc|\.npmrc|\.pypirc|id_(rsa|dsa|ecdsa|ed25519)|[^/]+\.(pem|key|p12|pfx|jks|keystore|kdbx|mobileprovision))$/i;
/** The files read as text: their size is bounded even when a caller gave no text of one too big to read. */
const TEXT_FILE = /\.(md|json|txt|toml|ya?ml|sh|py|js|mjs|ts)$/i;
const PRIVACY_WHAT: Record<string, string> = {
  "chart.privacy-secret": "something that looks like a secret (a key, a password, a token)",
  "chart.privacy-token": "a long token-shaped string (letters and digits mixed, 32 characters or more)",
  "chart.privacy-home-path": "an absolute path in someone's home folder (/Users/<name>, /home/<name>): write ~/ instead",
  "chart.privacy-email": "an e-mail address (only example.com, example.org, example.net or a .invalid, .example or .test domain may appear)",
  "chart.privacy-keyword": "a word of your private keyword list",
};

/** Categories a chart may be listed under (closed, at most 3 per chart). */
export const CHART_CATEGORIES = ["assistant", "writing", "research", "media", "home", "work", "developer", "system"] as const;
export type ChartCategory = (typeof CHART_CATEGORIES)[number];
/** Who publishes a chart: never an e-mail. */
export interface Publisher { id: string; name: string; url?: string }
/** SPDX identifiers most charts use; `LicenseRef-<name>` names the author's own terms. Others are a warning, not an error. */
export const SPDX_COMMON = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MPL-2.0", "GPL-2.0-only", "GPL-2.0-or-later", "GPL-3.0-only", "GPL-3.0-or-later",
  "LGPL-2.1-only", "LGPL-2.1-or-later", "LGPL-3.0-only", "LGPL-3.0-or-later", "AGPL-3.0-only", "AGPL-3.0-or-later", "EPL-2.0", "CC0-1.0", "CC-BY-4.0", "CC-BY-SA-4.0",
  "CC-BY-NC-4.0", "Unlicense", "0BSD", "Zlib", "BSL-1.0", "BUSL-1.1", "FSL-1.1-ALv2", "FSL-1.1-MIT", "Elastic-2.0", "PolyForm-Noncommercial-1.0.0", "PolyForm-Shield-1.0.0"] as const;
const SPDX_EXCEPTIONS = ["Classpath-exception-2.0", "LLVM-exception"];
/** Is a license an SPDX expression of the common identifiers (AND, OR, WITH, parentheses, LicenseRef-…)? */
export function isSpdx(license: unknown): boolean {
  if (typeof license !== "string" || !license.trim()) return false;
  const toks = license.replace(/[()]/g, " ").trim().split(/\s+/);
  let expectId = true;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (expectId) {
      if (!(SPDX_COMMON as readonly string[]).includes(t.replace(/\+$/, "")) && !/^LicenseRef-[A-Za-z0-9.-]+$/.test(t)) return false;
      expectId = false;
    } else if (t === "AND" || t === "OR") expectId = true;
    else if (t === "WITH") { if (!SPDX_EXCEPTIONS.includes(toks[++i] ?? "")) return false; }
    else return false;
  }
  return !expectId;
}

/** `ready` (default), `draft` (listed, refused at install) or `soon` (announced: listed, never installable, RFC 0019). */
export const CHART_STATUSES = ["ready", "draft", "soon"] as const;
export type ChartStatus = (typeof CHART_STATUSES)[number];
/**
 * One preview of a chart (RFC 0019): a picture or a short sound of what it makes, a file of the chart folder that is
 * shown or played, never run. `when` follows the choice being made (a value, or the provider a need is bound to).
 */
/** `file` is one path, or one per language (`{ en, fr }`) when what it shows is written in words. */
export interface ChartPreview { file: Text; caption: Text; when?: When }
export const PREVIEW_KEYS = ["$comment", "file", "caption", "when"] as const;
/** At most this many previews; a picture weighs at most 512 KB, a sound 1 MB (about 30 seconds). */
export const MAX_PREVIEWS = 6;
export const PREVIEW_IMAGE = /\.(png|webp)$/i;
export const PREVIEW_AUDIO = /\.(opus|mp3)$/i;
export const PREVIEW_IMAGE_MAX = 512 * 1024;
export const PREVIEW_AUDIO_MAX = 1024 * 1024;
/** A preview's kind, from its file's extension; undefined when it is neither a picture nor a sound. */
export const previewKind = (file: unknown): "image" | "audio" | undefined =>
  typeof file !== "string" ? undefined : PREVIEW_IMAGE.test(file) ? "image" : PREVIEW_AUDIO.test(file) ? "audio" : undefined;

export interface Chart {
  schema: typeof CHART_SCHEMA;
  id: string; version: string; kind: ChartKind; status?: ChartStatus;
  title: Text; summary: Text; why?: Text; author: string; license: string; price: "free" | "paid";
  origin: "alta" | "community"; verified?: boolean; source?: ChartSource;
  /** Who may see it: `personal` (the default: the owner's own, kept private) or `shareable` (may be published). */
  privacy?: ChartPrivacy;
  /** What it needs of the network at run time (§8, "External services and locality"). Absent: not declared. */
  locality?: Locality;
  /** The online services it talks to. */
  external?: External;
  publisher?: Publisher;
  /** A connector (§3c, RFC 0031): what installing it connects the machine to. Never listed as a card. */
  connects?: Connects;
  homepage?: string;
  keywords?: string[];
  categories?: ChartCategory[];
  /** A .png or .webp file of the chart, 256 KB at most. */
  icon?: string;
  /** What changed in this version, in plain words. */
  changes?: Text;
  /** What the chart makes, shown before it is added (RFC 0019): files of the chart, each following a choice or not. */
  previews?: ChartPreview[];
  support: Support; resources?: Resources;
  requires?: Requires;
  capabilities: Capability[];
  /** What it needs, by kind (a mind, a channel), bound by the owner to a provider (section "Needs"). */
  needs?: Record<string, NeedDecl>;
  values?: Record<string, Value>;
  /** Values shown together: one screen of the add, one block of the chart's page (RFC 0055). */
  groups?: ValueGroup[];
  signins?: Record<string, Signin>;
  agents?: ChartAgent[];
  /** `title`: the skill's name in words; without it, the name written in its `SKILL.md` (§9). `when`: a skill of its
   *  own that its agents get only while a value holds (a mission turned on); a pinned skill's part has its own `when`. */
  skills?: (({ slug: string; path: string; when?: When; /** The plugin it comes from, and whether it holds programs: never written by a chart. */ plugin?: string; programs?: true } | { ref: string; version: string; sha256: string }) & { title?: Text })[];
  automations?: Automation[];
  /** The events its agents and programs say (alta-event-0.1): each is `chart.<chart id>.<name>` on the machine. */
  events?: ChartEventDecl[];
  /** The flows it ships (alta-flow-0.1): folders of the chart, `flows/<flow id>`, each added by a part `flow.add`. */
  flows?: string[];
  /** The knowledge of its space (alta-knowledge-0.1 §3): the blocks its agents may propose, the blocks they read, the kinds of documents they write. */
  knowledge?: Knowledge;
  /** What an agent settles with the owner in a conversation once the chart is installed (RFC 0056). */
  personalize?: Personalize;
  /** What it makes, in blocks Alta lays out: a page, a message, a speech (RFC 0057). */
  output?: Output;
  services?: Service[];
  uses?: string[];
  /** Local models the chart pulls (the targets of its `model.pull` repairs). */
  models?: string[];
  hooks?: Record<string, Hook>;
  package?: Package;
  /** The MCP servers it gives its agents (§10a): each installed by a generated part `mcp-<server>`. */
  mcp?: McpServers;
  /** The Agent Plugins it gives its agents (§10b), each in its folder `plugins/<name>/`. */
  plugins?: Record<string, ChartPlugin>;
  parts: ChartPart[];
  proofs: Proofs;
  repairs?: Repair[];
  /** Kind `runtime` only: the adapter this chart installs (alta-runtime §8). */
  runtime?: string;
  /** Kind `system` only: the runtime's own main agent, which the runtime already has (never created nor removed). */
  main?: MainAgent;
  /** Data for apps, by app id (§3a): read by the app that registers it, never by the protocol; never run. */
  extensions?: Record<string, Record<string, unknown>>;
  /** Installed per space or once per machine, and the roles it gives its agents in its space (§3b, RFC 0020). */
  space?: ChartSpace;
  review?: { reviewer?: { at: string; verdict: "pass" | "warn"; note?: Text }; guardian?: { at: string; touches: string[] } };
}

/** One file of the chart folder, as the caller read it: its size, its text when it is a text file, and whether it is a link that leaves the folder. */
export interface ChartFile {
  size: number; text?: string; escapes?: boolean;
  /** A file of a plugin whose first bytes are those of a program (core/plugins/plugin.ts `runs`). */
  runs?: boolean;
}

export interface ChartEnv {
  /** Executors this build knows (default: the closed list). */
  executors?: readonly ExecutorInfo[];
  /** The validators of the extensions this reader knows (default: those registered, core/charts/extensions.ts). */
  extensions?: readonly ExtensionValidator[];
  /** What the caller gives each app's validator, by app id (opaque to the protocol: an app's own environment). */
  apps?: Record<string, unknown>;
  /** The files of the chart folder, by relative path ("chart.json", "agents/brief/SOUL.md"…). Absent: files are not checked. */
  files?: Record<string, ChartFile>;
  /** The name of the folder that holds chart.json (must equal the id). */
  folder?: string;
  /** Other charts known (installed, or of the same catalog): for cycles of `requires.charts` and services. */
  others?: readonly (Pick<Chart, "id" | "requires" | "services"> & Partial<Pick<Chart, "kind" | "version" | "space" | "hooks" | "agents">>)[];
  /** The owner's private keyword list (one expression per line of their local file), applied to a shareable chart. */
  privacyKeywords?: readonly RegExp[];
}

/** A problem, before it is written as one line. */
export interface ChartProblem { rule: string; field: string; msg: string; level?: "warning" }
export const formatChartProblem = (p: ChartProblem) => `${p.field || "chart"}: ${p.msg} (${p.rule})`;
/** The rule id at the end of a problem line, or undefined. */
export const chartRuleOf = (line: string) => /\(([a-z][a-z0-9-]*\.[a-z0-9-]+)\)$/.exec(line)?.[1];

const KEYS: Record<string, readonly string[]> = {
  chart: ["$comment", "schema", "id", "version", "kind", "status", "title", "summary", "why", "author", "license", "price", "origin", "verified", "source", "privacy", "locality", "external", "publisher", "homepage", "keywords", "categories", "icon", "changes", "previews", "support", "resources", "requires", "capabilities", "needs", "values", "groups", "signins", "agents", "skills", "automations", "events", "flows", "services", "uses", "models", "hooks", "package", "mcp", "plugins", "parts", "proofs", "repairs", "runtime", "main", "extensions", "review", "space", "knowledge", "connects", "personalize", "output"],
  value: ["$comment", "kind", "label", "hint", "required", "default", "from", "suggest", "ideas", "min", "max", "pattern", "choices", "when"],
  group: ["$comment", "id", "title", "lead", "values", "ask", "advanced"],
  signin: ["$comment", "use", "args", "proof", "why", "optional", "when", "requires"],
  preview: PREVIEW_KEYS,
  personalize: PERSONALIZE_KEYS,
  agent: ["$comment", "id", "name", "summary", "emoji", "role", "domain", "files", "model", "fallbacks", "channel", "permissions", "wake", "skills", "plugins", "watch", "instance", "when", "engine", "threads"],
  permissions: ["$comment", "tools", "exec", "channels"],
  automation: ["$comment", "key", "title", "agent", "schedule", "message", "edition", "spends", "optional", "when"],
  event: ["$comment", "name", "title", "needs", "may"],
  service: ["$comment", "id", "label", "port", "protocol", "health", "when"],
  hook: ["$comment", "kind", "contract", "doc", "args", "pattern", "default", "target", "field", "maxLines", "timeoutS", "heading", "when"],
  part: ["$comment", "id", "title", "do", "args", "requires", "when", "host", "resources", "downloads", "undo", "repair", "proof"],
  proofs: ["$comment", "installed", "ready", "alive"],
  alive: ["$comment", "id", "title", "check", "every", "grace", "when", "repair", "part"],
  repair: ["$comment", "id", "kind", "args", "title", "suggest"],
  requires: ["$comment", "alta", "runtime", "charts"],
  requiredChart: ["$comment", "id", "version", "optional", "when"],
  main: ["$comment", ...MAIN_KEYS],
};

const PART_ID = /^[a-z][a-z0-9-]{0,31}$/;
const AUTOMATION_KEY = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const SERVICE_ID = /^[a-z][a-z0-9-]{1,31}$/;
const MODEL_ID = /^[a-z0-9][a-z0-9-]*\/[A-Za-z0-9._:-]+$/;
const LOCAL_MODEL = /^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$/;
const SECRET_ARG = /^(token|key|code|password|secret)$/;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const bothLangs = (t: unknown) => isObj(t) && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();

/**
 * What a chart carries for apps (its `extensions`, §3a): their words speak in the app's own voice and are checked by
 * the app's validator, not as the chart's texts.
 */
const PIECES: readonly string[] = ["extensions"];
/** Every Text of a chart (any `{ en, fr }` object outside its extensions), with its field, in the order of the file. */
export function chartTexts(c: unknown): [string, { en: string; fr: string }][] {
  const out: [string, { en: string; fr: string }][] = [];
  const walk = (x: unknown, at: string) => {
    if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${at}[${i}]`));
    else if (isObj(x)) {
      if (typeof x.en === "string" && typeof x.fr === "string") out.push([at, { en: x.en, fr: x.fr }]);
      for (const [k, v] of Object.entries(x)) if (!(at === "" && PIECES.includes(k))) walk(v, at ? `${at}.${k}` : k);
    }
  };
  walk(c, "");
  return out;
}
/** French words that say tu or vous to the reader (whole words, any case), and the elision t' (t'écrit, T'envoie). */
const FR_ADDRESS = /(?<![\p{L}\p{N}_])(?:t['’](?=\p{L})|(?:tu|te|ton|ta|tes|toi|vous|votre|vos)(?![\p{L}\p{N}_'’]))/giu;
/** English words that speak to the reader. */
const EN_ADDRESS = /(?<![\p{L}\p{N}_'’])(?:you|your|yours|yourself)(?![\p{L}\p{N}_'’])/giu;
/**
 * The words of a Text that address the reader (§3, "Texts address nobody"): French tu and vous (an error), English
 * you and your (a warning). Empty: the text addresses nobody.
 */
export function addressWords(t: { en?: unknown; fr?: unknown }): { fr: string[]; en: string[] } {
  const all = (s: unknown, re: RegExp) => (typeof s === "string" ? [...s.matchAll(re)].map(m => m[0]) : []);
  return { fr: all(t.fr, FR_ADDRESS), en: all(t.en, EN_ADDRESS) };
}
const SIZE = { json: 256 * 1024, text: 256 * 1024, total: 20 * 1024 * 1024 };
const PUBLISHER_ID = /^[a-z0-9][a-z0-9-]{1,38}$/;
const KEYWORD = /^[a-z0-9][a-z0-9-]{1,23}$/;
const ICON_MAX = 256 * 1024;

/** A path inside the chart: relative, with `/`, never `..`, never absolute. */
export const safePath = (p: unknown) => typeof p === "string" && !!p && !p.startsWith("/") && !p.includes("\\") && !p.split("/").some(s => s === ".." || s === "") && !/^[a-z]:/i.test(p);

/**
 * The folder of Alta's charts that are a whole folder of the Alta OS repository, not named after their id: the system
 * chart (found by its kind `system`) is `engine/`, the core agents `agents/`. Undefined for any other chart.
 */
export const rootFolder = (c: Pick<Chart, "id" | "kind" | "origin">): string | undefined =>
  c.origin !== "alta" ? undefined : c.kind === "system" ? "engine" : c.id === "core-agents" ? "agents" : undefined;
/** Where an agent's files are, in its chart folder: agents/<id>/, or <id>/ for the core agents (the folder agents/ itself). */
export const agentDir = (c: Pick<Chart, "id" | "origin">, agent: string) => (c.origin === "alta" && c.id === "core-agents" ? `${agent}/` : `agents/${agent}/`);

/** Every path a chart names, with the field that names it. */
function pathsOf(c: Chart): [string, string][] {
  const out: [string, string][] = [];
  (c.agents ?? []).forEach((a, i) => {
    for (const [j, f] of (Array.isArray(a?.files) ? a.files : []).entries()) out.push([`agents[${i}].files[${j}]`, `${agentDir(c, a.id)}${f}`]);
    for (const [j, x] of (a?.permissions?.exec?.allow ?? []).entries()) out.push([`agents[${i}].permissions.exec.allow[${j}].bin`, `${agentDir(c, a.id)}${x?.bin}`]);
  });
  (c.skills ?? []).forEach((s, i) => { if (isObj(s) && "path" in s) out.push([`skills[${i}].path`, String(s.path)]); });
  (c.automations ?? []).forEach((a, i) => {
    out.push([`automations[${i}].message`, String(a?.message)]);
    for (const [k, x] of Object.entries(isObj(a) ? a : {})) if (k.startsWith("x-") && isObj(x) && x.trigger !== undefined) out.push([`automations[${i}].${k}.trigger`, String(x.trigger)]);
  });
  if (isObj(c.personalize) && "about" in c.personalize) out.push(["personalize.about", String(c.personalize.about)]);
  if (isObj(c.output) && isObj(c.output.page) && "theme" in c.output.page) out.push(["output.page.theme", String(c.output.page.theme)]);
  const pk = c.package;
  if (pk?.type === "alta-module" && isObj(pk.scripts)) {
    const rows = isPerOSTable(pk.scripts) && !("install" in pk.scripts) ? Object.entries(pk.scripts) : [["*", pk.scripts]];
    for (const [os, s] of rows as [string, Record<string, unknown>][]) for (const k of ["install", "check", "selftest", "download"]) if (s?.[k] !== undefined) out.push([`package.scripts${os === "*" ? "" : `.${os}`}.${k}`, String(s[k])]);
  }
  return out;
}

/** The structured problems of a chart (and its warnings, `level: "warning"`). */
export function chartProblems(input: unknown, env: ChartEnv = {}): ChartProblem[] {
  const out: ChartProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field, msg });
  const warn = (rule: string, field: string, msg: string) => out.push({ rule, field, msg, level: "warning" });
  if (!isObj(input)) return [{ rule: "chart.schema", field: "", msg: "a chart is a JSON object" }];
  const written = writtenOf(input) as Chart;
  if (written.schema !== CHART_SCHEMA) return [{ rule: "chart.schema", field: "schema", msg: `schema must be ${CHART_SCHEMA}` }];
  // What the author wrote of the plugins first, then the chart with what they bring (§10b).
  for (const x of chartPluginProblems(written, env.files)) (x.level === "warning" ? warn : say)(x.rule, x.field, x.msg);
  const c = env.files ? withPlugins(written, pluginsIn(env.files)) : written;
  const plugged = expandedOf(c) ?? {};
  const executors = env.executors ?? EXECUTORS;
  const exInfo = (id: string) => executors.find(e => e.id === id);
  const unknownKeys = (o: unknown, kind: keyof typeof KEYS, field: string) => {
    if (!isObj(o)) return;
    for (const k of Object.keys(o)) if (!KEYS[kind].includes(k) && !(kind === "automation" && k.startsWith("x-"))) say("chart.unknown-key", field ? `${field}.${k}` : k, `unknown key ${k}; this object accepts ${KEYS[kind].filter(x => x !== "$comment").join(", ")}`);
  };
  unknownKeys(c, "chart", "");

  // ---- identity
  if (typeof c.id !== "string" || !CHART_ID.test(c.id)) say("chart.id", "id", "an id is 2 to 41 lower-case letters, digits and dashes, starting with a letter");
  else if (RESERVED_IDS.includes(c.id)) say("chart.id", "id", `${c.id} is reserved (${RESERVED_IDS.join(", ")})`);
  else if (c.origin !== "alta" && reservedPrefix(c.id)) say("chart.id", "id", `${c.id} starts with ${reservedPrefix(c.id)}, a prefix reserved for official charts (${RESERVED_PREFIXES.join(", ")}): choose another id`);
  else if (env.folder !== undefined && env.folder !== c.id && rootFolder(c) !== env.folder) say("chart.id", "id", `the folder is named ${env.folder}: the folder name equals the id`);
  if (!isVersion(c.version)) say("chart.version", "version", "a semver version such as 0.1.0");
  const kindOk = CHART_KINDS.includes(c.kind);
  if (!kindOk) say("chart.kind", "kind", `unknown kind ${String(c.kind)} (${CHART_KINDS.join(", ")})`);
  if (c.status !== undefined && !(CHART_STATUSES as readonly unknown[]).includes(c.status)) say("chart.status", "status", "ready, draft or soon");
  // A chart announced with `soon` is listed in a catalog before it can be installed: its card needs a picture.
  if (c.status === "soon" && c.icon === undefined) say("chart.soon", "icon", "a chart that is soon is listed with its title, summary and icon: add an icon");
  if (c.runtime !== undefined) {
    if (kindOk && c.kind !== "runtime") say("chart.runtime", "runtime", `only a runtime chart names a runtime; a ${c.kind} chart says what it needs (needs.runtime)`);
    else if (typeof c.runtime !== "string" || !RUNTIME_IDS.includes(c.runtime)) say("chart.runtime", "runtime", `${String(c.runtime)} is not a runtime of the registry (${RUNTIME_IDS.join(", ")})`);
  }
  for (const k of ["title", "summary"] as const) if (!bothLangs(c[k])) say("chart.texts", k, `${k} in English and French ({ "en": …, "fr": … })`);
  if (c.why !== undefined && !bothLangs(c.why)) say("chart.texts", "why", "why in English and French");
  for (const [at, t] of chartTexts(written)) {
    const w = addressWords(t);
    const quote = (xs: string[]) => [...new Set(xs)].map(x => `"${x}"`).join(", ");
    if (w.fr.length) say("chart.texts-address", `${at}.fr`, `${quote(w.fr)} addresses the reader: a chart's text addresses nobody ("Un agent qui écrit chaque matin", not "qui t'écrit"); the tone belongs to the journey`);
    if (w.en.length) warn("chart.texts-address", `${at}.en`, `${quote(w.en)} addresses the reader: write it for nobody when an impersonal form exists ("An agent that writes every morning")`);
  }
  if (typeof c.author !== "string" || !c.author.trim()) say("chart.author", "author", "who made it");
  if (typeof c.license !== "string" || !c.license.trim()) say("chart.license", "license", "its license, such as MIT");
  if (c.price !== "free" && c.price !== "paid") say("chart.price", "price", "free or paid (the amount lives in the catalog)");
  if ("amount" in c || "currency" in c) say("chart.price", "amount", "a chart never carries its amount: it lives in the catalog");
  if (c.origin !== "alta" && c.origin !== "community") say("chart.origin", "origin", "alta or community");
  if (c.verified !== undefined && typeof c.verified !== "boolean") say("chart.community-verified", "verified", "true or false, set by Alta's review only");
  if (c.origin === "community") {
    if (!c.source) say("chart.community-source", "source", "a community chart is pinned on a git commit with its digest (`alta package`)");
    if (c.verified === true) say("chart.community-verified", "verified", "a community chart cannot say it is verified");
  }
  // ---- privacy
  if (c.privacy !== undefined) {
    if (c.privacy !== "personal" && c.privacy !== "shareable") say("chart.privacy", "privacy", "personal or shareable");
    else if (kindOk && !PRIVACY_KINDS.includes(c.kind)) say("chart.privacy", "privacy", `a ${c.kind} chart has no privacy (only ${PRIVACY_KINDS.join(", ")})`);
  }
  if (c.privacy === "shareable") {
    const kw = env.privacyKeywords ?? [];
    const seen = new Set<string>();
    const report = (field: string, text: string) => {
      for (const rule of privacyFindings(text, kw)) {
        if (seen.has(`${rule} ${field}`)) continue;
        seen.add(`${rule} ${field}`);
        say(rule, field, `a shareable chart holds ${PRIVACY_WHAT[rule]}`);
      }
    };
    const walk = (o: unknown, field: string) => {
      if (typeof o === "string") report(field, o);
      else if (Array.isArray(o)) o.forEach((x, i) => walk(x, `${field}[${i}]`));
      else if (isObj(o)) for (const [k, v] of Object.entries(o)) if (!(field === "" && k === "source")) walk(v, field ? `${field}.${k}` : k);
    };
    walk(written, "");
    for (const [p, f] of Object.entries(env.files ?? {})) {
      if (SECRET_FILE.test(p)) say("chart.privacy-secret", p, "a shareable chart holds a file of secrets (a .env, a key)");
      else if (p !== "chart.json" && !p.startsWith("plugins/") && typeof f?.text === "string") report(p, f.text);
    }
  }
  // ---- marketplace metadata
  if (typeof c.license === "string" && c.license.trim() && !isSpdx(c.license)) warn("chart.license-spdx", "license", `${c.license} is not an SPDX identifier or expression (MIT, Apache-2.0, "MIT OR Apache-2.0", LicenseRef-<name> for your own terms)`);
  if (c.publisher !== undefined) {
    const pb = c.publisher as unknown;
    if (!isObj(pb)) say("chart.publisher", "publisher", "{ id, name, url? }");
    else {
      for (const k of Object.keys(pb)) if (!["$comment", "id", "name", "url"].includes(k)) say("chart.unknown-key", `publisher.${k}`, `unknown key ${k}; this object accepts id, name, url`);
      if (typeof pb.id !== "string" || !PUBLISHER_ID.test(pb.id)) say("chart.publisher", "publisher.id", "2 to 39 lower-case letters, digits and dashes, starting with a letter or a digit");
      if (typeof pb.name !== "string" || !pb.name.trim() || pb.name.length > 60) say("chart.publisher", "publisher.name", "a name, 1 to 60 characters");
      else if (/@/.test(pb.name)) say("chart.publisher", "publisher.name", "a name, never an e-mail address");
      if (pb.url !== undefined) { const x = httpsUrlProblem(pb.url); if (x) say("chart.publisher", "publisher.url", x); else if (/^mailto:/i.test(String(pb.url))) say("chart.publisher", "publisher.url", "never an e-mail address"); }
    }
  }
  if (c.homepage !== undefined) { const x = httpsUrlProblem(c.homepage); if (x) say("chart.homepage", "homepage", x); }
  if (c.keywords !== undefined) {
    const kw = c.keywords as unknown;
    if (!Array.isArray(kw) || kw.length > 8 || kw.some(k => typeof k !== "string" || !KEYWORD.test(k))) say("chart.keywords", "keywords", "8 keywords at most, each 2 to 24 lower-case letters, digits and dashes");
    else if (new Set(kw).size !== kw.length) say("chart.keywords", "keywords", "a keyword is listed twice");
  }
  if (c.categories !== undefined) {
    const cats = c.categories as unknown;
    if (!Array.isArray(cats) || !cats.length || cats.length > 3 || new Set(cats).size !== cats.length) say("chart.categories", "categories", `1 to 3 categories of ${CHART_CATEGORIES.join(", ")}`);
    else for (const x of cats) if (!(CHART_CATEGORIES as readonly string[]).includes(x)) say("chart.categories", "categories", `${String(x)} is not a category (${CHART_CATEGORIES.join(", ")})`);
  }
  if (c.icon !== undefined) {
    if (!safePath(c.icon) || !/\.(png|webp)$/i.test(String(c.icon))) say("chart.icon", "icon", "a .png or .webp file of the chart (never SVG: it can carry script)");
    else if (env.files) {
      const f = env.files[c.icon];
      if (!f) say("chart.icon", "icon", `${c.icon} is not in the chart folder`);
      else if (f.size > ICON_MAX) say("chart.icon", "icon", `${c.icon} is larger than 256 KB`);
      else if (f.escapes) say("chart.icon", "icon", `${c.icon} is a link that leaves the chart folder`);
    }
  }
  if (c.changes !== undefined && !bothLangs(c.changes)) say("chart.changes", "changes", "what changed in this version, in English and French");

  if (c.source !== undefined) for (const x of checkSource(c.source)) say("chart.source", /^source\.(\w+)/.exec(x)?.[0] ?? "source", x.replace(/^source(\.\w+)?:? ?/, ""));

  // ---- templates, paths, sizes
  const raw = JSON.stringify(written);
  for (const t of ["{{", "${", "<%"]) if (raw.includes(t)) say("chart.no-template", "", `${t} in chart.json: a chart has no templating; a value is used by writing "$<id>" as a whole string`);
  for (const [field, p] of pathsOf(c)) {
    if (!safePath(p)) { say("chart.path", field, `${p}: a path is relative, with /, never .. or absolute`); continue; }
    const f = env.files?.[p];
    // A skill and an agent's file may be a folder (a skill's SKILL.md and its files, an agent's runbooks).
    const folder = !f && /\.files\[|^skills\[/.test(field) && Object.keys(env.files ?? {}).some(k => k.startsWith(`${p}/`));
    if (env.files && !f && !folder) say(field.includes(".files[") || field.includes(".bin") ? "chart.agent" : field.startsWith("automations") ? "chart.automation" : "chart.path", field, `${p} is not in the chart folder`);
    if (f?.escapes) say("chart.path", field, `${p} is a link that leaves the chart folder`);
  }
  if (env.files) {
    let total = 0;
    for (const [p, f] of Object.entries(env.files)) {
      total += f.size;
      if (f.escapes) say("chart.path", "", `${p} is a link that leaves the chart folder`);
      if (p === "chart.json" && f.size > SIZE.json) say("chart.size", "", "chart.json is larger than 256 KB");
      else if ((f.text !== undefined || TEXT_FILE.test(p)) && f.size > SIZE.text && !p.startsWith("plugins/")) say("chart.size", "", `${p} is larger than 256 KB`);
      if (p.startsWith("agents/") && f.text) {
        const engineMarks = new Set<string>();
        for (const m of f.text.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)) {
          if (!(RENDER_NAMES as readonly string[]).includes(m[1])) say("chart.render-name", "", `${p}: {{${m[1]}}} is not a render name (${RENDER_NAMES.join(", ")})`);
          else if (c.origin !== "alta" && (ENGINE_RENDER_NAMES as readonly string[]).includes(m[1])) engineMarks.add(m[1]);
        }
        for (const x of projectMarkProblems(p, f.text, isProjectChart(c))) say(x.rule, x.field, x.msg);
        if (engineMarks.size) warn("chart.render-engine", "", `${p}: ${[...engineMarks].map(n => `{{${n}}}`).join(", ")} only get a value on a machine the engine set up; elsewhere the mark stays as written (always filled: ${OWNER_RENDER_NAMES.join(", ")})`);
      }
      // A chart's skills are copied as they are (alta-skill-0.1): a render mark there is never replaced.
      if (p.startsWith("skills/") && f.text) {
        const marks = new Set([...f.text.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/g)].map(m => m[1]).filter(n => (RENDER_NAMES as readonly string[]).includes(n)));
        if (marks.size) warn("chart.render-skill", "", `${p}: ${[...marks].map(n => `{{${n}}}`).join(", ")} stays as written: a skill is copied as it is, only an agent's files are rendered`);
      }
      if (!p.startsWith("agents/") && f.text && /\.(md|txt)$/i.test(p)) for (const x of projectMarkProblems(p, f.text, isProjectChart(c))) if (/project_path/.test(x.msg)) say(x.rule, x.field, x.msg);
      if (p.startsWith("scripts/") && c.origin !== "alta") say("chart.scripts-alta", "", `${p}: a community chart never ships a script that is run`);
    }
    if (total > SIZE.total) say("chart.size", "", "the chart folder is larger than 20 MB");
  }

  // ---- support, resources
  const scripts = c.package?.type === "alta-module" ? c.package.scripts : undefined;
  const perOS: Record<string, unknown> = {};
  if (isPerOSTable(scripts) && !("install" in (scripts as object))) perOS["package.scripts"] = scripts;
  for (const x of checkSupport(c.support, perOS)) {
    const m = /^(support(?:\.[\w-]+)*|package\.scripts)/.exec(x);
    say(m?.[1] === "package.scripts" ? "chart.scripts-alta" : /hosted/.test(x) ? "support.hosted" : /needs/.test(x) ? "support.needs" : /notes/.test(x) ? "support.notes" : "support.platforms", m?.[1] ?? "support", x.replace(/^[\w.-]+:? ?/, ""));
  }
  const platforms = (Array.isArray(c.support?.platforms) ? c.support.platforms : []).map(p => p?.os).filter(Boolean) as OS[];
  const hostedOk = c.support?.hosted === "ok";
  const resBlock = (field: string, r: unknown) => { for (const x of checkResources(r)) say(x.split(":")[0], field, x.replace(/^[\w.]+: /, "")); };
  if (c.resources !== undefined) {
    resBlock("resources", c.resources);
    const fits = REF_HOST_IDS.some(id => supports(c.support, REF_HOSTS[id]).ok && !missing(c.resources, REF_HOSTS[id]).length);
    if (!fits && c.support) warn("chart.resources-unreachable", "resources", "no reference machine the chart supports can meet these resources");
  }

  // ---- requires
  const req = c.requires;
  if (req !== undefined) {
    unknownKeys(req, "requires", "requires");
    if (req.alta !== undefined && !isRange(req.alta)) say("chart.range", "requires.alta", `${req.alta}: a range such as ">=0.1.0 <1.0.0", "^1.2.0" or "~1.2.0" (no ||, *, x)`);
    if (req.runtime !== undefined) {
      if (!isObj(req.runtime)) say("chart.runtime", "requires.runtime", "an object: a runtime id and its version range, { \"<id>\": \">=1.0.0\" }");
      else for (const [id, r] of Object.entries(req.runtime)) {
        if (id === "$comment") continue;
        if (!RUNTIME_IDS.includes(id)) say("chart.runtime", `requires.runtime.${id}`, `${id} is not a runtime of the registry (${RUNTIME_IDS.join(", ")})`);
        if (!isRange(r)) say("chart.range", `requires.runtime.${id}`, `${String(r)}: a range such as ">=0.1.0 <1.0.0", "^1.2.0" or "~1.2.0" (no ||, *, x)`);
      }
    }
    (Array.isArray(req.charts) ? req.charts : req.charts === undefined ? [] : (say("chart.range", "requires.charts", "a list of { id, version }"), [])).forEach((r, i) => {
      unknownKeys(r, "requiredChart", `requires.charts[${i}]`);
      if (typeof r?.id !== "string" || !CHART_ID.test(r.id)) say("chart.range", `requires.charts[${i}].id`, "a chart id");
      else if (r.id === c.id) say("chart.requires-cycle", `requires.charts[${i}]`, "a chart cannot require itself");
      if (!isRange(r?.version)) say("chart.range", `requires.charts[${i}].version`, `${r?.version}: a range such as ">=0.1.0" or "^1.2.0"`);
    });
    if (env.others?.length) {
      const graph = new Map<string, string[]>(env.others.map(o => [o.id, (o.requires?.charts ?? []).map(r => r.id)]));
      graph.set(c.id, (req.charts ?? []).map(r => r.id));
      const seen = new Set<string>();
      const walk = (id: string, path: string[]): string[] | undefined => {
        if (path.includes(id)) return [...path, id];
        if (seen.has(id)) return undefined;
        seen.add(id);
        for (const n of graph.get(id) ?? []) { const cyc = walk(n, [...path, id]); if (cyc) return cyc; }
        return undefined;
      };
      const cyc = walk(c.id, []);
      if (cyc && cyc.length > 2) say("chart.requires-cycle", "requires.charts", `charts require each other: ${cyc.join(" → ")}`);
    }
  }

  // ---- values
  const values: Record<string, Value> = isObj(c.values) ? (c.values as Record<string, Value>) : {};
  if (c.values !== undefined && !isObj(c.values)) say("chart.value-kind", "values", "an object of values by id");
  for (const [id, v] of Object.entries(values)) {
    unknownKeys(v, "value", `values.${id}`);
    for (const x of valueProblems(id, v)) say(x.rule, x.field, x.msg);
    if (v?.kind === "choice" && Array.isArray(v.choices)) choiceRules(`values.${id}`, v, say);
    for (const o of fromsOf(v).map(valueSource)) if (o !== undefined && (o === id || !Object.hasOwn(values, o))) say("chart.value-from", `values.${id}.from`, `values.${o} is not another value of this chart`);
  }
  for (const [id, v] of Object.entries(values)) if (v?.when !== undefined) {
    const at = `values.${id}.when`, on = isObj(v.when) ? (v.when as { value?: unknown }).value : undefined;
    if (typeof on !== "string") say("chart.when", at, "{ value, is }: another value of this chart and the answers that ask for this one");
    else if (on === id || (Object.hasOwn(values, on) && values[on]?.when !== undefined)) say("chart.when", at, "a value asked for an answer waits for one that is always asked: not itself, nor one with a when");
    else for (const x of whenProblems(at, v.when, values)) say("chart.when", at, x.replace(/^[^:]+: /, ""));
  }
  for (const [id, v] of Object.entries(values)) if (v?.ideas !== undefined) for (const x of ideasProblems(v, values)) say("chart.value-ideas", `values.${id}.ideas`, x);
  if (c.groups !== undefined) {
    for (const x of groupProblems(c.groups, values)) say("chart.groups", x.field, x.msg);
    (Array.isArray(c.groups) ? c.groups : []).forEach((g, i) => { if (isObj(g)) unknownKeys(g, "group", `groups[${i}]`); });
  }
  // ---- needs
  const needs: Record<string, NeedOf> = needsOf(c);
  if (c.needs !== undefined && !isObj(c.needs)) say("chart.need-kind", "needs", "an object of needs by id: { \"mind\": {}, \"channel\": true }");
  // The need `runtime` is not a provider need (alta-runtime §5.1): checked on its own, below.
  for (const [id, d] of Object.entries(isObj(c.needs) ? c.needs as Record<string, unknown> : {})) {
    if (id === "runtime") continue;
    const at = `needs.${id}`;
    if (!NEED_ID.test(id)) say("chart.need-kind", at, "a need id is 1 to 32 lower-case letters, digits and dashes, starting with a letter");
    if (d !== true && !isObj(d)) { say("chart.need-kind", at, "a need is an object ({} for any provider of its kind), or true"); continue; }
    const o = (d === true ? {} : d) as Record<string, unknown>;
    for (const k of Object.keys(o)) if (!(NEED_KEYS as readonly string[]).includes(k)) say("chart.unknown-key", `${at}.${k}`, `unknown key ${k}; this object accepts ${NEED_KEYS.filter(x => x !== "$comment").join(", ")}`);
    const said = inferredKind(id);
    const kind = needKindOf(id, d);
    if (o.kind !== undefined && !(NEED_KINDS as readonly unknown[]).includes(o.kind)) { say("chart.need-kind", `${at}.kind`, `${String(o.kind)} is not a need kind (${NEED_KINDS.join(", ")})`); continue; }
    if (!kind) { say("chart.need-kind", at, `the kind of ${id} is not known: name it after its kind (${NEED_KINDS.join(", ")}, or <kind>-<name> such as mind-deep), or write "kind"`); continue; }
    if (o.kind !== undefined && said && said !== o.kind) say("chart.need-kind", `${at}.kind`, `${id} says ${said} by its name but kind is ${String(o.kind)}`);
    else if (o.kind !== undefined && said === o.kind) warn("chart.need-kind", `${at}.kind`, `${id} already says ${said}: leave kind out`);
    if (o.why !== undefined && !bothLangs(o.why)) say("chart.texts", `${at}.why`, "why in English and French (leave it out to use the default sentence of its kind)");
    // Asked by a value of the chart (RFC 0064): its answers are the providers, so nothing else picks one.
    if (o.from !== undefined) {
      const by = typeof o.from === "string" && o.from.startsWith("$") ? o.from.slice(1) : "", v = Object.hasOwn(values, by) ? values[by] : undefined;
      if (!ASKED_KINDS.includes(kind)) say("chart.need-from", `${at}.from`, `a value may ask for ${ASKED_KINDS.join(", ")}, not for a ${kind}`);
      if (v?.kind !== "choice" || !Array.isArray(v.choices)) say("chart.need-from", `${at}.from`, `${String(o.from)}: a choice value of this chart, written "$<value>"`);
      else for (const x of v.choices) if (x?.id !== NO_PROVIDER && !x?.soon) {
        const p = choiceProvider(kind, x?.id);
        if (!p) say("chart.need-from", `values.${by}`, `${String(x?.id)} is not a provider of a ${kind} (${[NO_PROVIDER, ...providersOf(kind).map(y => y.id)].join(", ")})`);
        else for (const f of Array.isArray(o.features) ? o.features : []) if (!p.features.includes(f as string)) say("chart.need-from", `values.${by}`, `${String(x.id)} has no ${String(f)}`);
      }
      for (const k of Object.keys(o)) if (!["$comment", "kind", "why", "features", "from"].includes(k)) say("chart.need-from", `${at}.${k}`, `the value asks this need: leave ${k} out`);
    }
    const ofKind = providersOf(kind as NeedKind).map(p => p.id);
    const listed = (k: "accept" | "prefer") => {
      const xs = o[k];
      if (xs === undefined) return;
      if (!Array.isArray(xs) || !xs.length || xs.some(x => typeof x !== "string")) { say("chart.need-accept", `${at}.${k}`, `a list of providers of a ${kind} (${ofKind.join(", ")})`); return; }
      for (const x of xs) if (!ofKind.includes(x)) say("chart.need-accept", `${at}.${k}`, `${x} is not a provider of a ${kind} (${ofKind.join(", ")})`);
    };
    listed("accept"); listed("prefer");
    if (o.features !== undefined) {
      const fs = NEED_FEATURES[kind as NeedKind];
      if (!Array.isArray(o.features) || o.features.some(f => !fs.includes(f as string))) say("chart.need-feature", `${at}.features`, `features of a ${kind}: ${fs.join(", ")}`);
    }
    // A browser lists the sites where the agent must be signed in: one sign-in step each, one online service each.
    if (o.sites !== undefined && kind !== "browser") say("chart.need-sites", `${at}.sites`, "only a browser lists sites");
    else if (kind === "browser") {
      if (o.sites === undefined) warn("chart.need-sites", `${at}.sites`, "list the sites where the agent must be signed in (\"sites\": [\"mail.google.com\"]): each becomes a sign-in step and an online service on the consent step");
      else if (!Array.isArray(o.sites) || !o.sites.length || o.sites.length > MAX_SITES) say("chart.need-sites", `${at}.sites`, `1 to ${MAX_SITES} host names, such as mail.google.com`);
      else {
        for (const h of o.sites) {
          if (typeof h === "string" && h.startsWith("*.")) { say("chart.need-sites", `${at}.sites`, `${h}: one site to sign in to, no wildcard`); continue; }
          for (const x of hostProblems(h)) say("chart.need-sites", `${at}.sites`, x);
        }
        if (new Set(o.sites).size !== o.sites.length) say("chart.need-sites", `${at}.sites`, "a site is listed twice");
      }
    }
    if (o.model !== undefined) {
      if (kind !== "mind") say("chart.need-pin", `${at}.model`, "only a mind is pinned to a model");
      else if (typeof o.model !== "string" || !MODEL_ID.test(o.model) || !mindOfModel(o.model)) say("chart.need-pin", `${at}.model`, `provider/model of a provider the engine knows (${PROVIDERS.filter(p => p.kind === "mind").flatMap(p => p.models ?? []).join(", ")})`);
      if (o.accept !== undefined) say("chart.need-pin", `${at}.model`, "a pinned model already names its provider: leave accept out");
    }
    // A mind's tier (RFC 0028): how strong a model, from a closed list; never with a pinned model.
    if (o.tier !== undefined) {
      if (kind !== "mind") say("chart.need-tier", `${at}.tier`, "only a mind has a tier");
      else if (!(MIND_TIERS as readonly unknown[]).includes(o.tier)) say("chart.need-tier", `${at}.tier`, `${String(o.tier)} is not a tier (${MIND_TIERS.join(", ")})`);
      if (o.model !== undefined) say("chart.need-tier", `${at}.tier`, "a pinned model already decides the model: leave tier out, or model");
    }
    if (o.reuse !== undefined && o.reuse !== "owner" && o.reuse !== "ask") say("chart.need-kind", `${at}.reuse`, "owner (the default: the owner's own choice) or ask");
    if (o.optional !== undefined && typeof o.optional !== "boolean") say("chart.need-kind", `${at}.optional`, "true or false");
    if (o.reuse === "owner") warn("chart.need-default", `${at}.reuse`, "owner is the default: leave it out");
    // A need kept apart from another one (RFC 0079): another need of this chart, of the same kind, itself kept apart from none.
    if (o.apart !== undefined) {
      const far = typeof o.apart === "string" ? needs[o.apart] : undefined;
      if (typeof o.apart !== "string" || o.apart === id || !far) say("chart.need-apart", `${at}.apart`, "the id of another need of this chart");
      else if (far.kind !== kind) say("chart.need-apart", `${at}.apart`, `${o.apart} is a ${far.kind}, this need a ${kind}: two needs kept apart have the same kind`);
      else if (far.apart !== undefined) say("chart.need-apart", `${at}.apart`, `${o.apart} is itself kept apart from ${String(far.apart)}: name a need that is kept apart from none`);
      else if (far.optional && !o.optional) say("chart.need-apart", `${at}.apart`, `${o.apart} is optional and this need is not: the need named is the one the chart always has`);
    }
    if (o.optional === false) warn("chart.need-default", `${at}.optional`, "false is the default: leave it out");
    const n = needs[id];
    // A need's `default` (RFC 0005 §1): one of its candidates, bound with no question by rule 4b; never with a pin.
    if (o.default !== undefined) {
      const ids = n ? candidates(n).map(p => p.id) : [];
      if (o.model !== undefined) say("chart.need-default-provider", `${at}.default`, "a pinned model already decides the provider: leave default out");
      else if (typeof o.default !== "string" || !ids.includes(o.default)) say("chart.need-default-provider", `${at}.default`, `${String(o.default)} is not a candidate of this ${kind}${ids.length ? ` (${ids.join(", ")})` : ""}`);
    }
    if (n && !candidates(n).length) say("chart.need-unreachable", at, `no provider of a ${kind} has all of this (${[o.accept ? `accept ${(o.accept as string[]).join(", ")}` : "", o.model ? `model ${o.model}` : "", o.features ? `features ${(o.features as string[]).join(", ")}` : ""].filter(Boolean).join("; ")})`);
    else if (n && c.support && !REF_HOST_IDS.some(h => supports(c.support, REF_HOSTS[h]).ok && fitting(n, REF_HOSTS[h], false, candidates(n).filter(p => p.optIn).map(p => p.id)).length)) warn("chart.need-unreachable", at, `no reference machine the chart supports can carry a provider of this ${kind}`);
  }
  const agentCount = Array.isArray(c.agents) ? c.agents.length : 0;
  if (isObj(c.needs) && c.needs.runtime !== undefined) {
    const rn = c.needs.runtime as unknown;
    const at = "needs.runtime";
    if (rn !== true && !isObj(rn)) say("chart.need-runtime", at, "{ accept?, prefer?, why?, reuse? }");
    else {
      const o = (rn === true ? {} : rn) as Record<string, unknown>;
      for (const k of Object.keys(o)) if (!(RUNTIME_NEED_KEYS as readonly string[]).includes(k)) say("chart.need-runtime", `${at}.${k}`, `unknown key ${k}; the need runtime accepts accept, prefer, why, reuse`);
      if (c.kind !== "agent" && c.kind !== "team" && !agentCount) say("chart.need-runtime", at, `a ${String(c.kind)} chart has no agent: it needs no runtime`);
      for (const k of ["accept", "prefer"] as const) {
        const xs = o[k];
        if (xs === undefined) continue;
        if (!Array.isArray(xs) || !xs.length || xs.some(x => typeof x !== "string")) { say("chart.need-runtime", `${at}.${k}`, `a list of runtime ids (${RUNTIME_IDS.join(", ")})`); continue; }
        for (const x of xs) if (!RUNTIME_IDS.includes(x)) say("chart.runtime", `${at}.${k}`, `${x} is not a runtime of the registry (${RUNTIME_IDS.join(", ")})`);
      }
      if (o.why !== undefined && !bothLangs(o.why)) say("chart.texts", `${at}.why`, "why in English and French");
      if (o.reuse !== undefined && o.reuse !== "ask") say("chart.need-runtime", `${at}.reuse`, "ask (leave it out to reuse this machine's runtime)");
    }
  }
  /** The runtimes this chart may run on (needs.runtime.accept, else every runtime of the registry). */
  const acceptedRuntimes: string[] = (() => { const a = isObj(c.needs) && isObj(c.needs.runtime) ? (c.needs.runtime as Record<string, unknown>).accept : undefined; return Array.isArray(a) ? a.map(String) : [...RUNTIME_IDS]; })();
  // A choice value that picks a provider is a need written by hand.
  const asking = new Set(askedNeeds(c).map(n => n.value));
  for (const [id, v] of Object.entries(values)) {
    if (asking.has(id)) continue;
    const ids = v?.kind === "choice" && Array.isArray(v.choices) ? v.choices.map(x => x?.id) : [];
    for (const k of NEED_KINDS) {
      const words = providersOf(k).flatMap(p => [p.id, p.word]);
      if (ids.filter(x => words.includes(x)).length >= 2 || fromsOf(v).includes(k === "mind" ? "answers.default_model" : `answers.${k}`)) warn("chart.need-instead", `values.${id}`, `this value picks a ${k}: declare "needs": { "${k}": {} } and write "need:${k}" where it is used`);
    }
  }
  const needOf = (field: string, ref: unknown, kind?: NeedKind): NeedOf | undefined => {
    const id = needRefOf(ref);
    if (id === undefined) { say("chart.ref-unknown", field, `${String(ref)}: a need is named "need:<id>"`); return undefined; }
    const n = needs[id];
    if (!n) { say("chart.ref-unknown", field, `need:${id} is not a need of this chart`); return undefined; }
    if (kind && n.kind !== kind) say("chart.need-kind", field, `need:${id} is a ${n.kind}, not a ${kind}`);
    return n;
  };
  // A required chart asked for by an answer (`when`): a value of the chart, never a need (a provider brings its own chart).
  (isObj(c.requires) && Array.isArray(c.requires.charts) ? c.requires.charts : []).forEach((r, i) => {
    if (r?.when === undefined) return;
    const at = `requires.charts[${i}]`;
    if (!isObj(r.when) || !("value" in r.when)) say("chart.when", `${at}.when`, "{ value, is }: a value of this chart and the answers that ask for the chart");
    else for (const x of whenProblems(at, r.when, values, needs)) say("chart.when", `${at}.when`, x.replace(/^[^:]+: /, ""));
    if (isBundle(c)) say("chart.bundle", `${at}.when`, "a bundle has no values: a member is optional or not");
  });
  const when = (field: string, w: unknown) => { if (w !== undefined) for (const x of whenProblems(field, w, values, needs)) say("chart.when", field + ".when", x.replace(/^[^:]+: /, "")); };
  // ---- previews (RFC 0019): files of the chart, shown or played, never run
  if (c.previews !== undefined) {
    const pv = c.previews as unknown;
    if (!Array.isArray(pv) || !pv.length || pv.length > MAX_PREVIEWS) say("chart.previews", "previews", `1 to ${MAX_PREVIEWS} previews, each { file, caption, when? }`);
    else pv.forEach((x, i) => {
      const at = `previews[${i}]`;
      if (!isObj(x)) { say("chart.previews", at, "{ file, caption, when? }"); return; }
      unknownKeys(x, "preview", at);
      // One file, or one per language, all of one kind (a picture, or a sound).
      const paths = isObj(x.file) ? [x.file.en, x.file.fr] : [x.file];
      if (isObj(x.file) && (Object.keys(x.file).some(k => k !== "en" && k !== "fr") || previewKind(x.file.en) !== previewKind(x.file.fr)))
        say("chart.previews", `${at}.file`, "one file, or { en, fr }: two pictures, or two sounds");
      else for (const path of paths) {
        const kind = previewKind(path);
        if (!safePath(path) || !kind) { say("chart.previews", `${at}.file`, "a .png or .webp picture, or an .opus or .mp3 sound, of the chart folder (never SVG or an address)"); continue; }
        if (!env.files) continue;
        const f = env.files[path as string];
        const max = kind === "image" ? PREVIEW_IMAGE_MAX : PREVIEW_AUDIO_MAX;
        if (!f) say("chart.previews", `${at}.file`, `${String(path)} is not in the chart folder`);
        else if (f.escapes) say("chart.previews", `${at}.file`, `${String(path)} is a link that leaves the chart folder`);
        else if (f.size > max) say("chart.previews", `${at}.file`, `${String(path)} is larger than ${kind === "image" ? "512 KB" : "1 MB (about 30 seconds)"}`);
      }
      if (!bothLangs(x.caption)) say("chart.texts", `${at}.caption`, "caption in English and French: what the preview shows");
      when(at, x.when);
    });
  }
  /** Literal arguments with every reference checked against the executor's parameter, then given to paramProblems as placeholders. */
  // `asked`: a sign-in's secret or one-time arguments (a token, a pairing code) are never written: when the executor
  // needs one, the generated step asks it at that moment (a password field, or a short code field).
  const argsOf = (field: string, exId: string, args: unknown, refsAllowed: boolean, secretRule: string, asked = false) => {
    const a = isObj(args) ? args : {};
    if (args !== undefined && !isObj(args)) say("chart.part-args", `${field}.args`, "an object of arguments");
    const spec = exInfo(exId)?.args ?? {};
    const forCheck: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(a)) {
      // The minds of a kit (RFC 0029 §4): a list of `need:<id>`, checked by chart.project-kit; the plan gives the providers.
      if (exId === "project.kit" && k === "minds" && Array.isArray(v)) { forCheck[k] = { input: "minds" }; continue; }
      if (spec[k] && paramKind(spec[k]) === "secret" || SECRET_ARG.test(k) && !spec[k]) { say(secretRule, `${field}.args.${k}`, `${k} is a secret: the generated step asks it in a password field, a chart never writes it`); continue; }
      if (isNeedRef(v)) {
        if (!refsAllowed) { say("repair.args", `${field}.args.${k}`, "a repair takes literals only, never a need"); continue; }
        const n = needOf(`${field}.args.${k}`, v);
        if (!n) continue;
        const vs = spec[k] ? paramValues(spec[k]) : undefined;
        const words = candidates(n).map(p => p.word);
        if (spec[k] && (!vs ? paramKind(spec[k]) !== "text" : words.some(w => !vs.includes(w)))) say("chart.ref-kind", `${field}.args.${k}`, `${v} may be ${words.join(", ")}; ${exId} takes ${k} as ${vs ? vs.join(", ") : paramKind(spec[k])}`);
        forCheck[k] = { input: `need-${k}` };
        continue;
      }
      const r = refOf(v);
      if (r !== undefined) {
        if (!refsAllowed) { say("repair.args", `${field}.args.${k}`, "a repair takes literals only, never a value reference"); continue; }
        const val = values[r];
        if (!val) { say("chart.ref-unknown", `${field}.args.${k}`, `$${r} is not a value of this chart`); continue; }
        if (spec[k] && !valueFits(val, spec[k])) say("chart.ref-kind", `${field}.args.${k}`, `$${r} is a ${val.kind} value; ${exId} takes ${k} as a ${paramKind(spec[k])}${Array.isArray(spec[k]) ? ` of ${(spec[k] as string[]).join(", ")}` : ""}`);
        forCheck[k] = { input: r };
      } else if (typeof v === "string" && v.startsWith("$")) say("chart.ref-unknown", `${field}.args.${k}`, `${v}: a reference is "$" and a value id, as the whole string`);
      else forCheck[k] = v;
    }
    if (asked) for (const [k, s] of Object.entries(spec)) {
      if (a[k] !== undefined || (s as { required?: boolean }).required === false) continue;
      if (paramKind(s) === "secret" || SECRET_ARG.test(k) || paramKind(s) === "email") forCheck[k] = { input: k };
    }
    for (const x of paramProblems(exId, forCheck)) {
      if (/looks like a secret/.test(x)) say(secretRule, `${field}.args`, x);
      else say("chart.part-args", `${field}.args`, `${exId}: ${x}`);
    }
  };

  // ---- capabilities
  const caps = Array.isArray(c.capabilities) ? c.capabilities : [];
  // A chart that is soon is only its card: what it installs and proves comes with its first ready version.
  const soon = c.status === "soon";
  if (!Array.isArray(c.capabilities) && !soon) say("chart.capabilities", "capabilities", "a list of server capabilities (ask, setup, install), empty for a data chart");
  // `projects` (project.run): a project's team is started by the owner, from its plan card, never by a chart (RFC 0029 §6).
  // `phone-files` (phone.link, phone.push): the owner links a phone and pushes a file from its own card, never a chart's part (RFC 0036 §7).
  for (const x of caps) if (x === "forge" || x === "pay" || x === "projects" || x === "phone-files") say("chart.capabilities", "capabilities", `${x} is refused in a chart`);

  // ---- sign-ins
  const signins: Record<string, Signin> = isObj(c.signins) ? (c.signins as Record<string, Signin>) : {};
  if (c.signins !== undefined && !isObj(c.signins)) say("chart.signin-use", "signins", "an object of sign-ins by id");
  for (const [id, s] of Object.entries(signins)) {
    const at = `signins.${id}`;
    unknownKeys(s, "signin", at);
    if (!PART_ID.test(id)) say("chart.signin-use", at, "a sign-in id is lower-case letters, digits and dashes");
    if (!(SIGNIN_EXECUTORS as readonly string[]).includes(s?.use)) { say("chart.signin-use", `${at}.use`, `${String(s?.use)} is not a connection executor (${SIGNIN_EXECUTORS.join(", ")})`); continue; }
    if (!exInfo(s.use)) { say("chart.signin-use", `${at}.use`, `${s.use} is not known to this build`); continue; }
    argsOf(at, s.use, s.args, true, "chart.signin-secret", true);
    if (!bothLangs(s.why)) say("chart.texts", `${at}.why`, "why in English and French: the consent screen shows it");
    if (!isObj(s.proof)) say("chart.proof-check", `${at}.proof`, "a sign-in is proven by a read-only check");
    else proofCheck(`${at}.proof`, s.proof, say, needs);
    when(at, s.when);
    for (const r of s.requires ?? []) if (!/^signin:/.test(r) || !signins[r.slice(7)] || r.slice(7) === id) say("chart.part-requires", `${at}.requires`, `${r}: another sign-in of this chart, as "signin:<id>"`);
    // As a part: on none of the chart's systems, an error; on some only, a warning, and the sign-in is left out on the
    // others. An optional sign-in is no warning there: the chart already says it works without it.
    const offOs = platforms.filter(p => !exInfo(s.use)!.os.includes(p));
    if (offOs.length && offOs.length === platforms.length) for (const p of offOs) say("chart.part-os", `${at}.use`, `${s.use} does not run on ${p}`);
    else if (s.optional !== true) for (const p of offOs) warn("chart.part-os", `${at}.use`, `${s.use} does not run on ${p}: the sign-in is left out there`);
    if (s.use === "flow.secret" && (s.proof?.type !== "flow-secret" || (s.proof as { name?: unknown }).name !== s.args?.name)) say("chart.flow-secret", `${at}.proof`, `a secret of a flow is proven by { "type": "flow-secret", "name": "${String(s.args?.name)}" }`);
    if (s.use === "signin.cli") {
      const lit = Object.fromEntries(Object.entries(s.args ?? {}).filter(([, v]) => !isRef(v)));
      if (typeof lit.tool === "string" && SIGNIN_TOOL_IDS.includes(lit.tool)) {
        for (const x of signinArgsProblems(lit)) { const m = /^(tool|flow|hosts|token)\b/.exec(x); say(`signin.${m?.[1] ?? "flow"}`, `${at}.args${m ? `.${m[1]}` : ""}`, x); }
        if (s.proof?.type !== "signin" || (s.proof.tool ?? s.proof.mind) !== lit.tool) say("signin.proof", `${at}.proof`, `a sign-in with ${lit.tool} is proven by { "type": "signin", "tool": "${lit.tool}" }`);
        const flow = (typeof lit.flow === "string" ? lit.flow : defaultFlow(lit.tool)) as SigninFlow;
        if (hostedOk && !s.optional && FLOW_NEEDS[flow]?.some(n => n === "terminal" || n === "gui")) say("chart.signin-hosted", `${at}.args.flow`, `the ${flow} flow needs a screen or a terminal; the chart says it works hosted`);
      }
    }
    if (hostedOk && !s.optional && !exInfo(s.use)!.hosted) say("chart.signin-hosted", `${at}.use`, `${s.use} cannot run hosted; the chart says it works hosted (make it optional, or support.hosted limited)`);
  }

  // ---- agents
  const agents = Array.isArray(c.agents) ? c.agents : [];
  if (c.agents !== undefined && !Array.isArray(c.agents)) say("chart.agent", "agents", "a list of agents");
  const agentIds = new Set<string>();
  const floor = toolsFloor();
  const automationKeys = new Set((Array.isArray(c.automations) ? c.automations : []).map(a => a?.key));
  const skillSlugs = new Set((Array.isArray(c.skills) ? c.skills : []).flatMap(s => (isObj(s) && typeof (s as { slug?: unknown }).slug === "string" ? [(s as { slug: string }).slug] : [])));
  agents.forEach((a, i) => {
    const at = `agents[${i}]`;
    if (a?.on === "main") { agentIds.add(a.id); return; }   // the main agent, never written by a chart
    unknownKeys(a, "agent", at);
    if (typeof a?.id !== "string" || !PART_ID.test(a.id)) say("chart.agent", `${at}.id`, "an agent id is lower-case letters, digits and dashes");
    else if (agentIds.has(a.id) || a.id === "main") say("chart.agent", `${at}.id`, `${a.id} is used twice, or is the main agent`);
    agentIds.add(a?.id);
    if (!bothLangs(a?.name)) say("chart.texts", `${at}.name`, "a name in English and French");
    if (a?.summary !== undefined && !bothLangs(a.summary)) say("chart.texts", `${at}.summary`, "a summary in English and French");
    if (a?.role !== undefined && !AGENT_ROLES.includes(a.role)) say("chart.agent", `${at}.role`, `a role of ${AGENT_ROLES.join(", ")}`);
    if (!Array.isArray(a?.files) || !a.files.length) say("chart.agent", `${at}.files`, "the text files given to the agent (SOUL.md, AGENTS.md…), under agents/<id>/");
    const m = a?.model as Record<string, unknown> | string | undefined;
    const forms = isObj(m) ? ["from", "decision", "id"].filter(k => k in m) : [];
    if (typeof m === "string") needOf(`${at}.model`, m, "mind");
    else if (forms.length !== 1) say("chart.agent", `${at}.model`, "\"need:<id>\" (a mind need), or one of { from: \"$<value>\" }, { decision: \"<id>\" }, { id: \"provider/model\" }");
    else if (forms[0] === "from") { const r = refOf(m!.from); if (!r) say("chart.agent", `${at}.model.from`, "a value reference \"$<id>\""); else if (!values[r]) say("chart.ref-unknown", `${at}.model.from`, `$${r} is not a value of this chart`); }
    else if (forms[0] === "id" && !MODEL_ID.test(String(m!.id))) say("chart.agent", `${at}.model.id`, "provider/model, such as anthropic/claude-sonnet-4-5");
    else if (forms[0] === "decision" && !/^[a-z][a-z0-9-]{1,63}$/.test(String(m!.decision))) say("chart.agent", `${at}.model.decision`, "a decision id");
    if (a?.engine !== undefined && (c.origin !== "alta" || !isObj(a.engine))) say("chart.agent", `${at}.engine`, "the engine block is only for Alta's own agents, and is an object");
    const perm = a?.permissions;
    unknownKeys(perm, "permissions", `${at}.permissions`);
    if (!isObj(perm) || !isObj(perm.tools) || !Array.isArray(perm.tools.allow) || !Array.isArray(perm.tools.deny)) say("chart.agent", `${at}.permissions`, "permissions.tools with allow and deny lists");
    else {
      for (const k of ["allow", "deny"] as const) (perm.tools[k] as unknown[]).forEach((t, j) => {
        const known = knowledgeToolFor(t);
        if (known) { say("chart.tool", `${at}.permissions.tools.${k}[${j}]`, `${String(t)} is not how a chart names a knowledge tool: write ${known} (an Alta tool)`); return; }
        if (typeof t === "string" && Object.hasOwn(THREAD_MCP_NAMES, t)) { say("chart.tool", `${at}.permissions.tools.${k}[${j}]`, `${t} is not how a chart names it: write ${THREAD_MCP_NAMES[t]} (an Alta tool)`); return; }
        if (isAltaTool(t)) return;
        const fix = typeof t === "string" ? altaToolFor(t, RUNTIMES) : undefined;
        say("chart.tool", `${at}.permissions.tools.${k}[${j}]`, `${String(t)} is not an Alta tool${fix ? `: write ${fix}` : " (alta-runtime §6: fs.read, shell.run, web.browse, mcp.<server>.<tool>…)"}`);
      });
      if (c.origin !== "alta") for (const t of perm.tools.allow) if (floor.includes(t)) say("chart.tools-floor", `${at}.permissions.tools.allow`, `${t} can never be allowed to a community agent`);
    }
    const ex = perm?.exec;
    if (ex !== undefined) {
      if (ex.mode !== "deny" && ex.mode !== "allowlist") say("chart.exec-alta", `${at}.permissions.exec.mode`, "deny or allowlist");
      if (ex.mode === "allowlist" && c.origin !== "alta") say("chart.exec-alta", `${at}.permissions.exec`, "a community chart never allowlists a program");
      if (ex.mode !== "allowlist" && ex.allow?.length) say("chart.exec-alta", `${at}.permissions.exec.allow`, "an allow list needs mode allowlist");
      for (const b of ex.allow ?? []) if (!safePath(b?.bin)) say("chart.exec-alta", `${at}.permissions.exec.allow`, `${b?.bin}: a file of the agent's own folder`);
    }
    for (const ch of perm?.channels ?? []) {
      if (typeof ch === "string" && ch.startsWith("need:")) needOf(`${at}.permissions.channels`, ch, "channel");
      else if (!["telegram", "whatsapp", "slack", "discord"].includes(ch)) say("chart.agent", `${at}.permissions.channels`, `unknown channel ${ch}: "need:<id>" (a channel need), or telegram, whatsapp, slack, discord`);
    }
    if (typeof a?.channel === "string") needOf(`${at}.channel`, a.channel, "channel");
    else if (a?.channel !== undefined && !["telegram", "whatsapp", "none"].includes(a.channel?.kind)) say("chart.agent", `${at}.channel.kind`, "\"need:<id>\" (a channel need), or { kind: telegram, whatsapp or none }");
    for (const k of a?.wake ?? []) if (!automationKeys.has(k)) say("chart.agent", `${at}.wake`, `${k} is not an automation of this chart`);
    if (a?.skills !== undefined) {
      if (!Array.isArray(a.skills)) say("chart.agent", `${at}.skills`, "a list of the slugs of the chart's own skills");
      else a.skills.forEach((k, j) => {
        if (!skillSlugs.has(k)) say("chart.agent", `${at}.skills[${j}]`, `${String(k)} is not a skill of this chart: list it in skills as { slug, path: "skills/<slug>" }`);
        else if (a.skills!.indexOf(k) !== j) say("chart.agent", `${at}.skills[${j}]`, `${k} is listed twice`);
      });
    }
    if (a?.watch !== undefined && c.origin !== "alta") say("chart.agent", `${at}.watch`, "the five-function wiring is for Alta's own agents");
    for (const p of a?.instance ?? []) if (!safePath(p)) say("chart.path", `${at}.instance`, `${p}: a relative path`);
    when(at, a?.when);
  });
  // A chart's own skill reaches an agent only through an agent's `skills` (RFC 0027), or the engine's modules part
  // (`workflow.install`) for a module. In a chart with agents, one that no agent lists and no such part installs is
  // given to nobody: the state document still wants it, so the instance would stay "missing" for ever.
  if (agents.some(a => a?.on !== "main") && !(Array.isArray(c.parts) ? c.parts : []).some(p => p?.do === "workflow.install")) {
    const listed = new Set(agents.flatMap(a => (Array.isArray(a?.skills) ? a.skills : [])));
    (Array.isArray(c.skills) ? c.skills : []).forEach((s, i) => {
      const slug = isObj(s) ? (s as { slug?: unknown }).slug : undefined;
      if (typeof slug === "string" && !listed.has(slug))
        say("chart.skill-unlisted", `skills[${i}]`, `${slug} is given to no agent: list it in the skills of the agent that uses it (agents[].skills)${agents.length === 1 && typeof agents[0]?.id === "string" ? `, such as "skills": ["${slug}"] in ${agents[0].id}` : ""}`);
    });
  }

  // ---- threads between agents of one space (RFC 0023)
  for (const x of threadsProblems(c as never)) (x.level === "warning" ? warn : say)(x.rule, x.field, x.msg);

  // ---- the main agent (kind system only): the runtime's own, described, never created nor removed
  if (kindOk && c.kind === "system" && Array.isArray(c.parts) && c.parts.some(p => p?.id === "main"))
    say("chart.main-kind", "parts", "the part id main is the part a system chart's main generates: choose another id");
  if (c.main !== undefined) {
    if (kindOk && c.kind !== "system") say("chart.main-kind", "main", `only a system chart describes the runtime's main agent; a ${c.kind} chart declares its own agents (agents)`);
    else if (!isObj(c.main)) say("chart.main-name", "main", "an object: { \"name\": \"$<value>\" }");
    else {
      unknownKeys(c.main, "main", "main");
      const n = (c.main as MainAgent).name;
      if (typeof n === "string") {
        const r = refOf(n);
        if (!r) say("chart.main-name", "main.name", `${n}: a reference is "$" and a value id, as the whole string; or a name with English ({ "en": … })`);
        else if (!values[r]) say("chart.ref-unknown", "main.name", `$${r} is not a value of this chart`);
        else if (values[r].kind !== "text") say("chart.main-name", "main.name", `$${r} is a ${values[r].kind} value; the main agent's name is a text value`);
      } else if (n !== undefined && !(isObj(n) && typeof n.en === "string" && !!n.en.trim())) say("chart.main-name", "main.name", "a reference \"$<value>\" to a text value, or a name with English ({ \"en\": … })");
      // The role the main agent holds in `default` (RFC 0032): one entry, the key default, the value a role.
      const roles = (c.main as MainAgent).roles as unknown;
      if (roles !== undefined) {
        if (!isObj(roles)) say("chart.main-role", "main.roles", "{ \"default\": \"<role>\" }");
        else {
          const entries = Object.entries(roles).filter(([k]) => k !== "$comment");
          if (entries.length !== 1) say("chart.main-role", "main.roles", "one entry: { \"default\": \"<role>\" }");
          for (const [space, role] of entries) {
            if (space !== DEFAULT_SPACE) say("chart.main-role", `main.roles.${space}`, `${space}: only the space default, the one every machine has, takes the main agent as a holder`);
            else if (!isRole(role)) say("chart.main-role", `main.roles.${space}`, `${String(role)}: a role is a word, never member`);
          }
        }
      }
    }
  }

  // ---- skills
  const pluginSkills = new Set(Object.values(plugged).flatMap(p => Object.values(p.skills)));
  (Array.isArray(c.skills) ? c.skills : []).forEach((s, i) => {
    const at = `skills[${i}]`;
    if (isObj(s) && pluginSkills.has(String((s as { slug?: unknown }).slug)) && String((s as { path?: unknown }).path).startsWith("plugins/")) return;
    if (isObj(s) && "slug" in s) { if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(String(s.slug)) || s.path !== `skills/${s.slug}`) say("chart.path", at, "{ slug, path: \"skills/<slug>\" }"); }
    else if (isObj(s) && "ref" in s) { if (!/^@[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9][a-z0-9-]{0,63}$/.test(String(s.ref)) || !isVersion(s.version) || !/^[0-9a-f]{64}$/.test(String(s.sha256))) say("chart.path", at, "{ ref: \"@scope/name\", version, sha256 }"); }
    else say("chart.path", at, "a skill is { slug, path } or { ref, version, sha256 }");
    if (isObj(s) && s.title !== undefined && !bothLangs(s.title)) say("chart.texts", `${at}.title`, "a title in English and French");
    // A skill of its own given to the agents only while a value holds (a mission turned on); a pinned skill is
    // installed by a part `skill.install`, whose own `when` says it.
    const sw = isObj(s) ? (s as { when?: unknown }).when : undefined;
    if (sw !== undefined) {
      if ("ref" in (s as object)) say("chart.when", `${at}.when`, "a pinned skill is installed by a part skill.install: write the when on that part");
      else when(at, sw);
    }
  });

  // ---- automations
  const autos = Array.isArray(c.automations) ? c.automations : [];
  const keys = new Set<string>();
  autos.forEach((a, i) => {
    const at = `automations[${i}]`;
    unknownKeys(a, "automation", at);
    if ("enabled" in (a ?? {})) say("chart.automation-enabled", `${at}.enabled`, "an automation is always created off; a part running automation.enable turns it on");
    if (!AUTOMATION_KEY.test(String(a?.key))) say("chart.automation", `${at}.key`, "a key of lower-case letters, digits, dots, dashes and underscores");
    else if (keys.has(a.key)) say("chart.automation", `${at}.key`, `${a.key} is used twice`);
    keys.add(a?.key);
    if (!bothLangs(a?.title)) say("chart.texts", `${at}.title`, "a title in English and French");
    // In a project chart it is a role of the space (`role:<role>`), checked by chart.project-scope.
    if (!isProjectChart(c) && a?.agent !== "main" && !agentIds.has(a?.agent)) say("chart.automation", `${at}.agent`, `${String(a?.agent)} is not an agent of this chart (or main)`);
    // No part creates the main agent: the automation is made by the step that turns it on, or never.
    if (!isProjectChart(c) && a?.agent === "main" && !(Array.isArray(c.parts) ? c.parts : []).some(p => p?.do === "automation.enable" && (p.args as Record<string, unknown> | undefined)?.key === a.key))
      say("chart.automation", at, `no part creates it: add a part { "do": "automation.enable", "args": { "key": "${String(a?.key)}" } }`);
    // Private blocks of a runtime (alta-runtime §7): x-<runtime id> { trigger }.
    const started: string[] = [];
    for (const [k, x] of Object.entries(isObj(a) ? a : {})) {
      if (!k.startsWith("x-")) continue;
      const rt = RUNTIME_IDS.find(id => (runtimeById(id)?.extension ?? `x-${id}`) === k);
      if (!rt) { say("chart.runtime-extension", `${at}.${k}`, `${k} is not the block of a runtime of the registry (${RUNTIME_IDS.map(id => runtimeById(id)?.extension ?? `x-${id}`).join(", ")})`); continue; }
      if (!isObj(x)) { say("chart.runtime-extension", `${at}.${k}`, "an object: { trigger }"); continue; }
      for (const kk of Object.keys(x)) if (kk !== "$comment" && kk !== "trigger") say("chart.unknown-key", `${at}.${k}.${kk}`, `unknown key ${kk}; this object accepts trigger`);
      if (x.trigger !== undefined) {
        started.push(rt);
        if (c.origin !== "alta") say("chart.trigger-alta", `${at}.${k}.trigger`, "a trigger file is code the runtime runs: only for Alta's own charts");
        if (x.trigger !== `automations/${a.key}.trigger.js`) say("chart.automation", `${at}.${k}.trigger`, `automations/${a.key}.trigger.js`);
      }
    }
    if (a?.optional !== undefined && a.optional !== true) say("chart.automation", `${at}.optional`, "true, or leave it out");
    const s = a?.schedule as Record<string, unknown> | undefined;
    const forms = isObj(s) ? ["cron", "daily", "every"].filter(k => k in s) : [];
    if (s === undefined) {
      if (!started.length) say("chart.automation", `${at}.schedule`, "a schedule: one of { cron, tz }, { daily }, { every }");
      else if (a.optional !== true && acceptedRuntimes.some(id => !started.includes(id))) say("chart.runtime-extension", at, `only ${started.join(", ")} starts it: make it "optional": true, or accept only that runtime (needs.runtime.accept)`);
    } else if (forms.length !== 1 || Object.keys(s).some(k => !["cron", "tz", "daily", "every", "$comment"].includes(k))) say("chart.automation", `${at}.schedule`, "one of { cron, tz }, { daily }, { every }");
    else if (forms[0] === "cron") {
      if (typeof s!.cron !== "string" || s!.cron.trim().split(/\s+/).length !== 5 || !/^[0-9*/,\- A-Za-z]+$/.test(s!.cron)) say("chart.automation", `${at}.schedule.cron`, "five cron fields");
      if (s!.tz !== "owner" && !/^(UTC|[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+)$/.test(String(s!.tz))) say("chart.automation", `${at}.schedule.tz`, "owner, or an IANA time zone such as Europe/Paris");
    } else if (forms[0] === "daily") {
      const r = refOf(s!.daily);
      if (r) { if (!values[r]) say("chart.ref-unknown", `${at}.schedule.daily`, `$${r} is not a value of this chart`); else if (values[r].kind !== "time") say("chart.ref-kind", `${at}.schedule.daily`, `$${r} must be a value of the kind time`); }
      else if (!TIME.test(String(s!.daily))) say("chart.automation", `${at}.schedule.daily`, "HH:MM, or a value reference");
    } else if (forms[0] === "every") { const d = durationS(s!.every); if (d === null || d < 300) say("chart.automation", `${at}.schedule.every`, "a duration of 5m or more, such as \"1h\""); }
    if (a?.message !== `automations/${a?.key}.message.md`) say("chart.automation", `${at}.message`, `automations/${a?.key}.message.md`);
    const said = env.files?.[String(a?.message)]?.text;
    if (said !== undefined && said.trim().length > MAX_AUTOMATION_TEXT) say("chart.automation", `${at}.message`, `${said.trim().length} characters: at most ${MAX_AUTOMATION_TEXT}, the agent is given no more`);
    if (a?.spends !== "none" && a?.spends !== "model") say("chart.automation", `${at}.spends`, "none or model (a run may cost a model call)");
    when(at, a?.when);
  });

  // ---- events (alta-event-0.1): names and facts, never code
  if (c.events !== undefined && (!Array.isArray(c.events) || !c.events.length || c.events.length > MAX_CHART_EVENTS)) say("chart.events", "events", `a list of 1 to ${MAX_CHART_EVENTS} events`);
  const eventNames = new Set<string>();
  (Array.isArray(c.events) ? c.events : []).forEach((e, i) => {
    const at = `events[${i}]`;
    if (!isObj(e)) { say("chart.events", at, "an object: { name, title, needs?, may? }"); return; }
    unknownKeys(e, "event", at);
    if (typeof e.name !== "string" || !CHART_EVENT_NAME.test(e.name)) say("chart.events", `${at}.name`, "one to three lower-case words joined by dots, such as order.paid; on the machine it is chart.<chart id>.<name>");
    else if (eventNames.has(e.name)) say("chart.events", `${at}.name`, `${e.name} is declared twice`);
    eventNames.add(e.name as string);
    if (!bothLangs(e.title)) say("chart.texts", `${at}.title`, "a title in English and French");
    const facts = new Set<string>();
    for (const k of ["needs", "may"] as const) {
      const list = e[k];
      if (list === undefined) continue;
      if (!Array.isArray(list) || !list.length || list.some(f => typeof f !== "string" || !EVENT_KEY.test(f))) { say("chart.events", `${at}.${k}`, `a list of facts, each a short word (${EVENT_KEY.source})`); continue; }
      for (const f of list as string[]) { if (facts.has(f)) say("chart.events", `${at}.${k}`, `${f} is listed twice`); facts.add(f); }
    }
    if (facts.size > MAX_EVENT_KEYS) say("chart.events", at, `at most ${MAX_EVENT_KEYS} facts`);
  });

  // ---- knowledge (alta-knowledge-0.1 §3): the blocks, reads and kinds of documents of its space
  knowledgeProblems(c, say, warn);
  // ---- the conversation after the install (RFC 0056)
  if (isObj(c.personalize)) unknownKeys(c.personalize, "personalize", "personalize");
  for (const x of personalizeProblems(c, env.files, { project: isProjectChart(c) })) say("chart.personalize", x.field, x.msg);
  // ---- what it makes (RFC 0057)
  for (const x of outputProblems(c, env.files, isProjectChart(c))) say("chart.output", x.field, x.msg);

  // ---- flows (alta-flow-0.1): folders of the chart, each added to the machine by a part `flow.add`
  if (c.flows !== undefined && (!Array.isArray(c.flows) || !c.flows.length || c.flows.length > MAX_CHART_FLOWS)) say("chart.flows", "flows", `a list of 1 to ${MAX_CHART_FLOWS} folders, each flows/<flow id>`);
  const shippedFlows = new Set<string>();
  const addParts = (Array.isArray(c.parts) ? c.parts : []).filter(p => isObj(p) && p.do === "flow.add");
  (Array.isArray(c.flows) ? c.flows : []).forEach((f, i) => {
    const at = `flows[${i}]`;
    const id = typeof f === "string" ? CHART_FLOW.exec(f)?.[1] : undefined;
    if (!id) { say("chart.flows", at, "a folder of the chart: flows/<flow id>"); return; }
    if (shippedFlows.has(id)) say("chart.flows", at, `${id} is listed twice`);
    shippedFlows.add(id);
    if (!addParts.some(p => isObj(p.args) && p.args.flow === id)) say("chart.flows", at, `no part adds this flow: write a part { "do": "flow.add", "args": { "flow": "${id}" } }`);
    if (!env.files) return;
    const file = env.files[`${f}/flow.json`];
    if (!file || typeof file.text !== "string") { say("chart.flows", at, `${f}/flow.json is not in the chart folder`); return; }
    let flow: Record<string, unknown>;
    try { flow = JSON.parse(file.text) as Record<string, unknown>; } catch { say("chart.flows", at, `${f}/flow.json is not JSON`); return; }
    if (flow?.id !== id) say("chart.flows", at, `the flow's id is ${String(flow?.id)}, its folder says ${id}`);
    if (flow?.chart !== undefined && flow.chart !== c.id) say("chart.flows", at, `the flow names the chart ${String(flow.chart)}: a flow a chart ships names that chart, or none`);
    const inside = Object.keys(env.files).filter(k => k.startsWith(`${f}/`)).map(k => k.slice(f.length + 1));
    for (const problem of checkFlow(flow, { files: inside, agents: (Array.isArray(c.agents) ? c.agents : []).map(a => String((a as { id?: unknown })?.id)), blocks: isObj(c.knowledge) ? requirableBlocks({ id: String(c.id), knowledge: c.knowledge }) : [] }).slice(0, 5)) say("chart.flows", at, `${f}/flow.json: ${problem}`);
    // A secret of the flow is asked by the install: a sign-in of the chart gives it, never a file the owner writes.
    for (const sv of Array.isArray(flow?.services) ? flow.services as Record<string, unknown>[] : []) {
      if (typeof sv?.secret !== "string" || !(Array.isArray(flow.steps) ? flow.steps as Record<string, unknown>[] : []).some(x => x?.by === "script" && x.service === sv.id)) continue;
      if (!Object.values(signins).some(x => x?.use === "flow.secret" && x.args?.name === sv.secret)) say("chart.flow-secret", at, `${f}/flow.json: the service ${String(sv.id)} needs the secret ${sv.secret}, which no sign-in of the chart asks: add one with "use": "flow.secret"`);
    }
    // An event of this chart the flow says or starts on is one the chart declares.
    const named = [...(Array.isArray(flow?.on) ? flow.on : []).map(o => (o as { event?: unknown })?.event), ...(Array.isArray(flow?.steps) ? flow.steps : []).flatMap(s => (Array.isArray((s as { emits?: unknown })?.emits) ? (s as { emits: { event?: unknown }[] }).emits.map(e => e?.event) : []))];
    for (const n of new Set(named)) if (chartOfEvent(n) === c.id && !eventNames.has(String(n).slice(`chart.${c.id}.`.length))) say("chart.flows", at, `the flow names the event ${String(n)}, which this chart does not declare in events`);
    // An agent step's tools are tools its agent may use: a step that needs fs.write from an agent that denies it fails every run.
    for (const st of Array.isArray(flow?.steps) ? flow.steps as Record<string, unknown>[] : []) {
      if (st?.by !== "agent" || !Array.isArray(st.tools)) continue;
      const agent = (Array.isArray(c.agents) ? c.agents : []).find(a => (a as { id?: unknown })?.id === st.agent) as { permissions?: { tools?: { allow?: unknown; deny?: unknown } } } | undefined;
      const tp = agent?.permissions?.tools;
      if (!tp) continue;
      const allow = Array.isArray(tp.allow) ? tp.allow as string[] : null, deny = Array.isArray(tp.deny) ? tp.deny as string[] : [];
      const refused = (st.tools as unknown[]).filter(t => typeof t === "string" && (deny.includes(t) || (allow && !allow.includes(t))));
      if (refused.length) say("chart.flows", at, `${f}/flow.json: the step ${String(st.id)} needs ${refused.join(", ")}, which the agent ${String(st.agent)} may not use (its permissions.tools): allow it on the agent, or take it off the step`);
    }
  });
  addParts.forEach(p => { if (!isObj(p.args) || typeof p.args.flow !== "string" || !shippedFlows.has(p.args.flow)) say("chart.flows", `parts.${String(p.id)}`, "flow.add adds a flow the chart lists in flows"); });

  // ---- services, uses, models
  const services = Array.isArray(c.services) ? c.services : [];
  const own = new Map<string, Service>();
  services.forEach((s, i) => {
    const at = `services[${i}]`;
    unknownKeys(s, "service", at);
    if (!SERVICE_ID.test(String(s?.id))) say("service.owner", `${at}.id`, "a service id is 2 to 32 lower-case letters, digits and dashes");
    else if (own.has(s.id)) say("service.owner", `${at}.id`, `${s.id} is declared twice`);
    own.set(s?.id, s);
    const labels = isPerOSTable(s?.label) ? Object.values(s.label as object) : [s?.label];
    if (!labels.length || labels.some(l => typeof l !== "string" || !/^[A-Za-z0-9@._-]{3,120}$/.test(l))) say("service.owner", `${at}.label`, "the launchd label or the systemd unit, per system");
    if (s?.port !== undefined && !(Number.isInteger(s.port) && s.port > 0 && s.port < 65536)) say("service.owner", `${at}.port`, "a port on 127.0.0.1");
    if (s?.protocol !== undefined) {
      if (!(SERVICE_PROTOCOLS as readonly unknown[]).includes(s.protocol)) say("service.owner", `${at}.protocol`, `how the service answers on its port: ${SERVICE_PROTOCOLS.join(" or ")}`);
      else if (s.port === undefined) say("service.owner", `${at}.protocol`, "a protocol goes with a port");
    }
    if (s?.health !== undefined) proofCheck(`${at}.health`, s.health, say);
    when(at, s?.when);
  });
  const ports = services.map(s => s?.port).filter(p => p !== undefined);
  if (new Set(ports).size !== ports.length) say("service.owner", "services", "two services of this chart share a port");
  for (const o of env.others ?? []) for (const s of o.services ?? []) {
    if (o.id === c.id) continue;
    if (own.has(s.id)) say("service.owner", "services", `${s.id} is owned by ${o.id}: write "uses": ["service:${s.id}"] instead`);
    else if (s.port !== undefined && ports.includes(s.port)) say("service.owner", "services", `port ${s.port} is owned by ${o.id}`);
  }
  const uses = Array.isArray(c.uses) ? c.uses : [];
  for (const u of uses) {
    const id = /^service:([a-z][a-z0-9-]{1,31})$/.exec(String(u))?.[1];
    if (!id) say("service.owner", "uses", `${u}: "service:<id>"`);
    else if (own.has(id)) say("service.owner", "uses", `${id} is owned by this chart: it is not also used`);
    else if (env.others && !env.others.some(o => (o.services ?? []).some(s => s.id === id))) say("service.owner", "uses", `no chart owns the service ${id}`);
  }
  const models = Array.isArray(c.models) ? c.models : [];
  for (const m of models) if (!LOCAL_MODEL.test(String(m))) say("chart.unknown-key", "models", `${m}: a local model name such as qwen3-embedding:0.6b`);

  // ---- hooks
  for (const [id, h] of Object.entries(isObj(c.hooks) ? c.hooks as Record<string, Hook> : {})) {
    unknownKeys(h, "hook", `hooks.${id}`);
    if (!/^[a-z][a-z0-9_.-]{0,63}$/.test(id) || !(HOOK_KINDS as readonly string[]).includes(h?.kind) || h?.contract !== 1 || typeof h?.doc !== "string" || !h.doc.trim()) say("chart.hook", `hooks.${id}`, `a hook point has a kind (${HOOK_KINDS.join(", ")}), contract 1 and a doc`);
  }

  // ---- package
  const pk = c.package;
  const dataKind = isContentChart(c);
  if (pk !== undefined) {
    if (!isObj(pk) || !["chart", "alta-module", "skill", "data"].includes(String(pk.type))) say("chart.kind", "package.type", "chart, alta-module, skill or data");
    else if (pk.type === "alta-module") {
      if (c.origin !== "alta") say("chart.scripts-alta", "package", "alta-module scripts are only for Alta's own charts");
      if (!isObj(pk.scripts)) say("chart.scripts-alta", "package.scripts", "the install and check scripts, per system");
      if (pk.module !== undefined && !isObj(pk.module)) say("chart.scripts-alta", "package.module", "the module contract of the engine, an object");
    } else if (pk.type === "skill" && (!/^@[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9][a-z0-9-]{0,63}$/.test(String(pk.ref)) || !isVersion(pk.version) || !/^[0-9a-f]{64}$/.test(String(pk.sha256)))) say("chart.kind", "package", "a skill is pinned: ref \"@owner/name\", version, sha256");
  }
  if (dataKind && pk !== undefined && pk?.type !== "data") say("chart.data-only", "package.type", `a content chart is data only: "package": { "type": "data" }, or no package`);
  if (dataKind && caps.length) say("chart.data-only", "capabilities", "a content chart needs no capability");

  // ---- parts
  const parts = Array.isArray(c.parts) ? c.parts : [];
  if (!Array.isArray(c.parts) && !soon) say("chart.part-id", "parts", "a list of parts (empty when the chart only adds data)");
  const partIds = new Set<string>();
  parts.forEach((p, i) => {
    const at = `parts[${i}]`;
    unknownKeys(p, "part", at);
    if (!PART_ID.test(String(p?.id))) say("chart.part-id", `${at}.id`, "a part id is 1 to 32 lower-case letters, digits and dashes");
    else if (partIds.has(p.id)) say("chart.part-id", `${at}.id`, `${p.id} is used twice`);
    partIds.add(p?.id);
    if (p?.title !== undefined && !bothLangs(p.title)) say("chart.texts", `${at}.title`, "a title in English and French");
    const ex = exInfo(p?.do);
    if (!ex) { say("chart.part-executor", `${at}.do`, `${String(p?.do)} is not in the closed list of executors`); return; }
    if (dataKind) say("chart.data-only", `${at}.do`, "a content chart runs nothing: its data is read by the app its extension names");
    // `host`: a HostCond, on a host the chart supports (a part that exists nowhere the chart runs is a mistake).
    const ph = p.host;
    if (ph !== undefined && !isHostCond(ph)) say("chart.part-host", `${at}.host`, `${String(ph)} is not a host (${HOST_CONDS.join(", ")})`);
    else if (ph !== undefined && ph !== "local" && (!c.support || hostedLevel(c.support as Support) === "no")) say("chart.part-host", `${at}.host`, `the part exists only ${ph}, and the chart does not run hosted (support.hosted)`);
    const hostedHere = ph !== "local";
    // A part whose executor runs on some of the chart's systems only is left out on the others (its step is not shown
    // there, and it counts as done for `requires`): said as a warning. On none of them, an error.
    const offOs = platforms.filter(os => !ex.os.includes(os));
    if (offOs.length && offOs.length === platforms.length) for (const os of offOs) say("chart.part-os", `${at}.do`, `${p.do} does not run on ${os}`);
    else for (const os of offOs) warn("chart.part-os", `${at}.do`, `${p.do} does not run on ${os}: the part is left out there`);
    if (hostedOk && hostedHere && !ex.hosted) say("chart.part-os", `${at}.do`, `${p.do} cannot run hosted; the chart says it works hosted (give the part "host": "local")`);
    argsOf(at, p.do, p.args, true, "chart.part-secret");
    if (p.resources !== undefined) resBlock(`${at}.resources`, p.resources);
    if (p.downloads !== undefined && (!Array.isArray(p.downloads) || !p.downloads.length || p.downloads.length > MAX_DOWNLOADS || p.downloads.some(x => typeof x !== "string" || !x.startsWith("~/") || pathProblems(x).length))) say("chart.part-downloads", `${at}.downloads`, `1 to ${MAX_DOWNLOADS} files under ~/`);
    when(at, p.when);
    if (!Array.isArray(p.proof)) say("chart.part-proof", `${at}.proof`, "a list of read-only checks");
    else {
      p.proof.forEach((k, j) => proofCheck(`${at}.proof[${j}]`, k, say, needs, { id: c.id, values }));
      if (ex.writes && !p.proof.length) say("chart.part-proof", `${at}.proof`, `${p.do} writes: the part needs a proof (the run alone never proves it)`);
      partInputs(at, p, say);
    }
    const u = p.undo ?? "none";
    const exUndo = ex.undo ?? "none";
    const ok = u === "none" || (u === "auto" && exUndo === "auto") || (u === "command" && (exUndo === "command" || exUndo === "auto")) || (u === "archive" && (exUndo === "archive" as string));
    if (!["auto", "command", "archive", "none"].includes(u)) say("chart.part-undo", `${at}.undo`, "auto, command, archive or none");
    else if (!ok) say("chart.part-undo", `${at}.undo`, `${p.do} is undone "${exUndo}": the part cannot promise "${u}"`);
    // A part may be more careful than the machine's repair policy, never less: there is no "auto" and no "off".
    if (p.repair !== undefined && p.repair !== "ask") say("chart.part-repair", `${at}.repair`, `${JSON.stringify(p.repair)}: a part only says "ask"; leave it out for the machine's policy`);
  });
  const graph = new Map<string, string[]>();
  // The part `main` generates (kind system) is a part like the others here: its `requires` follow the same rules,
  // and a part may require it.
  const mainOwn = kindOk && c.kind === "system" && isObj(c.main) ? (c.main as MainAgent) : undefined;
  if (mainOwn) partIds.add("main");
  const reqParts = [...parts.map((p, i) => [p, `parts[${i}].requires`] as const),
    ...(mainOwn ? [[{ id: "main", requires: mainOwn.requires } as ChartPart, "main.requires"] as const] : [])];
  reqParts.forEach(([p, field]) => {
    const reqs = Array.isArray(p?.requires) ? p.requires : [];
    if (p?.requires !== undefined && !Array.isArray(p.requires)) say("chart.part-requires", field, "a list of part ids, \"signin:<id>\" and \"need:<id>\"");
    for (const r of reqs) {
      if (typeof r !== "string") { say("chart.part-requires", field, `${String(r)}: a part id, "signin:<id>" or "need:<id>"`); continue; }
      if (r.startsWith("signin:")) { if (!signins[r.slice(7)]) say("chart.part-requires", field, `${r}: no such sign-in`); }
      else if (r.startsWith("need:")) { if (!needs[r.slice(5)]) say("chart.part-requires", field, `${r}: no such need`); }
      else if (!partIds.has(r) || r === p.id) say("chart.part-requires", field, `${r}: no such part`);
    }
    graph.set(p?.id, reqs.filter(r => typeof r === "string" && !r.startsWith("signin:") && !r.startsWith("need:")));
  });
  const done = new Set<string>(), stack = new Set<string>();
  const visit = (id: string): boolean => {
    if (stack.has(id)) return true;
    if (done.has(id)) return false;
    stack.add(id);
    const cyc = (graph.get(id) ?? []).some(visit);
    stack.delete(id); done.add(id);
    return cyc;
  };
  for (const id of graph.keys()) if (visit(id)) { say("chart.part-cycle", "parts", "parts require each other"); break; }

  // ---- capabilities: exactly those of the executors named
  const need = new Set<string>();
  const addCap = (exId: string | undefined) => { const cap = exId ? exInfo(exId)?.cap : null; if (cap) need.add(cap); };
  parts.forEach(p => addCap(p?.do));
  // The generated part of each MCP server (§10a) runs mcp.add.
  mcpParts(c).forEach(p => addCap(p.do));
  // The generated part `alta` (RFC 0020 §6) runs alta.connect.
  addCap(altaPart(c)?.do);
  // A sign-in of the chart, or one an asked need brings (RFC 0064).
  Object.values(isObj(c.signins) || c.signins === undefined ? withAsked(c).signins ?? {} : {}).forEach(s => addCap(s?.use));
  const repairs = Array.isArray(c.repairs) ? c.repairs : [];
  repairs.forEach(r => { const k = repairKind(r?.kind); if (k && k.executor !== "part" && k.executor !== "signin") addCap(k.executor); });
  // A need whose provider is connected by a sign-in may say setup: the generated sign-in step runs with it.
  // And the executors of its providers' repairs (an embeddings provider's model.pull): the guard runs them with it.
  const mayCap = new Set(Object.values(needs).some(n => candidates(n).some(p => p.signins.length)) ? ["setup"] : []);
  for (const n of Object.values(needs)) for (const p of candidates(n)) for (const r of p.repairs ?? []) {
    const k = repairKind(r.kind);
    const cap = k && k.executor !== "part" && k.executor !== "signin" ? exInfo(k.executor)?.cap : null;
    if (cap) mayCap.add(cap);
  }
  const missingCaps = [...need].filter(x => !caps.includes(x as Capability)), extra = caps.filter(x => !need.has(x) && !mayCap.has(x) && x !== "forge" && x !== "pay" && x !== "projects" && x !== "phone-files");
  if (missingCaps.length || extra.length) say("chart.capabilities", "capabilities", `the executors this chart names need [${[...need].sort().join(", ")}]${missingCaps.length ? `; missing ${missingCaps.join(", ")}` : ""}${extra.length ? `; not needed ${extra.join(", ")}` : ""}`);

  // ---- proofs
  const pr = c.proofs;
  if (!isObj(pr)) { if (!soon && !isBundle(c)) say("chart.proof-ready", "proofs", "proofs with at least ready"); }
  else {
    unknownKeys(pr, "proofs", "proofs");
    for (const role of ["installed", "ready"] as const) {
      const list = pr[role];
      if (list === undefined) continue;
      if (!Array.isArray(list)) { say("chart.proof-check", `proofs.${role}`, "a list of checks"); continue; }
      list.forEach((k, j) => proofCheck(`proofs.${role}[${j}]`, k, say, needs, { id: c.id, values }));
      noPartInputs(list, `proofs.${role}`, say);
    }
    if (["agent", "team", "module"].includes(c.kind) && (!Array.isArray(pr.ready) || !pr.ready.length)) say("chart.proof-ready", "proofs.ready", `a ${c.kind} chart says how it is proven ready, end to end`);
    if (c.kind === "package" && (!Array.isArray(pr.installed) || !pr.installed.length)) say("chart.kind", "proofs.installed", "a package chart says how it is proven installed");
    const aliveIds = new Set<string>();
    (Array.isArray(pr.alive) ? pr.alive : []).forEach((a, j) => {
      const at = `proofs.alive[${j}]`;
      unknownKeys(a, "alive", at);
      if (!PART_ID.test(String(a?.id)) || aliveIds.has(a.id)) say("chart.proof-check", `${at}.id`, "a unique id");
      aliveIds.add(a?.id);
      if (a?.title !== undefined && !bothLangs(a.title)) say("chart.texts", `${at}.title`, "a title in English and French");
      if (!isObj(a?.check)) { say("chart.proof-check", `${at}.check`, "a read-only check"); return; }
      proofCheck(`${at}.check`, a.check, say, needs, { id: c.id, values });
      noPartInputs([a.check], `${at}.check`, say);
      if (typeof a.check.type === "string" && !CHEAP_CHECKS.includes(a.check.type)) say("chart.alive-cost", `${at}.check`, `${a.check.type} is not a cheap check: an alive proof costs nothing`);
      // Asking an account live can cost its owner a call to a mind.
      if (a.check.type === "signin" && a.check.live !== undefined) say("chart.alive-cost", `${at}.check.live`, "a sign-in asked live is not a cheap check: an alive proof costs nothing");
      if (a.every !== undefined) { const d = durationS(a.every); if (d === null || d < 300) say("chart.alive-every", `${at}.every`, "a duration of 5m or more (default 15m)"); }
      if (a.grace !== undefined && !(Number.isInteger(a.grace) && a.grace >= 1 && a.grace <= 20)) say("chart.alive-every", `${at}.grace`, "failures in a row before it counts: 1 to 20 (default 2)");
      when(at, a.when);
      for (const r of a.repair ?? []) if (!repairs.some(x => x?.id === r)) say("repair.proof", `${at}.repair`, `${r} is not a repair of this chart`);
      // The part it watches: a failure offers that part's step. Without it, a proof with repairs that is not a need's
      // proof has no step to offer when it gives up.
      if (a.part !== undefined) { if (typeof a.part !== "string" || !partIds.has(a.part)) say("chart.alive-part", `${at}.part`, `${String(a.part)} is not a part of this chart`); }
      else if (Array.isArray(a.repair) && a.repair.length && a.check.type !== "need") warn("chart.alive-part", `${at}.part`, "name the part this proof watches: a failure will have no step to offer");
    });
  }

  // ---- repairs
  const repairIds = new Set<string>();
  repairs.forEach((r, i) => {
    const at = `repairs[${i}]`;
    unknownKeys(r, "repair", at);
    if (!PART_ID.test(String(r?.id)) || repairIds.has(r.id)) say("repair.kind", `${at}.id`, "a unique id of lower-case letters, digits and dashes");
    repairIds.add(r?.id);
    const k = repairKind(r?.kind);
    if (!k) { say("repair.kind", `${at}.kind`, `${String(r?.kind)} is not a repair kind (${REPAIR_KIND_IDS.join(", ")})`); return; }
    const a = isObj(r.args) ? r.args : {};
    const rspec = exInfo(k.executor)?.args ?? {};
    for (const [n, v] of Object.entries(a)) {
      if (isRef(v)) say("repair.args", `${at}.args.${n}`, "a repair takes literals only, never a value reference");
      else if (looksSecret(v) || (rspec[n] ? paramKind(rspec[n]) === "secret" : SECRET_ARG.test(n))) say("repair.args", `${at}.args.${n}`, "a repair never carries a secret");
      else if (!k.args.includes(n)) say("repair.args", `${at}.args.${n}`, `${r.kind} takes ${k.args.join(", ") || "no argument"}`);
    }
    for (const n of k.args) if (a[n] === undefined) say("repair.args", `${at}.args`, `${r.kind} needs ${n}`);
    if (r.title !== undefined && !bothLangs(r.title)) say("chart.texts", `${at}.title`, "a title in English and French");
    if (r.suggest !== undefined && typeof r.suggest !== "boolean") say("repair.kind", `${at}.suggest`, "true or false");
    const target = (msg: string) => say("repair.target", `${at}.args`, msg);
    switch (k.kind) {
      case "service.restart": {
        const id = String(a.id ?? "");
        if (uses.includes(`service:${id}`)) say("repair.owner", `${at}.args.id`, `${id} is owned by another chart: only its owner restarts it`);
        else if (a.id !== undefined && !own.has(id)) target(`${id} is not a service of this chart`);
        break;
      }
      case "model.pull": if (a.model !== undefined && !models.includes(String(a.model))) target(`${a.model} is not in this chart's models`); break;
      case "runtime.recover": if (c.kind !== "system" && c.kind !== "runtime") target("a runtime is recovered by the system chart or its own runtime chart only"); break;
      case "instructions.restore": if (c.kind !== "system") target("the engine's rules are put back by the system chart only"); break;
      case "runtime.link": if (c.kind !== "system") target("the engine's plugin is put back in the runtime by the system chart only"); break;
      case "runtime.rollback": if (c.kind !== "system" && c.kind !== "runtime") target("a runtime goes back to an earlier version by the system chart or its own runtime chart only"); break;
      case "runtime.settings": if (c.kind !== "system" && c.kind !== "runtime") target("a runtime's settings are put back by the system chart or its own runtime chart only"); break;
      case "automations.follow": if (c.kind !== "system") target("the engine's automations are updated by the system chart only"); break;
      case "disk.clean": if (c.kind !== "system") target("the disk is cleaned by the system chart only"); break;
      case "automation.rerun": if (a.key !== undefined && !keys.has(String(a.key))) target(`${a.key} is not an automation of this chart`); break;
      case "signin.refresh": {
        const tools = Object.values(signins).filter(s => s?.use === "signin.cli").map(s => s.args?.tool);
        if (a.tool !== undefined && !tools.includes(String(a.tool))) target(`${a.tool} is not a tool this chart signs in with`);
        else if (a.tool !== undefined && !(signinTool(a.tool) as { refresh?: unknown } | undefined)?.refresh) warn("repair.target", `${at}.args.tool`, `${a.tool} has no refresh command: this repair is never offered`);
        break;
      }
      case "channel.reconnect": case "channel.pair": {
        const chans = Object.values(signins).filter(s => s?.use === "channel.connect").map(s => s.args?.channel);
        if (a.channel !== undefined && !chans.includes(String(a.channel))) target(`${a.channel} is not a channel this chart connects`);
        break;
      }
      case "signin.again": if (a.signin !== undefined && !signins[String(a.signin)]) target(`${a.signin} is not a sign-in of this chart`); break;
      case "part.reapply": if (a.part !== undefined && !partIds.has(String(a.part))) target(`${a.part} is not a part of this chart`); break;
    }
  });

  // ---- kinds: what each must and must not have
  if (kindOk && !soon) {
    const has = (k: keyof Chart) => k === "agents" ? agents.some(a => a?.on !== "main") : Array.isArray(c[k]) ? (c[k] as unknown[]).length > 0 : c[k] !== undefined && c[k] !== null;
    const must = (cond: boolean, field: string, msg: string) => { if (!cond) say("chart.kind", field, msg); };
    switch (c.kind) {
      case "agent": must(agents.length === 1, "agents", "an agent chart has exactly one agent"); break;
      case "team": must(agents.length >= 2, "agents", "a team chart has two agents or more"); break;
      case "module": must(parts.length > 0, "parts", "a module chart has parts"); break;
      case "package": must(!!pk && pk.type !== "data", "package", "a package chart says where its program comes from"); must(!has("agents") && !has("automations"), "agents", "a package chart has no agents and no automations"); break;
      case "skill": must(has("skills") || has("plugins"), "skills", "a skill chart lists its skills or its plugins"); must(!has("agents") && !has("services"), "agents", "a skill chart has no agents and no services"); break;
      case "system": must(c.origin === "alta", "origin", "a system chart is Alta's own"); break;
      case "runtime": {
        const id = c.runtime;
        must(c.origin === "alta", "origin", "a runtime chart is Alta's own");
        must(!has("agents") && !has("automations") && !has("skills"), "agents", "a runtime chart has no agents, no automations and no skills");
        const other = Object.keys(isObj(c.needs) ? c.needs : {}).filter(k => k !== "$comment" && !["mind", "channel"].includes(needs[k]?.kind ?? ""));
        must(!other.length, "needs", `a runtime chart needs only a mind and a channel (not ${other.join(", ")})`);
        must(parts.some(p => p?.do === "runtime.install" && p.args?.runtime === id), "parts", `a runtime chart has a part runtime.install { runtime: "${String(id)}" }`);
        const isRt = (k: unknown, state?: string) => isObj(k) && k.type === "runtime" && k.id === id && (state === undefined || k.state === state);
        must(Array.isArray(pr?.installed) && pr.installed.some(k => isRt(k)), "proofs.installed", `a runtime chart is proven installed by { "type": "runtime", "id": "${String(id)}" }`);
        must(Array.isArray(pr?.ready) && pr.ready.some(k => isRt(k)), "proofs.ready", `a runtime chart is proven ready by { "type": "runtime", "id": "${String(id)}" }`);
        must(Array.isArray(pr?.alive) && pr.alive.some(a => isRt(a?.check, "alive")), "proofs.alive", `a runtime chart is kept alive by { "type": "runtime", "id": "${String(id)}", "state": "alive" }`);
        break;
      }
      case "bundle": break;   // its own rules below (core/charts/bundle.ts, chart.bundle)
      case "content": must(isObj(c.extensions) && Object.keys(c.extensions).some(k => k !== "$comment"), "extensions", "a content chart carries its data in one extension at least (\"extensions\": { \"<app id>\": { … } })"); break;
    }
    if (c.kind === "runtime" && c.runtime === undefined) say("chart.runtime", "runtime", "a runtime chart names the runtime it installs: \"runtime\": \"<id>\"");
    if (dataKind) for (const k of ["agents", "automations", "events", "flows", "services", "signins", "skills", "plugins", "needs", "hooks", "repairs", "models", "uses", "runtime", "main", "output"] as const) if (has(k)) say("chart.data-only", k, `a content chart is data for an app: it has no ${k} and writes nothing on the machine`);
  }

  // ---- a bundle: its members and nothing of its own (RFC 0037); its members too when the reader knows them
  if (kindOk && isBundle(c)) for (const x of bundleProblems(c as unknown as Record<string, unknown>, env.others?.some(o => o.kind !== undefined) ? env.others as never : undefined)) (x.level === "warning" ? warn : say)(x.rule, x.field, x.msg);

  // ---- extensions: the envelope here, what is inside by the app that registered it (never widens the chart)
  out.push(...extensionProblems(c as unknown as Record<string, unknown>, { known: env.extensions, files: env.files, apps: env.apps }));

  // ---- locality and online services
  for (const x of mcpProblems(c, { values: (isObj(c.values) ? c.values : {}) as Record<string, Value>, needs: needs as never, plugged: Object.values(plugged).flatMap(p => Object.values(p.servers)) })) (x.level === "warning" ? warn : say)(x.rule, x.field, x.msg);
  for (const x of externalProblems(c, { dataKind: dataKind || isBundle(c), mustDeclare: c.privacy === "shareable" || c.origin === "community", executors })) (x.level === "warning" ? warn : say)(x.rule, x.field, x.msg);
  if (c.review?.guardian && !Array.isArray(c.review.guardian.touches)) say("chart.kind", "review.guardian.touches", "a list");
  // ---- space: the scope, the roles, what a space bounds, the names (§3b)
  for (const x of chartSpaceProblems(c)) say(x.rule, x.field, x.msg);
  // ---- projects: what a chart of scope project may hold, its kit (RFC 0029 §3, §4)
  for (const x of chartProjectProblems(c as never)) say(x.rule, x.field, x.msg);
  // ---- a connector: what it connects the machine to (§3c, RFC 0031 §1)
  for (const x of connectsProblems(c)) say(x.rule, x.field, x.msg);
  return out;
}

/** The `part` checks among a list of proofs (those inside an `all` too), with their fields. */
const partProofs = (list: Check[], at: string): { field: string; k: Check }[] =>
  list.flatMap((k, j) => (k?.type === "all" && Array.isArray(k.of) ? (k.of as Check[]).map((x, i) => ({ field: `${at}[${j}].of[${i}]`, k: x })) : [{ field: `${at}[${j}]`, k }]))
    .filter(x => x.k?.type === "part");

/**
 * A part's `part` proofs and the needs its arguments name, both ways: each need the part is applied with
 * (`"need:<id>"` in its `args`) is listed in `inputs` under the argument that passes it (`chart.part-inputs-missing`),
 * each `inputs` entry names a need an argument of the part passes (`chart.part-inputs-unused`), under that argument's
 * name and as the same need (`chart.part-inputs`). So the list stays what the chart computes.
 */
function partInputs(at: string, p: ChartPart, say: (rule: string, field: string, msg: string) => void) {
  const pp = partProofs(p.proof ?? [], `${at}.proof`);
  if (!pp.length) return;
  const args = (p.args ?? {}) as Record<string, unknown>;
  const passed = new Map(Object.entries(args).flatMap(([a, v]) => { const n = needRefOf(v); return n === undefined ? [] : [[n, a] as [string, string]]; }));
  const listed = new Set<string>();
  for (const { field, k } of pp) {
    if (!isObj(k.inputs)) continue;
    for (const [name, v] of Object.entries(k.inputs as Record<string, unknown>)) {
      const n = needRefOf(v);
      if (n === undefined) { say("chart.part-inputs", `${field}.inputs.${name}`, `an input of a part is "need:<id>", the need its argument ${name} passes`); continue; }
      listed.add(n);
      if (!passed.has(n)) { say("chart.part-inputs-unused", `${field}.inputs.${name}`, `need:${n}: no argument of the part passes it`); continue; }
      if (args[name] !== v) say("chart.part-inputs", `${field}.inputs.${name}`, args[name] === undefined ? `the part passes no argument ${name} (need:${n} is its ${passed.get(n)})` : `the part passes ${name} as ${String(args[name])}, not ${String(v)}`);
    }
  }
  for (const [n, a] of passed) if (!listed.has(n)) say("chart.part-inputs-missing", `${pp[0].field}.inputs`, `the part is applied with need:${n} (its argument ${a}): list it, "inputs": { "${a}": "need:${n}" }`);
}

/** A `part` proof outside a part names no inputs: only a part's own proof knows what it is applied with. */
function noPartInputs(list: Check[], at: string, say: (rule: string, field: string, msg: string) => void) {
  for (const { field, k } of partProofs(list, at)) if (k.inputs !== undefined) say("chart.part-inputs", `${field}.inputs`, "inputs only in the proof of the part itself");
}

/** A proof: a check of the closed list, read by the server; never the owner's answer nor an app's check. */
function proofCheck(field: string, k: Check, say: (rule: string, field: string, msg: string) => void, needs?: Record<string, NeedOf>, own?: { id: unknown; values: Record<string, Value> }) {
  if (!isObj(k)) { say("chart.proof-check", field, "a check { \"type\": … }"); return; }
  if (k.type === "need" && needs && k.chart === undefined && !needs[String(k.id)]) { say("chart.ref-unknown", field, `${String(k.id)} is not a need of this chart`); return; }
  if (NOT_A_PROOF.includes(String(k.type))) { say("chart.proof-check", field, `${k.type} is what the owner answered, not the machine: a proof reads the machine`); return; }
  const app = appCheckType(String(k.type));
  if (app) { say("chart.proof-check", field, `${k.type} is a check of the app ${app.app}, not of the machine: a proof reads the machine`); return; }
  // all { of }: each of its checks is a proof of its own (its needs, its kind), in one list, never nested.
  if (k.type === "all") {
    const of = (k as { of?: unknown }).of;
    if (!Array.isArray(of) || of.length < 1 || of.length > 16) { say("check.all", `${field}.of`, "1 to 16 checks"); return; }
    of.forEach((x, i) => {
      if ((x as Check | null)?.type === "all") say("check.all", `${field}.of[${i}]`, "no all inside all: list its checks in the one list");
      else proofCheck(`${field}.of[${i}]`, x as Check, say, needs, own);
    });
    return;
  }
  // An argument "need:<id>" (a part's, a ready or an alive proof): the provider that need is bound to. It names a need
  // of this chart, and the check is valid with every provider that need may take (a mind for `model.mind`).
  // The inputs of a part are the engine's own (alta-step --model, --channel): another name is no need's place.
  if (k.type === "part" && isObj(k.inputs)) {
    const other = Object.keys(k.inputs).filter(x => !(PART_INPUTS as readonly string[]).includes(x));
    if (other.length) { say("check.part", `${field}.inputs`, `${other.join(", ")}: a part's inputs are ${PART_INPUTS.join(" or ")}`); return; }
  }
  const refs = own && needs ? checkNeedRefs(k) : [];
  if (refs.length) {
    for (const r of refs) {
      const n = needs![r.need];
      if (!n) { say("chart.ref-unknown", `${field}.${r.field}`, `need:${r.need} is not a need of this chart`); return; }
      const wrong = candidates(n).find(p => checkProblems(field, withCheckArg(k, r.field, p.id)).length);
      if (wrong) { say("chart.need-kind", `${field}.${r.field}`, `need:${r.need} may be bound to ${wrong.id}, which ${String(k.type)}.${r.field} does not take`); return; }
    }
    k = resolveCheckNeeds(k, x => candidates(needs![x])[0]?.id) ?? k;
  }
  for (const x of checkProblems(field, k)) say(/signin check/.test(x) ? "check.signin" : /chart check/.test(x) ? "check.chart" : /all check/.test(x) ? "check.all" : /part check/.test(x) ? "check.part" : "chart.proof-check", field, x.replace(`${field}: `, ""));
  // chart { id, value | need } on the chart itself: an id of its values or needs.
  if (k.type === "chart" && own && k.id === own.id) {
    if (typeof k.value === "string" && !Object.hasOwn(own.values, k.value)) say("check.chart", field, `${k.value} is not a value of this chart`);
    if (typeof k.need === "string" && needs && !needs[k.need]) say("check.chart", field, `${k.need} is not a need of this chart`);
  }
}

/** The choice rules of the steps format on a choice value: one choice can be picked everywhere; one "Recommended" per host. */
function choiceRules(field: string, v: Value, say: (rule: string, field: string, msg: string) => void) {
  const step = { id: "v", kind: "choice", title: null, choices: v.choices } as unknown as Step;
  const small = (v.choices ?? []).some(x => x.resources);
  const hosts: [string, Host][] = REF_HOST_IDS.flatMap(id => [[id, REF_HOSTS[id]], ...(small ? [[`${id} as the smallest machine`, { ...REF_HOSTS[id], machine: SMALLEST_MACHINE }]] : [])] as [string, Host][]);
  const said = new Set<string>();
  for (const [name, h] of hosts) {
    const cs = choicesFor(step, h);
    if (!cs.some(x => !x.off) && !said.has("none")) { said.add("none"); say("choice.none-on-host", `${field}.choices`, `no choice can be picked ${name}`); }
    for (const x of cs) if (x.off && x.choice.recommended && !said.has(`off:${x.choice.id}`)) { said.add(`off:${x.choice.id}`); say("choice.recommended", `${field}.choices`, `${x.choice.id} is recommended but cannot be picked ${name}`); }
    if (cs.filter(x => x.choice.recommended).length > 1 && !said.has("rec")) { said.add("rec"); say("choice.recommended", `${field}.choices`, "two choices are recommended"); }
  }
  for (const x of v.choices ?? []) for (const m of choiceLookProblems(x)) say(m.startsWith("soon") ? "choice.soon" : "choice.icon", `${field}.choices`, `${x.id}: ${m}`);
  for (const x of v.choices ?? []) if (x.host !== undefined && !onHost(x.host, REF_HOSTS.local) && !onHost(x.host, REF_HOSTS["hosted-free"]) && !onHost(x.host, REF_HOSTS["hosted-paid"])) say("choice.recommended", `${field}.choices`, `${x.id}: unknown host`);
}

/** Problems of a chart, one line each, warnings left out (empty = valid). */
export function checkChart(c: unknown, env: ChartEnv = {}): string[] {
  return chartProblems(c, env).filter(p => p.level !== "warning").map(formatChartProblem);
}
/** Warnings of a chart, one line each. */
export function chartWarnings(c: unknown, env: ChartEnv = {}): string[] {
  return [...chartProblems(c, env).filter(p => p.level === "warning"), ...ownerChannelWarnings(c)].map(formatChartProblem);
}

// ---------------------------------------------------------------- widening

/**
 * What a new version adds that the owner never agreed to: a capability, a tool, an exec entry, a channel, a sign-in, a
 * peer, a task or a higher limit of an agent's threads,
 * a repair (its id, kind and target), an online service, a host, a kind of data that leaves the machine, or a less local `locality`. A widening always needs the consent screen again and is never applied in the background.
 */
export function widenings(old: Chart, next: Chart): string[] {
  old = withAsked(old); next = withAsked(next);
  const out: string[] = [];
  const add = (what: string, a: Iterable<string>, b: Iterable<string>) => { const s = new Set(a); for (const x of b) if (!s.has(x)) out.push(`${what} ${x}`); };
  add("capability", old.capabilities ?? [], next.capabilities ?? []);
  const toolsOf = (c: Chart) => (c.agents ?? []).flatMap(a => (a.permissions?.tools?.allow ?? []).map(t => `${a.id}:${t}`));
  add("tool", toolsOf(old), toolsOf(next));
  const deniedOf = (c: Chart) => new Set((c.agents ?? []).flatMap(a => (a.permissions?.tools?.deny ?? []).map(t => `${a.id}:${t}`)));
  const od = deniedOf(old), nd = deniedOf(next);
  for (const x of od) if (!nd.has(x) && (next.agents ?? []).some(a => a.id === x.split(":")[0])) out.push(`tool no longer denied ${x}`);
  add("exec", (old.agents ?? []).flatMap(a => (a.permissions?.exec?.allow ?? []).map(b => `${a.id}:${b.bin}`)), (next.agents ?? []).flatMap(a => (a.permissions?.exec?.allow ?? []).map(b => `${a.id}:${b.bin}`)));
  add("channel", (old.agents ?? []).flatMap(a => (a.permissions?.channels ?? []).map(ch => `${a.id}:${ch}`)), (next.agents ?? []).flatMap(a => (a.permissions?.channels ?? []).map(ch => `${a.id}:${ch}`)));
  // A sign-in is what it connects, whatever its id: the same account under another name asks for nothing more.
  const signinKey = ([, s]: [string, Signin]) => `${s.use}:${String(s.args?.tool ?? s.args?.channel ?? s.args?.id ?? s.args?.device ?? s.args?.provider ?? "")}`;
  add("sign-in", Object.entries(old.signins ?? {}).map(signinKey), Object.entries(next.signins ?? {}).map(signinKey));
  // A repair is compared by its id, its kind and its target (its literal args), never by its kind alone: a second
  // service.restart on another service is a new thing the guardian may do by itself, so the consent again.
  const repairKey = (r: Repair) => `${r.id}:${r.kind}${Object.entries(r.args ?? {}).sort(([x], [y]) => x < y ? -1 : x > y ? 1 : 0).map(([k, v]) => ` ${k}=${String(v)}`).join("")}`;
  add("repair", (old.repairs ?? []).map(repairKey), (next.repairs ?? []).map(repairKey));
  add("agent", (old.agents ?? []).map(a => a.id), (next.agents ?? []).map(a => a.id));
  out.push(...externalWidenings(old, next));
  out.push(...mcpWidenings(old, next));
  // A new role, a role required, a shared server used (§3b): the consent again.
  add("role", Object.entries(chartRoles(old)).map(([r, a]) => `${r}:${a}`), Object.entries(chartRoles(next)).map(([r, a]) => `${r}:${a}`));
  add("requires role", chartRequires(old), chartRequires(next));
  add("uses", chartUses(old), chartUses(next));
  out.push(...knowledgeWidenings(old, next));
  out.push(...threadsWidenings(old, next));
  // A new need, a wider accept, or another pinned provider: the consent again (a need bound by the owner's choice
  // follows the owner, a new version never widens it in the background).
  const on = needsOf(old), nn = needsOf(next);
  for (const [id, n] of Object.entries(nn)) {
    const o = on[id];
    if (!o) { out.push(`need ${id}`); continue; }
    const was = new Set(candidates(o).map(p => p.id));
    for (const p of candidates(n)) if (!was.has(p.id)) out.push(`need ${id}:${p.id}`);
    // A new site of a browser: a new sign-in and a new online service.
    for (const s of sitesOf(n)) if (!sitesOf(o).includes(s)) out.push(`need ${id} site ${s}`);
  }
  return out;
}
export const widens = (old: Chart, next: Chart) => widenings(old, next).length > 0;

/**
 * Is this part on this host: its `when` holds, its `host` holds, and its executor runs on this system. A part that is
 * not counts as done for `requires` (alta-chart §11). No host: every host (its step then carries `host`).
 */
export function partHere(p: ChartPart, chosen: Record<string, unknown>, host?: Host): boolean {
  if (!holds(p.when, chosen)) return false;
  if (!host) return true;
  if (!onHost(p.host, host)) return false;
  const ex = EXECUTORS.find(e => e.id === p.do);
  return !ex || ex.os.includes(host.os);
}

/** The parts that hold for these values (and this host), in the order they run: `requires` first, then the order of the list. */
export function partOrder(c: Chart, chosen: Record<string, unknown> = {}, host?: Host): ChartPart[] {
  const parts = (c.parts ?? []).filter(p => partHere(p, chosen, host));
  const byId = new Map(parts.map(p => [p.id, p]));
  const out: ChartPart[] = [], seen = new Set<string>();
  const visit = (p: ChartPart) => {
    if (seen.has(p.id)) return;
    seen.add(p.id);
    for (const r of p.requires ?? []) { const q = byId.get(r); if (q) visit(q); }
    out.push(p);
  };
  parts.forEach(visit);
  return out;
}
