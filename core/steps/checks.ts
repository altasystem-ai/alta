// Checks, the proofs of a step or a chart, and the closed list of their types. Here: the fields each type takes
// (`checkProblems`, rule `check.*`), the result the server returns for one, and the stable key a check is run once by.
// A check is read-only: it never runs anything and its result never carries a value read from the machine.

import { ENTITY_KINDS } from "../platform/entities";
import { SIGNIN_TOOL_IDS } from "../runs/signin";
import { isRange } from "../charts/semver";
import { ALERT_PROVIDERS } from "../charts/needs";

export interface Check { type: string; [k: string]: unknown }
// 0.1 types: config, file, answer, skill, automation, service, script, identity, module.
// 0.2 types: entity {id, state[]}, world {kind, state[], min?, max?}, mission {}, item {id}, task {id}, bin,
// signin {tool} (or {mind}), model {mind}, seen {key}.
// 0.3 types: bin {name}, permission {name}, channel {id, state?}, account {service, scope?}, backup {maxAgeHours?,
// restoreTested?}, host {mode}, part {id} (a part of the Alta install is applied), fresh {} (the fresh start's marker:
// a previous install was set aside, or the install's clean-start note; engine/STEPS.md §7).
// Agent Charts: agent {id}, chart {id, version? | value? | need?}, service {id} (next to {url}), automation {key, ranWithinHours?}.
// Runtimes (alta-runtime §4): runtime {id, state?: installed | alive}.
// Voice (alta-runtime §4): transcription {local: true} (the bound runtime transcribes voice notes on this machine).
// Telling (alta-chart §13, RFC 0004 §5h): alert {provider} (the owner's alert channel file names that provider).
// Memory: embeddings {provider} (the embeddings model the memory indexes with is on this machine; not the mind).

/** Permissions of the runtime's app on this Mac a `permission` check reads. */
export const PERMISSIONS = ["microphone", "speech", "accessibility", "screen", "notifications", "camera", "location"] as const;
/** Accounts an `account` check reads, and the scopes it can ask for. */
export const ACCOUNT_SCOPES: Readonly<Record<string, readonly string[]>> = { google: ["gmail", "calendar"] };
export const CHANNEL_STATES = ["configured", "paired"] as const;
/** A program name of a `bin` check (found by the server's lib/bins.mjs). */
export const BIN_NAME = /^[a-z0-9][a-z0-9._+-]{0,63}$/;
/** The parts of the Alta install a `part` check reads (engine/STEPS.md; the executors' ALTA_PARTS). */
export const INSTALL_PARTS = ["machine", "mind", "memory", "agents", "map", "modules"] as const;
/**
 * The inputs a part of the Alta install is applied with, that its marker keeps (engine/STEPS.md §4): `alta-step
 * --model`, `--channel` and `--embeddings`. A `part` check may name them (`inputs`): it passes only when the part was applied with them.
 */
export const PART_INPUTS = ["model", "channel", "embeddings"] as const;
const CHANNEL_ID = /^[a-z][a-z0-9-]{1,31}$/;

/** The minds a Daemon can think with, as checks and executors name them. */
export const MINDS = ["claude", "codex", "local"] as const;
export type Mind = (typeof MINDS)[number];
/** The providers an `embeddings` check names: the providers of the need kind `embeddings` (core/charts/needs.ts,
 *  tested equal). `EMBEDDINGS_MODELS`: the model of the local one, the model the memory part pulls and indexes with
 *  (engine/scripts/install/alta-bootstrap `OLLAMA_EMBED`, tested equal); a cloud provider's model is the memory's own. */
export const EMBEDDINGS_PROVIDERS = ["ollama", "openai", "voyage"] as const;
export const EMBEDDINGS_MODELS: Readonly<Partial<Record<(typeof EMBEDDINGS_PROVIDERS)[number], string>>> = { ollama: "qwen3-embedding:0.6b" };
/** Minds signed in through their own command line tool (`signin` check, `llm.signin` executor). */
export const SIGNIN_MINDS: readonly Mind[] = ["claude", "codex"];
/**
 * Every check type a step may name: the core's own (answer, entity, world, mission, seen, item, host) and the server's
 * table (server/checks/index.mjs, tested equal), plus `probe` (the system's measures) and `script` (bridged to
 * another type). An unknown type would never be proven: `checkGame` refuses it (rule `check.type`).
 */
