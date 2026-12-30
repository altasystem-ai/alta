// Read-only checks of the steps standard (core/steps/checks.ts), run on this machine. A check never writes, installs,
// sends or deletes; it has a timeout; its result says pass or fail and never carries a value read from the machine.
// One file per check type; this table is the whole list. A type whose file is not on disk yet is "unverifiable" here.
// The types the renderer answers alone (`answer`, and an app's that it registered so: core/steps/checks.ts
// `answeredBy`) are never run by the server; any other type, an app's included, is unknown here.

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { core } from "../lib/core.mjs";

export { identityName } from "./identity.mjs";
export { lastModel } from "./model.mjs";
export { skillLister } from "./skill.mjs";
export { provenQuests } from "./proven.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

/** type → file, and the lot that brings it. */
export const TABLE = {
  identity: "identity.mjs", module: "module.mjs", automation: "automation.mjs", config: "config.mjs", file: "file.mjs",
  skill: "skill.mjs", service: "service.mjs",
  task: "task.mjs",         // Q2
  bin: "bin.mjs",           // a program is found (lib/bins.mjs); to come
  model: "model.mjs",       // the runtime can think with a mind (claude, codex, gemini, antigravity, local); primary: its default model
  signin: "signin.mjs",     // the owner is signed in to a mind's own command line tool (claude, codex)
  // alta.game/0.3, declared here once, each file to come (an absent file answers "not in this version"):
  permission: "permission.mjs", // a permission of the runtime's app on this Mac
  channel: "channel.mjs",       // a chat channel has an account, or no pairing waits
  account: "account.mjs",       // an account is connected, with a scope (`alta-google status --json`)
  backup: "backup.mjs",         // a recent backup exists, and its restore test passed (`alta-backup status --all --recorded`)
  host: "host.mjs",             // the server runs in this mode (the renderer answers it when it knows the host)
  part: "part.mjs",             // a part of the Alta install is applied (the engine's marker, engine/STEPS.md §4)
  fresh: "fresh.mjs",           // no previous install is active, or it was set aside (engine/STEPS.md §7)
  instructions: "instructions.mjs", // the engine's rules are in the main agent's instructions file (engine alta-instructions)
  automations: "automations.mjs", // the engine's own automations against its templates
  disk: "disk.mjs",             // the owner's disk has room left
  // Agent Charts (docs/standards/alta-chart-extensions-0.2.md §19):
  flow: "flow.mjs",
  "flow-secret": "flow-secret.mjs", // a secret a flow's service names is set (never its value)
  mcp: "mcp.mjs",               // an MCP server is registered in the runtime, on (answered by the runtime)             // a flow is on the machine, approved as it is now
  agent: "agent.mjs",           // an agent is in the runtime's list
  chart: "chart.mjs",           // a chart is installed (its release record), at a version in a range
  need: "need.mjs",             // a need of an installed chart is met: its bound provider answers its own proof
  // alta.runtime/0.1 (docs/standards/alta-runtime-0.1.md §4): the runtime is installed, or alive.
  runtime: "runtime.mjs",
  // Voice notes are transcribed on this machine by the bound runtime (alta-runtime §4).
  transcription: "transcription.mjs",
  // The agent's own browser keeps a session for a site (RFC 0038 §2; answered by the runtime).
  browser: "browser.mjs",
  // The owner's alert channel is set, to a provider (alta-chart §13, "Telling").
  alert: "alert.mjs",
  // Every check of a list (declared, or the step the install plan builds for a chart's part, core/charts/plan.ts).
  all: "all.mjs",
  // The embeddings model the memory indexes with is on this machine (not the runtime's mind).
  embeddings: "embeddings.mjs",
  // The memory is there and can work: its program, its brain, its models (RFC 0077).
  memory: "memory.mjs",
  // Who ranks what the memory's search finds (RFC 0066).
  rerank: "rerank.mjs",
  // The database a need is bound to answers and lets Alta in (RFC 0015).
  database: "database.mjs",
  // An instance's Alta server is connected: a token held, the runtime holds the server (RFC 0020 §6).
  "alta-mcp": "alta-mcp.mjs",
  // A project's folder is a git work tree; a kit is in place in it (RFC 0029 §4).
  project: "project.mjs",
  "project-kit": "project-kit.mjs",
};
// The checks the bound runtime answers through its adapter (server/runtimes/route.mjs): agent, channel, config,
// identity, mcp, model, permission, skill, runtime, transcription, browser.

const loaded = new Map();
async function checker(type) {
  if (loaded.has(type)) return loaded.get(type);
  const file = Object.hasOwn(TABLE, type) ? join(HERE, TABLE[type]) : null;
  const fn = file && existsSync(file) ? (await import(pathToFileURL(file).href)).default : null;
  loaded.set(type, fn);
  return fn;
}

/**
 * A result as the screens read it: one that does not pass carries what to do (`fix`, core/steps/checks.ts checkFix),
 * unless the check gave its own. A bridged script says what its bridge says.
 */
export async function withFix(c, r, env = {}) {
  if (!r || r.status === "pass" || r.fix) return r;
  const { checkFix } = await core("steps/checks.ts");
  const fix = checkFix(c.type === "script" && env.bridges?.script?.[c.name] ? env.bridges.script[c.name] : c, r);
  return fix ? { ...r, fix } : r;
}
/** One check. `env`: { home, map, bridges, skills?(): Promise<Set|null>, chart? } (a runtime check goes to its adapter). */
export async function runCheck(c, env) {
  const bridged = c.type === "script" ? env.bridges?.script?.[c.name] : null;
  if (c.type === "script" && !bridged) return { status: "unverifiable", detail: `no check script "${c.name}" yet` };
  const k = bridged ?? c;
  const via = bridged ? ` (bridged: ${bridged.type})` : "";
  if (!Object.hasOwn(TABLE, k.type)) return { status: "unverifiable", detail: `unknown check type ${k.type}` };
  const check = await checker(k.type);
  if (!check) return { status: "unverifiable", detail: `check type ${k.type} is not in this version` };
  return check(k, env, via);
}
