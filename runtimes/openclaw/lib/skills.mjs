// The skills OpenClaw's agents learned on their own (its Skill Workshop, docs/tools/skill-workshop.md), for the verb
// `skill.learned` (docs/standards/alta-runtime-0.1.md §3.8). An agent keeps them in
// <OpenClaw's home>/agents/<agent>/agent/workshop-skills/<name>/; hidden folders beside them are its archive and drafts.
//
//   learned { agent, skill }   that one, read on disk: no program runs
//   learned {}                 all of them. A module of the engine may have copied a skill in the same folder: only a
//                              skill OpenClaw's own feed of changes names was learned
//                              (`openclaw skills workshop changes --agent <agent> --json`)

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "./manifest.mjs";
import { ocJson } from "./oc.mjs";

const NAME = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const folder = agent => join(runtimeHome(manifest).home, "agents", agent, "agent", "workshop-skills");
const list = dir => { try { return readdirSync(dir).filter(n => NAME.test(n)).sort(); } catch { return []; } };

/** The folder of a skill in the agent's own learned skills, or null when it has none of that name. */
export function learnedDir(agent, skill) {
  if (!NAME.test(String(agent)) || !NAME.test(String(skill))) return null;
  const dir = join(folder(agent), skill);
  return existsSync(join(dir, "SKILL.md")) ? dir : null;
}

export async function learned(i) {
  if (i?.skill !== undefined) {
    const dir = learnedDir(i.agent, i.skill);
    return { skills: dir ? [{ agent: i.agent, skill: i.skill, dir }] : [] };
  }
  const skills = [];
  for (const agent of list(join(runtimeHome(manifest).home, "agents"))) {
    const there = list(folder(agent)).filter(s => learnedDir(agent, s));
    if (!there.length) continue;
    const r = await ocJson(["skills", "workshop", "changes", "--agent", agent, "--limit", "500", "--json"], { timeout: 60000 });
    if (!r.ok || !Array.isArray(r.json?.changes)) return { error: `OpenClaw did not say what ${agent} learned`, code: "RuntimeSilent" };
    const named = new Set(r.json.changes.map(c => c?.skillName));
    for (const skill of there) if (named.has(skill)) skills.push({ agent, skill, dir: learnedDir(agent, skill) });
  }
  return { skills };
}