export const CHECK_TYPE_IDS = [
  "answer", "entity", "world", "mission", "seen", "item", "host",
  "identity", "module", "automation", "config", "file", "skill", "service", "task", "signin", "model",
  "bin", "permission", "channel", "account", "backup", "part", "fresh", "probe", "script",
  // Agent Charts (docs/standards/alta-chart-0.1.md §19): an agent is in the runtime's list; a chart is installed; a
  // need of a chart is met (its bound provider's own proof); a runtime is installed or alive (alta-runtime §4).
  "agent", "chart", "need", "runtime",
  // Voice notes are transcribed on this machine by the bound runtime (alta-runtime §4).
  "transcription",
  // The owner's alert channel is set, to a provider (alta-chart §13, "Telling").
  "alert",
  // Every check of a list passes (one list, never nested): declared by an author, and what the game builds for the step
  // of a chart's part (its first proof and those that name a need).
  "all",
  // The embeddings model the memory indexes with is on this machine (server/checks/embeddings.mjs).
  "embeddings",
] as const;

/** A scene key of `seen`: "trailer" (the trailer of any world), or a key the game saves ("intro:core.wake"). */
export const SEEN_KEY = /^(trailer|[a-z]{1,16}:[a-z0-9.\-_]{1,80})$/;

/** Result of one check, as the server returns it. Never carries a value read from the machine. */
export interface CheckResult {
  status: "pass" | "fail" | "unverifiable"; detail: string;
  /** Why it fails, as a word the game can say to the player in their language ("not-installed": the program is missing). */
  reason?: "not-installed";
}

/** Checks resolved by the core from what the client holds; the server never runs them. */
export const CORE_CHECKS = new Set(["answer", "entity", "world", "mission", "item", "seen", "host"]);

/** A stable key for a check: the same check in two steps is run once. */
export function checkKey(c: Check): string {
  return JSON.stringify(Object.keys(c).sort().reduce((o, k) => ({ ...o, [k]: c[k] }), {} as Record<string, unknown>));
}

/**
 * Problems of one check against the closed list of check types and the fields each type takes (rule `check.*`).
 * Used by quest steps and by the proofs of a chart (core/charts/chart.ts).
 */
