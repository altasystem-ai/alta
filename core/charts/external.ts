// What a chart needs outside the machine (docs/standards/alta-chart-extensions-0.2.md §8, "External services and locality"):
// `locality`, one word a person can filter on, and `external.services`, the online services behind it, each with its
// hosts, phase, account and the data that leaves the machine.
//
// Lint cannot see everything (a skill's text may send an agent anywhere). From the closed lists it computes a floor
// (`localityFloor`): what the chart names that reaches the network. A chart may not say it is more local than its
// floor, and every network use lint can see must be covered by a declared service. Nothing here enforces anything at
// run time: the runtime's own sandbox and tool policy are the boundary. Pure: no disk, no network.

import type { Text } from "../steps/text";
import { EXECUTORS, type ExecutorInfo } from "../runs/executors";
import { signinTool, signinWay, splitHosts } from "../runs/signin";
import { repairKind } from "./repairs";
import { holds, needKey, refOf, whenProblems, withDefaults, type Value, type When } from "./values";
import { RUNTIMES } from "../runtimes/registry";
import { netTools } from "../runtimes/tools";
import { withAsked } from "./asked";
import { candidates, isNeedRef, needRefOf, needService, needsOf, provider, siteService, sitesOf } from "./needs";
import { mcpNet } from "./mcp";

export type Locality = "local" | "local-first" | "cloud";
/** From the most local to the least. */
export const LOCALITIES: readonly Locality[] = ["local", "local-first", "cloud"];
const rank = (l: Locality) => LOCALITIES.indexOf(l);
const maxLevel = (a: Locality, b: Locality): Locality => (rank(a) >= rank(b) ? a : b);

export type ServicePhase = "install" | "run";
export const SERVICE_PHASES: readonly ServicePhase[] = ["install", "run"];
export type ServiceAccount = "none" | "free" | "paid";
export const SERVICE_ACCOUNTS: readonly ServiceAccount[] = ["none", "free", "paid"];
/** What leaves the machine at run time (closed). Named apart from the chart kinds of chart.ts. */
export const EXTERNAL_DATA_KINDS = ["none", "prompts", "files", "messages", "contacts", "calendar", "audio", "images", "location", "identifiers", "usage", "browsing"] as const;
export type ExternalDataKind = (typeof EXTERNAL_DATA_KINDS)[number];

export interface ExternalService {
  id: string;
  name: string;
  purpose: Text;
  homepage?: string;
  hosts: string[];
  phase: ServicePhase[];
  required?: boolean;
  account?: ServiceAccount;
  signin?: string;
  data?: ExternalDataKind[];
  when?: When;
}
export interface External { services: ExternalService[] }

export const MAX_SERVICES = 24;
export const MAX_HOSTS = 16;
const SERVICE_ID = /^[a-z][a-z0-9-]{1,31}$/;
const SERVICE_KEYS = ["$comment", "id", "name", "purpose", "homepage", "hosts", "phase", "required", "account", "signin", "data", "when"];

/** Model providers that run on the machine. */
export const LOCAL_PROVIDERS: readonly string[] = ["ollama"];
/** The words a value may use to pick a mind (the engine's `--model local|claude|codex`), and their provider. */
export const MODEL_WORDS: Readonly<Record<string, string>> = { local: "ollama", claude: "anthropic", codex: "openai" };
/** The hosts of a model provider, when the code knows them. */
export const PROVIDER_HOSTS: Readonly<Record<string, readonly string[]>> = {
  anthropic: ["api.anthropic.com"],
  openai: ["api.openai.com"],
  "openai-codex": ["chatgpt.com"],
  google: ["generativelanguage.googleapis.com"],
  mistral: ["api.mistral.ai"],
  openrouter: ["openrouter.ai"],
};
/** The hosts of a chat channel. */
export const CHANNEL_HOSTS: Readonly<Record<string, readonly string[]>> = {
  telegram: ["api.telegram.org"],
  whatsapp: ["web.whatsapp.com", "*.whatsapp.net"],
  // Socket Mode: an outbound WebSocket to Slack, nothing inbound.
  slack: ["slack.com", "*.slack.com"],
  discord: ["discord.com", "gateway.discord.gg", "cdn.discordapp.com"],
};
/** Where a channel's plugin of the runtime comes from the first time (the runtime's catalog, then npm). */
export const CHANNEL_PLUGIN_HOSTS: readonly string[] = ["clawhub.ai", "registry.npmjs.org"];
const channelNet = (id: string): NetRow => ({ net: "run", hosts: [...CHANNEL_HOSTS[id], ...(id === "telegram" ? [] : CHANNEL_PLUGIN_HOSTS)] });

type NetRow = { net: ExecutorInfo["net"] | null; hosts?: readonly string[] };
/**
 * What an executor reaches, refined by its arguments (the executor's own `net`/`hosts` are the widest case). A row
 * whose `net` is null: with this value it stays on the machine. A row of the same `net` replaces the hosts; a row of
 * another `net` adds a use (the mind of alta-os reaches Claude at run time, on top of the install downloads); an
 * executor whose hosts are unknown is replaced by the row. Read from server/exec/*.mjs and the module scripts.
 */
