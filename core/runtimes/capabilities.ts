// What a chart asks of a runtime, computed from what it names (alta-runtime §5.2), and what an install does when the
// bound runtime lacks some of it (§5.3). Never declared by the author: read like the locality floor. Pure.

import { askedNeeds, withAsked } from "../charts/asked";
import { mindOfModel, needsOf, provider } from "../charts/needs";
import { LOCAL_PROVIDERS, providerOf } from "../charts/external";
import { mcpOf } from "../charts/mcp";
import { multiTools, translateTools, unitsOf } from "./tools";
import type { CapLevel, RuntimeCapability, RuntimeManifest, Text2 } from "./runtime";
import { RUNTIME_CAPABILITIES } from "./runtime";

export interface CapSource { at: string; optional: boolean }
export interface RequiredCap { cap: RuntimeCapability; sources: CapSource[] }

/** Two capabilities never degrade: a runtime that cannot enforce them is refused for the chart (§5.3). */
export const NEVER_DEGRADE: readonly RuntimeCapability[] = ["permissions.tools", "exec.allowlist"];

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const CHANNEL_SIGNINS = ["channel.connect", "channel.pair-approve"];
const CHANNEL_EXECUTORS = ["channel.connect", "channel.pair-approve", "channel.reconnect"];

type Loose = Record<string, unknown>;

/** The kind of a raw need declaration, browser included (a kind this build's needs table may not know yet). */
function rawNeedKind(id: string, d: unknown): string | undefined {
  if (isObj(d) && typeof d.kind === "string") return d.kind;
  const m = /^(mind|channel|browser)(-[a-z0-9-]+)?$/.exec(id);
  return m?.[1];
}

/**
 * The capabilities a chart needs of its runtime, each with where it comes from and whether that source is optional.
 * `bindings`: need id → provider id (the real case after binding); absent, a mind need is not known to be local.
 */
export function requiredCapabilities(chart: unknown, bindings: Record<string, string | undefined> = {}): RequiredCap[] {
  const c = (isObj(chart) ? withAsked(chart) : {}) as Loose;
  const out = new Map<RuntimeCapability, CapSource[]>();
  const need = (cap: RuntimeCapability, at: string, optional = false) => {
    const xs = out.get(cap) ?? [];
    if (!xs.some(x => x.at === at && x.optional === optional)) xs.push({ at, optional });
    out.set(cap, xs);
  };
  const agents = arr(c.agents).filter(isObj);
  const rawNeeds = isObj(c.needs) ? c.needs : {};
  const needs = needsOf(c);
  const needOptional = (ref: unknown) => { const id = typeof ref === "string" ? /^need:(.+)$/.exec(ref)?.[1] : undefined; return !!(id && needs[id]?.optional); };
  // A need picked by an answer, one of which is `none` (RFC 0064).
  const mayBeNone = (ref: unknown) => { const n = askedNeeds(c).find(x => `need:${x.id}` === ref), v = n && isObj(c.values) ? c.values[n.value] : undefined; return isObj(v) && arr(v.choices).some(x => isObj(x) && x.id === "none"); };
  const multi = multiTools();

  // Agents: kept between turns, with their tools enforced.
  if ((c.kind === "agent" || c.kind === "team") && !agents.length) { need("agent.persistent", "kind"); need("permissions.tools", "kind"); }
  agents.forEach((a, i) => {
    const at = `agents[${i}]`;
    need("agent.persistent", at);
    need("permissions.tools", at);
    if (arr(a.files).length) need("agent.files", `${at}.files`);
    const perm = isObj(a.permissions) ? a.permissions : {};
    const allow = arr(isObj(perm.tools) ? perm.tools.allow : undefined).map(String);
    if (allow.some(t => multi.includes(t))) need("multi-agent", `${at}.permissions.tools.allow`);
    if (allow.includes("web.browse")) need("browser", `${at}.permissions.tools.allow`);
    if (allow.includes("phone.see") || allow.includes("phone.act")) need("phones", `${at}.permissions.tools.allow`);
    if (isObj(perm.exec) && perm.exec.mode === "allowlist") need("exec.allowlist", `${at}.permissions.exec`);
    if (typeof a.channel === "string") need("channel", `${at}.channel`, needOptional(a.channel));
    else if (isObj(a.channel) && a.channel.kind !== "none") need("channel", `${at}.channel`);
    if (a.voice !== undefined) need("voice", `${at}.voice`, needOptional(a.voice) || mayBeNone(a.voice));
    if (isObj(a.model)) {
      need("mind.choice", `${at}.model`);
      const id = (a.model as Loose).id;
      const prov = providerOf(id);
      if (prov && LOCAL_PROVIDERS.includes(prov)) need("mind.local", `${at}.model`);
    }
  });
  if (agents.length >= 2) need("multi-agent", "agents");

  // Skills.
  if (arr(c.skills).length) need("skills", "skills");
  if (isObj(c.package) && c.package.type === "skill") need("skills", "package");
  arr(c.parts).forEach((p, i) => {
    if (!isObj(p)) return;
    if (p.do === "skill.install") need("skills", `parts[${i}]`);
    if (CHANNEL_EXECUTORS.includes(String(p.do))) need("channel", `parts[${i}]`);
    if (p.do === "transcription.connect") need("transcription", `parts[${i}]`);
  });

  // Automations: a schedule, optional when the automation is.
  arr(c.automations).forEach((a, i) => { if (isObj(a)) need("schedule", `automations[${i}]`, a.optional === true); });

  // Needs: a channel, a browser, minds.
  for (const [id, d] of Object.entries(rawNeeds)) {
    if (id === "runtime") continue;
    const kind = rawNeedKind(id, d);
    const optional = isObj(d) && d.optional === true;
    if (kind === "channel") need("channel", `needs.${id}`, optional);
    if (kind === "browser") need("browser", `needs.${id}`, optional);
  }
  const minds = Object.values(needs).filter(n => n.kind === "mind");
  if (minds.length >= 2) for (const n of minds) need("mind.choice", `needs.${n.id}`, n.optional);
  for (const n of minds) {
    if (n.model !== undefined) need("mind.choice", `needs.${n.id}.model`, n.optional);
    const bound = provider(bindings[n.id]);
    const pinned = n.model !== undefined && mindOfModel(n.model)?.local === true;
    if (bound?.local || pinned) need("mind.local", `needs.${n.id}`, n.optional);
  }

  // Sign-ins of a channel.
  for (const [id, s] of Object.entries(isObj(c.signins) ? c.signins : {})) {
    if (isObj(s) && CHANNEL_SIGNINS.includes(String(s.use))) need("channel", `signins.${id}`, s.optional === true);
  }
  // An MCP server the chart declares (alta-chart §10a): the runtime connects it to the agents.
  for (const [id, sv] of Object.entries(mcpOf(c as { mcp?: unknown }))) if (sv && typeof sv === "object") need("mcp", `mcp.${id}`, false);

  return RUNTIME_CAPABILITIES.filter(cap => out.has(cap)).map(cap => ({ cap, sources: out.get(cap)! }));
}

