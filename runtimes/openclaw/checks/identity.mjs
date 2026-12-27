// identity {}: the runtime's main agent knows its name. Read only, one place: ~/.openclaw/workspace/IDENTITY.md, its
// `**Name:**` field (the name the owner wrote, the agent wrote for them, or agent.render-main wrote). It is what the
// agent reads about itself at each session; OpenClaw's template hint `_(pick something you like)_` is no name
// (lib/identity-md.mjs). A name in OpenClaw's config alone (`openclaw agents set-identity`) proves nothing here: an agent
// whose IDENTITY.md is still the template answers that it has no name.

import { daemonName, identityMdName } from "../lib/identity-md.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";

/** The main agent's name shown in the game: IDENTITY.md, else OpenClaw's config file; null when none. */
export const identityName = daemonName;

export default async function identity(k, env) {
  const n = await identityMdName(env.home);
  return n ? { status: "pass", detail: `name set in IDENTITY.md: ${n}` }
    : { status: "fail", detail: `no name in ${runtimeHome(manifest).shown}/workspace/IDENTITY.md` };
}
