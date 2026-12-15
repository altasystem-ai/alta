// Executor skill.give: gives a skill made on this machine (server/skills/store.mjs, alta-skill-0.1) to an agent,
// through the bound runtime's verb `agent.render` with `skills` only (alta-runtime §4): { agent, skills: [{ id, dir }] },
// `dir` the folder of the revision in the store (the revision named, else the skill's current one). The runtime copies
// the folder into the agent's own skills; the store then notes who has which revision. Proof: the adapter's own
// (the SKILL.md is there).

import { noteGiven, readSkill, revisionDir, S } from "../skills/store.mjs";
import { routed } from "../runtimes/route.mjs";

/** The revision a step gives: the one it names, else the skill's current one; null when the skill is unknown. */
const revisionOf = a => {
  const doc = readSkill(a?.skill);
  const n = a?.revision === undefined ? doc?.current : Number(a.revision);
  return doc && doc.revisions.some(r => r.n === n) ? n : null;
};
const fields = a => {
  const n = revisionOf(a);
  return { agent: a.agent, skills: n === null ? [] : [{ id: a.skill, dir: revisionDir(a.skill, n) }], ...(n === null ? {} : { revision: n }) };
};
const base = routed("skill.give", "agent.render", fields);

export default {
  ...base,
  validate(a) {
    if (typeof a?.skill !== "string" || !S.SKILL_SLUG.test(a.skill)) return ["skill: the name of a skill made on this machine"];
    if (!readSkill(a.skill)) return [`skill: no skill ${a.skill} in this machine's store`];
    if (revisionOf(a) === null) return [`revision: ${a.skill} has no revision ${String(a.revision)}`];
    return base.validate(a);
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, ctx = {}) {
    const n = revisionOf(a);
    if (n === null) return { ok: false, error: `no revision of ${String(a?.skill)} to give` };
    const r = await base.run(a, ctx);
    if (r?.ok === true) try { noteGiven(a.skill, a.agent, n); } catch { ctx.log?.("the store did not note who has the skill"); }
    return r?.ok === true ? { ...r, skill: a.skill, revision: n } : r;
  },
};