export type CapResult = "native" | "assisted" | "left-out" | "blocked";
export interface Degrade {
  state: "ok" | "degraded" | "blocked";
  caps: { cap: RuntimeCapability; level: CapLevel; result: CapResult; sources: CapSource[] }[];
  /** The sources installed without (an automation, a need, an agent's tool): `at` paths of the chart. */
  leftOut: string[];
  reasons: Text2[];
  /** When blocked: the sentence that says why (the first thing it lacks). */
  lacks?: Text2;
}

/** Each capability in words: what the chart needs, and what the runtime cannot do. */
export const CAP_WORDS: Readonly<Record<RuntimeCapability, { need: Text2; cannot: Text2 }>> = {
  "agent.persistent": { need: { en: "agents", fr: "des agents" }, cannot: { en: "cannot keep an agent", fr: "ne sait pas garder un agent" } },
  "agent.files": { need: { en: "agent files", fr: "des fichiers d'agent" }, cannot: { en: "cannot give an agent its files", fr: "ne sait pas donner ses fichiers à un agent" } },
  skills: { need: { en: "skills", fr: "des compétences" }, cannot: { en: "cannot install skills", fr: "ne sait pas installer de compétences" } },
  schedule: { need: { en: "schedules", fr: "des horaires" }, cannot: { en: "cannot run them", fr: "ne sait pas les lancer" } },
  channel: { need: { en: "a chat channel", fr: "une messagerie" }, cannot: { en: "cannot talk on one", fr: "ne sait pas y parler" } },
  browser: { need: { en: "a browser", fr: "un navigateur" }, cannot: { en: "cannot drive one", fr: "ne sait pas en piloter un" } },
  mcp: { need: { en: "an MCP server", fr: "un serveur MCP" }, cannot: { en: "cannot connect one", fr: "ne sait pas en brancher un" } },
  "multi-agent": { need: { en: "agents that talk to each other", fr: "des agents qui se parlent" }, cannot: { en: "cannot connect them", fr: "ne sait pas les relier" } },
  "permissions.tools": { need: { en: "tools allowed and denied", fr: "des outils permis et interdits" }, cannot: { en: "cannot refuse a tool", fr: "ne sait pas refuser un outil" } },
  "exec.allowlist": { need: { en: "a list of programs", fr: "une liste de programmes" }, cannot: { en: "cannot hold an agent to it", fr: "ne sait pas y tenir un agent" } },
  "mind.choice": { need: { en: "a mind per agent", fr: "un esprit par agent" }, cannot: { en: "cannot give each its own", fr: "ne sait pas en donner un à chacun" } },
  "mind.local": { need: { en: "a model on the machine", fr: "un modèle sur la machine" }, cannot: { en: "cannot use one", fr: "ne sait pas s'en servir" } },
  transcription: { need: { en: "voice notes transcribed on the machine", fr: "des messages vocaux transcrits sur la machine" }, cannot: { en: "cannot transcribe them there", fr: "ne sait pas les y transcrire" } },
  voice: { need: { en: "an agent that answers aloud", fr: "un agent qui répond de vive voix" }, cannot: { en: "cannot give it a voice", fr: "ne sait pas lui donner de voix" } },
  phones: { need: { en: "a phone driven by an agent", fr: "un téléphone piloté par un agent" }, cannot: { en: "cannot reach a phone", fr: "ne sait pas joindre un téléphone" } },
  accounts: { need: { en: "several accounts of one AI, used in turn", fr: "plusieurs comptes d'une même IA, utilisés à tour de rôle" }, cannot: { en: "keeps one account of each AI", fr: "ne garde qu'un compte par IA" } },
};

