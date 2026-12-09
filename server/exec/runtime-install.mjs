// Executors runtime.install and runtime.update { runtime } (docs/standards/alta-runtime-0.1.md §3, §8): the runtime
// itself, through its adapter's verbs of the same names. The step names the runtime (not a chart's binding). When
// the runtime is already there, in range and healthy, the plan says there is nothing to do.

import { adapter, machineRuntime } from "../runtimes/index.mjs";
import { routed } from "../runtimes/route.mjs";

const which = a => (adapter(a?.runtime) ? a.runtime : machineRuntime());

export default {
  ids: ["runtime.install", "runtime.update"],
  byId: {
    "runtime.install": routed("runtime.install", "runtime.install", () => ({}), which),
    "runtime.update": routed("runtime.update", "runtime.update", () => ({}), which),
  },
};
