// The machine's sessions (server/sessions/store.mjs), over the real dispatcher, spaces and git of this server.

import { HOME } from "../lib/paths.mjs";
import { instanceFile, instances, MACHINE } from "../lib/charts.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { readSpaces } from "../spaces/store.mjs";
import { releaseInstances } from "../threads/index.mjs";
import * as R from "../runtimes/index.mjs";
import * as git from "./git.mjs";
import { isWaiting } from "../runtimes/listen.mjs";
import { createSessions } from "./store.mjs";
import { core } from "../lib/core.mjs";

const SP = await core("spaces/spaces.ts");

/** The installed chart of kind `system` (the one whose main agent is the machine's), or null. */
export function systemChart(home = HOME) {
  for (const x of instances(home)) {
    if (x.scope !== MACHINE) continue;
    const f = instanceFile(x.id, x.scope, home);
    if (f && !f.record.removing && f.chart?.kind === "system") return f.chart.id;
  }
  return null;
}

/** The main agent's name, as the installed system chart names it ({ en, fr }), or null without one. */
export function mainName(home = HOME) {
  for (const x of instances(home)) {
    if (x.scope !== MACHINE) continue;
    const f = instanceFile(x.id, x.scope, home);
    if (f && !f.record.removing && f.chart?.kind === "system") return SP.mainName(f.chart.main, f.record.values ?? {});
  }
  return null;
}

/** The spaces the runtime's agents belong to, as the sessions and the listener (server/runtimes/listen.mjs) read them. */
export const sessionSpaces = {
  list: () => listSpaces(HOME),
  instancesOf: releaseInstances(HOME, id => R.boundRuntime(id)),
  systemChart: () => systemChart(HOME),
  mainName: () => mainName(HOME),
  projectsOf: space => (readSpaces(HOME)?.spaces.find(s => s.id === space)?.projects ?? []).filter(p => typeof p?.path === "string"),
};

export const sessions = createSessions({
  home: HOME,
  runtime: {
    machine: () => R.machineRuntime(),
    bound: (chart, space) => R.boundRuntime(chart, space),
    answers: (id, verb) => R.answers(id, verb, "apply"),
    call: (id, verb, input, ctx) => Promise.resolve().then(() => R.call(id, verb, input, "apply", ctx)),
    locate: (id, agent) => R.locate(id, agent),
  },
  spaces: sessionSpaces,
  waiting: id => isWaiting(id),
  reminder: async (id, said) => await (await import("../charts/personalize.mjs")).reminder(id) ?? (await import("../agents/drafts.mjs")).reminder(id, said),
  checked: async (id, answer) => await (await import("../charts/personalize.mjs")).checked(id) ?? (await import("../agents/drafts.mjs")).checked(id, answer),
  git,
});
