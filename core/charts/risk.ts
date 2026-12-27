// The risk level of a chart (docs/standards/alta-chart-extensions-0.2.md §8, "Risk level"): computed from what the chart names,
// never declared by its author. Deterministic, because `capabilities` must already equal the capabilities of the
// executors the chart names (chart.capabilities) and the permissions are closed lists. Every reason is returned: the
// consent step and `alta verify` show them. Conservative: a `when` is ignored (what a chart may do with some values,
// it may do). Pure: no disk, no network.

import type { Chart } from "./chart";
import { isContentChart, SIGNIN_EXECUTORS } from "./chart";
import { localityOf, localityRange } from "./external";
import { netTools as runtimeNetTools, toolsFloor } from "../runtimes/tools";
import { withAsked } from "./asked";
import { candidates, needService, needsOf, provider, siteService, sitesOf, type Provider } from "./needs";
import { grantable, repairKind, repairWords, type Repair } from "./repairs";
import { EXECUTORS } from "../runs/executors";
import { mcpHost, mcpOf, mcpSource, mcpWay } from "./mcp";
import { chartScope } from "../spaces/spaces";
import { outwardAnswerers } from "./threads";

export type RiskLevel = "low" | "medium" | "high" | "critical";
export const RISK_LEVELS: readonly RiskLevel[] = ["low", "medium", "high", "critical"];

/** The rules, in the order they are checked. Ids are stable: the docs and the tests name them. */
export const RISK_RULES = [
  { id: "risk.plugin-program", level: "critical" },
  { id: "risk.exec", level: "high" },
  { id: "risk.tools-floor", level: "high" },
  { id: "risk.setup", level: "high" },
  { id: "risk.repair-grant", level: "high" },
  { id: "risk.cloud-model", level: "high" },
  { id: "risk.owner-browser", level: "high" },
  { id: "risk.mcp-code", level: "high" },
  { id: "risk.space-shell", level: "high" },
  { id: "risk.project-run", level: "high" },
  { id: "risk.install", level: "medium" },
  { id: "risk.signin", level: "medium" },
  { id: "risk.channel", level: "medium" },
  { id: "risk.net-tool", level: "medium" },
  { id: "risk.run-service", level: "medium" },
  { id: "risk.mcp-online", level: "medium" },
  { id: "risk.threads-outward", level: "medium" },
] as const satisfies readonly { id: string; level: RiskLevel }[];
export type RiskRuleId = (typeof RISK_RULES)[number]["id"];

export interface RiskReason { rule: RiskRuleId; level: RiskLevel; en: string; fr: string }
export interface Risk { level: RiskLevel; reasons: RiskReason[] }

/** The tables the rules read (the defaults are the closed lists of this build; a test may give others). */
export interface RiskTables {
  toolsFloor?: readonly string[];
  netTools?: readonly string[];
  /** Is a repair kind one the owner may allow to run without being asked? */
  grantable?: (kind: unknown) => boolean;
  /** The capability of an executor id (default: the closed list, core/runs/executors.ts). */
  capOf?: (executor: unknown) => string | null | undefined;
}

/** What a chart may send out beyond the prompts of a model call. */
const BEYOND_PROMPTS = (d: unknown) => typeof d === "string" && d !== "none" && d !== "prompts";
const CHANNEL_EXECUTORS: readonly string[] = SIGNIN_EXECUTORS.filter(e => e.startsWith("channel."));
type Loose = Partial<Chart> & { external?: { services?: { phase?: unknown; data?: unknown }[] } };

/**
 * The risk level of a chart and every reason for it. `bindings` (need id → provider): the real case after binding,
 * for the consent step; absent, the worst case among each need's providers, for the catalogue. `connected`: the
 * providers already connected on the machine (their sign-in holds), whose sign-in the install does not ask again.
 */