export function checkProblems(at: string, c: Check): string[] {
  const p: string[] = [];
  if (!c || typeof c !== "object") return [`${at}: a check needs a type`];
  if ((typeof c.type !== "string" || !(CHECK_TYPE_IDS as readonly string[]).includes(c.type))) p.push(`${at}: ${typeof c.type === "string" ? `unknown check type ${c.type}` : "a check needs a type"}`);
  if (c.type === "entity" && (typeof c.id !== "string" || !Array.isArray(c.state))) p.push(`${at}: entity check needs id and state[]`);
  if (c.type === "world" && !(ENTITY_KINDS as readonly string[]).includes(String(c.kind))) p.push(`${at}: world check needs a known kind`);
  if (c.type === "signin") {
    const byTool = c.tool !== undefined, byMind = c.mind !== undefined;
    if (byTool === byMind || (byTool && !SIGNIN_TOOL_IDS.includes(String(c.tool))) || (byMind && !(SIGNIN_MINDS as readonly unknown[]).includes(c.mind))) {
      p.push(`${at}: signin check needs tool ${SIGNIN_TOOL_IDS.join(", ")} (or mind ${SIGNIN_MINDS.join(" or ")}), one of them`);
    }
  }
  if (c.type === "model" && !(MINDS as readonly unknown[]).includes(c.mind)) p.push(`${at}: model check needs mind ${MINDS.join(", ")}`);
  if (c.type === "seen" && !SEEN_KEY.test(String(c.key ?? ""))) p.push(`${at}: seen check needs a scene key`);
  if (c.type === "bin" && !BIN_NAME.test(String(c.name ?? ""))) p.push(`${at}: bin check needs a program name`);
  if (c.type === "permission" && !(PERMISSIONS as readonly unknown[]).includes(c.name)) p.push(`${at}: permission check needs name ${PERMISSIONS.join(", ")}`);
  if (c.type === "channel" && (!CHANNEL_ID.test(String(c.id ?? "")) || (c.state !== undefined && !(CHANNEL_STATES as readonly unknown[]).includes(c.state)))) p.push(`${at}: channel check needs an id and a state of ${CHANNEL_STATES.join(", ")}`);
  if (c.type === "account") {
    const scopes = ACCOUNT_SCOPES[String(c.service)];
    if (!scopes || (c.scope !== undefined && !scopes.includes(String(c.scope)))) p.push(`${at}: account check needs service ${Object.keys(ACCOUNT_SCOPES).join(", ")} and a scope it has`);
  }
  if (c.type === "backup" && ((c.maxAgeHours !== undefined && !(typeof c.maxAgeHours === "number" && c.maxAgeHours > 0 && c.maxAgeHours <= 24 * 366))
    || (c.restoreTested !== undefined && c.restoreTested !== true))) p.push(`${at}: backup check takes maxAgeHours (hours, more than 0) and restoreTested (true)`);
  if (c.type === "host" && c.mode !== "local" && c.mode !== "hosted") p.push(`${at}: host check needs mode local or hosted`);
  if (c.type === "part" && !(INSTALL_PARTS as readonly unknown[]).includes(c.id)) p.push(`${at}: part check needs id ${INSTALL_PARTS.join(", ")}`);
  if (c.type === "part" && c.inputs !== undefined) {
    const ins = c.inputs as unknown;
    const ok = !!ins && typeof ins === "object" && !Array.isArray(ins) && Object.keys(ins).length > 0
      && Object.entries(ins as Record<string, unknown>).every(([k, v]) => (PART_INPUTS as readonly string[]).includes(k) && typeof v === "string" && /^(need:)?[a-z][a-z0-9-]{0,31}$/.test(v));
    if (!ok) p.push(`${at}: part check takes inputs { ${PART_INPUTS.join(" | ")}: a word or "need:<id>" }, at least one`);
  }
  if (c.type === "agent" && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.id ?? ""))) p.push(`${at}: agent check needs an agent id`);
  if (c.type === "chart" && (!/^[a-z][a-z0-9-]{1,40}$/.test(String(c.id ?? "")) || (c.version !== undefined && !isRange(String(c.version))))) p.push(`${at}: chart check needs a chart id, and a version range when given`);
  // chart { id, value } or chart { id, need }: an answer of the install is in the release record (RFC 0003 §7).
  if (c.type === "chart" && ((c.value !== undefined && c.need !== undefined)
    || (c.value !== undefined && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.value))) || (c.need !== undefined && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.need)))
    || ((c.value !== undefined || c.need !== undefined) && c.version !== undefined))) p.push(`${at}: chart check takes value or need (an id of the chart), one of them, and no version with it`);
  if (c.type === "need" && (!/^[a-z][a-z0-9-]{0,31}$/.test(String(c.id ?? "")) || (c.chart !== undefined && !/^[a-z][a-z0-9-]{1,40}$/.test(String(c.chart))))) p.push(`${at}: need check needs the id of a need of the chart (and the chart id when it is not the chart's own proof)`);
  if (c.type === "runtime" && (!/^[a-z][a-z0-9-]{1,31}$/.test(String(c.id ?? "")) || (c.state !== undefined && c.state !== "installed" && c.state !== "alive"))) p.push(`${at}: runtime check needs a runtime id, and a state installed or alive when given`);
  if (c.type === "embeddings" && !(EMBEDDINGS_PROVIDERS as readonly unknown[]).includes(c.provider)) p.push(`${at}: embeddings check needs provider ${EMBEDDINGS_PROVIDERS.join(", ")}`);
  if (c.type === "transcription" && c.local !== true) p.push(`${at}: transcription check needs local: true (the only form today)`);
  if (c.type === "alert" && c.provider !== undefined && !ALERT_PROVIDERS.includes(String(c.provider))) p.push(`${at}: an alert check's provider is one the guard can alert on (${ALERT_PROVIDERS.join(", ")}), or absent (any)`);
  if (c.type === "service" && (c.url === undefined) === (c.id === undefined)) p.push(`${at}: service check needs url or id, one of them`);
  if (c.type === "service" && c.id !== undefined && !/^[a-z][a-z0-9-]{1,31}$/.test(String(c.id))) p.push(`${at}: service check needs a service id`);
  if (c.type === "all") {
    const of = (c as { of?: unknown }).of;
    if (!Array.isArray(of) || of.length < 1 || of.length > 16) p.push(`${at}: all check needs of: 1 to 16 checks`);
    else of.forEach((k, i) => {
      const t = (k as Check | null)?.type;
      if (t === "all") p.push(`${at}: all check holds no all in of (of[${i}]): list its checks in the one list`);
      else if (CORE_CHECKS.has(String(t))) p.push(`${at}: all check holds checks the server reads, not ${String(t)} (of[${i}])`);
      else p.push(...checkProblems(`${at}.of[${i}]`, k as Check));
    });
  }
  if (c.type === "automation" && c.ranWithinHours !== undefined && !(typeof c.ranWithinHours === "number" && c.ranWithinHours > 0 && c.ranWithinHours <= 24 * 366)) p.push(`${at}: automation check takes ranWithinHours (hours, more than 0)`);
  return p;
}