export const NET_BY_ARG: Readonly<Record<string, readonly { arg: string; values: Readonly<Record<string, NetRow>> }[]>> = {
  "workflow.install": [{
    arg: "id",
    values: {
      // modules/google-tools/alta-google: the OAuth client once from Alta's site, then Google's sign-in and APIs.
      google: { net: "run", hosts: ["accounts.google.com", "oauth2.googleapis.com", "*.googleapis.com", "os.altasystem.ai"] },
      // modules/remarkable-tools: rmapi and the reMarkable cloud.
      remarkable: { net: "run", hosts: ["my.remarkable.com", "*.cloud.remarkable.com", "*.cloud.remarkable.engineering"] },
      // modules/remarkable-channel/scripts/install.sh: pymupdf, rmscene and rmc from PyPI, and the folders on the tablet.
      "remarkable-channel": { net: "install", hosts: ["my.remarkable.com", "*.cloud.remarkable.com", "*.cloud.remarkable.engineering", "pypi.org", "files.pythonhosted.org"] },
      // modules/ipad: iCloud Drive (the system syncs the folder).
      ipad: { net: "run", hosts: ["*.icloud.com"] },
      // modules/email: one mail through Gmail, by alta-google (its OAuth client once from Alta's site).
      email: { net: "run", hosts: ["accounts.google.com", "oauth2.googleapis.com", "*.googleapis.com", "os.altasystem.ai"] },
      // modules/local-voice/install.sh: mlx-audio from PyPI, the Qwen3-TTS weights from Hugging Face; offline after.
      "local-voice": { net: "install", hosts: ["pypi.org", "files.pythonhosted.org", "huggingface.co", "*.huggingface.co"] },
      // modules/owner-voice/scripts/install.sh: sherpa-onnx from PyPI, the voice model from Hugging Face; offline after.
      "owner-voice": { net: "install", hosts: ["pypi.org", "files.pythonhosted.org", "huggingface.co", "*.huggingface.co"] },
      // modules/local-transcription/install.sh: the whisper model from Hugging Face, once; offline after.
      "local-transcription": { net: "install", hosts: ["huggingface.co", "*.huggingface.co"] },
      // modules/flows-inngest/scripts/install.sh: the Inngest server from its GitHub release, its SDK from npm; offline after.
      "flows-inngest": { net: "install", hosts: ["github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com", "registry.npmjs.org"] },
      // modules/library-tools/scripts/install.sh (the package the module library installs first): PyYAML, pypdf and
      // BeautifulSoup from PyPI, when the machine's Python lacks them; offline after.
      library: { net: "install", hosts: ["pypi.org", "files.pythonhosted.org"] },
      // modules/briefing: the brief is written by a model, with mail, calendar, weather and news, and delivered.
      briefing: { net: "run" },
      rhythms: { net: null }, "people-digest": { net: null }, "external-drive-ingest": { net: null },
    },
  }],
  "backup.init": [{ arg: "connector", values: { "local-disk": { net: null } } }],
  "backup.run": [{ arg: "connector", values: { "local-disk": { net: null } } }],
  "backup.restore-test": [{ arg: "connector", values: { "local-disk": { net: null } } }],
  "tablet.pair": [{ arg: "device", values: { ipad: { net: null } } }],
  "channel.connect": [{ arg: "channel", values: Object.fromEntries(Object.keys(CHANNEL_HOSTS).map(id => [id, channelNet(id)])) }],
  "channel.reconnect": [{ arg: "channel", values: Object.fromEntries(Object.keys(CHANNEL_HOSTS).map(id => [id, { net: "run" as const, hosts: CHANNEL_HOSTS[id] }])) }],
  "runtime.read": [{ arg: "what", values: { memory: { net: null } } }],
  // A runtime's installer reaches its own hosts (its manifest's installHosts), not those of every runtime.
  ...Object.fromEntries((["runtime.install", "runtime.update"] as const).map(id => [id, [{ arg: "runtime",
    values: Object.fromEntries(RUNTIMES.filter(m => m.installHosts?.length).map(m => [m.id, { net: "install" as const, hosts: m.installHosts }])) }]])),
  // The runtime then thinks with the account the owner signed in to: the provider's own hosts; a model on this machine
  // reaches nothing at run time (its download is the engine's install, Ollama's own hosts).
  "runtime.bind": [{ arg: "provider", values: { local: { net: null }, claude: { net: "run", hosts: ["claude.ai", "claude.com", "platform.claude.com", ...PROVIDER_HOSTS.anthropic] }, codex: { net: "run", hosts: ["auth.openai.com", "chatgpt.com", ...PROVIDER_HOSTS.openai] }, gemini: { net: "run", hosts: [...PROVIDER_HOSTS.google] }, antigravity: { net: "run", hosts: ["accounts.google.com", "oauth2.googleapis.com", "*.googleapis.com", "registry.npmjs.org", "clawhub.ai"] } } }],
  "setup.alta-apply": [
    { arg: "model", values: { claude: { net: "run", hosts: ["claude.ai", ...PROVIDER_HOSTS.anthropic] }, codex: { net: "run", hosts: ["auth.openai.com", "chatgpt.com", ...PROVIDER_HOSTS.openai] } } },
    { arg: "channel", values: { telegram: { net: "run", hosts: CHANNEL_HOSTS.telegram } } },
  ],
};

