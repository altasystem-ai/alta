// Read-only checks of the Alta Quest Standard (§7), run on this machine. A check never writes, installs, sends or
// deletes; it has a timeout; its result says pass or fail and never carries a value read from the machine.
// One file per check type; this table is the whole list. A type whose file is not on disk yet (its lot adds it) is
// "unverifiable" here. Types resolved by the core from what the client holds (answer, entity, world, mission) are
// never run by the server.

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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
  item: "item.mjs",         // S1 (the core also resolves it when the client knows the installed items)
  bin: "bin.mjs",           // a program is found (lib/bins.mjs); to come
  model: "model.mjs",       // the runtime's default model thinks with a mind (claude, codex, local)
  signin: "signin.mjs",     // the player is signed in to a mind's own command line tool (claude, codex)
  // alta.game/0.3, declared here once, each file to come (an absent file answers "not in this version"):
  permission: "permission.mjs", // a permission of the runtime's app on this Mac
  channel: "channel.mjs",       // a chat channel has an account, or no pairing waits
  account: "account.mjs",       // an account is connected, with a scope (`alta-google status --json`)
  backup: "backup.mjs",         // a recent backup exists, and its restore test passed (`alta-backup status --all`)
  host: "host.mjs",             // the world runs in this mode (the core answers it when it knows the host)
  part: "part.mjs",             // a part of the Alta install is applied (the engine's marker, engine/STEPS.md §4)
  fresh: "fresh.mjs",           // no previous install is active, or it was set aside (engine/STEPS.md §7)
  // Agent Charts (docs/standards/alta-chart-0.1.md §19):
  agent: "agent.mjs",           // an agent is in the runtime's list
  chart: "chart.mjs",           // a chart is installed (its release record), at a version in a range
  need: "need.mjs",             // a need of an installed chart is met: its bound provider answers its own proof
  // alta.runtime/0.1 (docs/standards/alta-runtime-0.1.md §4): the runtime is installed, or alive.
  runtime: "runtime.mjs",
  // Voice notes are transcribed on this machine by the bound runtime (alta-runtime §4).
  transcription: "transcription.mjs",
  // The owner's alert channel is set, to a provider (alta-chart §13, "Telling").
  alert: "alert.mjs",
  // Every check of a list: the step of a chart's part, its first proof and those that name a need (core/charts/quests.ts).
  all: "all.mjs",
  // The embeddings model the memory indexes with is on this machine (not the runtime's mind).
  embeddings: "embeddings.mjs",
};
// The checks the bound runtime answers through its adapter (server/runtimes/route.mjs): agent, channel, config,
// identity, model, permission, skill, runtime, transcription.
export const CORE_TYPES = new Set(["answer", "entity", "world", "mission", "seen"]);

const loaded = new Map();
async function checker(type) {
  if (loaded.has(type)) return loaded.get(type);
  const file = Object.hasOwn(TABLE, type) ? join(HERE, TABLE[type]) : null;
  const fn = file && existsSync(file) ? (await import(pathToFileURL(file).href)).default : null;
  loaded.set(type, fn);
  return fn;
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
