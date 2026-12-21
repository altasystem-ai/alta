// Whose agent a runtime name is: the agents the machine's runtime may hold, by runtime name, from the instances of
// every space (RFC 0020 §5). The sessions and the automations of the runtime are placed in a space through it.
//
//   agentDirectory(spaces, rt)   spaces: { list(), instancesOf(space), systemChart() }; rt: the runtime's id
//     all()                      [{ name, space, ref }]
//     of(name)                   { space, ref } of a runtime name; an agent no chart made is the owner's own, in
//                                `default`, under the runtime's chart; null for one of a space that is gone
//     find(space, chart, agent)  { name, space, ref } of an agent of an instance, or null

import { core } from "./core.mjs";

const SP = await core("spaces/spaces.ts");

const MAIN_TITLE = Object.freeze({ en: "Main agent", fr: "Agent principal" });
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
const textOf = t => (typeof t === "string" && t ? t : isObj(t) && typeof t.en === "string" && typeof t.fr === "string" ? { en: t.en, fr: t.fr } : null);

/** The agents the machine's runtime may hold, by runtime name: { space, ref }. */
export function agentDirectory(spaces, rt) {
  const byName = new Map();
  for (const { id: space } of spaces.list()) {
    for (const inst of spaces.instancesOf(space)) for (const a of inst.agents ?? []) {
      const name = a.as ?? SP.runtimeName(space, a.id);
      if (!byName.has(name)) byName.set(name, { space, ref: { chart: inst.chart, agent: a.id, title: textOf(a.name) ?? a.id } });
    }
  }
  // The machine's main agent, when no instance holds it: the system chart's, in the space `default`.
  if (!byName.has(SP.MAIN_AGENT)) byName.set(SP.MAIN_AGENT, { space: SP.DEFAULT_SPACE, ref: { chart: spaces.systemChart() ?? `runtime-${rt}`, agent: SP.MAIN_AGENT, title: { ...MAIN_TITLE } } });
  return {
    all: () => [...byName].map(([name, v]) => ({ name, ...v })),
    /** An agent no chart made is the owner's own, in `default`, under the runtime's chart; one of a space that is gone has no row. */
    of(name) {
      if (typeof name !== "string" || !SP.RUNTIME_AGENT_NAME.test(name)) return null;
      return byName.get(name) ?? (name.includes("--") ? null : { space: SP.DEFAULT_SPACE, ref: { chart: `runtime-${rt}`, agent: name, title: name } });
    },
    find(space, chart, agent) {
      for (const [name, v] of byName) if (v.space === space && v.ref.chart === chart && v.ref.agent === agent) return { name, ...v };
      if (space === SP.DEFAULT_SPACE && chart === `runtime-${rt}` && SP.RUNTIME_AGENT_NAME.test(agent) && !agent.includes("--") && !byName.has(agent)) return { name: agent, space, ref: { chart, agent, title: agent } };
      return null;
    },
  };
}
