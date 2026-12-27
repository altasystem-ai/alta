// The machine's automations (server/automations/store.mjs), over the real dispatcher and spaces of this server.

import { HOME } from "../lib/paths.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { readSpaces } from "../spaces/store.mjs";
import { releaseInstances } from "../threads/index.mjs";
import * as R from "../runtimes/index.mjs";
import { automationOwner, madeAutomation } from "../runtimes/render-input.mjs";
import { mainName, systemChart } from "../sessions/index.mjs";
import { turned } from "./paused.mjs";
import { createAutomations } from "./store.mjs";

export const automations = createAutomations({
  home: HOME,
  runtime: {
    machine: () => R.machineRuntime(),
    answers: (id, verb) => R.answers(id, verb, "apply"),
    call: (id, verb, input) => Promise.resolve().then(() => R.call(id, verb, input, "apply")),
  },
  spaces: {
    list: () => listSpaces(HOME),
    instancesOf: releaseInstances(HOME, id => R.boundRuntime(id)),
    systemChart: () => systemChart(HOME),
    mainName: () => mainName(HOME),
    projectsOf: space => (readSpaces(HOME)?.spaces.find(s => s.id === space)?.projects ?? []).filter(p => typeof p?.path === "string"),
  },
  ownerOf: key => automationOwner(key),
  turned,
  declared: (owner, key) => madeAutomation({ chart: owner.chart, space: owner.space, project: owner.project, key }),
});