/** Words for the three levels, and for "not declared" (the consent step, `alta template`, a market page). */
export const LOCALITY_WORDS: Readonly<Record<Locality | "undeclared", Text>> = {
  local: { en: "Runs on this machine only.", fr: "Tourne seulement sur cette machine." },
  "local-first": { en: "Works with the network off. Some extras use online services.", fr: "Marche sans réseau. Quelques extras passent par des services en ligne." },
  cloud: { en: "Needs online services to work.", fr: "A besoin de services en ligne pour marcher." },
  undeclared: { en: "Its author did not say whether it uses the network.", fr: "Son auteur n'a pas dit s'il utilise le réseau." },
};
/** Words for what leaves the machine. */
export const DATA_WORDS: Readonly<Record<ExternalDataKind, Text>> = {
  none: { en: "nothing personal", fr: "rien de personnel" },
  prompts: { en: "what it is asked", fr: "ce qu'on lui demande" },
  files: { en: "files", fr: "des fichiers" },
  messages: { en: "messages", fr: "des messages" },
  contacts: { en: "contacts", fr: "des contacts" },
  calendar: { en: "calendar events", fr: "des événements d'agenda" },
  audio: { en: "sound", fr: "du son" },
  images: { en: "images", fr: "des images" },
  location: { en: "the location", fr: "la position" },
  identifiers: { en: "who the owner is (an account, an address)", fr: "qui est le propriétaire (un compte, une adresse)" },
  usage: { en: "how it is used", fr: "comment il est utilisé" },
  browsing: { en: "what the agent does on the site, in the owner's name", fr: "ce que l'agent fait sur le site, au nom du propriétaire" },
};

// ---------------------------------------------------------------- hosts

