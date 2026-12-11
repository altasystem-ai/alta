// identity {}: the runtime's main agent has a name. Read only, two places, in this order:
//   1. ~/.openclaw/workspace/IDENTITY.md, its `**Name:**` field (the name the player wrote, the agent wrote for them, or
//      agent.render-main wrote); OpenClaw's template hint `_(pick something you like)_` is no name (lib/identity-md.mjs);
//   2. OpenClaw's config, through `openclaw agents list --json` → the agent `main`, `identityName` with
//      `identitySource: "config"` (what `openclaw agents set-identity --agent main --name <name>` writes, the command of
//      the executor agent.render-main, which then writes IDENTITY.md's Name line too: docs/cli/agents.md, "Set identity").
// The result never carries the name read from OpenClaw's config.

import { daemonName, identityMdName, isDefaultName } from "../lib/identity-md.mjs";
import { run } from "../../../server/checks/run.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";

/** The main agent's name shown in the game: IDENTITY.md, else OpenClaw's config file; null when none. */
export const identityName = daemonName;

/** Whether OpenClaw's config gives the agent `main` a name (true, false), or null when OpenClaw did not answer. */
export async function configNamed(openclaw) {
  if (!openclaw) return null;
  const r = await run(openclaw, ["agents", "list", "--json"], 20000);
  if (!r.ok) return null;
  let list;
  try { list = JSON.parse(r.out); } catch { return null; }
  if (!Array.isArray(list)) return null;
  const main = list.find(a => a && a.id === "main");
  return !!(main && main.identitySource === "config" && typeof main.identityName === "string" && !isDefaultName(main.identityName));
}

export default async function identity(k, env) {
  const n = await identityMdName(env.home);
  if (n) return { status: "pass", detail: `name set in IDENTITY.md: ${n}` };
  const named = await configNamed(env.openclaw);
  if (named) return { status: "pass", detail: "name set in OpenClaw's config (agent main)" };
  // OpenClaw that does not answer (busy, starting) says nothing of the name: unverifiable, never a drift.
  if (named === null) return { status: "unverifiable", detail: `no name in ${runtimeHome(manifest).shown}/workspace/IDENTITY.md, and openclaw agents list did not answer` };
  return { status: "fail", detail: `no name in ${runtimeHome(manifest).shown}/workspace/IDENTITY.md nor in OpenClaw's config` };
}