/** What installing on this runtime does with each required capability. */
export function degrade(required: readonly RequiredCap[], manifest: RuntimeManifest): Degrade {
  const name = manifest.title;
  const caps: Degrade["caps"] = [];
  const leftOut: string[] = [];
  const reasons: Text2[] = [];
  for (const r of required) {
    const level: CapLevel = manifest.capabilities?.[r.cap] ?? "none";
    const w = CAP_WORDS[r.cap];
    let result: CapResult;
    if (level === "native") result = "native";
    else if (level === "assisted") {
      result = "assisted";
      reasons.push({ en: `${cap1(w.need.en)}: done by Alta for ${name.en}.`, fr: `${cap1(w.need.fr)} : fait par Alta pour ${name.fr}.` });
    } else if (!NEVER_DEGRADE.includes(r.cap) && r.sources.length && r.sources.every(s => s.optional)) {
      result = "left-out";
      leftOut.push(...r.sources.map(s => s.at));
      reasons.push({ en: `Installed without ${w.need.en}: ${name.en} ${w.cannot.en}.`, fr: `Installé sans ${w.need.fr} : ${name.fr} ${w.cannot.fr}.` });
    } else {
      result = "blocked";
      reasons.push({ en: `Needs ${w.need.en}; ${name.en} ${w.cannot.en}.`, fr: `Il faut ${w.need.fr} ; ${name.fr} ${w.cannot.fr}.` });
    }
    caps.push({ cap: r.cap, level, result, sources: r.sources });
  }
  const state = caps.some(x => x.result === "blocked") ? "blocked" : caps.some(x => x.result === "left-out") ? "degraded" : "ok";
  const first = caps.find(x => x.result === "blocked");
  const lacks = first ? { en: `Needs ${CAP_WORDS[first.cap].need.en}; ${name.en} ${CAP_WORDS[first.cap].cannot.en}.`, fr: `Il faut ${CAP_WORDS[first.cap].need.fr} ; ${name.fr} ${CAP_WORDS[first.cap].cannot.fr}.` } : undefined;
  return { state, caps, leftOut, reasons, ...(lacks ? { lacks } : {}) };
}

/**
 * The tools of every agent of the chart on this runtime (alta-runtime §6): an allowed tool the runtime cannot give on
 * its own is narrowed (left out, `agents[i].permissions.tools.allow[j]`, the state degraded); a denied tool it gives
 * anyway is unenforceable (the chart blocked, `RuntimeLacks`). Never widened. Applied after `degrade`.
 */
export function degradeTools(chart: unknown, manifest: RuntimeManifest, d: Degrade): Degrade {
  const out: Degrade = { ...d, caps: [...d.caps], leftOut: [...d.leftOut], reasons: [...d.reasons] };
  if ((manifest.capabilities?.["permissions.tools"] ?? "none") === "none") return out;
  const rt = manifest.title;
  const agents = arr(isObj(chart) ? chart.agents : undefined);
  agents.forEach((a, i) => {
    if (!isObj(a)) return;
    const perm = isObj(a.permissions) && isObj(a.permissions.tools) ? a.permissions.tools : {};
    const allow = arr(perm.allow).map(String), deny = arr(perm.deny).map(String);
    const nm = isObj(a.name) ? (a.name as unknown as Text2) : { en: String(a.id ?? `agent ${i + 1}`), fr: String(a.id ?? `agent ${i + 1}`) };
    const t = translateTools({ allow, deny }, manifest);
    for (const tool of t.unenforceable) {
      const why = { en: `${nm.en} is denied ${tool}; ${rt.en} gives it to every agent.`, fr: `${tool} est interdit à ${nm.fr} ; ${rt.fr} le donne à chaque agent.` };
      out.reasons.push(why);
      if (!out.lacks) out.lacks = why;
      out.state = "blocked";
    }
    for (const tool of t.narrowed) {
      const j = allow.indexOf(tool);
      out.leftOut.push(`agents[${i}].permissions.tools.allow[${j}]`);
      out.reasons.push(unitsOf(tool, manifest).length
        ? { en: `${nm.en} is installed without ${tool}: ${rt.en} cannot give it without a tool the chart does not allow.`, fr: `${nm.fr} est installé sans ${tool} : ${rt.fr} ne sait pas le donner sans un outil que le chart ne permet pas.` }
        : { en: `${nm.en} is installed without ${tool}: ${rt.en} does not have it.`, fr: `${nm.fr} est installé sans ${tool} : ${rt.fr} ne l'a pas.` });
      if (out.state === "ok") out.state = "degraded";
    }
  });
  return out;
}
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