/** Two-label public suffixes a wildcard may not stand on (`*.co.uk`). A single label (`*.com`) is always refused. */
const PUBLIC_SUFFIXES = ["co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "org.au", "co.jp", "co.nz", "com.br", "com.cn", "co.in", "co.za", "com.mx", "github.io", "pages.dev", "workers.dev", "vercel.app", "netlify.app", "herokuapp.com", "appspot.com", "cloudfront.net", "amazonaws.com", "azurewebsites.net", "web.app", "firebaseapp.com"];
const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/** Problems of one host name of a service (empty: fine). */
export function hostProblems(host: unknown): string[] {
  if (typeof host !== "string" || !host) return ["a host is a lower-case name such as api.example.com"];
  if (/[/:?#@\s]/.test(host)) return [`${host}: a host only, no scheme, port or path (https is implied)`];
  if (host !== host.toLowerCase()) return [`${host}: write it in lower case`];
  const wild = host.startsWith("*.");
  const rest = wild ? host.slice(2) : host;
  if (rest.includes("*")) return [`${host}: one wildcard at most, as the first label ("*.example.com")`];
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(rest) || rest.includes("[")) return [`${host}: an IP address is not a host name`];
  const labels = rest.split(".");
  if (wild && labels.length === 1 && LABEL.test(rest)) return [`${host}: a wildcard on a public suffix covers the whole web`];
  if (labels.length < 2 || labels.some(l => !LABEL.test(l)) || rest.length > 253) return [`${host}: not a host name`];
  if (/^\d+$/.test(labels[labels.length - 1])) return [`${host}: an IP address is not a host name`];
  if (wild && PUBLIC_SUFFIXES.includes(rest)) return [`${host}: a wildcard on a public suffix covers the whole web`];
  return [];
}

/** Does a declared host cover a host lint found? Equal, or a wildcard over it ("*.googleapis.com" covers "oauth2.googleapis.com" and "*.googleapis.com"). */
export function hostCovers(declared: string, found: string): boolean {
  if (declared === found) return true;
  if (!declared.startsWith("*.")) return false;
  const base = declared.slice(1); // ".googleapis.com"
  const f = found.startsWith("*.") ? found.slice(1) : found;
  return f.endsWith(base) && f.length > base.length;
}

// ---------------------------------------------------------------- what lint can see

/** One use of the network that the chart names. */
export interface NetUse {
  /** The field that names it. */
  field: string;
  /** Why it reaches the network, in plain words (an executor, a sign-in tool, a model, a channel, a tool). */
  why: string;
  phase: ServicePhase;
  /** The hosts, when the code knows them. */
  hosts?: readonly string[];
  /** Its effect on the floor. */
  level: Locality;
  /** Must a declared service cover it? (false for a network tool: the agent chooses the hosts.) */
  covered: boolean;
  /** The sign-in it comes from. */
  signin?: string;
}

type ChartLike = {
  kind?: unknown;
  needs?: unknown;
  values?: Record<string, Value>;
  signins?: Record<string, { use?: string; args?: Record<string, unknown>; optional?: boolean; when?: When }>;
  agents?: { id?: string; model?: unknown; fallbacks?: string[]; channel?: unknown; permissions?: { tools?: { allow?: unknown } }; when?: When }[];
  parts?: { id?: string; do?: string; args?: Record<string, unknown>; when?: When }[];
  repairs?: { id?: string; kind?: string; args?: Record<string, unknown> }[];
  package?: { type?: string };
  mcp?: unknown;
  locality?: unknown;
  external?: unknown;
};

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const arg = (args: Record<string, unknown> | undefined, k: string, chosen: Record<string, unknown>) => {
  const v = args?.[k];
  const n = needRefOf(v);
  if (n !== undefined) return provider(chosen[needKey(n)])?.word;
  const r = refOf(v);
  return r === undefined ? v : chosen[r];
};

/** What an executor reaches with these arguments: none, one or more uses (each a phase and its hosts). */
function executorNet(exId: string, args: Record<string, unknown> | undefined, chosen: Record<string, unknown>, executors: readonly ExecutorInfo[]): { net: ServicePhase; hosts?: readonly string[]; by?: string }[] {
  const ex = executors.find(e => e.id === exId);
  if (!ex) return [];
  let base: { net: ServicePhase; hosts?: readonly string[]; by?: string } | null = ex.net ? { net: ex.net, hosts: ex.hosts } : null;
  const extra: { net: ServicePhase; hosts?: readonly string[]; by?: string }[] = [];
  for (const rule of NET_BY_ARG[exId] ?? []) {
    // A need passed to the executor reaches the network through its provider: the need's own use counts it; a provider
    // that reaches nothing there (a local mind) takes the executor's own use away too.
    if (isNeedRef(args?.[rule.arg])) { const w = arg(args, rule.arg, chosen); if (typeof w === "string" && rule.values[w]?.net === null) return []; continue; }
    const v = arg(args, rule.arg, chosen);
    const row = typeof v === "string" && Object.hasOwn(rule.values, v) ? rule.values[v] : undefined;
    if (!row) continue;
    const by = `${rule.arg} ${v}`;
    if (row.net === null) return [];
    if (!row.net) continue;
    if (!base || !base.hosts || base.net === row.net) base = { net: row.net, hosts: row.hosts ?? base?.hosts, by };
    else extra.push({ net: row.net, hosts: row.hosts, by });
  }
  return [...(base ? [base] : []), ...extra];
}

/** The provider of a model reference (an id "provider/model", or a word of MODEL_WORDS), or undefined. */
export const providerOf = (m: unknown): string | undefined => (typeof m !== "string" || !m ? undefined : m.includes("/") ? m.split("/")[0] : MODEL_WORDS[m]);

/** Executors whose network use is the agent's mind (a model call), counted by a mind need when the chart has one. */
export const MIND_EXECUTORS: readonly string[] = ["automation.run"];

/** Every network use the chart names, for these values (defaults filled by the caller). */
export function netUses(c: ChartLike, chosen: Record<string, unknown>, executors: readonly ExecutorInfo[] = EXECUTORS): NetUse[] {
  const out: NetUse[] = [];
  (Array.isArray(c.parts) ? c.parts : []).forEach((p, i) => {
    if (!holds(p?.when, chosen) || typeof p?.do !== "string") return;
    if (MIND_EXECUTORS.includes(p.do) && Object.values(needsOf(c)).some(n => n.kind === "mind")) return;
    for (const n of executorNet(p.do, p.args, chosen, executors)) out.push({ field: `parts[${i}].do`, why: `${p.do}${n.by ? ` (${n.by})` : ""} reaches the network${n.net === "install" ? " to install" : ""}`, phase: n.net, hosts: n.hosts, level: n.net === "run" ? "cloud" : "local", covered: true });
  });
  (Array.isArray(c.repairs) ? c.repairs : []).forEach((r, i) => {
    const k = repairKind(r?.kind);
    if (!k || k.executor === "part" || k.executor === "signin") return;
    // A refresh renews a sign-in of the chart: that sign-in's own use already counts (with its hosts).
    if (k.executor === "signin.refresh" && Object.values(isObj(c.signins) ? c.signins : {}).some(s => s?.use === "signin.cli" && arg(s.args, "tool", chosen) === r.args?.tool)) return;
    // Running an automation is a model call: with a mind need, its network use is the need's own.
    if (MIND_EXECUTORS.includes(k.executor) && Object.values(needsOf(c)).some(n => n.kind === "mind")) return;
    const ns = k.executor === "signin.refresh" ? [toolNet(r.args?.tool, undefined, undefined)].filter(x => !!x) : executorNet(k.executor, r.args, chosen, executors);
    for (const n of ns) out.push({ field: `repairs[${i}].kind`, why: `the repair ${String(r.kind)} reaches the network`, phase: n.net, hosts: n.hosts, level: n.net === "run" ? "local-first" : "local", covered: true });
  });
  for (const [id, s] of Object.entries(isObj(c.signins) ? c.signins : {})) {
    if (!holds(s?.when, chosen) || typeof s?.use !== "string") continue;
    const n = s.use === "signin.cli" || s.use === "llm.signin"
      ? toolNet(arg(s.args, s.use === "llm.signin" ? "mind" : "tool", chosen), arg(s.args, "flow", chosen), arg(s.args, "hosts", chosen))
      : executorNet(s.use, s.args, chosen, executors).find(x => x.net === "run");
    if (!n) continue;
    out.push({ field: `signins.${id}`, why: `the sign-in ${id} (${s.use}) reaches the network`, phase: "run", hosts: n.hosts, level: s.optional ? "local-first" : "cloud", covered: true, signin: id });
  }
  // Tools that reach the network (the Alta tools of the column Net, alta-runtime §6): the agent chooses where, so no service
  // can cover them and a chart that allows one cannot be `local`.
  const net = netTools();
  (Array.isArray(c.agents) ? c.agents : []).forEach((a, i) => {
    if (!holds(a?.when, chosen)) return;
    const m = isObj(a?.model) ? a.model : {};
    const model = "id" in m ? m.id : "from" in m ? chosen[refOf(m.from) ?? ""] : undefined;
    const prov = providerOf(model);
    if (prov && !LOCAL_PROVIDERS.includes(prov)) out.push({ field: `agents[${i}].model`, why: `the model ${String(model)} runs at ${prov}`, phase: "run", hosts: PROVIDER_HOSTS[prov], level: "cloud", covered: true });
    (Array.isArray(a?.fallbacks) ? a.fallbacks : []).forEach((f, j) => {
      const fp = providerOf(f);
      if (fp && !LOCAL_PROVIDERS.includes(fp)) out.push({ field: `agents[${i}].fallbacks[${j}]`, why: `the fallback model ${f} runs at ${fp}`, phase: "run", hosts: PROVIDER_HOSTS[fp], level: "local-first", covered: true });
    });
    const ch = isObj(a?.channel) ? a.channel.kind : undefined;
    if (typeof ch === "string" && ch !== "none") out.push({ field: `agents[${i}].channel.kind`, why: `the agent talks on ${ch}`, phase: "run", hosts: CHANNEL_HOSTS[ch], level: "cloud", covered: true });
    const allow = a?.permissions?.tools?.allow;
    for (const t of Array.isArray(allow) ? allow : []) if (net.includes(t)) out.push({ field: `agents[${i}].permissions.tools.allow`, why: `the tool ${t} reaches the network wherever the agent chooses`, phase: "run", level: "local-first", covered: false });
  });
  // Needs: the provider each is bound to ("need:<id>" in the chosen values). Unbound, a need counts only when every
  // provider it may take is online. Its service is generated from the provider's row: never declared by the chart.
  // An optional need unbound counts for nothing: the chart works without it, so it never lowers the declared floor.
  // Bound, it counts as any provider (`local-first`, the chart works without it): the release's level says so.
  for (const n of Object.values(needsOf(c))) {
    const bound = provider(chosen[needKey(n.id)]);
    if (n.optional && !bound) continue;
    const level = n.optional ? "local-first" as const : "cloud" as const;
    // A browser runs on the host, but the sites it signs in to are online, whichever browser is bound.
    const sites = sitesOf(n);
    if (sites.length) out.push({ field: `needs.${n.id}.sites`, why: `the browser ${n.id} signs in to ${sites.join(", ")}, online`, phase: "run", hosts: sites, level, covered: false });
    if (bound) {
      if (!bound.local) out.push({ field: `needs.${n.id}`, why: `the ${n.kind} ${n.id} is bound to ${bound.id}, online`, phase: "run", hosts: bound.service?.hosts, level, covered: false });
    } else {
      const cands = candidates(n);
      if (cands.length && cands.every(p => !p.local)) out.push({ field: `needs.${n.id}`, why: `the ${n.kind} ${n.id} can only be bound to an online provider (${cands.map(p => p.id).join(", ")})`, phase: "run", level, covered: false });
    }
  }
  if (c.package?.type === "skill") out.push({ field: "package.type", why: "a skill is downloaded at install", phase: "install", level: "local", covered: true });
  // An MCP server (§10a): its package is downloaded at install; an online server is reached at run time.
  for (const u of mcpNet(c)) if (holds(u.when as When | undefined, chosen)) out.push({ field: u.field, why: u.why, phase: u.phase, hosts: u.hosts, level: u.online ? "cloud" : "local", covered: true });
  return out;
}

/** What a sign-in tool reaches: the hosts of the chosen flow, else of every flow; the chart's own `hosts` argument narrows it. */
function toolNet(tool: unknown, flow: unknown, hostsArg: unknown): { net: ServicePhase; hosts?: readonly string[] } | null {
  const t = signinTool(tool);
  if (!t) return null;
  const narrowed = splitHosts(hostsArg);
  if (narrowed.length) return { net: "run", hosts: narrowed };
  const way = signinWay(tool, flow);
  const hosts = way?.hosts?.length ? way.hosts : [...new Set(Object.values(t.ways).flatMap(w => w?.hosts ?? []))];
  return hosts.length ? { net: "run", hosts } : { net: "run" };
}

// ---------------------------------------------------------------- levels

const servicesOf = (raw: ChartLike): ExternalService[] => { const c = withAsked(raw); return (isObj(c.external) && Array.isArray(c.external.services) ? (c.external.services as ExternalService[]).filter(isObj) as ExternalService[] : []); };
/** The services the bound providers of the needs add (generated from the provider table, never declared). */
export function needServices(c: ChartLike, chosen: Record<string, unknown>): (ExternalService & { need: string })[] {
  const out: (ExternalService & { need: string })[] = [];
  for (const n of Object.values(needsOf(c))) {
    const p = provider(chosen[needKey(n.id)]);
    const sv = p && needService(n.id, p, n.optional);
    if (sv) out.push(sv as ExternalService & { need: string });
    // The sites of a browser need: one service each, whichever browser (they are the same sites).
    if (p) sitesOf(n).forEach((site, i) => out.push(siteService(n.id, site, i, n.optional) as ExternalService & { need: string }));
  }
  return out;
}
const isRun = (s: ExternalService) => Array.isArray(s.phase) && s.phase.includes("run");
const isRequired = (s: ExternalService) => s.required !== false;
/** A `when` that holds, or names a value nobody has chosen yet ("could be any choice"). */
const mayHold = (w: When | undefined, chosen: Record<string, unknown>) => !w || chosen["need" in w ? needKey(w.need) : w.value] === undefined || holds(w, chosen);

/** The level the declared services give, for these values. */
export function servicesLevel(services: readonly ExternalService[]): Locality {
  const run = services.filter(isRun);
  return run.some(isRequired) ? "cloud" : run.length ? "local-first" : "local";
}

/** The floor of a chart for these values: the least local level what it names allows, and why. */
export function localityFloor(c: ChartLike, o: { values?: Record<string, unknown>; executors?: readonly ExecutorInfo[] } = {}): { level: Locality; reasons: { field: string; why: string; hosts?: readonly string[] }[] } {
  const chosen = withDefaults(c.values, o.values ?? {});
  let level: Locality = "local";
  const reasons: { field: string; why: string; hosts?: readonly string[] }[] = [];
  for (const u of netUses(c, chosen, o.executors)) {
    if (u.level === "local") continue;
    level = maxLevel(level, u.level);
    reasons.push({ field: u.field, why: u.why, ...(u.hosts ? { hosts: u.hosts } : {}) });
  }
  return { level, reasons };
}

/** The level of a chart whose author did not say it: its floor, and the services it lists, with its default answers. */
export function localityWorkedOut(c: ChartLike): Locality {
  const chosen = withDefaults(c.values, {});
  return maxLevel(localityFloor(c).level, servicesLevel(servicesOf(c).filter(s => holds(s.when, chosen))));
}

/** The level of one release, from the values its owner chose: its floor, and the declared services that apply. */
export function localityOf(c: ChartLike, values: Record<string, unknown> = {}, executors?: readonly ExecutorInfo[]): Locality {
  const chosen = withDefaults(c.values, values);
  return maxLevel(localityFloor(c, { values: chosen, executors }).level, servicesLevel([...servicesOf(c).filter(s => holds(s.when, chosen)), ...needServices(c, chosen)]));
}

/**
 * Every set of values worth trying: each choice and boolean, and "nothing chosen" when that is possible; with
 * `needs: true`, each provider a need may be bound to too ("need:<id>"), and none for an optional need. Capped.
 */
export function valueCombos(c: ChartLike, cap = 64, o: { needs?: boolean } = {}): Record<string, unknown>[] {
  const defaults = withDefaults(c.values, {});
  const axes: [string, unknown[]][] = [];
  for (const [id, v] of Object.entries(c.values ?? {})) {
    if (v?.kind === "choice") axes.push([id, [...(v.choices ?? []).map(x => x.id), ...(defaults[id] === undefined ? [undefined] : [])]]);
    else if (v?.kind === "boolean") axes.push([id, [true, false]]);
  }
  // An optional need may also stay unbound (left out): the chart works without it.
  if (o.needs) for (const n of Object.values(needsOf(c))) { const ids: unknown[] = candidates(n).map(p => p.id); if (ids.length) axes.push([needKey(n.id), n.optional ? [...ids, undefined] : ids]); }
  const size = axes.reduce((n, [, xs]) => n * Math.max(1, xs.length), 1);
  if (size <= cap) {
    let combos: Record<string, unknown>[] = [{}];
    for (const [id, xs] of axes) combos = combos.flatMap(cmb => xs.map(x => ({ ...cmb, [id]: x })));
    return combos.map(cmb => ({ ...defaults, ...cmb }));
  }
  // Too many: the defaults, then one value changed at a time.
  return [defaults, ...axes.flatMap(([id, xs]) => xs.map(x => ({ ...defaults, [id]: x })))];
}

/**
 * The best and the worst level over every choice of values and every provider the needs may be bound to (a market
 * page shows "can run 100% local" when the best is local: no fixed run service, and each need has a local provider).
 */
export function localityRange(c: ChartLike, executors?: readonly ExecutorInfo[]): { best: Locality; worst: Locality } {
  const levels = valueCombos(c, 64, { needs: true }).map(v => localityOf(c, v, executors));
  return { best: levels.reduce((a, b) => (rank(a) <= rank(b) ? a : b), "cloud" as Locality), worst: levels.reduce(maxLevel, "local" as Locality) };
}

// ---------------------------------------------------------------- problems

export interface ExternalProblem { rule: string; field: string; msg: string; level?: "warning" }
const bothLangs = (t: unknown) => isObj(t) && typeof t.en === "string" && !!t.en.trim() && typeof t.fr === "string" && !!t.fr.trim();
export const httpsUrlProblem = (u: unknown): string | undefined => {
  if (typeof u !== "string") return "an https address";
  let url: URL;
  try { url = new URL(u); } catch { return `${u}: not an address`; }
  if (url.protocol !== "https:") return `${u}: an https address`;
  if (url.username || url.password) return "no credentials in the address";
  return undefined;
};

/**
 * The problems of `locality` and `external` (rules chart.locality*, external.*). `dataKind`: the chart is a content chart
 * (computed by the caller, which owns the list of kinds). `workedOut`: the author was not asked, the locality comes from core/charts/short.ts.
 */
export function externalProblems(c: ChartLike, o: { dataKind: boolean; workedOut?: boolean; executors?: readonly ExecutorInfo[] }): ExternalProblem[] {
  const out: ExternalProblem[] = [];
  const say = (rule: string, field: string, msg: string) => out.push({ rule, field, msg });
  const warn = (rule: string, field: string, msg: string) => out.push({ rule, field, msg, level: "warning" });
  const values = isObj(c.values) ? c.values : {};
  const signins = isObj(c.signins) ? c.signins : {};

  if (o.dataKind) {
    if (c.locality !== undefined) say("chart.locality", "locality", `a ${c.kind === "bundle" ? "bundle" : "content"} chart is local by construction and does not say it${c.kind === "bundle" ? ": its members say theirs" : ""}`);
    if (c.external !== undefined) say("chart.locality", "external", "a content chart talks to no online service");
    return out;
  }

  // ---- the services
  const ext = c.external;
  const services: ExternalService[] = [];
  if (ext !== undefined) {
    if (!isObj(ext) || !Array.isArray(ext.services)) say("external.service", "external", "{ \"services\": [ … ] }");
    else {
      for (const k of Object.keys(ext)) if (k !== "services" && k !== "$comment") say("chart.unknown-key", `external.${k}`, `unknown key ${k}; this object accepts services`);
      if (ext.services.length > MAX_SERVICES) say("external.service", "external.services", `${MAX_SERVICES} services at most`);
      const ids = new Set<string>();
      (ext.services as unknown[]).forEach((x, i) => {
        const at = `external.services[${i}]`;
        if (!isObj(x)) { say("external.service", at, "a service is an object"); return; }
        const s = x as unknown as ExternalService;
        services.push(s);
        for (const k of Object.keys(x)) if (!SERVICE_KEYS.includes(k)) say("chart.unknown-key", `${at}.${k}`, `unknown key ${k}; this object accepts ${SERVICE_KEYS.filter(y => y !== "$comment").join(", ")}`);
        if (typeof s.id !== "string" || !SERVICE_ID.test(s.id)) say("external.service", `${at}.id`, "an id of 2 to 32 lower-case letters, digits and dashes, starting with a letter");
        else if (ids.has(s.id)) say("external.service", `${at}.id`, `${s.id} is used twice`);
        ids.add(s.id);
        if (typeof s.name !== "string" || !s.name.trim() || s.name.length > 60) say("external.service", `${at}.name`, "its name, 1 to 60 characters (the brand, not translated)");
        if (!bothLangs(s.purpose)) say("external.service", `${at}.purpose`, "why the chart talks to it, one sentence in English and French");
        if (s.homepage !== undefined) { const p = httpsUrlProblem(s.homepage); if (p) say("external.homepage", `${at}.homepage`, p); }
        if (!Array.isArray(s.hosts) || !s.hosts.length || s.hosts.length > MAX_HOSTS) say("external.hosts", `${at}.hosts`, `1 to ${MAX_HOSTS} host names`);
        else for (const h of s.hosts) for (const p of hostProblems(h)) say("external.hosts", `${at}.hosts`, p);
        if (!Array.isArray(s.phase) || !s.phase.length || s.phase.some(p => !SERVICE_PHASES.includes(p)) || new Set(s.phase).size !== s.phase.length) say("external.service", `${at}.phase`, "a list of install and run, not empty");
        if (s.required !== undefined && typeof s.required !== "boolean") say("external.service", `${at}.required`, "true or false (default true)");
        if (s.account !== undefined && !SERVICE_ACCOUNTS.includes(s.account)) say("external.service", `${at}.account`, "none, free or paid");
        if (s.signin !== undefined && (typeof s.signin !== "string" || !signins[s.signin])) say("external.signin", `${at}.signin`, `${String(s.signin)} is not a sign-in of this chart`);
        if (s.data !== undefined) {
          if (!Array.isArray(s.data) || s.data.some(d => !(EXTERNAL_DATA_KINDS as readonly string[]).includes(d))) say("external.data", `${at}.data`, `a list of ${EXTERNAL_DATA_KINDS.join(", ")}`);
          else if (s.data.includes("none") && s.data.length > 1) say("external.data", `${at}.data`, "none means nothing else leaves the machine: it stands alone");
        } else if (Array.isArray(s.phase) && s.phase.includes("run")) say("external.data", `${at}.data`, "what leaves the machine at run time (\"none\" when nothing of the owner's does)");
        if (s.when !== undefined) for (const p of whenProblems(at, s.when, values, needsOf(c))) say("external.when", `${at}.when`, p.replace(/^[^:]+: /, ""));
      });
    }
  }

  // ---- what lint can see must be declared (every choice of values). A chart that says nothing, and need not, only
  // gets the warning below: a chart written before these keys stays valid.
  const reported = new Set<string>();
  const declares = !o.workedOut && (c.locality !== undefined || c.external !== undefined);
  for (const chosen of declares ? valueCombos(c) : []) {
    const here = services.filter(s => holds(s.when, chosen) && Array.isArray(s.phase));
    for (const u of netUses(c, chosen, o.executors)) {
      if (!u.covered) continue;
      const cands = here.filter(s => s.phase.includes(u.phase));
      const hostsOf = cands.flatMap(s => (Array.isArray(s.hosts) ? s.hosts : []));
      const missing = u.hosts ? u.hosts.filter(h => !hostsOf.some(d => hostCovers(String(d), h))) : cands.length ? [] : ["?"];
      if (!missing.length) continue;
      const key = `${u.field} ${missing.join(",")}`;
      if (reported.has(key)) continue;
      reported.add(key);
      const what = missing[0] === "?" ? `a service in phase ${u.phase}` : `a service in phase ${u.phase} with ${missing.join(", ")}`;
      const when = Object.entries(chosen).filter(([k, v]) => v !== undefined && (values[k]?.kind === "choice" || values[k]?.kind === "boolean")).map(([k, v]) => `${k} ${String(v)}`);
      say(u.signin ? "external.signin" : "external.undeclared", u.field, `${u.why}: declare ${what} in external.services${when.length ? ` (with ${when.join(", ")})` : ""}`);
    }
  }

  // ---- the declared level
  const loc = c.locality;
  if (loc === undefined) return out;
  if (!LOCALITIES.includes(loc as Locality)) { say("chart.locality", "locality", "local, local-first or cloud"); return out; }
  const declared = loc as Locality;
  const floor = localityFloor(c, { executors: o.executors });
  if (rank(declared) < rank(floor.level)) say("chart.locality-floor", "locality", `${declared} is more local than what the chart names allows (${floor.level}): ${floor.reasons.filter(r => rank(declared) < rank(netLevel(c, r.field, o.executors))).map(r => `${r.field}: ${r.why}`).join("; ") || floor.reasons.map(r => `${r.field}: ${r.why}`).join("; ")}`);
  const defaults = withDefaults(c.values, {});
  const maybe = services.filter(s => mayHold(s.when, defaults));
  const run = maybe.filter(isRun);
  const netTool = netUses(c, defaults, o.executors).some(u => !u.covered);
  if (declared === "local" && run.length) say("chart.locality-local", "locality", `local, but ${run.map(s => s.id).join(", ")} ${run.length > 1 ? "are" : "is"} used at run time: say local-first or cloud, or make the phase install`);
  if (declared === "local-first") {
    const req = run.filter(isRequired);
    if (req.length) say("chart.locality-first", "locality", `local-first, but ${req.map(s => s.id).join(", ")} ${req.length > 1 ? "are" : "is"} required at run time: say cloud, or make ${req.length > 1 ? "them" : "it"} "required": false`);
    else if (!run.length && !netTool && floor.level === "local") say("chart.locality-first", "locality", "local-first, but nothing uses the network at run time: say local");
  }
  if (declared === "cloud" && !run.some(isRequired) && floor.level !== "cloud") warn("chart.locality-cloud", "locality", "cloud, but no service is required at run time: say local-first, or list the services it cannot work without");
  return out;
}

/** The floor level of the uses of one field (to name only the reasons that break the declaration). */
function netLevel(c: ChartLike, field: string, executors?: readonly ExecutorInfo[]): Locality {
  return netUses(c, withDefaults(c.values, {}), executors).filter(u => u.field === field).reduce((l, u) => maxLevel(l, u.level), "local" as Locality);
}

// ---------------------------------------------------------------- widening

/** What a new version adds to what the chart reaches: each line is a widening (the consent screen again). */
export function externalWidenings(old: ChartLike, next: ChartLike): string[] {
  const out: string[] = [];
  const a = new Map(servicesOf(old).map(s => [s.id, s])), b = servicesOf(next);
  for (const s of b) {
    // The same hosts under another id are the same service.
    const o = a.get(s.id) ?? [...a.values()].find(x => (s.hosts ?? []).length > 0 && (s.hosts ?? []).every(h => (x.hosts ?? []).includes(h)));
    if (!o) { out.push(`service ${s.id}`); continue; }
    for (const h of s.hosts ?? []) if (!(o.hosts ?? []).includes(h)) out.push(`host ${s.id}:${h}`);
    for (const d of s.data ?? []) if (d !== "none" && !(o.data ?? []).includes(d)) out.push(`data ${s.id}:${d}`);
    for (const p of s.phase ?? []) if (!(o.phase ?? []).includes(p)) out.push(`phase ${s.id}:${p}`);
    if (o.required === false && s.required !== false) out.push(`required ${s.id}`);
  }
  const lo = LOCALITIES.includes(old.locality as Locality) ? (old.locality as Locality) : undefined;
  const ln = LOCALITIES.includes(next.locality as Locality) ? (next.locality as Locality) : undefined;
  if (lo && ln && rank(ln) > rank(lo)) out.push(`locality ${lo} → ${ln}`);
  return out;
}

/** The services that apply to these values and bindings, for a renderer (the consent step, `alta template`): the chart's own, then those its bound needs add. */
export const servicesFor = (c: ChartLike, chosen: Record<string, unknown>): ExternalService[] => [...servicesOf(c).filter(s => holds(s.when, chosen)), ...needServices(c, chosen)];