export function riskOf(chart: Chart | Loose, tables: RiskTables = {}, bindings?: Record<string, string | undefined>, connected: readonly string[] = []): Risk {
  const c = withAsked(chart) as Loose;
  // A content chart is data for an app: it does nothing on the machine. Its extensions never count (§3a).
  if (isContentChart(c)) return { level: "low", reasons: [] };
  const floor = tables.toolsFloor ?? toolsFloor();
  const net = tables.netTools ?? runtimeNetTools();
  const canGrant = tables.grantable ?? grantable;
  const agents = Array.isArray(c.agents) ? c.agents : [];
  const caps = Array.isArray(c.capabilities) ? (c.capabilities as string[]) : [];
  // The providers each need goes with: the bound one, else every one it may take (the worst case).
  const needProviders = Object.values(needsOf(c)).map(n => ({ n, ps: (bindings ? [provider(bindings[n.id])].filter((p): p is Provider => !!p) : candidates(n)) }));
  const needSvc = needProviders.flatMap(({ n, ps }) => [
    ...ps.map(p => needService(n.id, p, n.optional)).filter(x => !!x).slice(0, 1),
    // A browser's sites are online services whichever browser is bound.
    ...(ps.length ? sitesOf(n).map((s, i) => siteService(n.id, s, i, n.optional)) : []),
  ]) as unknown as { id?: unknown; phase?: unknown; data?: unknown; need?: unknown; name?: unknown }[];
  const services = [...(Array.isArray(c.external?.services) ? c.external!.services! : []), ...needSvc];
  const runServices = services.filter(s => Array.isArray(s?.phase) && (s.phase as unknown[]).includes("run"));
  const allowed = (a: (typeof agents)[number]) => (Array.isArray(a?.permissions?.tools?.allow) ? a.permissions.tools.allow : []);
  const reasons: RiskReason[] = [];
  const say = (rule: RiskRuleId, en: string, fr: string) => reasons.push({ rule, level: RISK_RULES.find(r => r.id === rule)!.level, en, fr });
  // A need's provider and a generated service are named as the owner knows them (Claude, Telegram), never by an id.
  const providerName = (p: Provider) => p.service?.name ?? p.id;
  const serviceName = (s: { id?: unknown; need?: unknown; name?: unknown }) => (s.need !== undefined && typeof s.name === "string" ? s.name : String(s.id));
  const list = (xs: string[]) => [...new Set(xs)].join(", ");

  // A plugin's own program (§10b) runs with nothing between it and this machine: a server it starts, a skill's script.
  const own = [
    ...Object.entries(mcpOf(c)).filter(([, s]) => s && typeof s === "object" && mcpWay(s) === "program").map(([, s]) => String(s.plugin)),
    ...((Array.isArray(c.skills) ? c.skills : []) as { plugin?: unknown; programs?: unknown }[]).filter(s => s?.programs).map(s => String(s.plugin)),
  ];
  if (own.length) say("risk.plugin-program", `A plugin runs a program of its own on this machine (${list(own)}).`, `Un plugin lance son propre programme sur cette machine (${list(own)}).`);
  const exec = agents.filter(a => a?.permissions?.exec?.mode === "allowlist").map(a => a.id);
  if (exec.length) say("risk.exec", `An agent may run programs of its own folder (${list(exec)}).`, `Un agent peut lancer des programmes de son propre dossier (${list(exec)}).`);
  const strong = agents.flatMap(a => allowed(a).filter(t => floor.includes(t)));
  if (strong.length) say("risk.tools-floor", `An agent may use tools that reach the whole machine (${list(strong)}).`, `Un agent peut utiliser des outils qui touchent toute la machine (${list(strong)}).`);
  // Every sign-in needs the capability setup too: a sign-in alone is risk.signin (medium). risk.setup is a part that
  // changes the machine's settings, or a setup no sign-in and no repair explains.
  const capOf = tables.capOf ?? ((ex: unknown) => EXECUTORS.find(e => e.id === ex)?.cap ?? undefined);
  const setupParts = (Array.isArray(c.parts) ? c.parts : []).filter(p => capOf(p?.do) === "setup").map(p => p.id);
  const needSignins = [
    ...needProviders.filter(({ n, ps }) => !n.optional && ps.some(p => p.signins.length && !connected.includes(p.id))).flatMap(({ ps }) => ps.filter(p => p.signins.length && !connected.includes(p.id)).map(providerName)),
    ...needProviders.filter(({ n, ps }) => !n.optional && ps.length).flatMap(({ n }) => sitesOf(n)),
  ];
  const explained = Object.keys(c.signins ?? {}).length > 0 || (Array.isArray(c.repairs) && c.repairs.length > 0) || needProviders.some(({ ps }) => ps.some(p => p.signins.length));
  if (setupParts.length) say("risk.setup", `It changes the settings of this machine (${list(setupParts)}).`, `Il change les réglages de cette machine (${list(setupParts)}).`);
  else if (caps.includes("setup") && !explained) say("risk.setup", "It changes the settings of this machine.", "Il change les réglages de cette machine.");
  // What runs without asking under the policy auto (the default): the kinds of the class safe, the only ones a grant
  // may allow under ask too. Named in words, never by id; the rest of the chart's repairs is always asked.
  const repairs = (Array.isArray(c.repairs) ? c.repairs : []).filter(r => repairKind(r?.kind)) as Repair[];
  const alone = repairs.filter(r => canGrant(r.kind)).map(repairWords), asked = repairs.filter(r => !canGrant(r.kind)).map(repairWords);
  if (alone.length) say("risk.repair-grant",
    `Some repairs run without asking, then are reported (${list(alone.map(w => w.en))}).${asked.length ? ` The others are always asked (${list(asked.map(w => w.en))}).` : ""}`,
    `Certaines réparations tournent sans demander, puis sont signalées (${list(alone.map(w => w.fr))}).${asked.length ? ` Les autres sont toujours demandées (${list(asked.map(w => w.fr))}).` : ""}`);
  const spends = (Array.isArray(c.automations) ? c.automations : []).filter(a => a?.spends === "model").map(a => a.key);
  if (spends.length) {
    let cloud = c.locality === "cloud";
    if (!cloud) {
      try { cloud = bindings ? localityOf(c as never, Object.fromEntries(Object.entries(bindings).map(([k, v]) => [`need:${k}`, v]))) === "cloud" : localityRange(c as never).worst === "cloud"; }
      catch { cloud = false; }
    }
    const data = [...new Set(runServices.flatMap(s => (Array.isArray(s.data) ? (s.data as unknown[]) : []).filter(BEYOND_PROMPTS) as string[]))];
    if (cloud && data.length) say("risk.cloud-model", `Automations call an online model on their own (${list(spends)}), and more than prompts leaves this machine (${data.join(", ")}).`,
      `Des automatismes appellent un modèle en ligne tout seuls (${list(spends)}), et plus que des requêtes sort de cette machine (${data.join(", ")}).`);
  }

  // The extension that drives the owner's own Chrome reaches every site they are signed in to.
  const ownBrowser = needProviders.filter(({ ps }) => ps.some(p => p.optIn && p.kind === "browser")).map(({ n }) => n.id);
  if (ownBrowser.length) say("risk.owner-browser", `An agent may drive the owner's own Chrome, with every site signed in there (${list(ownBrowser)}).`, `Un agent peut piloter le Chrome du propriétaire, avec chaque site où il est connecté (${list(ownBrowser)}).`);

  // MCP servers (§10a): a package from a registry is code that runs on this machine with the agents' calls; an online
  // server receives what the agents send it.
  const servers = Object.entries(mcpOf(c)).filter(([, s]) => s && typeof s === "object");
  const code = servers.filter(([, s]) => mcpWay(s) === "npm" || mcpWay(s) === "pypi").map(([id, s]) => `${id}: ${mcpSource(s)}`);
  if (code.length) say("risk.mcp-code", `It runs MCP servers downloaded from a package registry on this machine (${list(code)}).`, `Il fait tourner sur cette machine des serveurs MCP téléchargés depuis un registre de paquets (${list(code)}).`);
  // A space is not a sandbox (RFC 0020 §6): an agent of a space that runs programs runs them as the owner.
  const shell = chartScope(c) === "space" ? agents.filter(a => a?.permissions?.exec?.mode === "allowlist" || allowed(a).includes("shell.run")).map(a => a.id) : [];
  if (shell.length) say("risk.space-shell", `Can read the files of every space on this machine (${list(shell)}).`, `Peut lire les fichiers de tous les espaces de cette machine (${list(shell)}).`);
  // A project's team started on a request (RFC 0029 §6): a coding tool that runs as the owner in the project's folder.
  if (caps.includes("projects")) say("risk.project-run", "It starts a project's development team: a coding tool that runs as the owner in the project's folder, may change its code and run its commands.",
    "Il lance l'équipe de développement d'un projet : un outil de développement qui tourne au nom du propriétaire dans le dossier du projet, peut changer son code et lancer ses commandes.");
  if (caps.includes("install")) say("risk.install", "It installs programs on this machine.", "Il installe des programmes sur cette machine.");
  const signins = [...Object.entries(c.signins ?? {}).filter(([, s]) => s && s.optional !== true).map(([id]) => id), ...needSignins];
  if (signins.length) say("risk.signin", `It needs a sign-in (${list(signins)}).`, `Il demande une connexion (${list(signins)}).`);
  const channels = [
    ...agents.map(a => ({ a, k: typeof a?.channel === "object" ? a.channel?.kind : undefined })).filter(x => x.k && x.k !== "none").map(x => `${x.a.id}: ${x.k}`),
    ...agents.flatMap(a => (Array.isArray(a?.permissions?.channels) ? a.permissions.channels : []).filter(ch => !String(ch).startsWith("need:")).map(ch => `${a.id}: ${ch}`)),
    ...Object.entries(c.signins ?? {}).filter(([, s]) => CHANNEL_EXECUTORS.includes(s?.use as string)).map(([id]) => id),
    ...needProviders.filter(({ n, ps }) => n.kind === "channel" && ps.some(p => !p.local)).flatMap(({ ps }) => ps.filter(p => !p.local).map(providerName)),
  ];
  if (channels.length) say("risk.channel", `An agent writes on a messaging channel (${list(channels)}).`, `Un agent écrit sur une messagerie (${list(channels)}).`);
  const netTools = agents.flatMap(a => allowed(a).filter(t => net.includes(t)));
  if (netTools.length) say("risk.net-tool", `An agent may reach the network where it chooses (${list(netTools)}).`, `Un agent peut aller sur le réseau où il veut (${list(netTools)}).`);
  const online = servers.filter(([, s]) => mcpHost(s)).map(([id, s]) => `${id}: ${mcpHost(s)}`);
  if (online.length) say("risk.mcp-online", `Its agents send tool calls to online MCP servers (${list(online)}).`, `Ses agents envoient des appels d'outils à des serveurs MCP en ligne (${list(online)}).`);
  // An agent another agent of the space can give work to (RFC 0023), and that reaches outside: a peer's words drive it.
  const answerers = outwardAnswerers(c);
  if (answerers.length) say("risk.threads-outward", `Another agent of the space can ask it for work, and it can reach the internet (${list(answerers)}).`, `Un autre agent de l'espace peut lui demander du travail, et il peut joindre Internet (${list(answerers)}).`);
  if (runServices.length) say("risk.run-service", `It talks to online services while it runs (${list(runServices.map(serviceName))}).`,
    `Il parle à des services en ligne quand il tourne (${list(runServices.map(serviceName))}).`);

  const level: RiskLevel = reasons.some(r => r.level === "critical") ? "critical" : reasons.some(r => r.level === "high") ? "high" : reasons.length ? "medium" : "low";
  return { level, reasons };
}

/** The level in plain words, for the consent step. */
export const RISK_WORDS: Readonly<Record<RiskLevel, { en: string; fr: string }>> = {
  low: { en: "Risk: low. It asks for nothing beyond its own files.", fr: "Risque : faible. Il ne demande rien d'autre que ses propres fichiers." },
  medium: { en: "Risk: medium. The reasons are below.", fr: "Risque : moyen. Les raisons sont ci-dessous." },
  high: { en: "Risk: high. It can change this machine or act on its own. The reasons are below.", fr: "Risque : élevé. Il peut changer cette machine ou agir seul. Les raisons sont ci-dessous." },
  critical: { en: "Risk: very high. It runs a program of its own on this machine. The reasons are below.", fr: "Risque : très élevé. Il lance son propre programme sur cette machine. Les raisons sont ci-dessous." },
};

/** The lines of the consent step: the level, then one line per reason. */
export function riskLines(r: Risk): { en: string[]; fr: string[] } {
  return { en: [RISK_WORDS[r.level].en, ...r.reasons.map(x => `- ${x.en}`)], fr: [RISK_WORDS[r.level].fr, ...r.reasons.map(x => `- ${x.fr}`)] };
}
