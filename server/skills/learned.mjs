// The skills the runtime's agents learn on their own come into the store (docs/standards/alta-skill-0.1.md §3, RFC
// 0049): the listener (server/runtimes/listen.mjs) calls this for each skill the runtime says changed, and once for all
// the skills learned before Alta listened. Each one is kept as a revision with the agent that learned it, which is
// noted as having it, and the event `skill.learned` is said. A folder the store refuses is left where it is.

import { keepSkill, noteGiven, noteTaken } from "./store.mjs";

/**
 * @param {{ call: (id: string, verb: string, input: object) => any, emit: (name: string, data: object, opts: object) => any, log?: (line: string) => void }} deps
 */
export function createLearned({ call, emit, log = () => {} }) {
  const refused = new Set();   // said once per run of the server
  /** One skill of an agent changed (`skill`), or all of them (none named). False: the runtime did not answer. */
  async function keep(id, dir, one = {}) {
    const r = await call(id, "skill.learned", one);
    if (!Array.isArray(r?.skills)) return false;
    for (const { agent, skill, dir: from } of r.skills) {
      const who = dir.of(agent);
      if (!who) continue;
      const kept = keepSkill(from, { runtime: id, agent, space: who.space });
      if (!kept.ok) {
        const line = `the skill ${skill} ${agent} learned is not kept: ${kept.error}`;
        if (!refused.has(line)) { refused.add(line); log(line); }
        continue;
      }
      noteGiven(kept.slug, agent, kept.revision);
      if (kept.added) emit("skill.learned", { skill: kept.slug, revision: kept.revision, agent: who.ref.agent, chart: who.ref.chart }, { source: "runtime", id: `${id}.skill.${kept.slug}.${kept.revision}`, space: who.space });
    }
    return true;
  }
  /** An agent took a skill away: the store keeps its revisions, and no longer says the agent has it. */
  const gone = (agent, skill) => { noteTaken(skill, agent); };
  return { keep, gone };
}
